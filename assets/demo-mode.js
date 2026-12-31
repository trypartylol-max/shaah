// SHAAH demo mode. Opened with ?demo (the flag then lives in this tab's sessionStorage,
// because the app removes the query string once a session is active).
// Everything stays in memory: a local stand-in replaces the Supabase client and the
// app's localStorage/sessionStorage, so the demo never reads or writes real accounts,
// tokens or cached data. Reloading the tab starts a fresh demo. Outside demo mode this
// file does nothing.
(function(){
  'use strict';
  const FLAG='shaah_demo_mode';
  let wanted=false;
  try{
    const q=new URLSearchParams(location.search);
    if(q.has('demo'))sessionStorage.setItem(FLAG,'1');
    wanted=sessionStorage.getItem(FLAG)==='1';
  }catch(e){wanted=new URLSearchParams(location.search).has('demo');}
  if(!wanted)return;

  const realSession=window.sessionStorage;
  // Dentro de otra página (la landing la incrusta), «Start for real» abre SHAAH en una pestaña: el login de Google no funciona en un marco.
  const framed=window.top!==window;
  const exitDemo=()=>{if(framed){window.open(location.pathname,'_blank','noopener');return;}try{realSession.removeItem(FLAG);}catch(e){}location.replace(location.pathname);};

  // ── Storage kept in memory only ─────────────────────────────
  class MemoryStorage{
    constructor(){Object.defineProperty(this,'_m',{value:new Map()});}
    get length(){return this._m.size;}
    key(i){return [...this._m.keys()][i]??null;}
    getItem(k){k=String(k);return this._m.has(k)?this._m.get(k):null;}
    setItem(k,v){this._m.set(String(k),String(v));}
    removeItem(k){this._m.delete(String(k));}
    clear(){this._m.clear();}
  }
  const USER_ID='demo-user';
  const local=new MemoryStorage(),session=new MemoryStorage();
  local.setItem('shaah_tour_'+USER_ID,'1');
  local.setItem('shaah_arrival_'+USER_ID+'_session','1');
  try{
    Object.defineProperty(window,'localStorage',{configurable:true,enumerable:true,get:()=>local});
    Object.defineProperty(window,'sessionStorage',{configurable:true,enumerable:true,get:()=>session});
  }catch(e){}
  if(window.localStorage!==local){
    // Never fall back to the real storage: without isolation there is no demo.
    try{realSession.removeItem(FLAG);}catch(e){}
    return;
  }
  document.documentElement.setAttribute('data-demo','');

  // ── Sample data (generated on first read, stable for a given day) ──
  const PEOPLE=[
    {id:'demo01',name:'Maya',sub:'friends',every:7},
    {id:'demo02',name:'Tom',sub:'friends',every:14},
    {id:'demo03',name:'Noa',sub:'flirt',every:3},
    {id:'demo04',name:'Daniel',sub:'friends',every:21},
    {id:'demo05',name:'Lior',sub:'strangers',every:30}
  ];
  // Chance of each habit being done, on a 0-1 scale, at the start of the history;
  // it improves gently towards today so the charts show progress.
  const HABITS={wod:.55,work:.7,production:.45,sleep:.5,meditation:.4,pray:.45,social:.6,nosmoke:.55,pomodoro:.5,nofap:.5};
  const PARTIAL=new Set(['wod','production','sleep','work']);
  const NOTES=['Long run before work, felt great.','Shipped the new onboarding flow.','Slept badly, kept it light.','Dinner with Maya and Tom.','Finished the book.','Busy day, short workout only.'];
  const DAYLOG=[
    [['07:00','07:55','Workout'],['09:00','12:30','Deep work: product sprint'],['13:00','13:45','Lunch'],['18:30','19:00','Reading']],
    [['06:45','07:10','Meditation'],['08:30','11:00','Client project'],['17:00','18:15','Music session'],['20:00','22:00','Friends']],
    [['07:30','08:30','Gym'],['10:00','13:00','Design review'],['15:00','16:30','Focus block'],['21:00','21:30','Journal']]
  ];
  const DAYS=150;
  function rng(seed){let a=0;for(const c of seed)a=Math.imul(a^c.charCodeAt(0),2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
  function dayRow(key,age,habits,subs,isToday){
    const r=rng('shaah-demo:'+key),wd=new Date(key+'T12:00:00Z').getUTCDay();
    const trend=Math.min(.28,(DAYS-age)/DAYS*.28),weekend=wd===5||wd===6;
    const slump=r()<.08; // the occasional off day
    const checks={},social=Object.fromEntries(subs.map(x=>[x,false])),people=[];
    for(const id of habits){
      let p=(HABITS[id]??.5)+trend;
      if(weekend&&(id==='work'||id==='pomodoro'))p-=.35;
      if(weekend&&id==='social')p+=.2;
      if(slump)p-=.4;
      if(r()<p)checks[id]=PARTIAL.has(id)&&r()<.18?0.5:true;
    }
    // Today is a morning in progress: the first habits ticked, the rest still open.
    if(isToday){for(const id of Object.keys(checks))if(!['sleep','meditation','wod','work'].includes(id))delete checks[id];if(habits.includes('sleep'))checks.sleep=true;if(habits.includes('meditation'))checks.meditation=true;}
    if(checks.social){
      for(const x of subs)social[x]=r()<(x==='friends'?.75:x==='flirt'?.45:.2);
      if(!subs.some(x=>social[x]))social[subs.includes('friends')?'friends':subs[0]]=true;
      for(const p of PEOPLE)if(social[p.sub]&&r()<.45)people.push(p.id);
    }
    // El Day Log guarda instantes ISO, no horas sueltas: "07:30" salía vacío.
    const clock=(k,t)=>{const[h,m]=t.split(':').map(Number);return typeof dayLogDateTime==='function'?dayLogDateTime(k,h*60+m).toISOString():k+'T'+t+':00.000Z';};
    const data={_checks:checks,_social:social,_people:people,_note:!isToday&&r()<.12?NOTES[Math.floor(r()*NOTES.length)]:'',_daylog:[]};
    if(age<=12){
      const plan=DAYLOG[Math.floor(r()*DAYLOG.length)];
      data._daylog=plan.filter((_,i)=>!isToday||i<2).map(([start,end,title],i)=>({id:'demo-'+key+'-'+i,title,type:'manual',start:clock(key,start),end:clock(key,end)}));
    }
    return {user_id:USER_ID,date:key,data,settings_revision:0};
  }
  let rows=null;
  function ensureRows(){
    if(rows)return rows;
    /* global DEFAULT_CFG, cfgCopy, todayKey, dayShift */
    // The app's default plan, loaded through the normal account path (its own
    // migrations give it the current Today layout). junkV marks the one migration
    // that would add a second "No Junk Food".
    const today=todayKey();
    const cfg=Object.assign(cfgCopy(DEFAULT_CFG),{people:PEOPLE.map(p=>({...p})),socialTab:true,junkV:1,
      // Round sample amounts, so the demo never reads as anyone's real income.
      workMilestones:[{from:'2000-01-01',steps:[{amount:100,points:10},{amount:200,points:10},{amount:300,points:5}]}],
      tips:{remind:{done:true},routine:{done:true},full:{done:true}}});
    const habits=(cfg.order||[]).filter(id=>cfg.h?.[id]&&cfg.h[id].on!==false);
    const subs=(cfg.subs||[]).map(x=>x.id);
    rows=[{user_id:USER_ID,date:'settings',data:{_cfg:cfg},settings_revision:1}];
    for(let age=DAYS;age>=0;age--)rows.push(dayRow(dayShift(today,-age),age,habits,subs,age===0));
    return rows;
  }

  // ── Local stand-in for the Supabase client ─────────────────
  const copy=v=>v==null?v:JSON.parse(JSON.stringify(v));
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const user={id:USER_ID,email:'demo@example.invalid',app_metadata:{provider:'demo'},user_metadata:{full_name:'Demo'}};
  let authListener=null;
  const client={
    auth:{
      getSession:async()=>({data:{session:{user,access_token:'demo',refresh_token:'demo'}},error:null}),
      getUser:async()=>({data:{user},error:null}),
      onAuthStateChange(cb){authListener=cb;return {data:{subscription:{unsubscribe(){authListener=null;}}}};},
      signOut:async()=>{setTimeout(exitDemo,0);return {error:null};},
      signInWithOAuth:async()=>{exitDemo();return {data:null,error:null};},
      signInWithIdToken:async()=>({data:null,error:{message:'Not available in the demo'}}),
      exchangeCodeForSession:async()=>({data:{session:null},error:null})
    },
    functions:{invoke:async()=>({data:null,error:{message:'Not available in the demo'}})},
    async rpc(name,args){
      if(name!=='shaah_save_settings_v1')return {data:null,error:null};
      const all=ensureRows(),old=all.find(r=>r.date==='settings');
      if((old?.settings_revision??null)!==args.p_expected_revision)return {data:null,error:{code:'PT409',message:'conflict'}};
      const row={user_id:USER_ID,date:'settings',data:copy(args.p_data.data),settings_revision:(old?.settings_revision??0)+1};
      rows=[...all.filter(r=>r!==old),row];
      return {data:{data:copy(row.data),settings_revision:row.settings_revision},error:null};
    },
    from(table){
      let action='select',payload,returning=false,countExact=false,sortKey=null,bounds=null;
      const filters=[];
      const query={
        select(_c,o){if(action!=='select')returning=true;countExact=o?.count==='exact';return query;},
        order(k){sortKey=k;return query;},
        range(a,b){bounds=[a,b];return query;},
        limit(n){bounds=[0,n-1];return query;},
        eq(k,v){filters.push([k,v]);return query;},
        like(k,v){filters.push([k,v,'prefix']);return query;},
        neq(k,v){filters.push([k,v,'neq']);return query;},
        upsert(row){action='upsert';payload=copy(row);return query;},
        insert(row){action='insert';payload=copy(row);return query;},
        update(row){action='update';payload=copy(row);return query;},
        delete(){action='delete';return query;},
        then(resolve,reject){return Promise.resolve().then(()=>{
          if(table!=='day_logs')return {data:action==='select'?[]:null,count:0,error:null};
          let all=ensureRows();
          const matches=r=>filters.every(([k,v,op])=>op==='neq'?r[k]!==v:op==='prefix'?String(r[k]).startsWith(String(v).replace(/%$/,'')):k==='data'?equal(r.data,typeof v==='string'?JSON.parse(v):v):r[k]===v);
          if(action==='select'){
            const found=all.filter(matches);
            if(sortKey)found.sort((a,b)=>String(a[sortKey]).localeCompare(String(b[sortKey])));
            return {data:copy(bounds?found.slice(bounds[0],bounds[1]+1):found),count:countExact?found.length:null,error:null};
          }
          if(action==='insert'&&all.some(r=>r.date===payload.date))return {data:null,error:{code:'23505',message:'duplicate'}};
          let changed=[];
          if(action==='upsert'||action==='insert'){
            const row={settings_revision:0,...payload,user_id:USER_ID};
            all=all.filter(r=>r.date!==row.date);all.push(row);changed=[row];
          }else{
            changed=all.filter(matches).map(r=>action==='update'?{...r,...copy(payload)}:r);
            all=all.flatMap(r=>matches(r)?(action==='delete'?[]:[{...r,...copy(payload)}]):[r]);
          }
          rows=all;
          return {data:returning?copy(changed):null,error:null};
        }).then(resolve,reject);}
      };
      return query;
    },
    channel(){const ch={on(){return ch;},subscribe(fn){if(typeof fn==='function')setTimeout(()=>fn('SUBSCRIBED'),0);return ch;},unsubscribe(){}};return ch;},
    removeChannel(){return Promise.resolve('ok');}
  };
  window.supabase={createClient:()=>client};

  // ── Visible demo banner ────────────────────────────────────
  function banner(){
    if(document.getElementById('shaah-demo-banner'))return;
    const bar=document.createElement('div');
    bar.id='shaah-demo-banner';bar.className='shaah-demo-banner';bar.setAttribute('role','note');
    const label=document.createElement('span');
    label.textContent='Demo · nothing is saved';
    const exit=document.createElement('button');
    exit.type='button';exit.textContent='Start for real';exit.setAttribute('aria-label','Start for real: leave the demo and sign in');
    exit.addEventListener('click',exitDemo);
    bar.append(label,exit);document.body.append(bar);
  }
  if(document.body)banner();else document.addEventListener('DOMContentLoaded',banner);
})();
