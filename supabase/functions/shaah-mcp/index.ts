// SHAAH MCP server: lets an AI assistant (Claude, ChatGPT…) read and log a SHAAH day.
// Streamable HTTP transport, stateless, JSON responses. JWT verification is off at the gateway
// because this function does its own (see auth.ts): a personal connector link token, which
// public.shaah_mcp_owner turns into one account, or an OAuth access token from Supabase Auth.
// The server only ever reads or writes that account's rows, and never the `settings` row.
import { createClient } from 'npm:@supabase/supabase-js@2.118.0';
import {
  DATE_RE, dayPlan, summary, findHabit, findSub, parseState, stateName, incomeOf, incomeToState,
  resolveDate, localToISO, shiftDay, syncDayLog, sleepTimes, evtId, doneFrac, LV_NAME, type Json, type Item,
} from './logic.ts';
import { challenge, credentialOf, METADATA_PATH, oauthClientOf, resourceMetadata, subPath } from './auth.ts';

const VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const SERVER = { name: 'shaah', version: '1.1.0' };
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, mcp-protocol-version, mcp-session-id',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Expose-Headers': 'WWW-Authenticate',
};
const db = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
// Public address of the project. Only the local tests set SHAAH_MCP_PUBLIC_URL.
const BASE = (Deno.env.get('SHAAH_MCP_PUBLIC_URL') || Deno.env.get('SUPABASE_URL')!).replace(/\/+$/, '');
async function ownerOf(req: Request): Promise<string | null> {
  const c = credentialOf(req.url, req.headers.get('authorization'));
  if (c.kind === 'none') return null;
  if (c.kind === 'link') {
    const { data, error } = await db().rpc('shaah_mcp_owner', { p_token: c.token });
    if (error) throw new Error('lookup failed');
    return typeof data === 'string' ? data : null;
  }
  // Auth checks signature, expiry and that the session still exists, so a disconnected AI stops at once.
  const { data, error } = await db().auth.getUser(c.token);
  if (error) {
    if (error.status && error.status >= 400 && error.status < 500 && error.status !== 429) return null;
    throw new Error('lookup failed');
  }
  // Only tokens approved for an AI. A SHAAH session token is not a connector credential.
  return oauthClientOf(c.token) ? data.user?.id ?? null : null;
}
type Ctx = { uid: string; sb: ReturnType<typeof db>; cfg: Json; tz: string; today: string };

async function context(uid: string): Promise<Ctx> {
  const sb = db();
  const r = await sb.from('day_logs').select('data').eq('user_id', uid).eq('date', 'settings').maybeSingle();
  if (r.error) throw new Error('Could not read the SHAAH plan');
  const cfg = r.data?.data?._cfg;
  if (!cfg || !cfg.h) throw new Error('This SHAAH account has no plan yet. Open the app once first.');
  const tz = cfg.tz && cfg.tz !== 'device' ? cfg.tz : (Deno.env.get('SHAAH_MCP_TZ') || 'Asia/Jerusalem');
  return { uid, sb, cfg, tz, today: resolveDate('today', tz)! };
}
function dateArg(ctx: Ctx, v: Json) {
  const key = resolveDate(v, ctx.tz);
  if (!key) throw new Error('Use a date like 2026-12-25, "today" or "yesterday".');
  if (key > ctx.today) throw new Error('SHAAH does not log future days.');
  return key;
}
async function readDay(ctx: Ctx, key: string) {
  const r = await ctx.sb.from('day_logs').select('data').eq('user_id', ctx.uid).eq('date', key).maybeSingle();
  if (r.error) throw new Error('Could not read that day');
  const d = r.data?.data || {};
  return {
    checks: { ...(d._checks || {}) }, social: { ...(d._social || {}) }, people: Array.isArray(d._people) ? d._people : [],
    note: typeof d._note === 'string' ? d._note : '', daylog: Array.isArray(d._daylog) ? d._daylog : [],
    workCash: Number.isSafeInteger(d._workCash) && d._workCash > 0 ? d._workCash : 0, exists: !!r.data,
  };
}
type Day = Awaited<ReturnType<typeof readDay>>;
async function writeDay(ctx: Ctx, key: string, day: Day) {
  const anything = Object.values(day.checks).some(Boolean) || Object.values(day.social).some(Boolean) || !!day.note
    || day.people.length > 0 || day.daylog.length > 0 || day.workCash > 0;
  if (!anything) {
    const r = await ctx.sb.from('day_logs').delete().eq('user_id', ctx.uid).eq('date', key);
    if (r.error) throw new Error('Could not save that day');
    return;
  }
  const data = {
    ...summary(ctx.cfg, key, ctx.today, day.checks, day.social),
    _checks: day.checks, _social: day.social, _people: day.people, _note: day.note, _daylog: day.daylog,
    ...(day.workCash > 0 ? { _workCash: day.workCash } : {}),
  };
  const r = await ctx.sb.from('day_logs').upsert({ user_id: ctx.uid, date: key, data }, { onConflict: 'user_id,date' });
  if (r.error) throw new Error('Could not save that day');
}
function describe(ctx: Ctx, key: string, day: Day) {
  const plan = dayPlan(ctx.cfg, key, ctx.today), s = summary(ctx.cfg, key, ctx.today, day.checks, day.social);
  const money = incomeOf(ctx.cfg, key, day.checks, day.workCash);
  return {
    date: key, score: s.score, max: s.max, percent: s.pct, grade: s.grade, mode: plan.mode,
    habits: plan.all.map((i) => ({
      id: i.id, name: i.label, level: LV_NAME[i.level], points: i.pts, state: stateName(day.checks[i.id]),
      earned: i.combo ? undefined : Math.round(i.pts * doneFrac(day.checks[i.id])), half_allowed: i.half || undefined,
    })),
    social_parts: plan.subs.map((x: Json) => ({ id: x.id, name: x.label, points: x.p, done: !!day.social[x.id] })),
    income_ils: plan.coreWork || money.total ? money : undefined,
    sleep: sleepTimes(day.daylog, ctx.tz), note: day.note || undefined,
  };
}

// ── Tools ─────────────────────────────────────────────────────
const dateProp = { type: 'string', description: 'YYYY-MM-DD, "today" or "yesterday". Default: today (the account\'s time zone).' };
const TOOLS = [
  {
    name: 'shaah_get_day', title: 'Read a SHAAH day',
    description: 'Shows one day: score, grade, every habit with its state (none/half/full) and points, Social parts, income in shekels (₪), wake and sleep times and the note. Call it first to learn the habit names of this account.',
    inputSchema: { type: 'object', properties: { date: dateProp } }, annotations: { readOnlyHint: true },
  },
  {
    name: 'shaah_set_habits', title: 'Mark habits',
    description: 'Marks or unmarks one or more habits for a day. `habit` is the habit name or id from shaah_get_day (e.g. "Pomodoro", "Meditation", "Pray"). `state`: "full", "half" (only for routines, Work and Sleep) or "none". For income use shaah_log_income instead of marking Work; for wake/sleep times use shaah_log_sleep.',
    inputSchema: {
      type: 'object', required: ['habits'], properties: {
        date: dateProp,
        habits: { type: 'array', minItems: 1, items: { type: 'object', required: ['habit'], properties: { habit: { type: 'string' }, state: { type: 'string', enum: ['full', 'half', 'none'], default: 'full' } } } },
      },
    },
  },
  {
    name: 'shaah_log_income', title: 'Log income (₪)',
    description: 'Logs what was earned that day in shekels. SHAAH turns it into Work milestones (points) plus "Work extra" for the rest, and Plata reads it from there. mode "set" (default) replaces the day\'s amount, "add" adds to it. amount 0 with "set" clears it.',
    inputSchema: { type: 'object', required: ['amount'], properties: { date: dateProp, amount: { type: 'number', minimum: 0 }, mode: { type: 'string', enum: ['set', 'add'], default: 'set' } } },
  },
  {
    name: 'shaah_log_sleep', title: 'Log wake and sleep times',
    description: 'Records the wake-up and/or sleep time ("HH:MM", 24 h, local time) for the "Wake Up and Sleep Early" habit. Wake alone gives half credit, wake and sleep give full credit (same as the app). A sleep time before 05:00 counts as after midnight. Send "clear": true to remove both.',
    inputSchema: { type: 'object', properties: { date: dateProp, wake: { type: 'string', description: 'e.g. 06:30' }, sleep: { type: 'string', description: 'e.g. 22:45' }, clear: { type: 'boolean' } } },
  },
  {
    name: 'shaah_set_social', title: 'Mark Social parts',
    description: 'Marks the Social Combo habit with the parts that happened (names or ids from shaah_get_day, e.g. "Friends", "Family", "Strangers", "Partner"). mode "add" (default) keeps parts already marked, "set" replaces them, "clear" unmarks Social.',
    inputSchema: { type: 'object', properties: { date: dateProp, parts: { type: 'array', items: { type: 'string' } }, mode: { type: 'string', enum: ['add', 'set', 'clear'], default: 'add' } } },
  },
  {
    name: 'shaah_set_note', title: 'Write the day\'s note',
    description: 'Writes the note of a day. mode "append" (default) adds a line, "replace" overwrites it.',
    inputSchema: { type: 'object', required: ['text'], properties: { date: dateProp, text: { type: 'string', maxLength: 2000 }, mode: { type: 'string', enum: ['append', 'replace'], default: 'append' } } },
  },
  {
    name: 'shaah_history', title: 'Read SHAAH history',
    description: 'Lists recent days with score, grade and income (₪), newest first. Default: the last 7 days; at most 92.',
    inputSchema: { type: 'object', properties: { days: { type: 'integer', minimum: 1, maximum: 92, default: 7 }, to: dateProp } }, annotations: { readOnlyHint: true },
  },
];

async function callTool(ctx: Ctx, name: string, a: Json) {
  a = a || {};
  if (name === 'shaah_history') {
    const to = dateArg(ctx, a.to), n = Math.max(1, Math.min(92, Math.round(Number(a.days) || 7))), from = shiftDay(to, -(n - 1));
    const r = await ctx.sb.from('day_logs').select('date,data').eq('user_id', ctx.uid).gte('date', from).lte('date', to).order('date', { ascending: false });
    if (r.error) throw new Error('Could not read the history');
    const days = (r.data || []).filter((x) => DATE_RE.test(x.date)).map((x) => {
      const d = x.data || {}, s = summary(ctx.cfg, x.date, ctx.today, d._checks, d._social);
      const money = incomeOf(ctx.cfg, x.date, d._checks, d._workCash);
      const plan = dayPlan(ctx.cfg, x.date, ctx.today);
      return { date: x.date, score: s.score, max: s.max, grade: s.grade, income_ils: money.total || undefined, done: plan.all.filter((i) => doneFrac((d._checks || {})[i.id])).map((i) => i.label) };
    });
    return { from, to, days_logged: days.length, days };
  }
  const key = dateArg(ctx, a.date), day = await readDay(ctx, key), plan = dayPlan(ctx.cfg, key, ctx.today), isToday = key === ctx.today;
  if (name === 'shaah_get_day') return describe(ctx, key, day);

  const changes: string[] = [];
  if (name === 'shaah_set_habits') {
    const list = Array.isArray(a.habits) ? a.habits : [];
    if (!list.length) throw new Error('Send at least one habit.');
    for (const h of list) {
      const item = findHabit(plan.all, String(h?.habit ?? ''));
      if (!item) throw new Error(`No habit "${h?.habit}" on ${key}. Habits: ${plan.all.map((i) => i.label).join(', ')}.`);
      const st = parseState(h?.state ?? 'full', item);
      if (st === null) throw new Error(`"${item.label}" can only be full or none.`);
      if (st === false) delete day.checks[item.id]; else day.checks[item.id] = st;
      if (item.id === 'work' && st === false) day.workCash = 0;
      day.daylog = syncDayLog(day.daylog, item, st, isToday);
      changes.push(`${item.label}: ${stateName(st)}`);
    }
  } else if (name === 'shaah_log_income') {
    const amount = Math.round(Number(a.amount));
    if (!Number.isSafeInteger(amount) || amount < 0 || amount > 100000) throw new Error('Use a whole amount from 0 to 100000.');
    const work = plan.all.find((i) => i.id === 'work');
    const before = incomeOf(ctx.cfg, key, day.checks, day.workCash).total;
    const total = a.mode === 'add' ? before + amount : amount;
    if (total > 100000) throw new Error('That total is too large.');
    if (work && plan.coreWork) {
      const r = incomeToState(ctx.cfg, key, total);
      if (r.work === false) delete day.checks.work; else day.checks.work = r.work;
      day.workCash = r.extra > 0 ? r.extra : 0;
      day.daylog = syncDayLog(day.daylog, work, r.work, isToday);
      changes.push(`Income ₪${total} (milestones ₪${r.milestone} + Work extra ₪${r.extra})`);
    } else {
      day.workCash = total;
      changes.push(`Income ₪${total} saved as Work extra (Work milestones are not in effect on this day)`);
    }
  } else if (name === 'shaah_log_sleep') {
    const item = plan.all.find((i) => i.id === 'sleep');
    if (!item) throw new Error('This account has no "Wake Up and Sleep Early" habit on that day.');
    const isSleep = (e: Json) => e && e.type === 'habit' && e.sourceId === 'sleep';
    const role = (e: Json) => e.meta?.sleepRole || e.sleepRole;
    if (a.clear) {
      day.daylog = day.daylog.filter((e) => !isSleep(e)); delete day.checks.sleep; changes.push('Wake and sleep cleared');
    } else {
      if (!a.wake && !a.sleep) throw new Error('Send wake, sleep or both, as HH:MM.');
      for (const r of ['wake', 'sleep'] as const) {
        if (!a[r]) continue;
        let at = localToISO(key, a[r], ctx.tz);
        if (!at) throw new Error(`"${a[r]}" is not a time. Use HH:MM.`);
        if (r === 'sleep' && Number(String(a[r]).split(/[:.h]/)[0]) < 5) at = localToISO(shiftDay(key, 1), a[r], ctx.tz)!;
        day.daylog = day.daylog.filter((e) => !(isSleep(e) && role(e) === r));
        day.daylog.push({ id: evtId(), title: item.label, start: at, end: null, type: 'habit', sourceId: 'sleep', meta: { sleepWake: true, sleepRole: r, light: r === 'wake', completed: r === 'sleep' } });
        changes.push(`${r === 'wake' ? 'Woke up' : 'Slept'} at ${a[r]}`);
      }
      const t = sleepTimes(day.daylog, ctx.tz);
      day.checks.sleep = t.wake && t.sleep ? true : 0.5;
    }
  } else if (name === 'shaah_set_social') {
    const combo = plan.all.find((i) => i.combo);
    if (!combo) throw new Error('This account has no Social Combo habit on that day.');
    if (a.mode === 'clear') {
      delete day.checks[combo.id]; for (const k of Object.keys(day.social)) day.social[k] = false;
      day.daylog = syncDayLog(day.daylog, combo, false, isToday); changes.push('Social cleared');
    } else {
      const parts = (Array.isArray(a.parts) ? a.parts : []).map((p: string) => {
        const s = findSub(plan.subs, String(p));
        if (!s) throw new Error(`No Social part "${p}". Parts: ${plan.subs.map((x: Json) => x.label).join(', ')}.`);
        return s;
      });
      if (a.mode === 'set') for (const x of plan.subs) day.social[x.id] = false;
      for (const s of parts) day.social[s.id] = true;
      day.checks[combo.id] = true;
      day.daylog = syncDayLog(day.daylog, combo, true, isToday);
      changes.push(`Social: ${parts.length ? parts.map((s: Json) => s.label).join(', ') : 'marked'}`);
    }
  } else if (name === 'shaah_set_note') {
    const text = String(a.text ?? '').trim().slice(0, 2000);
    day.note = (a.mode === 'replace' ? text : [day.note, text].filter(Boolean).join('\n')).slice(0, 5000);
    changes.push('Note saved');
  } else {
    throw new Error(`Unknown tool ${name}`);
  }
  await writeDay(ctx, key, day);
  return { saved: changes, day: describe(ctx, key, await readDay(ctx, key)) };
}

// ── JSON-RPC ──────────────────────────────────────────────────
const ok = (id: Json, result: Json) => ({ jsonrpc: '2.0', id, result });
const fail = (id: Json, code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
async function handle(uid: string, msg: Json) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return fail(msg?.id, -32600, 'Invalid request');
  const { id, method, params } = msg;
  if (id === undefined) return null; // notifications (initialized, cancelled…) need no answer
  if (method === 'initialize') {
    const v = VERSIONS.includes(params?.protocolVersion) ? params.protocolVersion : VERSIONS[0];
    return ok(id, {
      protocolVersion: v, capabilities: { tools: { listChanged: false } }, serverInfo: SERVER,
      instructions: 'SHAAH is a habit tracker. Read the day with shaah_get_day to learn this account\'s habit names, then log what the person says they did: habits with shaah_set_habits, money earned (₪) with shaah_log_income, wake/sleep times with shaah_log_sleep, people seen with shaah_set_social. Dates default to today. After writing, tell the person the new score and grade in one line.',
    });
  }
  if (method === 'ping') return ok(id, {});
  if (method === 'tools/list') return ok(id, { tools: TOOLS });
  if (method === 'tools/call') {
    try {
      const ctx = await context(uid);
      const out = await callTool(ctx, String(params?.name), params?.arguments);
      return ok(id, { content: [{ type: 'text', text: JSON.stringify(out) }], structuredContent: out });
    } catch (e) {
      return ok(id, { content: [{ type: 'text', text: e instanceof Error ? e.message : 'Error' }], isError: true });
    }
  }
  if (method === 'resources/list') return ok(id, { resources: [] });
  if (method === 'prompts/list') return ok(id, { prompts: [] });
  return fail(id, -32601, 'Method not found');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const path = subPath(req.url);
  if (path === METADATA_PATH && req.method === 'GET') return Response.json(resourceMetadata(BASE), { headers: { ...CORS, 'Cache-Control': 'public, max-age=300' } });
  let uid: string | null = null;
  try { uid = await ownerOf(req); } catch { return Response.json(fail(null, -32000, 'Try again in a moment'), { status: 503, headers: CORS }); }
  if (!uid && path) return Response.json(fail(null, -32001, 'Unknown connector link'), { status: 401, headers: CORS });
  // Shared address: the 401 tells the AI where to send the person to sign in.
  if (!uid) return Response.json(fail(null, -32001, 'Sign in to SHAAH'), { status: 401, headers: { ...CORS, 'WWW-Authenticate': challenge(BASE, req.headers.has('authorization')) } });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { ...CORS, Allow: 'POST' } });
  let body: Json;
  try { body = await req.json(); } catch { return Response.json(fail(null, -32700, 'Parse error'), { status: 400, headers: CORS }); }
  const out = Array.isArray(body) ? (await Promise.all(body.map((m) => handle(uid!, m)))).filter(Boolean) : await handle(uid, body);
  if (out === null || (Array.isArray(out) && !out.length)) return new Response(null, { status: 202, headers: CORS });
  return Response.json(out, { headers: CORS });
});
