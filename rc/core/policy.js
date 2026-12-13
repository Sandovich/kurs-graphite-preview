/* КУРС • isolated measurement and decision rules, no DOM or I/O */
(function (host) {
'use strict';
const text={chartHold:'Расчёт скрыт · проверьте карту',absent:'Нет данных',stale:'Данные устарели',conflict:'Противоречие данных',invalid:'Ошибка измерения',datum:'Неизвестен ноль отсчёта',draft:'Подтвердите осадку',ok:'Эхолот',unverified:'Не подтверждено',time:'Нет времени измерения'};
const labels={belowSurface:'от поверхности',belowKeel:'от киля',belowTransducer:'от датчика'};
function groupMarks(rows){
 const groups=new Map();
 for(const q of rows){
   if(!q.slice(0,3).every(Number.isFinite))continue;
   const key=q[0]+','+q[1], prev=groups.get(key);
   if(!prev)groups.set(key,Object.assign(q.slice(),{values:[q[2]]}));
   else if(!prev.values.includes(q[2])){prev.values.push(q[2]);prev.conflict=true;prev.values.sort((a,b)=>a-b)}
 }
 return [...groups.values()];
}
function chart(rows,pos,dist,range=250){
 if(!pos)return {state:'absent',meters:null};
 const local=[];
 for(const point of rows){
   const d=dist(pos,point);
   if(Number.isFinite(d)&&d>=0&&d<=range)local.push({point,d});
 }
 if(!local.length)return {state:'absent',meters:null};
 local.sort((a,b)=>a.d-b.d||a.point[0]-b.point[0]||a.point[1]-b.point[1]||a.point[2]-b.point[2]);
 const blocked=(a,why,values)=>({state:'conflict',reason:why,meters:null,distance:Math.round(a.d),values:[...values].sort((a,b)=>a-b),datum:null,date:null});
 for(const a of local)if(a.point.conflict)return blocked(a,'duplicate',a.point.values);
 // An unresolved gradient warrants review, not a claim that either sounding is false.
 for(let i=0;i<local.length;i++)for(let j=i+1;j<local.length&&local[j].d-local[i].d<=12.00001;j++){
   const a=local[i],b=local[j];
   if(Math.abs(a.point[2]-b.point[2])>=.5&&dist(a.point,b.point)<=12)return blocked(a,'gradient',[a.point[2],b.point[2]]);
 }
 const {point,d}=local[0];
 return {state:'unverified',meters:point[2],distance:Math.round(d),values:point.values||[point[2]],datum:null,date:null};
}
function sonar(raw,boat,mark,now=Date.now()){
 const base={under:null,dk:null,dep:null,raw:null,mark,state:'absent',ref:'',method:'',age:null};
 const readings=[],reserves=[],surface=[],offset=boat.xd,dr=boat.draft;
 const verified=Number.isFinite(dr)&&dr>0&&dr===boat.confirmedDraft;
 let bad=null;
 for(const type of Object.keys(labels)){
  const records=raw['environment.depth.'+type]||{};
  for(const [src,r] of Object.entries(records)){
   if(r.unknownTime){bad='time';continue}
   const age=now-r.t;
   if(age>15000){if(!readings.length)base.state='stale';continue}
   if(!Number.isFinite(age)||age<0||!Number.isFinite(r.v)||r.v<0){bad='invalid';continue}
   readings.push({type,src,v:r.v,age});
   if(type==='belowKeel'){reserves.push(r.v);continue}
   if(type==='belowSurface')surface.push(r.v);
   if(type==='belowTransducer'){
     base.raw=r.v;
     if(verified&&Number.isFinite(offset)&&offset>0&&offset<=dr&&offset===boat.confirmedOffset)surface.push(r.v+offset);
     else bad='datum';
   }
  }
 }

 if(!readings.length||bad)return {...base,state:bad||base.state};
 base.age=Math.max(...readings.map(x=>x.age));
 const different=a=>a.length>1&&Math.max(...a)-Math.min(...a)>0.05;
 for(const type of Object.keys(labels))if(different(readings.filter(r=>r.type===type).map(r=>r.v)))return {...base,state:'conflict'};
 if(different(surface))return {...base,state:'conflict'};
 if(surface.length&&verified)reserves.push(...surface.map(x=>x-dr));
 if(different(reserves)||reserves.length&&surface.length&&!verified)return {...base,state:'conflict'};
 base.dep=surface.length?Math.min(...surface):null;
 base.ref=labels[readings[0].type];
 const measured=readings.filter(x=>x.type==='belowKeel').map(x=>x.v);
 if(!reserves.length)return {...base,state:'draft'};
 base.under=Math.min(...reserves);base.dk=measured.length?Math.min(...measured):null;
 const direct=base.dk!==null&&base.dk===base.under;
 base.origin=direct?'measured':'derived';base.ref=direct?labels.belowKeel:'расчёт';
 base.method=direct?'Эхолот · от киля':'Расчёт · эхолот и осадка';
 return {...base,state:'ok'};
}
function depth(raw,boat,mark,now=Date.now()){
 const d=sonar(raw,boat,mark,now);
 d.sensorState=d.state;
 d.chartConflict=mark?.state==='conflict';
 if(!d.chartConflict||d.state!=='ok')return d;
 // A chart warning cannot invalidate an independent keel sensor.
 if(d.dk!==null)return {...d,under:d.dk,origin:'measured',method:'Эхолот · от киля',ref:labels.belowKeel};
 return {...d,under:null,state:'chartHold',origin:null,method:''};
}
function windRisk(w,wind, gust){
 if(!w||![w.spd,w.gust,w.dir,wind,gust].every(Number.isFinite)||w.spd<0||w.gust<0||wind<=0||gust<=0)return 'missing';
 if(w.spd>=wind||w.gust>=gust)return 'wind';
 if(w.spd+Math.max(2,wind*.10)>=wind||w.gust+Math.max(3,gust*.12)>=gust)return 'margin';
}
host.KursCore=Object.freeze({depth,chart,groupMarks,text,windRisk});
})(globalThis);
