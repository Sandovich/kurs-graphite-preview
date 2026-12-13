// Реестр документов по названиям участков, а не оценка проходимости пути.
(() => {
  const source = 'https://www.pasp.ru/rasporyazheniya_kapitana_porta3';
  const sections = [
    {id:'kotlin', name:'Кронштадтский корабельный фарватер', way:'589972668', match:/кронштадт?скому корабельному фарватеру/i},
    {id:'sea', name:'Санкт-Петербургский морской канал', way:'590887405', match:/петербургскому морскому каналу/i},
    {id:'ship', name:'Корабельный канал', way:'589949081', match:/по корабельному каналу/i},
    {id:'strelna', name:'Район гавани Стрельны', box:[59.858,30.030,59.889,30.082], match:/стрельн/i},
    {id:'peterhof', name:'Район Петродворцовой гавани', box:[59.884,29.875,59.926,29.945], match:/петродворцов|северному пе[тр]+одворцов/i}
  ];
  // Краткие выдержки сверены со сканами указанных распоряжений 23.11.2026.
  const reviewed = {
    '2026-11-02/68':'Распоряжением прекращено плавание по Корабельному каналу с 00:00 мск 3 ноября 2026 года.',
    '2026-11-03/69':'Распоряжением прекращено плавание по Северному Петродворцовому фарватеру с 00:00 мск 4 ноября 2026 года.',
    '2026-11-03/70':'Распоряжением прекращено плавание по подходному каналу гавани Стрельны с 00:00 мск 4 ноября 2026 года. Весеннее распоряжение № 43-р утратило силу.',
    '2026-11-03/71':'Распоряжением прекращено плавание по фарватеру № 11 от Петровского канала до Петродворцовой гавани с 00:00 мск 4 ноября 2026 года. Оно заменило распоряжение № 35-р.',
    '2026-04-20/32':'Документ устанавливает летний порядок движения с 21 апреля 2026 года. Условия и исключения для отдельных судов перечислены в распоряжении.'
  };
  function parse(html, checkedAt) {
    const records = new Map();
    const links = /<a\b[^>]*?\shref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a\s*>/gi;
    for (const [, href, inner] of html.matchAll(links)) {
      if(!/\.pdf(?:[?#]|$)/i.test(href))continue;
      const url = new URL(href.replace(/&amp;/g,'&'), source);
      if (url.origin !== new URL(source).origin || !/\.pdf$/i.test(url.pathname)) continue;
      const text = inner.replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
      const stamp = text.match(/от\s+(\d{2})\.(\d{2})\.(\d{4})\s*(?:г\.?)?\s*№\s*(\d+)\s*[-–]\s*р/i);
      if (!stamp) continue;
      const title = text.slice(stamp.index + stamp[0].length).replace(/^[\s"«]+|[\s"»]+$/g,'');
      const areas = sections.filter(s=>s.match.test(title)).map(s=>s.id);
      if (!areas.length) continue;
      const date = [stamp[3],stamp[2],stamp[1]].join('-'), id = date+'/'+stamp[4];
      records.set(id,{id,date,number:stamp[4]+'-р',title,areas,url:url.href});
    }
    if (!records.size) throw new Error('В перечне не распознаны документы по наблюдаемым участкам.');
    return {schema:1,checkedAt,records:[...records.values()].sort((a,b)=>b.date.localeCompare(a.date)||parseInt(b.number)-parseInt(a.number))};
  }
  const api={source,sections,reviewed,parse};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else window.KursNoticeCatalog=api;
})();
