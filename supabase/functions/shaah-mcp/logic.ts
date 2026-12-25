// SHAAH MCP: pure logic (no Deno or network). Mirrors the scoring rules of source/app.js
// (cfgForDate, levelsFor, calcScore, workMilestoneRules, sleep/wake events) so that a day
// written from an AI scores exactly like a day written from the app.
// deno-lint-ignore-file no-explicit-any
export type Json = any;
export type State = true | false | number;

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DEFAULT_MILESTONES = [{ amount: 400, points: 10 }, { amount: 650, points: 10 }, { amount: 800, points: 5 }];
const LV_NAME: Record<number, string> = { 1: 'core', 2: 'habits', 3: 'bonus' };

export function safePts(v: Json): number { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(999, n)) : 0; }
export function doneFrac(v: Json): number { return v === true ? 1 : (typeof v === 'number' && v > 0 && v < 1 ? v : 0); }
const modeKey = (m: Json) => m === 'vacation' ? 'vacation' : 'work';
function modePts(x: Json, mode: string): number {
  if (!x) return 0;
  const v = modeKey(mode) === 'vacation' ? x.pVacation : x.pWork;
  return v != null ? safePts(v) : safePts(x.p);
}
function comboIdIn(h: Json): string | null { for (const id of Object.keys(h || {})) if (h[id] && h[id].combo) return id; return null; }
const SUBS_BASE = [
  { id: 'flirt', label: 'Partner', icon: '💘' }, { id: 'strangers', label: 'Strangers', icon: '👋' },
  { id: 'friends', label: 'Friends', icon: '👫' }, { id: 'family', label: 'Family', icon: '🏠' },
];
function subsFor(h: Json, list: Json, mode: string) {
  const base = Array.isArray(list) && list.length ? list : SUBS_BASE;
  const cid = comboIdIn(h);
  const cp = cid && h[cid] ? modePts(h[cid], mode) : 18;
  const n = base.length || 1;
  return base.map((x: Json) => {
    const y = { ...x };
    if (y.pWork == null) y.pWork = y.p != null ? safePts(y.p) : Math.round(cp / n);
    if (y.pVacation == null) y.pVacation = y.p != null ? safePts(y.p) : Math.round(cp / n);
    y.p = modePts(y, mode);
    return y;
  }).filter((x: Json) => x.on !== false);
}
export function milestoneRules(cfg: Json, key: string) {
  let rules = DEFAULT_MILESTONES;
  for (const era of (cfg.workMilestones || []).slice().sort((a: Json, b: Json) => String(a.from).localeCompare(String(b.from)))) {
    if (era.from <= key && Array.isArray(era.steps) && era.steps.every((p: Json) => Number.isSafeInteger(p.amount) && p.amount > 0 && Number.isInteger(p.points) && p.points > 0)) rules = era.steps;
  }
  return rules as { amount: number; points: number }[];
}
function coreLayoutFor(cfg: Json, key: string) { return !!cfg.shaahSocialCoreMigration && key >= cfg.shaahSocialCoreMigration.effectiveFrom; }
function travelMode(cfg: Json) { return cfg.travel && cfg.travel.mode === 'vacation' ? 'vacation' : 'work'; }

export type Item = { id: string; label: string; level: number; pts: number; routine: boolean; combo: boolean; half: boolean };
function levelsFor(cfg: Json, h: Json, order: string[], n: number, subs: Json[], mode: string, key: string): Item[] {
  return order.filter((id) => h[id] && h[id].lv === n && h[id].on !== false && !(modeKey(mode) === 'vacation' && id === 'work'))
    .map((id) => ({
      id, label: String(h[id].l || id).trim(), level: n,
      pts: (id === 'work' && coreLayoutFor(cfg, key) && modeKey(mode) === 'work') ? milestoneRules(cfg, key).reduce((s, p) => s + p.points, 0)
        : (h[id].combo && subs) ? subs.reduce((a: number, x: Json) => a + x.p, 0) : modePts(h[id], mode),
      routine: !!h[id].routine, combo: !!h[id].combo, half: !!h[id].routine || id === 'work' || id === 'sleep',
    }));
}

// Plan (habits, points, social parts) in force on `key`, exactly as cfgForDate does it.
export function dayPlan(cfg: Json, key: string, today: string) {
  const lg = Array.isArray(cfg.log) ? cfg.log : [];
  const live = key === today;
  let H: Json, O: string[], S0: Json, m: string;
  if (!lg.length) {
    m = live ? travelMode(cfg) : 'work';
    H = JSON.parse(JSON.stringify(cfg.h || {})); O = cfg.order || Object.keys(H); S0 = cfg.subs;
    if (m === 'vacation' && H.work) H.work.on = false;
  } else {
    let e = lg[0];
    for (const x of lg) { if (x.from <= key) e = x; else break; }
    m = live ? travelMode(cfg) : modeKey(e.mode || (e.h && e.h.work && e.h.work.on === false ? 'vacation' : 'work'));
    H = JSON.parse(JSON.stringify(e.h || {})); O = (e.order || Object.keys(H)).slice(); S0 = e.subs;
    if (live && H.work) H.work.on = (m === 'work');
  }
  const subs = subsFor(H, S0, m);
  const L1 = levelsFor(cfg, H, O, 1, subs, m, key), L2 = levelsFor(cfg, H, O, 2, subs, m, key), L3 = levelsFor(cfg, H, O, 3, subs, m, key);
  return { L1, L2, L3, all: [...L1, ...L2, ...L3], subs, mode: m, coreWork: coreLayoutFor(cfg, key) && m === 'work' };
}

export function grade(score: number, max: number): string {
  if (!(max > 0)) return '—';
  const p = (score / max) * 100;
  return p >= 95 ? 'S+' : p >= 85 ? 'S' : p >= 72 ? 'A' : p >= 45 ? 'B' : p >= 30 ? 'C' : p >= 15 ? 'D' : 'F';
}

// The summary fields the app stores next to the source fields (`_checks`, `_social`).
export function summary(cfg: Json, key: string, today: string, checks: Json, social: Json) {
  const C = dayPlan(cfg, key, today), ch = checks || {}, soc = social || {};
  const tickedPts = C.subs.reduce((a: number, x: Json) => a + (soc[x.id] ? x.p : 0), 0);
  const activeSubs = C.subs.filter((x: Json) => soc[x.id]).length;
  const l1 = C.L1.reduce((a, i) => a + Math.round(safePts(i.pts) * doneFrac(ch[i.id])), 0);
  const l2 = C.L2.reduce((a, i) => a + Math.round(safePts(i.pts) * doneFrac(ch[i.id])), 0);
  const l3 = C.L3.reduce((a, i) => a + (i.combo ? (ch[i.id] ? (activeSubs > 0 ? tickedPts : i.pts) : 0) : Math.round(i.pts * doneFrac(ch[i.id]))), 0);
  const max = [...C.L1, ...C.L2, ...C.L3].reduce((a, i) => a + i.pts, 0), score = l1 + l2 + l3;
  return { score, grade: grade(score, max), l1, l2, l3, done: Object.values(ch).filter(Boolean).length, max, pct: max > 0 ? Math.round((score / max) * 100) : 0 };
}

// ── Habit names → ids ────────────────────────────────────────
const norm = (s: string) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export function findHabit(items: Item[], name: string): Item | null {
  const q = norm(name);
  if (!q) return null;
  return items.find((i) => i.id === name) || items.find((i) => norm(i.id) === q) || items.find((i) => norm(i.label) === q)
    || items.find((i) => norm(i.label).includes(q) || q.includes(norm(i.label)))
    // Spanish or English spelling of the same word ("meditacion" / "meditation"): same first 6 letters.
    || (q.length >= 6 ? items.find((i) => norm(i.label).split(' ').some((w) => w.length >= 6 && w.slice(0, 6) === q.slice(0, 6))) : null) || null;
}
// Spanish and Hebrew words for the default Social parts (people say them out loud).
const SUB_ALIASES: Record<string, string> = {
  amigos: 'friends', amigo: 'friends', amiga: 'friends', amigas: 'friends', chaverim: 'friends',
  familia: 'family', mishpacha: 'family', desconocidos: 'strangers', extranos: 'strangers', gente: 'strangers',
  pareja: 'flirt', partner: 'flirt', novia: 'flirt', novio: 'flirt', she: 'flirt', ella: 'flirt', cita: 'flirt',
};
export function findSub(subs: Json[], name: string): Json | null {
  const q = norm(name);
  return subs.find((x) => x.id === name) || subs.find((x) => norm(x.id) === q || norm(x.label) === q)
    || subs.find((x) => norm(x.label).includes(q)) || (SUB_ALIASES[q] ? subs.find((x) => x.id === SUB_ALIASES[q]) : null) || null;
}
export function parseState(v: Json, item: Item): State | null {
  const s = norm(String(v));
  if (v === true || ['full', 'done', 'yes', 'si', 'completo', 'hecho', '1', 'true'].includes(s)) return true;
  if (v === false || ['none', 'no', 'off', 'clear', 'nada', 'quitar', '0', 'false', 'undone'].includes(s)) return false;
  if (['half', 'light', 'medio', 'mitad', 'minimo', '0 5'].includes(s) || v === 0.5) return item.half ? 0.5 : null;
  return null;
}
export function stateName(v: Json) { const f = doneFrac(v); return f === 1 ? 'full' : f > 0 ? (f === 0.5 ? 'half' : 'partial') : 'none'; }

// ── Work: ₪ ↔ milestones ─────────────────────────────────────
export function incomeOf(cfg: Json, key: string, checks: Json, workCash: Json) {
  const rules = milestoneRules(cfg, key), total = rules.reduce((n, p) => n + p.points, 0), frac = doneFrac((checks || {}).work);
  let cum = 0, ms = 0;
  rules.forEach((p) => { cum += p.points; if (frac + 1e-9 >= cum / total) ms = p.amount; });
  const extra = Number.isSafeInteger(workCash) && workCash > 0 ? workCash : 0;
  return { milestones: ms, extra, total: ms + extra };
}
// Amount → highest milestone reached + the rest as "Work extra" (both are what Plata reads).
export function incomeToState(cfg: Json, key: string, amount: number) {
  const rules = milestoneRules(cfg, key), total = rules.reduce((n, p) => n + p.points, 0);
  let cum = 0, reached = -1, cumAt = 0;
  rules.forEach((p, i) => { cum += p.points; if (amount >= p.amount) { reached = i; cumAt = cum; } });
  const work: State = reached < 0 ? false : reached === rules.length - 1 ? true : cumAt / total;
  const ms = reached < 0 ? 0 : rules[reached].amount;
  return { work, milestone: ms, extra: amount - ms, rules };
}

// ── Time helpers ─────────────────────────────────────────────
export function dateIn(tz: string, d = new Date()) { return new Intl.DateTimeFormat('sv-SE', { timeZone: tz }).format(d); }
export function shiftDay(key: string, n: number) { const d = new Date(key + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export function resolveDate(v: Json, tz: string, now = new Date()): string | null {
  const today = dateIn(tz, now), s = norm(String(v ?? ''));
  if (!s || s === 'today' || s === 'hoy') return today;
  if (s === 'yesterday' || s === 'ayer') return shiftDay(today, -1);
  if (s === 'anteayer') return shiftDay(today, -2);
  return DATE_RE.test(String(v)) ? String(v) : null;
}
// "HH:MM" local time in `tz` on `key` → ISO in UTC.
export function localToISO(key: string, hhmm: string, tz: string): string | null {
  const m = /^(\d{1,2})[:.h](\d{2})$/.exec(String(hhmm).trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  const guess = Date.UTC(+key.slice(0, 4), +key.slice(5, 7) - 1, +key.slice(8, 10), +m[1], +m[2]);
  const off = (t: number) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(t)).map((x) => [x.type, x.value]));
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - t;
  };
  let t = guess - off(guess); t = guess - off(t);
  return new Date(t).toISOString();
}
export function isoToLocal(iso: string, tz: string) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso));
}
export function evtId() { return 'evt_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); }
export function nowISO() { const d = new Date(); d.setSeconds(0, 0); return d.toISOString(); }

// Day Log: keep habit events in step with credit, like dayLogSyncCompletion does.
export function syncDayLog(daylog: Json[], item: Item, state: State, isToday: boolean): Json[] {
  const f = doneFrac(state), linked = (e: Json) => e && e.type !== 'manual' && e.sourceId === item.id;
  if (!f) return daylog.filter((e) => !linked(e));
  if (item.id === 'sleep') {
    if (f < 1) return daylog.filter((e) => !(linked(e) && (e.meta?.sleepRole || e.sleepRole) === 'sleep'));
    return daylog;
  }
  const meta = { completed: f === 1, light: f < 1 };
  const existing = daylog.find(linked);
  if (existing) { existing.meta = { ...(existing.meta || {}), ...meta }; return daylog; }
  if (!isToday) return daylog; // never invent a time for a past day
  const now = nowISO();
  daylog.push({ id: evtId(), title: item.label, start: now, end: now, type: item.routine ? 'routine' : 'habit', sourceId: item.id, meta });
  return daylog;
}
export function sleepTimes(daylog: Json[], tz: string) {
  const ev = daylog.filter((e) => e && e.type === 'habit' && e.sourceId === 'sleep');
  const w = ev.find((e) => (e.meta?.sleepRole || e.sleepRole) === 'wake'), s = ev.find((e) => (e.meta?.sleepRole || e.sleepRole) === 'sleep');
  return { wake: w ? isoToLocal(w.start, tz) : null, sleep: s ? isoToLocal(s.start, tz) : null };
}
export { LV_NAME };
