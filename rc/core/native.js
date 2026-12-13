function watchState(r,a){
 if(!r.running)return {text:'Фоновая защита отключена · '+r.state,alarm:!['Не запущена','Остановлено вручную'].includes(r.state)};
 if(!a.pos||a.r!==r.radius||a.pos[0]!==r.lat||a.pos[1]!==r.lon)
  return {text:'Защита не подтверждена · параметры различаются',mismatch:true,alarm:true};
 const alert=!['Внутри радиуса','Проверяем смещение'].includes(r.state);
 return {text:(alert?'Внимание · ':'Фоновая вахта · ')+r.state+' · '+Math.round(r.radius)+' м',alarm:alert};
}
function wireAnchorLab(){
 const native=window.Capacitor?.Plugins?.AnchorWatch,el=id=>document.getElementById(id);
 const b=el('bgStart'),stop=el('bgEnd'),status=el('bgStatus');
 if(!window.Capacitor?.isNativePlatform?.()||!native){b.hidden=stop.hidden=true;return}
 const banner=document.createElement('button');banner.id='rcWatchAlert';banner.hidden=true;banner.setAttribute('role','alert');
 banner.style.cssText='position:fixed;left:4%;bottom:calc(72px + env(safe-area-inset-bottom));width:92%;background:#711629;color:white;border:2px solid #ffbc92;white-space:normal;height:auto;padding:10px;z-index:99999;font-size:14px';
 document.body.append(banner);
 let dismissed='',seq=0,pending='',failure='';
 banner.onclick=()=>{dismissed=banner.textContent;banner.hidden=true};
 function show(text,alarm=true,active=false){
  if(typeof setNativeWatch==='function')setNativeWatch(text,active,alarm);
  if(!alarm)dismissed='';
  banner.textContent=text+' · Закрыть';status.textContent=text;
  status.style.color=alarm?'#ffba80':'';
  banner.hidden=!alarm||dismissed===banner.textContent;
 }
 async function refresh(manual=false){
  const n=++seq;
  try{
   const r=await Promise.race([native.status(),new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),2500))]);if(n!==seq)return;
   const state=watchState(r,A);stop.hidden=!r.running;b.disabled=r.running;
   
   if(!r.running){pending='';show(state.text+(failure?' · '+failure:''),state.alarm||!!failure);return}
   failure='';
   if(state.mismatch||manual){
    show(state.mismatch?state.text:'Ожидание остановки');
    if(pending===r.session)return;
    pending=r.session;
    try{await native.stop({session:r.session,mismatch:!!state.mismatch})}
    finally{setTimeout(()=>{if(pending===r.session)pending='';refresh()},650)}
   }else show(state.text,state.alarm,!state.alarm)
  }catch{if(n===seq){b.disabled=true;show('Защита не подтверждена · нет ответа службы')}}
 }
 b.onclick=async()=>{
  if(!A.pos)return toast('Укажите положение якоря');
  failure=dismissed='';b.disabled=true;show('Ожидание запуска · защита не подтверждена',false);
  try{await native.start({lat:A.pos[0],lon:A.pos[1],radius:A.r})}
  catch(e){failure=e.message||'Запуск недоступен'}
  setTimeout(()=>refresh(),800)
 };
 stop.onclick=()=>refresh(true);
 for(const id of ['aOff','aSetGps','aSetMap','aR'])el(id).addEventListener(id==='aR'?'change':'click',()=>setTimeout(()=>refresh(),100));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)show('Проверка службы · защита не подтверждена',false);refresh()});refresh();setInterval(()=>refresh(),4000);
}
document.addEventListener("DOMContentLoaded",wireAnchorLab);
