(() => {
  const {sections,source,reviewed,parse}=window.KursNoticeCatalog;
  const panel=$('#routeNotices'), status=$('#noticeStatus'), list=$('#noticeList'), refresh=$('#noticeRefresh');
  const feedName='route-notices.json';
  let feed=null, polygons=null, bundled=null, loading=null, checking=false, lastAttempt=0, failure='';
  const trips=store.get('noticeTrips',[]);
  let active=null,lastFix=null;
  function valid(record){
    if(!record || typeof record.title!=='string'||!Array.isArray(record.areas)||typeof record.url!=='string')return false;
    try{return new URL(record.url).origin===new URL(source).origin&&/^\d{4}-\d{2}-\d{2}\/\d+$/.test(record.id)}catch{return false}
  }
  function accept(data){
    if(data?.schema!==1||!Number.isFinite(Date.parse(data.checkedAt))||!Array.isArray(data.records)||!data.records.length||!data.records.every(valid))throw Error('Неполный перечень');
    if(!feed||Date.parse(data.checkedAt)>=Date.parse(feed.checkedAt))feed=data;
  }
  const cache=store.get('portNoticeCache',null);
  if(cache){try{accept(cache)}catch{/* Можно восстановить из сборки. */}}
  async function read(url){
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);
    try{const r=await fetch(url,{signal:ctl.signal,cache:'no-store'});if(!r.ok)throw Error(String(r.status));return await r.json()}finally{clearTimeout(timer)}
  }
  function prepare(){
    if(!loading)loading=(async()=>{
      const [docs,geo]=await Promise.allSettled([read('data/'+feedName),read('data/gulf-fairways-osm.geojson')]);
      if(docs.status==='fulfilled'){accept(docs.value);bundled=docs.value}
      if(geo.status==='rejected')throw Error('Геометрия участков недоступна');
      polygons=new Map();
      for(const s of sections){
        if(s.box){
          const [south,west,north,east]=s.box;
          polygons.set(s.id,[[south,west],[south,east],[north,east],[north,west]]);
        }else{
          const feature=geo.value.features.find(f=>f.properties.osm_url?.endsWith('/'+s.way));
          if(feature?.geometry.type==='Polygon')polygons.set(s.id,feature.geometry.coordinates[0].map(([lon,lat])=>[lat,lon]));
        }
      }
    })().catch(()=>{loading=null}).finally(render);
    return loading;
  }
  // Пересечение всей линии пути, включая касание кромки и длинное плечо между двумя внешними точками.
  function turn(a,b,p){return (b[1]-a[1])*(p[0]-a[0])-(b[0]-a[0])*(p[1]-a[1])}
  function between(a,b,p){return p.every((v,i)=>v>=Math.min(a[i],b[i])&&v<=Math.max(a[i],b[i]))}
  function crosses(a,b,c,d){
    const x=turn(a,b,c),y=turn(a,b,d),u=turn(c,d,a),v=turn(c,d,b);
    return x*y<0&&u*v<0 || x===0&&between(a,b,c) || y===0&&between(a,b,d) || u===0&&between(c,d,a) || v===0&&between(c,d,b);
  }
  function hits(points,ring){
    if(points.length<2||!ring)return false;
    const p=points[0];let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[i],b=ring[j];
      if((a[0]>p[0])!==(b[0]>p[0])&&p[1]<(b[1]-a[1])*(p[0]-a[0])/(b[0]-a[0])+a[1])inside=!inside;
      for(let k=1;k<points.length;k++)if(crosses(points[k-1],points[k],a,b))return true;
    }
    return inside;
  }
  const revision=r=>r.title+'|'+r.url;
  function depart(time){
    active=trips.find(t=>t.time===time) || {time,areas:[],known:feed?Object.fromEntries(feed.records.map(r=>[r.id,{rev:revision(r),areas:r.areas,number:r.number}])):null};
    lastFix=null;prepare();
  }
  function position(ll,time,accuracy,knots){
    if(!polygons||NAV.mode!=='route'||!NAV.departure||!Number.isFinite(accuracy)||accuracy>50||Date.now()-time>20000)return;
    if(active?.time!==NAV.departure)depart(NAV.departure);
    const prev=lastFix;lastFix={ll,time};
    const continuous=prev&&time>prev.time&&time-prev.time<120000&&dist(prev.ll,ll)<2000;
    if(!(knots>=1)&&!(continuous&&dist(prev.ll,ll)>Math.max(20,accuracy*2)))return;
    const points=[continuous?prev.ll:ll,ll];
    const passed=sections.filter(s=>!active.areas.includes(s.id)&&hits(points,polygons.get(s.id)));
    if(!passed.length)return;
    active.areas.push(...passed.map(s=>s.id));
    if(!trips.includes(active))trips.unshift(active);
    trips.splice(32);store.set('noticeTrips',trips);
  }
  function element(parent,tag,text,cls){
    const node=document.createElement(tag);node.textContent=text;if(cls)node.className=cls;parent.append(node);return node;
  }
  function link(parent,title,url){
    const a=element(parent,'a',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
  }
  function card(parent,r,change=''){
    const item=element(parent,'article','','noticeCard');
    element(item,'small',(change?change+' · ':'')+r.date.split('-').reverse().join('.')+' · распоряжение № '+r.number,'muted');
    const original=bundled?.records.find(o=>o.id===r.id);
    const note=original&&revision(original)===revision(r)&&reviewed[r.id];
    element(item,'p',note||r.title);
    element(item,'small',note?'Содержание PDF сверено 23.11.2026.':'Условия и срок действия указаны в документе.','muted');
    link(item,'Открыть распоряжение (PDF)',r.url);
  }
  function render(){
    if(!panel.open)return;
    list.replaceChildren();
    const pts=RT.pts;
    const checked=feed?'Перечень проверен '+fmtHm(Date.parse(feed.checkedAt))+'. ':'';
    status.textContent=(checking?'Проверяю обновления… ':failure)+checked;
    if(pts.length<2){element(list,'p','Постройте или загрузите маршрут от причала.');return}
    if(!polygons||!feed){element(list,'p','Сводка пока недоступна. Попробуйте обновить её.');link(list,'Официальный перечень',source);return}
    const matches=sections.filter(s=>hits(pts,polygons.get(s.id)));
    if(!matches.length){
      element(list,'p','На этом пути нет участков, для которых «Курс» отслеживает распоряжения.','small');
      link(list,'Путевая информация «Волго-Балта»','https://volgo-balt.ru/activity/putevaya-informatsiya/');
    }
    for(const section of matches){
      const ring=polygons.get(section.id),part=element(list,'section','','noticeSection');
      element(part,'h3',section.name);
      const previous=trips.find(t=>!(NAV.mode==='route'&&t.time===NAV.departure)&&t.areas?.includes(section.id));
      const records=feed.records.filter(r=>r.areas.includes(section.id));
      let old=[];
      if(previous){
        element(part,'p','Предыдущий выход по этому участку — '+fmtHm(previous.time)+'.','small muted');
        const day=new Date(previous.time+MSK).toISOString().slice(0,10);
        const changed=records.filter(r=>previous.known?previous.known[r.id]?.rev!==revision(r):r.date>=day);
        const removed=Object.entries(previous.known||{}).filter(([id,v])=>v.areas.includes(section.id)&&!records.some(r=>r.id===id));
        if(!changed.length&&!removed.length)element(part,'p','Новых публикаций в проверенном перечне не найдено.','small');
        if(removed.length)element(part,'p','Исчезли из перечня: '+removed.map(([,v])=>'№ '+v.number).join(', ')+'. Статус уточните у источника.','small');
        changed.forEach(r=>card(part,r,previous.known?.[r.id]?'Изменена запись':'Новая запись'));old=records.filter(r=>!changed.includes(r));
      }else{
        element(part,'p','В журнале ещё нет прохода с GPS по этому участку. Последние публикации:','small muted');
        const first=records.filter(r=>r.date===records[0]?.date);
        if(first.length)first.forEach(r=>card(part,r));else element(part,'p','Документы по этому участку не найдены.');
        old=records.slice(first.length);
      }
      if(old.length){const history=element(part,'details','');element(history,'summary','Прежние публикации ('+old.length+')');old.forEach(r=>card(history,r))}
      const mapButton=element(part,'button','Показать район на карте');mapButton.type='button';
      mapButton.onclick=()=>{
        closePanel();map.closePopup();G.follow=false;
        const shape=L.polygon(ring,{color:'#f7aa59',weight:2,dashArray:'6 4',fillOpacity:.09,interactive:false}).addTo(map);
        const label=document.createElement('div');label.textContent=section.name+(section.box?' · примерные границы района':'');
        map.fitBounds(shape.getBounds(),{padding:[36,36],maxZoom:15,animate:false});
        const popup=L.popup({autoPan:false}).setLatLng(shape.getBounds().getCenter()).setContent(label);
        popup.once('remove',()=>shape.remove()).openOn(map);
      };
    }
    element(list,'p','Пилот охватывает пять участков восточной части залива. Для Стрельны и Петергофа подбор идёт по району гавани. Для остальных участков пути сводка не составляется.','small muted');
    link(list,'Все распоряжения капитана порта',source);
  }
  async function update(){
    if(checking)return;
    checking=true;refresh.disabled=true;lastAttempt=Date.now();failure='';render();
    try{
      await prepare();
      let latest;
      if(window.KURS_APP==='android'&&window.Capacitor?.nativePromise){
        try{
          const response=await Capacitor.nativePromise('CapacitorHttp','get',{url:source,responseType:'text',connectTimeout:8000,readTimeout:10000});
          if(response.status===200)latest=parse(response.data,new Date().toISOString());
        }catch{/* При недоступности сайта порта пробуем опубликованную копию. */}
      }
      if(!latest)latest=await read(WXRAW+feedName);
      accept(latest);store.set('portNoticeCache',feed);
    }catch{failure='Свежий перечень получить не удалось. '}
    finally{checking=false;refresh.disabled=false;render()}
  }
  panel.addEventListener('toggle',()=>{if(panel.open){prepare();render();if(Date.now()-lastAttempt>15*60000)update()}});
  refresh.onclick=update;
  window.kursRouteNotices={render,depart,position};
  prepare();
})();
