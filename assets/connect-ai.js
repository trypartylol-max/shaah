// Consent page of "Connect my AI" (connect-ai.html). Supabase Auth sends the person here with
// ?authorization_id=… when an AI asks to connect. It uses the same session as the app; signing in
// happens in the app (./), which brings the person back (connectAiResume in source/app.js).
// The AI's name comes from the AI itself: show it as text and always show where the access goes.
'use strict';
(()=>{
const SUPABASE_URL='https://llpyxktcfubhmthqujpa.supabase.co';
const SUPABASE_KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxscHl4a3RjZnViaG10aHF1anBhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk4MTQyMzEsImV4cCI6MjA5NTM5MDIzMX0.4dutcaJzjhuR9IQRlpBetGgLalaSZCiEDdl3oSI_f2A';
const PENDING_KEY='shaah_connect_ai';
const KNOWN_HOSTS=['claude.ai','claude.com','chatgpt.com'];
const TEXT={
 en:{signTitle:'Connect your AI to SHAAH',signBody:'First sign in to SHAAH. Then you can decide whether to allow the connection.',sign:'Sign in to SHAAH',
  title:n=>`Allow ${n} to use your SHAAH?`,can:'It will be able to:',c1:'Read your days: habits, scores, income, sleep times, Social and notes.',c2:'Log and change those days.',cannot:'It cannot change your plan, see your password or delete your account.',
  account:'Your SHAAH account',goes:'Access goes to',unknown:'We don’t recognize this address. Allow it only if you started this connection yourself.',local:'This is a program on this device. Allow it only if you just started this connection yourself.',
  allow:'Allow',deny:'Don’t allow',other:'Wrong account? Sign out in SHAAH and start again.',stop:'You can disconnect it any time in SHAAH: Settings → Connect my AI.',
  working:'One moment…',back:'Done. Returning to your AI…',expired:'This request has expired or was already used. Go back to your AI and tap Connect again.',failed:'It didn’t work. Check your connection and try again.',retry:'Try again',open:'Open SHAAH',framed:'Open this page in its own tab to continue.',anAI:'this AI'},
 es:{signTitle:'Conecta tu IA con SHAAH',signBody:'Primero entra en SHAAH. Después decides si permites la conexión.',sign:'Entrar en SHAAH',
  title:n=>`¿Permitir que ${n} use tu SHAAH?`,can:'Podrá:',c1:'Leer tus días: hábitos, puntuación, ingresos, horas de sueño, Social y notas.',c2:'Anotar y cambiar esos días.',cannot:'No puede cambiar tu plan, ver tu contraseña ni borrar tu cuenta.',
  account:'Tu cuenta de SHAAH',goes:'El acceso va a',unknown:'No reconocemos esta dirección. Permítelo solo si empezaste tú esta conexión.',local:'Es un programa de este dispositivo. Permítelo solo si acabas de empezar tú esta conexión.',
  allow:'Permitir',deny:'No permitir',other:'¿No es tu cuenta? Cierra sesión en SHAAH y empieza de nuevo.',stop:'Puedes desconectarla cuando quieras en SHAAH: Ajustes → Conectar mi IA.',
  working:'Un momento…',back:'Listo. Volviendo a tu IA…',expired:'Esta solicitud caducó o ya se usó. Vuelve a tu IA y toca Conectar otra vez.',failed:'No se pudo. Revisa tu conexión y vuelve a intentarlo.',retry:'Reintentar',open:'Abrir SHAAH',framed:'Abre esta página en su propia pestaña para continuar.',anAI:'esta IA'},
};
let saved=null;try{saved=localStorage.getItem('shaah_interface_language');}catch(e){}
const lang=saved==='es'||(!saved&&/^es\b/i.test(navigator.language||''))?'es':'en',T=TEXT[lang],view=document.getElementById('view');
document.documentElement.lang=lang;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
const show=(...nodes)=>view.replaceChildren(...nodes);
const button=(text,cls,fn)=>{const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;};
const appLink=(text,cls)=>{const a=el('a',text,'button '+(cls||''));a.href='./';return a;};
const say=text=>show(el('p',text),appLink(T.open));
// The code may only travel to https, or to a program on this same device (e.g. Claude Code).
function target(value){
  try{const u=new URL(value),local=['localhost','127.0.0.1','[::1]'].includes(u.hostname);
    return !u.username&&!u.password&&(u.protocol==='https:'||(u.protocol==='http:'&&local))?{href:u.href,host:u.host,local,known:u.protocol==='https:'&&KNOWN_HOSTS.includes(u.host)}:null;
  }catch(e){return null;}
}
function leave(url){const to=target(url);if(!to)return say(T.failed);show(el('p',T.back));location.replace(to.href);}
const gone=error=>error&&error.status>=400&&error.status<500&&error.status!==401&&error.status!==429;
if(window.top!==window.self){show(el('p',T.framed));return;}
const id=new URLSearchParams(location.search).get('authorization_id')||'';
if(!/^[\w-]{8,128}$/.test(id)){say(T.expired);return;}
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,flowType:'pkce',storage:window.localStorage,storageKey:'sb-'+new URL(SUPABASE_URL).hostname.split('.')[0]+'-auth-token'}});
const failed=error=>gone(error)?say(T.expired):show(el('p',T.failed),button(T.retry,'primary',start));
function askSignIn(){
  const go=appLink(T.sign,'primary');
  go.addEventListener('click',()=>{try{sessionStorage.setItem(PENDING_KEY,JSON.stringify({id,at:Date.now()}));}catch(e){}});
  show(el('h1',T.signTitle),el('p',T.signBody),go);
}
async function decide(kind){
  for(const b of view.querySelectorAll('button'))b.disabled=true;
  try{
    const {data,error}=await sb.auth.oauth[kind==='allow'?'approveAuthorization':'denyAuthorization'](id,{skipBrowserRedirect:true});
    if(error)failed(error);else leave(data.redirect_url);
  }catch(e){failed(e);}
}
function askConsent(d){
  const to=target(d.redirect_uri);if(!to)return say(T.failed);
  const name=String(d.client?.name||'').replace(/[\p{C}\s]+/gu,' ').trim().slice(0,60)||T.anAI;
  const facts=el('div','','facts'),list=el('ul');
  facts.append(el('span',T.account),el('b',d.user?.email||''),el('span',T.goes),el('b',to.host));
  list.append(el('li',T.c1),el('li',T.c2));
  show(el('h1',T.title(name)),facts,...(to.known?[]:[el('p',to.local?T.local:T.unknown,'warn')]),el('p',T.can),list,el('p',T.cannot),
    button(T.allow,'primary',()=>decide('allow')),button(T.deny,'',()=>decide('deny')),el('p',T.stop,'muted'),el('p',T.other,'muted'));
}
async function start(){
  show(el('p',T.working));
  try{
    const {data:{session}}=await sb.auth.getSession();
    if(!session)return askSignIn();
    const {data,error}=await sb.auth.oauth.getAuthorizationDetails(id);
    if(error)return error.status===401?askSignIn():failed(error);
    if(data.authorization_id)askConsent(data);else leave(data.redirect_url); // already allowed before
  }catch(e){failed(e);}
}
start();
})();
