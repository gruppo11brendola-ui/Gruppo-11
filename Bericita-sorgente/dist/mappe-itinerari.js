const points = {
  centro: [221,164,'Centro di Brendola','Osserva il passaggio dall’abitato verso il pendio.','/brendola#tappa-centro'],
  incompiuta: [236,164,'L’Incompiuta','Fermati davanti alla facciata e alle arcate.','/brendola#tappa-incompiuta'],
  sanMichele: [258,163,'San Michele e il borgo alto','Osserva il rapporto tra piazza, chiesa e campanile.'],
  rocca: [267,135,'Rocca dei Vescovi','Una sosta per leggere il rapporto fra il borgo e la pianura.','/brendola#tappa-rocca'],
  crinale: [310,105,'Panorama sul crinale','Il simbolo panoramico della tavola invita a osservare il crinale e il bosco.'],
  acque: [331,376,'Acque di Grancona','Cerca le tracce del rapporto fra l’acqua e i mulini.','/val-liona#tappa-acque'],
  grancona: [440,450,'Grancona e civiltà contadina','Scopri le testimonianze della vita agricola.','/val-liona#tappa-grancona'],
  comunita: [407,496,'Sosta della comunità','La tavola segnala uno spazio di incontro lungo il percorso.'],
  sapori: [375,577,'Sosta dei sapori','Il simbolo gastronomico richiama le produzioni della valle.'],
  pederiva: [377,590,'Pederiva','Una sosta nel paesaggio del fondovalle.','/val-liona#tappa-pederiva']
};
const north = [[221,164],[222,177],[231,182],[236,175],[236,165],[242,176],[251,174],[262,171],[270,158],[264,148],[267,135],[279,131],[287,112],[310,105],[338,103],[372,104],[384,103],[390,133],[398,151]];
const main = [[221,164],[222,177],[231,182],[236,175],[236,165],[242,176],[251,174],[262,171],[270,158],[264,148],[267,135],[274,152],[251,174],[240,190],[239,205],[252,244],[228,277],[292,282],[318,290],[337,319],[340,346],[335,375],[341,348],[357,377],[391,404],[416,423],[447,440],[438,478],[414,508],[402,524],[401,550],[388,573],[380,583],[386,595],[418,622],[451,650],[462,675],[482,684],[511,685],[531,708],[550,753],[566,817]];
const itineraries = [
  {id:'generale', title:'Da Brendola a Val Liona', area:'Percorso generale', stops:Object.keys(points), lines:[main,north]},
  {id:'brendola', title:'Borgo alto e panorami', area:'Brendola', stops:['incompiuta','sanMichele','rocca','crinale'], lines:[north.slice(5,16)]},
  {id:'traversata', title:'Dal patrimonio al fondovalle', area:'Brendola e Val Liona', stops:['centro','incompiuta','sanMichele','rocca','acque','grancona','pederiva'], lines:[main.slice(0,35)]},
  {id:'val-liona', title:'Acqua, comunità e sapori', area:'Val Liona', stops:['acque','grancona','comunita','sapori','pederiva'], lines:[main.slice(21,35)]}
];

const container = document.querySelector('#mappe-itinerari');

function appendText(parent, tag, value) {
  const element = document.createElement(tag);
  element.textContent = value;
  parent.append(element);
  return element;
}

function renderItinerary(route) {
  const stops = route.stops.map(id => points[id]);
  const geometry = [...route.lines.flat(), ...stops];
  const minX = Math.max(0,Math.min(...geometry.map(point => point[0])) - 48);
  const minY = Math.max(0,Math.min(...geometry.map(point => point[1])) - 40);
  const width = Math.min(745,Math.max(...geometry.map(point => point[0])) + 48) - minX;
  const height = Math.min(900,Math.max(...geometry.map(point => point[1])) + 40) - minY;
  const section = appendText(container,'section','');
  section.id = route.id;
  section.className = 'project-itinerary';
  appendText(section,'p',route.area + ' · ' + stops.length + ' tappe').className = 'eyebrow';
  appendText(section,'h2',route.title);
  const columns = appendText(section,'div','');
  columns.className = 'project-itinerary-layout';
  const map = appendText(columns,'div','');
  map.className = 'project-itinerary-map';
  map.style.aspectRatio = width + ' / ' + height;
  const background = appendText(map,'img','');
  background.src = '/assets/mappa-progetto.jpg';
  background.alt = 'Base cartografica della tavola di Brendola e Val Liona';
  background.style.width = (745 / width * 100) + '%';
  background.style.left = (-minX / width * 100) + '%';
  background.style.top = (-minY / height * 100) + '%';
  const overlay = appendText(map,'canvas','');
  overlay.width = width * 2;
  overlay.height = height * 2;
  overlay.setAttribute('aria-hidden','true');
  const pen = overlay.getContext('2d');
  if (pen) {
    pen.scale(2,2);
    pen.translate(-minX,-minY);
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    for (const line of route.lines) {
      pen.beginPath();
      line.forEach(([x,y],index) => index ? pen.lineTo(x,y) : pen.moveTo(x,y));
      pen.strokeStyle = '#373322';
      pen.lineWidth = 5;
      pen.stroke();
      pen.strokeStyle = '#ffd639';
      pen.lineWidth = 3.2;
      pen.stroke();
    }
  }
  const sidebar = appendText(columns,'div','');
  const list = appendText(sidebar,'ol','');
  list.className = 'project-stage-list';
  const details = appendText(sidebar,'div','');
  details.className = 'board-detail';
  details.setAttribute('aria-live','polite');
  const controls = stops.map(([x,y,title],index) => {
    const marker = appendText(map,'button',String(index+1));
    marker.type = 'button';
    marker.className = 'project-map-pin';
    marker.setAttribute('aria-label','Tappa ' + (index+1) + ': ' + title);
    marker.style.left = (x-minX)/width*100 + '%';
    marker.style.top = (y-minY)/height*100 + '%';
    const button = appendText(appendText(list,'li',''),'button',title);
    button.type = 'button';
    marker.onclick = button.onclick = () => select(index);
    return [marker,button];
  });
  function select(index) {
    const [, , title, text, href] = stops[index];
    controls.forEach((pair,i) => pair.forEach(button => button.setAttribute('aria-pressed',String(i===index))));
    details.replaceChildren();
    appendText(details,'h3',title);
    appendText(details,'p',text);
    if (href) appendText(details,'a','Apri la tappa in Esplora').href = href;
  }
  select(0);
}

const navigation = document.createElement('nav');
navigation.className = 'project-itinerary-nav';
navigation.setAttribute('aria-label','Scegli una mappa');
container.before(navigation);
for (const route of itineraries) {
  appendText(navigation,'a',route.title + ' · ' + route.stops.length + ' tappe').href = '#' + route.id;
  renderItinerary(route);
}
if (location.hash.startsWith('#percorso-')) location.replace('/mappe-condivise'+location.hash);
