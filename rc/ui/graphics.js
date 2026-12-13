window.RCgraphics=(()=>{
const glyph={
0:'M3 5L9 3L15 5L21 3V19L15 21L9 19L3 21ZM9 3V19M15 5V21',
1:'M3 17a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M15 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M9 17H15Q21 12 13 12H10Q4 6 10 6H15',
2:'M3 8H14a3 3 0 1 0 -3 -3M2 12H19a2 2 0 1 0 -2 -2M4 16H13a3 3 0 1 1 -3 3',
3:'M3 18A10 10 0 1 1 21 18ZM12 14L17 8M7 10L8 11',
4:'M9 5a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M12 8V21M6 11H18M3 15Q12 27 21 15M3 18V15H6M18 15H21V18',
5:'M3 5Q8 3 12 6Q16 3 21 5V20Q16 18 12 21Q8 18 3 20ZM12 6V21',
6:'M12 2V15H4ZM15 7L20 15H15ZM2 18H22L18 21H6Z',
7:'M4 21V4H20V21M9 21V15H15V21M8 9H10M14 9H16',
8:'M4 11h2v2H4ZM11 11h2v2h-2ZM18 11h2v2h-2Z',
locate:'M12 3V21M3 12H21M5 12a7 7 0 1 0 14 0a7 7 0 1 0 -14 0',
layers:'M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17',
moon:'M20 15A9 9 0 0 1 9 3A9.3 9.3 0 1 0 20 15Z',
sun:'M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0',
arrow:'M9 5L16 12L9 19',up:'M5 15L12 8L19 15',down:'M5 9L12 16L19 9',close:'M5 5L19 19M19 5L5 19',
warn:'M12 3L22 20H2ZM12 9V13M12 16V17',
course:'M12 2L20 21L12 17L4 21Z',clock:'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M12 7V12L16 15',
brief:'M2 13H7L10 5L14 19L17 11H22',fuel:'M3 21H15M5 21V4H13V21M5 10H13M13 13H16V17Q19 22 20 17V8L17 5M18 7V10H20',
depth:'M3 17Q6 14 9 17T15 17T21 17M3 21Q6 18 9 21T15 21T21 21M12 3V13M8 9L12 13L16 9'
};
const ic=x=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyph[x]+'"/></svg>';
function dial(type,val,label,unit,max){
 let compass=type==='compass',size=compass?280:170,rad=compass?108:68,cx=size/2,cy=compass?129:83;
 const xy=(d,l)=>[cx+Math.sin(d*Math.PI/180)*l,cy-Math.cos(d*Math.PI/180)*l];
 const arc=(a,b,r,col,w)=>'<path d="M'+xy(a,r)+' A'+r+' '+r+' 0 '+(b-a>180?1:0)+' 1 '+xy(b,r)+'" fill="none" stroke="'+col+'" stroke-width="'+w+'" stroke-linecap="round"/>';
 const txt=(x,y,n,sz,col='var(--white)',wt=600)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+col+'" font-size="'+sz+'" font-weight="'+wt+'">'+n+'</text>';
 let z='<svg class="'+(compass?'compass':'gauge')+'" viewBox="0 0 '+size+' '+(compass?258:163)+'" role="img" aria-label="'+label+' '+(val==null?'—':f1(val))+' '+unit+'">';
 const start=compass?0:-126,end=compass?359.9:126,a=compass?val:start+252*val/max;
 if(compass){
  z+='<circle cx="'+cx+'" cy="'+cy+'" r="125" fill="var(--face)" stroke="var(--ring)"/>';
  z+=arc(0,359.99,94,'var(--ring)',1);
  const marks=['С','30','60','В','120','150','Ю','210','240','З','300','330'];
  for(let b=0;b<360;b+=5){
   const major=b%30===0;
   z+='<path stroke="'+(major?'var(--white)':'var(--dim)')+'" opacity="'+(major?1:.65)+'" stroke-width="'+(major?2:1)+'" d="M'+xy(b,113)+'L'+xy(b,major?97:107)+'"/>';
   if(major)z+=txt(...xy(b,82),marks[b/30],13,'var(--dim)',500);
  }
  if(val!=null)z+='<path d="M'+xy(a-5,124)+' L'+xy(a+5,124)+' L'+xy(a,98)+'Z" fill="var(--cyan)"/>';
  z+=txt(cx,cy+13,val==null?'—':val+'°',47)+txt(cx,cy+40,'К У Р С   GPS',12,'var(--dim)',500);
 }else{
  z+=arc(start,end,rad,'var(--ring)',6);
  if(val!=null&&val>0)z+=arc(start,a,rad,'var(--cyan)',6);
  for(let j=0;j<=20;j++){
   const b=start+(end-start)*j/20;
   if(j%5===0)z+=txt(...xy(b,46),Math.round(max*j/20),10,'var(--dim)',500);
   z+='<path d="M'+xy(b,60)+' L'+xy(b,j%5?58:54)+'" stroke="var(--dim)" opacity=".7"/>';
  }
  if(val!=null)z+='<circle cx="'+xy(a,rad)[0]+'" cy="'+xy(a,rad)[1]+'" r="3" fill="var(--cyan)"/>';
  z+=txt(cx,cy+9,val==null?'—':f1(val),30,'var(--white)',550)+txt(cx,cy+29,unit,13,'var(--dim)',500)+txt(cx,149,label,14,'var(--dim)',500);
 }
 return z+'</svg>'
}

// Only the KURS vector base is styled here. Seamarks and depth classifications stay independent.
const chartColors={
 dark:{water:'#1B3442',land:'#303B40',shore:'#597680',text:'#B0C2CC',road:'#455458',building:'#38484E',halo:'#13242D'},
 light:{water:'#CDE2E8',land:'#F3F3EF',shore:'#65848D',text:'#3B5460',road:'#D6DBD9',building:'#E1E5E3',halo:'#F7FAFA'},
 night:{water:'#321316',land:'#180B0C',shore:'#B46050',text:'#E39C86',road:'#492425',building:'#331B1B',halo:'#120608'}
};
const depths={
 dark:{'#e0262b':'#FF7673','#e98a00':'#FFC161','#213f55':'#C3DEEC','#df561f':'#FF9764'},
 night:{'#e0262b':'#FF7064','#e98a00':'#FFB15B','#8fc2ff':'#A6C5DE','#df561f':'#FF8655'},
 light:{'#e0262b':'#B81721','#e98a00':'#9A5100','#df561f':'#B83611'}
};
let current;
function chartMode(){return getComputedStyle(document.body).getPropertyValue('--chart-mode').trim()}
function depthStyle(){
 const mode=chartMode(),colors=depths[mode];
 return colors?{colors,outline:mode==='light'?'#FAFCFC':mode==='dark'?'#10232E':'#100506'}:null;
}
function kursChart(layer,night){
 const originalPaint=layer.paintRules.filter(r=>!['boundaries','landcover'].includes(r.dataLayer));
 const originalLabels=layer.labelRules.filter(r=>r.dataLayer!=='roads');
 // Preserve style functions, font metrics and label placement in the bundled Protomaps version.
 const tint=(a,str)=>a&&Object.assign(Object.create(a),{str});
 function labels(sym,c){
  const copy=Object.create(sym);
  for(const key of ['centered','symbolizer'])if(sym[key])copy[key]=labels(sym[key],c);
  if(sym.list)copy.list=sym.list.map(x=>labels(x,c));
  if(sym.fill)copy.fill=tint(sym.fill,c.text);
  if(sym.stroke)copy.stroke=tint(sym.stroke,c.halo);
  if(sym.text&&sym.width)copy.width=Object.assign(Object.create(sym.width),{value:1.6});
  return copy
 }
 let previous;
 function update(mode){
  if(mode===previous)return;
  previous=mode;
  const c=chartColors[mode],water=c?.water||(night?'#371719':'#b4dce8'),shore=c?.shore||(night?'#dc8068':'#417382');
  layer.backgroundColor=c?.land||(night?'#180d10':'#f1eddd');
  const polygon=opts=>new protomapsL.PolygonSymbolizer(opts);
  layer.paintRules=originalPaint.map(r=>{
   const sym=r.symbolizer;
   if(r.dataLayer==='water'&&sym instanceof protomapsL.PolygonSymbolizer)
    return {...r,symbolizer:polygon({fill:water,stroke:shore,width:1.15})};
   if(['earth','landuse'].includes(r.dataLayer)&&sym instanceof protomapsL.PolygonSymbolizer)
    return {...r,symbolizer:polygon({fill:layer.backgroundColor})};
   if(c&&r.dataLayer==='buildings')return {...r,symbolizer:polygon({fill:c.building})};
   if(c&&sym.color&&['water','roads'].includes(r.dataLayer)){
    const col=r.dataLayer==='water'?c.shore:c.road;
    return {...r,symbolizer:Object.assign(Object.create(sym),{color:tint(sym.color,col),dashColor:tint(sym.dashColor,col)})}
   }
   return r
  });
  layer.labelRules=c?originalLabels.map(r=>({...r,symbolizer:labels(r.symbolizer,c)})):originalLabels;
  layer.clearLayout();
  if(layer._map)layer.rerenderTiles();
 }
 current=update;update(chartMode());
 return layer
}
function refreshChart(){current?.(chartMode())}
return {ic,dial,chart:kursChart,refreshChart,depthStyle,dark:chartColors.dark,palette:()=>chartColors[chartMode()]||chartColors.dark}})();
