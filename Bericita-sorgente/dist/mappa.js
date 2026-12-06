(() => {
  const board = document.querySelector('#board-map');
  const panel = document.querySelector('#board-detail');
  const pinLayer = document.querySelector('#board-pins');
  const directory = document.querySelector('#board-directory');
  const filters = document.querySelector('#board-filters');
  const categories = {
    storia: {symbol:'↖', label:'Storia', title:'Una storia condivisa', text:'Cerca una traccia del passato: un muro, un arco o un edificio che aiuti a leggere il luogo.', question:'Quale indizio ti aiuta a leggere le trasformazioni di un edificio?', answers:['I cambi di materiale nella muratura','Il numero di auto parcheggiate'], correct:0, explanation:'Materiali e giunti possono indicare fasi costruttive differenti.'},
    comunita: {symbol:'+', label:'Comunità', title:'La comunità si incontra', text:'Osserva come piazze e spazi di incontro favoriscono la vita del paese. Hai un’occasione da proporre? Raccontala nella Community.', question:'Quale attività può far incontrare abitanti e visitatori?', answers:['Una passeggiata raccontata dagli abitanti','Una visita fatta sempre da soli'], correct:0, explanation:'Una passeggiata condivisa permette di scambiare storie ed esperienze.'},
    panorama: {symbol:'◉', label:'Panorami', title:'Il paesaggio parla', text:'Fermati in un punto accessibile e osserva il passaggio dai campi alle aree boscate e agli abitati.', question:'Quale confronto ti aiuta a capire il paesaggio?', answers:['Il colore dei cartelli stradali','La posizione di campi, boschi e abitati'], correct:1, explanation:'La disposizione di questi elementi rivela il rapporto tra insediamento e ambiente.'},
    sapori: {symbol:'✳', label:'Sapori', title:'Sapori del territorio', text:'Scopri cosa si coltiva qui e chiedi a una bottega o a un produttore da dove viene un prodotto.', question:'Che cosa puoi chiedere per conoscere la filiera?', answers:['Dove è stato coltivato o trasformato','Solo quanto pesa la confezione'], correct:0, explanation:'Il luogo di produzione aiuta a riconoscere il legame con il territorio.'},
    percorso: {symbol:'', label:'Tappe e XP'}
  };
  // Pixel coordinates on a 745 × 900 reference of the original project board, including its legend.
  const layout = {
    storia:[[221,164],[226,268],[322,377],[335,385],[339,393],[451,440],[412,521],[377,590],[416,634],[458,677],[527,694],[520,707],[524,718],[614,683],[615,694],
      [236,164],[221,178],[228,185],[267,135],[258,163],[237,267],[331,376],[440,450]],
    comunita:[[298,155],[384,103],[397,151],[407,496],[422,489],[385,569]],
    panorama:[[310,105],[338,103],[372,104],[313,135],[428,360],[373,517],[448,523],[486,495],[487,566],[432,573],[500,724],[262,141],[281,157],[261,173]],
    sapori:[[417,429],[426,475],[375,577],[389,619]]
  };
  // Named game stages retain their QR and XP; their anchors follow nearby marks on the project board.
  const checkpoints = [
    ['centro',221,164], ['incompiuta',236,164], ['rocca',267,135],
    ['acque',331,376], ['grancona',440,450], ['pederiva',377,590]
  ];
  const featured = new Map([
    ['storia-19', ['San Michele e il borgo alto', 'Osserva la facciata e il campanile di San Michele e il rapporto tra la piazza e il borgo alto.']],
    ['panorama-0', ['Veduta sul crinale di Brendola', 'Dal ramo panoramico della tavola osserva il passaggio tra il crinale boscoso e la pianura.']],
    ['comunita-3', ['Una sosta lungo il percorso della comunità', 'Questo simbolo evidenzia un luogo di incontro nel tratto di Val Liona. Osserva come il percorso si collega agli spazi condivisi.']],
    ['sapori-2', ['Sapori lungo il percorso di Val Liona', 'Questo simbolo segnala una sosta gastronomica di progetto. Scopri il legame tra le produzioni locali e i campi della valle.']]
  ]);
  const points = Object.entries(layout).flatMap(([category, coords]) => coords.map(([x,y],index) => ({
    id:category+'-'+index, x,y, category,
    title:categories[category].title,
    label:categories[category].label+' · '+(y < 345 ? 'Brendola' : 'Val Liona')+' · punto '+(index+1)
  })));
  for (const point of points) {
    const highlight = featured.get(point.id);
    if (!highlight) continue;
    [point.title, point.description] = highlight;
    point.label = point.title;
  }
  checkpoints.forEach(([id,x,y],index) => {
    const stop = stops.find(item => item.id === id);
    points.push({id,x,y,category:'percorso',title:stop.title,label:'Tappa '+(index+1)+' · '+stop.title,number:index+1,stop});
  });
  const scopedPoints = points.filter(point => point.stop ? pageStops.includes(point.stop) : !pageTown || (point.stop?.town || (point.y < 345 ? 'Brendola' : 'Val Liona')) === pageTown);
  const storageKey = 'berici-mappa-risposte';
  let solved = new Set();
  try { solved = new Set(JSON.parse(localStorage.getItem(storageKey) || '[]')); } catch {}
  let selected = '';
  let filter = 'all';
  const discoveries = scopedPoints.filter(point => !point.stop);
  const markerButtons = new Map();
  const featuredList = document.querySelector('#board-featured');
  for (const point of scopedPoints.filter(point => featured.has(point.id) || point.stop)) {
    const button = element(featuredList,'button',point.stop ? point.number + '. ' + point.title : categories[point.category].symbol + ' ' + point.title,'button');
    button.type = 'button';
    button.onclick = () => {
      renderFilter(point.category);
      openPoint(point,false);
      panel.scrollIntoView({block:'nearest'});
    };
  }

  function element(parent, tag, content, className) {
    const node = document.createElement(tag);
    node.textContent = content;
    if (className) node.className = className;
    parent.append(node);
    return node;
  }

  function progress() {
    document.querySelector('#board-progress').textContent = discoveries.filter(point => solved.has(point.id)).length+' / '+discoveries.length+' scoperte completate';
  }

  function openPoint(point, fromMap) {
    selected = point.id;
    markerButtons.forEach((button,id) => button.setAttribute('aria-pressed',String(id === selected)));
    panel.replaceChildren();
    const category = categories[point.category];
    element(panel,'p',point.label,'eyebrow');
    const heading = element(panel,'h4',point.title);
    heading.tabIndex = -1;
    if (point.stop) {
      element(panel,'p',point.stop.description);
      const link = element(panel,'a',state.done.includes(point.id) ? 'Rivedi incarico' : 'Apri incarico · +'+point.stop.points+' XP','button yellow');
      link.href = (pageTown ? '' : townPages[point.stop.town]) + '#tappa-'+point.id;
      link.addEventListener('click', event => {
        if (link.pathname === location.pathname && link.hash === location.hash) {
          event.preventDefault();
          openStop(point.stop);
        }
      });
    } else {
      element(panel,'p',point.description || category.text);
      element(panel,'h5',category.question);
      const answers = element(panel,'div','','board-answers');
      const feedback = element(panel,'p',solved.has(point.id) ? 'Già completata. '+category.explanation : '');
      feedback.setAttribute('role','status');
      category.answers.forEach((answer,index) => {
        const button = element(answers,'button',answer,'button');
        button.type = 'button';
        button.onclick = () => {
          if (index !== category.correct) {
            feedback.textContent = 'Riprova, usando l’indizio della scheda.';
            return;
          }
          solved.add(point.id);
          try { localStorage.setItem(storageKey,JSON.stringify([...solved])); } catch {}
          feedback.textContent = 'Scoperta completata. '+category.explanation;
          markerButtons.get(point.id).classList.add('solved');
          progress();
        };
      });
      if (point.category === 'comunita') element(panel,'a','Vai alla Community').href = '/community';
    }
    heading.focus({preventScroll:true});
    if (fromMap && matchMedia('(max-width: 760px)').matches) panel.scrollIntoView({block:'nearest'});
  }

  function renderFilter(value) {
    filter = value;
    directory.replaceChildren();
    let first;
    scopedPoints.forEach(point => {
      const visible = filter === 'all' ? !point.stop : filter === point.category;
      markerButtons.get(point.id).hidden = !visible;
      if (!visible) return;
      first ||= point;
      const link = element(directory,'button',point.label);
      link.type = 'button';
      link.onclick = () => {
        openPoint(point,false);
        panel.scrollIntoView({block:'nearest'});
      };
    });
    if (selected && markerButtons.get(selected).hidden && first) openPoint(first,false);
    for (const button of filters.children) {
      const active = button.dataset.filter === filter;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    }
  }

  for (const point of scopedPoints) {
    const button = element(pinLayer,'button',point.number || categories[point.category].symbol,'board-pin '+point.category);
    button.type = 'button';
    if (featured.has(point.id)) button.classList.add('featured');
    button.dataset.town = (point.stop?.town || (point.y < 345 ? 'Brendola' : 'Val Liona')) === 'Brendola' ? 'brendola' : 'liona';
    button.style.left = (point.x / 745 * 100)+'%';
    button.style.top = (point.y / 900 * 100)+'%';
    button.setAttribute('aria-label',point.label);
    button.setAttribute('aria-pressed','false');
    button.title = point.label;
    if (solved.has(point.id)) button.classList.add('solved');
    button.onclick = () => openPoint(point,true);
    markerButtons.set(point.id,button);
  }
  for (const [id,label] of [['all','Tutti'],...Object.entries(categories).map(([id,c])=>[id,c.label])]) {
    const button = element(filters,'button',label);
    button.type = 'button';
    button.dataset.filter = id;
    button.onclick = () => renderFilter(id);
  }

  const routeTrace = [[201,175],[224,186],[251,174],[274,152],[279,131],[269,150],[249,174],[239,205],[252,244],[228,277],[292,282],[318,290],[337,319],[340,346],[335,375],[341,348],[357,377],[391,404],[416,423],[447,440],[438,478],[414,508],[402,524],[401,550],[388,573],[386,595],[418,622],[451,650],[462,675],[482,684],[511,685],[531,708],[550,753],[566,817]];
  const routeBranches = [
    routeTrace,
    [[280,128],[297,105],[338,103],[383,105],[389,134],[399,151],[368,143],[338,124],[312,136],[298,155],[281,157]],
    [[421,487],[373,516],[370,541],[394,570],[432,573],[486,566],[487,535],[487,495],[472,514],[448,523],[436,500]],
    [[531,708],[553,700],[570,690],[583,688],[606,679],[608,700]]
  ];

  function nearRoute(x, y) {
    return routeBranches.some(trace => trace.slice(1).some(([bx,by], index) => {
      const [ax,ay] = trace[index];
      const dx = bx-ax, dy = by-ay;
      const t = Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
      return Math.hypot(x-ax-t*dx,y-ay-t*dy) < 9;
    }));
  }

  board.addEventListener('click', event => {
    if (event.target.closest('button')) return;
    const rect = board.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * 745;
    const y = (event.clientY - rect.top) / rect.height * 900;
    if (x < 390 && y > 715) return;
    const onRoute = (filter === 'all' || filter === 'percorso') && nearRoute(x,y);
    const candidates = scopedPoints.filter(point => onRoute ? Boolean(point.stop) : !markerButtons.get(point.id).hidden);
    const nearest = candidates.reduce((best, point) =>
      !best || Math.hypot(point.x-x,point.y-y) < Math.hypot(best.x-x,best.y-y) ? point : best, null);
    if (nearest && (onRoute || Math.hypot(nearest.x-x,nearest.y-y) < 35)) openPoint(nearest,true);
  });
  renderFilter('all');
  progress();
})();
