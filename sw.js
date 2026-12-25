'use strict';
const RELEASE="c9415b3d169465922680";
const INTEGRITY={"./assets/analytics.js?v=61e1a0c89a633cda": "sha384-BUl3+wDRZPEABSbhoG1s+sLRIwZmOMF+SytksslwuEdS806cfJMZAyzTnRVzrNXu", "./assets/app.5936658ba97eb6b1.js": "sha384-veQDxmPYgNpJFUG6I/0Ds9Hzptz0dHp4BFsMhRcupxIafkLw6mCrN2dEuf4N+l8e", "./assets/app.ef0a742c70aa6ad3.css": "sha384-edUbENXh1GmcDdX/yUF6FDepMijs97kBnVHagG+wT4yYVkrjk7smohNk2mWfLRCW", "./assets/aurora-skin.js?v=85b841c8e7ba2ff9": "sha384-0yctcfMdDP52+/l+6YGb/s4d8YLXrtx6XR/QbwNhXw6yTTFymfe5WbPDsc7n7C2C", "./assets/bebas-neue-400.bf7132a31e7ad38f.woff2": "sha384-e2phQb2a6uZGU8muHecyPMu0Fb8T/Vs8I/HAXKuHaz5omVH7mDupW+EOk33zFW4d", "./assets/demo-mode.js?v=777337610f8b3d00": "sha384-NLqFkM5yK5IgFe5oJOJ4iM9ynaOxUcQnXFDh1N9fuyTiDAkjkYN0qCBdVh0b0VzH", "./assets/display-adaptation.js?v=08a044f2e2aff8bd": "sha384-HupmDwRQTiPSGDuetUZ5/qucqkx6vYUiZ0LwcSppKkcixJxe5sWfcEe0GYT/6PGB", "./assets/dm-mono-400.6d1177cfe7e683de.woff2": "sha384-i8juG31YWQ4zsD35dpL2grpgsiLMYxN5uZS36HsXt//GfnUMKc5WnBzDxq3TZaH3", "./assets/dm-mono-500.444e10abbed84d93.woff2": "sha384-714LhmC+vkXJOaGcqJBODg5uJo44YiVk1dgY5uO2rgSp+QjMMZipphNRrRygIeFg", "./assets/dm-sans-400.2ea1bf6e4127eebf.woff2": "sha384-np9ujh8sykh8wQXvSiUHO7G8ukiQCsKbOJpWC+oyg/bRpVzFLGI5p59xvlxhkmYt", "./assets/dm-sans-500.5db7ec8890b78af7.woff2": "sha384-1uouVuWSd1+Wc9xxW3EDBUljqPefeb3/8TSiJ0aDIRKaM5exdCtlAJImaUOzQlxd", "./assets/dm-sans-700.9b1a44756787bbc9.woff2": "sha384-wkJLk+WZIPzS4sjW4sGgSfSovxWID0432ehFLQeZvsV4VQr0cviZW0Tcu56bBrNa", "./assets/fonts.33f25e9f3651a683.css": "sha384-M5wIlUaWphs4AljzVgdHIGd8zUP2oLfiNjf3/NIFq4LiiqZZC81ylQmOz73onyOA", "./assets/history-back-first-click-20261026.js?v=51376aafaddc17dd": "sha384-WVMQVMYFnCyjFWX8id8J++Twp3iGeYDIex1mAoP5vSXI3iPqMqMYECuBUdQq2wtG", "./assets/offline-register.js?v=568d6a9bad9bee58": "sha384-kGIdfqhBVq+rl+2sJEOxdXbKiW8/MYQwV7r1av2XRKbm1c8JdRQxiSAFWaZDN5nn", "./assets/performance.6744a86054de4e87.js": "sha384-scVpZSSl0U0q+/ax1MA/rv0UmrJBLWgMT6R2AuUhzdfArOBSINI0RtWL9Q3ChMtJ", "./assets/supabase-2.118.0.js": "sha384-TcHRA3zBbn+Lexh5n+Oil4guNPOS3rjNDpGRAN46u/s/mB2IZ50ceC6TYDU2yvgK", "./assets/today-mobile-disclosure-20261027.js?v=729338ca1b170695": "sha384-fbW/kt0oEPMsH4d/t+9G06dvrR7ti+5Ad+sNNN40Uqa/74DzMOUorI9rHtGKBpIR", "./index.html": "sha384-xe5udNxGpzxW80om3b3kZdk0ROxCznzh7dsZiwdQ69sOl8bdB/82Fo+vlvvsz1RO"};
const STATIC_FILES=["./assets/analytics.js?v=61e1a0c89a633cda", "./assets/app.5936658ba97eb6b1.js", "./assets/app.ef0a742c70aa6ad3.css", "./assets/aurora-skin.js?v=85b841c8e7ba2ff9", "./assets/bebas-neue-400.bf7132a31e7ad38f.woff2", "./assets/demo-mode.js?v=777337610f8b3d00", "./assets/display-adaptation.js?v=08a044f2e2aff8bd", "./assets/dm-mono-400.6d1177cfe7e683de.woff2", "./assets/dm-mono-500.444e10abbed84d93.woff2", "./assets/dm-sans-400.2ea1bf6e4127eebf.woff2", "./assets/dm-sans-500.5db7ec8890b78af7.woff2", "./assets/dm-sans-700.9b1a44756787bbc9.woff2", "./assets/fonts.33f25e9f3651a683.css", "./assets/history-back-first-click-20261026.js?v=51376aafaddc17dd", "./assets/offline-register.js?v=568d6a9bad9bee58", "./assets/performance.6744a86054de4e87.js", "./assets/supabase-2.118.0.js", "./assets/today-mobile-disclosure-20261027.js?v=729338ca1b170695", "./index.html"];
const root=new URL('./',self.location.href);
const CACHE_PREFIX='shaah:'+root.pathname+':release:';
const CACHE_NAME=CACHE_PREFIX+RELEASE;
const urls=new Set(STATIC_FILES.map(path=>new URL(path,root).href));
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE_NAME);
    try{
      // Failure is atomic: keep the preceding complete release available.
      await cache.addAll(STATIC_FILES.map(path=>new Request(new URL(path,root),{cache:'reload',integrity:INTEGRITY[path]})));
    }catch(error){await caches.delete(CACHE_NAME);throw error;}
  })());
  // Let existing tabs finish with their current release; no forced reload.
});
// A waiting release activates only when the page asks (offline-register.js):
// right after opening, before any interaction, or when the app goes to the background.
// Without this, an app that is never fully closed (iPhone, desktop pane) stays on an old release.
self.addEventListener('message',event=>{if(event.data==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())if(name.startsWith(CACHE_PREFIX)&&name!==CACHE_NAME)await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==root.origin)return;
  const shell=request.mode==='navigate'&&(url.pathname===root.pathname||url.pathname===root.pathname+'index.html');
  // Never intercept API/auth traffic, control pages, other paths or arbitrary URLs.
  if(!shell&&!urls.has(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    return (await cache.match(shell?new URL('./index.html',root).href:request))||fetch(request);
  })());
});
// Daily reminder (opt-in in Settings). The payload is text only; nothing from the account is cached or read here.
// Same wording as the app's pending-habits notification (pendingNoteShow in source/app.js).
function pendingTitle(n,lang){
  if(lang==='es')return n===1?'Te queda 1 hábito hoy':`Te quedan ${n} hábitos hoy`;
  if(lang==='he')return n===1?'נשאר הרגל אחד להיום':`נשארו ${n} הרגלים להיום`;
  return n===1?'1 habit left today':`${n} habits left today`;
}
self.addEventListener('push',event=>{
  let d={};try{d=event.data?event.data.json():{};}catch(error){d={};}
  // Midnight icon number: the badge on iPhone, and the silent pending notification that marks the icon on Android.
  // Every push must show a notification (iOS revokes subscriptions that don't), so it is the same pending one.
  if(d.kind==='badge'){
    const n=Math.max(0,Math.min(999,Math.floor(Number(d.count))||0));
    event.waitUntil((async()=>{
      try{if(self.navigator&&typeof self.navigator.setAppBadge==='function')await(n?self.navigator.setAppBadge(n):self.navigator.clearAppBadge());}catch(error){}
      for(const old of await self.registration.getNotifications({tag:'shaah-pending'}))old.close();
      await self.registration.showNotification(pendingTitle(n,d.lang),{tag:'shaah-pending',silent:true,icon:new URL('./assets/icon-192.png',root).href,data:{url:root.href}});
    })());
    return;
  }
  const title=typeof d.title==='string'&&d.title?d.title.slice(0,60):'SHAAH';
  const body=typeof d.body==='string'?d.body.slice(0,200):'';
  event.waitUntil(self.registration.showNotification(title,{body,tag:'shaah-daily',icon:new URL('./assets/icon-192.png',root).href,data:{url:root.href}}));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    for(const client of await self.clients.matchAll({type:'window',includeUncontrolled:true})){
      if(client.url.startsWith(root.href)&&'focus' in client)return client.focus();
    }
    return self.clients.openWindow(root.href);
  })());
});
