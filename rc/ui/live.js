/* Approved KURS 3.0 components, backed by the running chart and instruments. */
(()=>{
'use strict';
const {ic,dial}=RCgraphics, body=document.body, ok=Number.isFinite, esc=x=>lzE(String(x??'')), fmt=t=>ok(t)&&t>0?new Date(t).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):'—';
const put=(id,v)=>{const e=document.getElementById(id);if(e&&e._rc!==v){e.innerHTML=v;e._rc=v}};
const buttons=['map','route','weather','meters','anchor','lotsia','boat','berth','more'],names=['Карта','Переход','Погода','Приборы','Якорь','Лоция','Яхта','Причалы','Ещё'];
const btn=(to,label,cls='')=>'<button type="button" class="'+cls+'" data-rc="'+to+'">'+label+'</button>';
const row=(k,v,bad=false)=>'<div class="rcRow"><span>'+esc(k)+'</span><b class="'+(bad?'rcCaution':'')+'">'+esc(v)+'</b></div>';
const metrics=items=>'<div class="rcMetrics">'+items.map(([a,b,c])=>'<div><b>'+esc(b)+'</b> <em>'+esc(c)+'</em><small>'+esc(a)+'</small></div>').join('')+'</div>';
const warn=t=>'<div class="rcNotice">'+esc(t)+'</div>';
const deep=v=>'<div class="rcDeep">'+v+'</div>';
const create=(node,id,html='')=>{let e=document.createElement(node);e.id=id;e.innerHTML=html;body.appendChild(e);return e};
const dock=create('nav','rcDock',buttons.map((x,i)=>btn(x,ic(i)+'<span>'+names[i]+'</span>')).join(''));
dock.setAttribute('aria-label','Разделы');
const header=create('div','rcHeader','<strong>КУРС</strong><small>MG</small><time></time>'+btn('theme',ic('moon')));
header.querySelector('button').setAttribute('aria-label','День или ночь');
const home=create('aside','rcHome','<div id="rcPosition"></div><div class="rcActions">'+btn('gps','Включить GPS','primary')+btn('find','Места')+btn('layers','Слои')+'</div>');
const rack=create('aside','rcRack');
for(const n of ['route','anchor','lotsia','boat','berth']){
 const h=$('#p-'+n+' h2');h.insertAdjacentHTML('afterend','<div class="rcLead" id="rc-'+n+'"></div>')
}
$('#rc-anchor').after($('#bgStatus'));
const source=(key)=>{
 const r=SK.raw[key]?.[SK.pref[key]];
 return r&&!r.unknownTime&&ok(r.t)&&Date.now()>=r.t&&Date.now()-r.t<=15000&&ok(r.v)&&r.v>=0?r:null;
};
const fields=['Топливо','Под килем','Порывы','Точность GPS','До точки','Скорость по воде'];
const saved=store.get('rcFields',[0,2,3]);
let chosen=Array.isArray(saved)&&saved.length===3&&new Set(saved).size===3&&saved.every(i=>Number.isInteger(i)&&i>=0&&i<6)?saved:[0,2,3];
$('#rcFields').innerHTML=chosen.map((n,j)=>'<label>Поле '+(j+1)+'<select>'+fields.map((x,i)=>'<option value="'+i+'" '+(n===i?'selected':'')+'>'+x+'</option>').join('')+'</select></label>').join('');
$('#rcFields').onchange=e=>{
 const a=[...$('#rcFields').querySelectorAll('select')],i=a.indexOf(e.target),j=chosen.indexOf(+e.target.value);
 if(j>=0&&j!==i)a[j].value=chosen[i];
 chosen=a.map(s=>+s.value);store.set('rcFields',chosen);paint()
};
function gps(){
 const t=G.fixAt||0, age=Date.now()-t;
 const fix=!!(G.pos&&t&&age>=0&&age<20000&&(G.watch!=null||SK.posT&&Date.now()-SK.posT<10000));
 return {fix,txt:fix?((SK.posT&&Date.now()-SK.posT<10000?'Приборы':'GPS')+' · '+fmt(t)):(G.watch==null?'GPS выключен':t?'Позиция устарела':'Ожидание GPS'),
 speed:fix&&ok(G.sog)?G.sog:null,course:fix&&ok(G.fixCourse)&&G.sog>=1?Math.round(G.fixCourse+360)%360:null,
 acc:fix&&ok(G.acc)?Math.round(G.acc):null}
}
function forecast(){
 const g=W.g,c=map.getCenter(),r=$('#rcHour');
 r.disabled=!g?.times?.length;
 r.style.setProperty('--elapsed',!r.disabled&&g.times.length>1?100*W.idx/(g.times.length-1)+'%':'0%');
 if(r.disabled){put('rcForecast',warn(W.loading?'Загружаем прогноз…':!S.wind?'Ветер на карте выключен. Для загрузки включите слой.':'Прогноз недоступен. Проверьте сеть и обновите данные.'));return}
 r.max=g.times.length-1;r.value=W.idx;
 const idx=W.idx,lo=Math.max(0,Math.min(idx-3,g.times.length-12)),rows=g.times.slice(lo,lo+12).map((t,j)=>sample(c.lat,c.lng,lo+j)),v=rows[idx-lo];
 const missing=!v||!ok(v.gust)||!ok(v.spd),stale=!ok(g.fetched)||Date.now()-g.fetched>10800000||g.fetched>Date.now()+60000;
 const max=Math.max(S.gustMax,1,...rows.flatMap(p=>[p?.spd,p?.gust].filter(ok)))*1.12;
 const x=i=>32+259*i/Math.max(1,rows.length-1),y=w=>126-110*w/max;
 const path=k=>rows.map((v,i)=>ok(v?.[k])?((i&&ok(rows[i-1]?.[k])?'L':'M')+x(i)+' '+y(v[k])):'').join(' ');
 // Align grid labels with the same unit conversion as the forecast readout.
 const scale=uW()[0],top=max*scale,base=10**Math.floor(Math.log10(top/6));
 const step=base*[1,2,2.5,5,10].find(v=>v*base>=top/6);
 const axis=Array.from({length:Math.floor(top/step)+1},(_,i)=>{
  const level=i*step,py=y(level/scale);
  return '<path d="M32 '+py+'H291" stroke="var(--ring)"/><text x="23" y="'+(py+4)+'" text-anchor="end">'+level.toLocaleString('ru-RU')+'</text>'
 }).join('');
 const svg='<svg class="rcPlot" viewBox="0 0 300 152" role="img" aria-label="Ветер, порывы и предел, '+esc(wU())+'">'+
  '<g fill="var(--dim)" font-size="11.5">'+axis+'</g>'+
  '<path d="M32 '+y(S.gustMax)+'H291" stroke="var(--dim)" stroke-dasharray="2 4"/>'+
  '<path d="M'+x(idx-lo)+' 10V128" stroke="var(--dim)"/>'+
  '<path d="'+path('spd')+'" stroke="var(--cyan)" stroke-width="2.5"/>'+
  '<path d="'+path('gust')+'" stroke="var(--gold)" stroke-width="2" stroke-dasharray="6 3"/>'+
  ['spd','gust'].map((k,i)=>ok(v?.[k])?'<circle cx="'+x(idx-lo)+'" cy="'+y(v[k])+'" r="3.5" fill="var(--'+(i?'gold':'cyan')+')" stroke="var(--face)" stroke-width="1.5"/>':'').join('')+
  rows.map((v,i)=>i%3?'':'<text x="'+x(i)+'" y="146" text-anchor="middle" fill="var(--dim)" font-size="12">'+fmt(g.times[lo+i]*1000)+'</text>').join('')+'</svg>';
 const risk=missing?'missing':KursCore.windRisk(v,S.windMax,S.gustMax);
 put('rcForecast','<div class="rcCap">Центр карты · '+esc(MODEL_NAME[g.model]||g.model)+'</div>'+row('Местное время',new Date(g.times[idx]*1000).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))+
 (stale?warn('Прогноз устарел или время загрузки неизвестно'):'')+(risk?warn(risk==='missing'?'Нет полных данных в точке':risk==='margin'?'Недостаточный резерв до лимита':'Достигнут предел лодки'):'')+
 deep(metrics([['Ветер',uWV(v?.spd),wU()],['Порывы',uWV(v?.gust),wU()],['Предел',uWV(S.gustMax),wU()]])+svg+'<small><span style="color:var(--cyan)">━ Ветер</span>　<span style="color:var(--gold)">┄ Порывы</span>　··· Предел</small>')+row('Получено',ok(g.fetched)?new Date(g.fetched).toLocaleString('ru-RU'):'Нет времени'));
}
function paint(){
 if(document.hidden)return;
 const n=openName||'map',g=gps(),tanks=fuelReadings(),t=tanks.length===1&&!tanks[0].stale?tanks[0]:null;
 const fuel=['Топливо',t?f1(t.pct):'—','%'],speed=['Ход GPS',uSV(g.speed),spU()],course=['Курс GPS',g.course==null?'—':g.course+'°',''];
 const layout=n==='map'&&$('#hud').hidden&&$('#navd').hidden&&$('#addBar').hidden&&$('#waterPick').hidden&&body.classList.contains('tbMin');
 home.hidden=!layout;rack.hidden=n!=='meters';
 body.classList.toggle('rcHomeOpen',layout);
 header.querySelector('time').textContent=fmt(Date.now());
 dock.querySelectorAll('button').forEach(b=>b.classList.toggle('selected',b.dataset.rc===n||b.dataset.rc==='more'&&(!buttons.includes(n)||innerWidth<850&&buttons.indexOf(n)>3)));
 if(paint.night!==S.night){paint.night=S.night;refreshPalette()}
 if(layout){
  put('rcPosition','<div class="rcCap">'+esc(g.txt)+' · '+esc(t?.source||'Нет уровня топлива')+'</div>'+deep(metrics([speed,course,fuel])));
  home.querySelector('[data-rc=gps]').textContent=G.watch==null?'Включить GPS':'Выключить GPS';
 }
 if(n==='weather')forecast();
 if(layout&&innerWidth>=850){
   let ext=$('#rcMapDetails');if(!ext){ext=document.createElement('div');ext.id='rcMapDetails';home.append(ext)}
   const dp=skDepth(),point=map.getCenter(),v=sample(point.lat,point.lng);
   put('rcMapDetails','<div class="rcCap">Переход</div>'+row('Точки плана',RT.pts.length)+row('Ведение',NAV.mode?NAV.name||'В пути':'Выключено')+
    btn('route','Открыть переход','primary')+'<div class="rcCap">Источники</div>'+row('Карта',depthMarkText(dp.mark),dp.chartConflict)+row('Под килем',dp.under==null?depthStatus(dp):f1(dp.under)+' м · '+dp.method,dp.under==null)+row('Ветер · центр',v&&ok(v.spd)?fW(v.spd)+' · '+fmt(W.g.times[W.idx]*1000):'Нет прогноза')+row('Якорь',anchorState().text)+btn('meters','Открыть приборы'))
 }
 if(n==='route'){
  const pts=RT.pts,distNm=pts.slice(1).reduce((a,p,i)=>a+dist(pts[i],p)/NM,0);
  put('rc-route',deep(metrics([['Точек',pts.length,''],['По плану',pts.length>1?uDV(distNm):'—',dU('мили')],['Ведение',NAV.mode==='route'?String(NAV.idx+1):'—','']]))+(pts.length>1?'<div class="rcCap">План · '+esc(S.boat.name||'Моя яхта')+'</div>':''))
 }
 if(n==='meters'){
  const d=skDepth(),w=source('environment.wind.speedTrue'),log=source('navigation.speedThroughWater'),gust=source('environment.wind.gust');
  const wind=w?w.v*MS2KN*uW()[0]:null,spd=g.speed==null?null:g.speed*uS()[0];
  const gauges=deep(dial('compass',g.course,'Курс GPS','°',360))+'<div class="rcPair">'+deep(dial('speed',spd,'Ход GPS',spU(),Math.max(12,Math.ceil(spd/4)*4)))+deep(dial('wind',wind,'Ист. ветер',wU(),Math.max(32,Math.ceil(wind/8)*8)))+'</div>';
  put('rcGauges',gauges+'<div class="rcCap">'+esc(g.txt)+' · '+esc(w?'Ветер '+fmt(w.t):'Нет свежего ветра')+'</div>'+
   (d.chartConflict?warn('Карта · '+depthMarkText(d.mark)):'')+row('Эхолот',d.dk!=null?f1(d.dk)+' м от киля':d.dep!=null?f1(d.dep)+' м от поверхности':KursCore.text[d.sensorState],d.sensorState!=='ok')+
   row('Карта',depthMarkText(d.mark),d.chartConflict)+row('Под килем',(d.under!=null?f1(d.under)+' м · ':'')+depthStatus(d),d.under==null||d.under<.5)+row('Возраст замера',d.age==null?'—':Math.floor(d.age/1000)+' с'));
  const target=NAV.pts?.[NAV.idx],list=[fuel,[fields[1],f1(d.under),'м'],[fields[2],gust?uWV(gust.v*MS2KN):'—',wU()],[fields[3],g.acc??'—','м'],[fields[4],target&&g.fix?uDV(dist(G.pos,target)/NM):'—',dU('мили')],[fields[5],log?uSV(log.v*MS2KN):'—',spU()]];
  put('rcRack',deep(metrics(chosen.map(i=>list[i]))))
 }
 if(n==='anchor')put('rc-anchor',deep(metrics([['Радиус',A.r,'м'],['До точки',g.fix&&A.pos?f0(dist(A.pos,G.pos)):'—','м'],['Точность',g.acc??'—','м']])));
 if(n==='boat')put('rc-boat',deep('<div class="rcCap">'+esc(S.boat.name||'Профиль лодки')+'</div>'+row('Остаток',fuelText()||'Не указан')+row('Осадка',f1(S.boat.draft)+' м · '+(S.boat.confirmedDraft===S.boat.draft?'подтверждена':'уточнить'))));
 if(n==='lotsia')put('rc-lotsia',deep('<div class="rcCap">Лоция · район карты</div>'+row('Центр',fmtC(map.getCenter().lat,1)+' '+fmtC(map.getCenter().lng,0))+btn('layers','Фарватеры и слои')));
 if(n==='berth')put('rc-berth',(BERTH.api?'':warn('Онлайн-бронирование недоступно. Заявки остаются на устройстве.'))+btn('find','Открыть справочник мест'));
}
function go(k){
 if(k==='theme')$('#mNight').click();
 else if(k==='gps')$('#btnGps').click();
 else if(k==='map'){closePanel(true);if(!body.classList.contains('topMin'))$('#top .brand').click()}
 else if(k==='berth'){switchPanel(k);if(openName===k)berthRender()}
 else {switchPanel(k);if(k==='weather'&&S.wind&&!W.g)loadGrid(false)}
 paint()
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-rc]');if(b)go(b.dataset.rc)});
$('#rcHour').oninput=e=>{$('#time').value=e.target.value;$('#time').dispatchEvent(new Event('input',{bubbles:true}));paint()};
$('#rcModels').onclick=()=>go('layers');
$('#rcRefresh').onclick=()=>{if(!S.wind)$('#chkWind').click();else loadGrid(true);paint()};
$('#rcAll').onclick=()=>dashOpen();
function refreshPalette(){RCgraphics.refreshChart();dpDraw();cuRepaint()}
matchMedia('(prefers-color-scheme:light)').addEventListener('change',refreshPalette);
body.classList.add('rc');layoutTop();
new MutationObserver(()=>paint()).observe($('#hud'),{attributes:true,attributeFilter:['hidden']});
const panels=new MutationObserver(()=>paint());document.querySelectorAll('.panel').forEach(p=>panels.observe(p,{attributes:true,attributeFilter:['hidden']}));
const resize=new ResizeObserver(()=>map.invalidateSize({pan:false,animate:false}));
resize.observe($('#map'));
map.on('moveend',paint);
setInterval(paint,1000);paint();
})();
