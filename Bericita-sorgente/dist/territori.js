const towns = ['Agugliano','Albettone','Alonte','Asigliano Veneto','Arcugnano','Barbarano-Mossano','Brendola','Campiglia dei Berici','Castegnero','Longare','Lonigo','Montegalda','Montegaldella','Nanto','Noventa Vicentina','Orgiano','Pojana Maggiore','Sarego','Sossano','Val Liona','Villaga','Zovencedo'];
const focusTowns = ['Brendola', 'Val Liona'];
const stops = [
  ['centro', 'Centro di Brendola', 'Brendola', [45.47212,11.44697], 50, 'Conoscenza e cultura', 'Parti dal centro e osserva il rapporto tra il paese e la collina.', 'Da quale comune parte il percorso?', ['Val Liona','Brendola']],
  ['incompiuta', 'L’Incompiuta', 'Brendola', [45.4701,11.4528], 50, 'Conoscenza e cultura', 'Osserva dall’esterno la chiesa rimasta incompiuta. Qui si raggiungono i primi 100 XP.', 'Quale dettaglio racconta la storia dell’edificio?', ['La costruzione rimasta incompiuta','Le macine di un mulino']],
  ['rocca', 'Borgo alto e Rocca dei Vescovi', 'Brendola', [45.47462,11.46113], 100, 'Conoscenza e cultura', 'Sali verso il borgo alto e leggi il rapporto tra la Rocca e la pianura. Verifica gli accessi prima della visita.', 'Da dove si può leggere il rapporto tra Rocca e pianura?', ['Da un punto panoramico accessibile','Entrando in un’area chiusa']],
  ['acque', 'Le Acque di Grancona', 'Val Liona', [45.4369,11.4547], 100, 'Azione per il benessere ambientale', 'La località ricorda il legame tra lo scolo Liona e i mulini storici. Osserva l’acqua da un accesso consentito.', 'Quale azione aiuta a proteggere le sponde?', ['Scendere nella vegetazione','Osservarle dai passaggi consentiti']],
  ['grancona', 'Grancona e Museo della Civiltà Contadina', 'Val Liona', [45.42311,11.45296], 100, 'Prodotti km 0', 'Il museo in via Ca’ Vecchia racconta il lavoro agricolo. Verifica gli orari con il museo.', 'Che cosa raccontano gli attrezzi raccolti nel museo?', ['Il lavoro agricolo locale','La navigazione marittima']],
  ['pederiva', 'Pederiva · centro di Val Liona', 'Val Liona', [45.4100,11.4742], 100, 'Aggregazione tra cittadini', 'Chiudi il percorso nel centro scelto per l’arrivo e pensa a un’iniziativa da condividere con chi abita la valle.', 'Quale proposta coinvolge direttamente la comunità?', ['Una passeggiata raccontata dagli abitanti','Una visita che evita ogni incontro']]
].map(([id,title,town,coords,points,theme,description,question,answers], index) => ({
  id,title,town,coords,points,theme,description,question,answers,correct:[1,0,0,1,0,0][index]
}));
const extras = [
  {id:'tutela', title:'Un gesto per il paesaggio', points:100, theme:'Azione per il benessere ambientale', task:'Durante un’uscita, riporta a casa i tuoi rifiuti e osserva come il percorso tutela i margini naturali.'},
  {id:'comunita', title:'Una storia condivisa', points:100, theme:'Aggregazione tra cittadini', task:'Con il suo consenso, ascolta il racconto di un abitante, un’associazione o un produttore locale.'},
  {id:'filiera', title:'Dal campo alla tavola', points:150, theme:'Prodotti km 0', task:'Scopri con un produttore quale prodotto è coltivato qui e come arriva in bottega o al ristorante.'}
];
const prizes = [
  [100,'Sconto sui prodotti tipici','Scopri le produzioni a km 0.'],
  [200,'Noleggio e-bike scontato','Usa la bici elettrica per le tratte più lunghe.'],
  [500,'Sconto per una cena tipica','Concludi il percorso a tavola.'],
  [1000,'Visita guidata','Approfondisci un luogo con una guida locale.']
];
const itineraryMap = $('#route-map');
const menu = $('#municipal-menu');
const options = $('#municipal-options');
const townHeading = $('#atlas-title');
const territoryDescription = $('#territory-description');
const pageTown = $('#promozione').dataset.town;
const townPages = {'Brendola':'/brendola', 'Val Liona':'/val-liona'};
const shortRoute = pageTown === 'Brendola' && new URLSearchParams(location.search).get('percorso') === 'incompiuta';
const pageStops = stops.filter(stop => shortRoute ? ['centro','incompiuta'].includes(stop.id) : !pageTown || stop.town === pageTown);
let activeTown = '';
let activeStop = stops[0];
let map;
let markerLayer;
let markerById = new Map();

function totalXP() {
  const values = new Map([...stops, ...extras].map(item => [item.id, item.points]));
  for (const id of ['quiz','care','audio']) values.set(id, 50);
  return [...new Set(state.done)].reduce((sum, id) => sum + (values.get(id) || 0), 0);
}

function showPrize(index) {
  const [points, title, description] = prizes[index];
  if (totalXP() < points) return;
  show(`<span class="eyebrow">${points} XP · RICOMPENSA DIMOSTRATIVA</span><h2>${title}</h2><p>${description}</p><p>Le convenzioni con gli operatori sono da attivare. Questo prototipo non emette buoni.</p>`);
}

function renderJourney() {
  const xp = totalXP();
  const passport = $('#passport');
  passport.firstChild.textContent = signedIn ? 'Il tuo profilo · ' : 'Accedi al tuo profilo';
  $('#navxp').hidden = !signedIn;
  $('#navxp').textContent = xp + ' XP';
  if ($('#xp')) {
    $('#xp').textContent = xp;
  $('#progress').style.width = Math.min(xp / 10, 100) + '%';
  const next = prizes.find(([points]) => points > xp);
  $('#levelname').textContent = xp >= 1000 ? 'LIVELLO 05 · CUSTODE' : xp >= 500 ? 'LIVELLO 04 · AMBASCIATORE' : xp >= 200 ? 'LIVELLO 03 · VIAGGIATORE' : xp >= 100 ? 'LIVELLO 02 · ESPLORATORE' : 'LIVELLO 01 · CURIOSO';
  $('#nextlevel').textContent = next ? `Prossimo premio a ${next[0]} XP. Mancano ${next[0] - xp} XP.` : 'Hai raggiunto tutte le soglie.';
  }
  if ($('#rewards')) $('#rewards').innerHTML = prizes.map(([points,title,description],index) => `<article class="reward"><div><small>${points} XP · ${xp >= points ? 'SBLOCCATO' : 'DA SBLOCCARE'}</small><h3>${title}</h3><p>${description}</p></div><button ${xp < points ? 'disabled' : ''} onclick="showPrize(${index})">${xp < points ? 'Bloccato' : 'Vedi premio'}</button></article>`).join('');
  document.querySelectorAll('[data-stop-status]').forEach(label => {
    const stop = stops.find(item => item.id === label.dataset.stopStatus);
    label.textContent = state.done.includes(stop.id) ? 'Completata' : `+${stop.points} XP`;
  });
  document.querySelectorAll('[data-extra]').forEach(button => {
    const done = state.done.includes(button.dataset.extra);
    button.disabled = done;
    button.textContent = done ? 'Completata' : 'Apri incarico';
  });
}

function openStop(stop) {
  if (!requireProfile()) return;
  const done = state.done.includes(stop.id);
  show(`<span class="eyebrow">${stop.theme} · +${stop.points} XP</span><h2>${stop.title}</h2><p>${stop.description}</p>${done ? '<p>Hai già completato questa tappa.</p>' : `<p><strong>${stop.question}</strong></p><div id="stop-answers"></div><p id="stop-feedback" role="status"></p>`}<p class="caption">QR dimostrativo. La presenza sul posto non viene verificata.</p>`);
  if (done) return;
  stop.answers.forEach((answer, index) => {
    const button = document.createElement('button');
    button.className = 'choice';
    button.textContent = answer;
    button.onclick = () => {
      if (index !== stop.correct) {
        $('#stop-feedback').textContent = 'Rileggi l’indizio della tappa e riprova.';
        return;
      }
      requestStopPhoto(stop, index);
    };
    $('#stop-answers').append(button);
  });
}

function requestStopPhoto(stop, answer) {
  show(`<h2>Condividi una foto della tappa</h2><p>${stop.title}</p>
    <form id="stop-photo-form">
      <label>Nome o soprannome <input name="author" maxlength="40" required></label>
      <label>Foto della tappa <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required></label>
      <label>Didascalia (facoltativa) <textarea name="caption" rows="2" maxlength="500"></textarea></label>
      <label><input name="consent" type="checkbox" required> Acconsento a pubblicare la foto e il soprannome nella Community.</label>
      <p>Usa una foto che puoi condividere pubblicamente.</p>
      <p id="stop-photo-status" role="status"></p>
      <button class="button yellow" type="submit">Pubblica e completa · +${stop.points} XP</button>
    </form>`);
  const form = $('#stop-photo-form');
  form.onsubmit = async event => {
    event.preventDefault();
    const status = form.querySelector('#stop-photo-status');
    const button = form.querySelector('[type=submit]');
    const data = new FormData(form);
    button.disabled = true;
    status.textContent = 'Caricamento della foto…';
    try {
      const photo = await photoData(data.get('photo'));
      if (!photo) throw new Error('Scegli una foto da caricare.');
      const response = await fetch('/api/community', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          stop:stop.id, answer,
          author:data.get('author'), town:stop.town, kind:'Esperienza',
          title:stop.title, body:data.get('caption').trim() || 'Una foto dalla tappa «'+stop.title+'».', photo
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Pubblicazione non riuscita.');
      try {
        const key = 'berici-contributi';
        const controls = JSON.parse(localStorage.getItem(key) || '[]');
        if (result.id && result.secret) controls.push([result.id,result.secret]);
        localStorage.setItem(key,JSON.stringify(controls));
      } catch {}
      if (!state.done.includes(stop.id)) state.done.push(stop.id);
      renderJourney();
      renderStop(activeStop);
      if (result.alreadyCompleted && form.isConnected && modal.open) {
        show('<h2>Tappa già completata</h2><p>La tappa risulta già nel tuo profilo.</p>');
        return;
      }
      if (form.isConnected && modal.open) show(`<h2>Tappa completata</h2><p>Foto pubblicata · +${stop.points} XP</p><p>Totale nel passaporto: ${totalXP()} XP.</p><a class="button yellow" href="/community">Vedi la Community</a><button class="button" onclick="closeModal()">Torna al percorso</button>`);
    } catch (error) {
      status.textContent = error.message || 'Caricamento non riuscito. Riprova.';
      button.disabled = false;
    }
  };
}

function openStopQR(stop) {
  show(`<h2>${stop.title}</h2><p>Inquadra il QR per aprire l’incarico sul telefono.</p><img width="260" height="260" src="assets/qr-${stop.id}.png" alt="QR per ${stop.title}"><p><a href="assets/qr-${stop.id}.png" download>Scarica il QR</a></p>`);
}

function stopMapPopup(stop) {
  const panel = document.createElement('article');
  panel.className = 'stop-map-popup';
  const position = stops.indexOf(stop) + 1;
  panel.innerHTML = `<span class="eyebrow">Tappa ${position} · ${stop.town}</span>
    <h3>${stop.title}</h3>
    <p>${stop.description}</p>
    <div class="stop-map-actions">
      <button type="button" class="button yellow" data-open-stop></button>
      <button type="button" class="button" data-open-qr>Mostra QR</button>
    </div>
    <a class="stop-osm-link" href="https://www.openstreetmap.org/?mlat=${stop.coords[0]}&amp;mlon=${stop.coords[1]}#map=17/${stop.coords.join('/')}" target="_blank" rel="noopener">Apri il punto su OpenStreetMap</a>`;
  const task = panel.querySelector('[data-open-stop]');
  task.textContent = state.done.includes(stop.id) ? 'Rivedi incarico' : `Apri incarico · +${stop.points} XP`;
  task.onclick = () => openStop(stop);
  panel.querySelector('[data-open-qr]').onclick = () => openStopQR(stop);
  return panel;
}

function renderStop(stop) {
  activeStop = stop;
  const stopPhotos = {incompiuta: 'brendola-incompiuta', rocca: 'brendola-rocca'};
  const photo = stopPhotos[stop.id];
  document.querySelectorAll('[data-stop]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.stop === stop.id)));
  $('#placecard').innerHTML = `${photo ? `<img class="stop-photo" src="assets/${photo}.jpg" alt="${stop.title}">` : ''}<span class="eyebrow">${stop.town} · ${stop.theme}</span><h3>${stop.title}</h3><p>${stop.description}</p><div class="stop-actions"><a class="button yellow" href="#tappa-${stop.id}">${state.done.includes(stop.id) ? 'Rivedi incarico' : `Incarico · +${stop.points} XP`}</a><button type="button" id="show-stop-qr">Mostra QR della tappa</button></div>`;
  $('#show-stop-qr').onclick = () => openStopQR(stop);
  if (map && markerById.has(stop.id)) {
    const marker = markerById.get(stop.id);
    marker.openTooltip();
    map.panInside(stop.coords, {padding:[30,30]});
  }
}

const mapInterests = [
  {town:'Brendola', title:'Chiesa di San Michele Arcangelo', coords:[45.47193,11.45917], description:'Una sosta nel borgo alto per osservare la chiesa, il campanile e la piazza.'},
  {town:'Brendola', title:'Vo’ di Brendola', coords:[45.45646,11.44522], description:'Una sosta nella frazione per osservare il passaggio tra l’abitato e la campagna.'},
  {town:'Val Liona', title:'San Germano dei Berici', coords:[45.40270,11.47230], description:'Una sosta nel centro abitato per leggere il rapporto tra il paese e il fondovalle.'},
  {town:'Val Liona', title:'Villa del Ferro', coords:[45.38611,11.47028], description:'Una sosta nella parte meridionale della valle, tra l’abitato e il paesaggio agricolo.'}
];

function showMapInterests(shown) {
  const list = $('#map-interest-stops');
  list.hidden = shown.length === 0;
  const items = list.querySelector('ol');
  items.replaceChildren();
  for (const point of shown) {
    const number = stops.length + mapInterests.indexOf(point) + 1;
    const card = document.createElement('article');
    card.className = 'stop-map-popup';
    card.innerHTML = `<span class="eyebrow">Sosta ${number} · ${point.town}</span><h3>${point.title}</h3><p>${point.description}</p><a href="https://www.openstreetmap.org/?mlat=${point.coords[0]}&amp;mlon=${point.coords[1]}#map=17/${point.coords.join('/')}" target="_blank" rel="noopener">Apri su OpenStreetMap</a>`;
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button';
    button.textContent = number + '. ' + point.title;
    item.append(button);
    items.append(item);
    const marker = markerLayer ? L.marker(point.coords, {
      icon:L.divIcon({className:'route-pin route-pin-interest',html:String(number),iconSize:[28,28]}),
      title:point.title, alt:point.title
    }).addTo(markerLayer).bindPopup(card) : null;
    button.onclick = () => {
      $('#placecard').replaceChildren(card.cloneNode(true));
      marker?.openPopup();
    };
  }
}

function updateMap() {
  const interests = shortRoute ? [] : mapInterests.filter(point => !activeTown || point.town === activeTown);
  if (typeof L === 'undefined') {
    showMapInterests(interests);
    return;
  }
  if (!map) {
    itineraryMap.replaceChildren();
    map = L.map(itineraryMap, {scrollWheelZoom:false});
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    markerLayer = L.layerGroup().addTo(map);
  }
  markerLayer.clearLayers();
  markerById.clear();
  showMapInterests(interests);
  const shown = pageTown ? pageStops : !activeTown || focusTowns.includes(activeTown) ? stops : [];
  if (!shown.length) {
    map.setView([45.435,11.517],11);
    return;
  }
  L.polyline(shown.map(stop => stop.coords), {color:'#5d4c16',weight:4,dashArray:'6 10',interactive:false}).addTo(markerLayer);
  shown.forEach((stop) => {
    const marker = L.marker(stop.coords, {
      icon:L.divIcon({className:'route-pin',html:String(stops.indexOf(stop) + 1),iconSize:[32,32]}),
      title:stop.title, alt:stop.title
    }).bindTooltip(stop.title).addTo(markerLayer);
    marker.bindPopup(() => stopMapPopup(stop), {maxWidth:300, minWidth:180});
    marker.on('popupopen', () => renderStop(stop));
    markerById.set(stop.id, marker);
  });
  const primary = activeTown ? shown.filter(stop => stop.town === activeTown) : shown;
  map.fitBounds([...primary, ...interests].map(stop => stop.coords), {padding:[30,30],maxZoom:15});
}

function selectTown(town) {
  if (!townHeading) return;
  activeTown = town;
  const board = document.querySelector("#board-map");
  board.dataset.focusTown = town === "Brendola" ? "brendola" : town === "Val Liona" ? "liona" : "";
  setAlbum(town === 'Brendola' ? 'brendola' : town === 'Val Liona' ? 'liona' : '');
  const featured = focusTowns.includes(town);
  const title = town === 'Brendola' ? 'Brendo.là' : town === 'Val Liona' ? 'Vai.liona' : town || 'Da Brendola a Val Liona';
  townHeading.textContent = shortRoute ? 'Dal centro all’Incompiuta' : title;
  territoryDescription.textContent = shortRoute ? 'Due tappe: il centro di Brendola e la chiesa dell’Incompiuta.' : town === 'Brendola'
    ? 'Dal centro all’Incompiuta e alla Rocca dei Vescovi. Le prime due tappe valgono insieme 100 XP.'
    : town === 'Val Liona'
      ? 'Dalle Acque di Grancona a Pederiva, passando per il patrimonio della civiltà contadina.'
      : town ? 'Scheda in preparazione. Il percorso pilota con incarichi QR collega Brendola e Val Liona.'
      : 'Sei tappe tra patrimonio, paesaggio e comunità. Completa il percorso pilota per arrivare a 500 XP.';
  $('#route-stops').hidden = Boolean(town && !featured);
  $('#transport').hidden = Boolean(pageTown || (town && !featured));
  updateMap();
  if (!town || featured) {
    renderStop(stops.find(stop => stop.town === town) || stops[0]);
  } else {
    const query = encodeURIComponent(town === 'Agugliano' ? town : town.replace('Barbarano-Mossano','Barbarano Mossano') + ', Vicenza');
    const note = town === 'Agugliano' ? '<p>Agugliano è in provincia di Ancona. Il nome è riportato come nell’elenco del progetto.</p>' : '';
    $('#placecard').innerHTML = `<h3>${town}</h3>${note}<p><a href="https://www.openstreetmap.org/search?query=${query}" target="_blank" rel="noopener">Cerca il comune su OpenStreetMap</a></p><p><a href="/esplora">Torna alle tappe del percorso pilota</a></p>`;
  }
  options.querySelectorAll('a').forEach(link => {
    if (link.dataset.town === town) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}

for (const town of towns) {
  const link = document.createElement('a');
  link.href = townPages[town] || '/esplora#comune-' + encodeURIComponent(town);
  link.dataset.town = town;
  link.textContent = town;
  if (focusTowns.includes(town)) link.className = 'featured-town';
  options.append(link);
}

options.addEventListener('click', event => {
  if (event.target.closest('a')) menu.open = false;
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) menu.open = false;
});
menu.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});

if ($('#route-stops')) $('#route-stops').innerHTML = pageStops.map(stop => `<li><button type="button" data-stop="${stop.id}" aria-pressed="false"><span class="stop-number">${stops.indexOf(stop)+1}</span><span>${stop.title}<small>${stop.town}</small></span><strong data-stop-status="${stop.id}"></strong></button></li>`).join('');
$('#route-stops')?.addEventListener('click', event => {
  const selected = event.target.closest('[data-stop]');
  if (!selected) return;
  const stop = pageStops.find(item => item.id === selected.dataset.stop);
  if (!stop) return;
  renderStop(stop);
  markerById.get(stop.id)?.openPopup();
});
if ($('#extra-grid')) $('#extra-grid').innerHTML = extras.map(item => `<article><span class="eyebrow">${item.theme} · +${item.points} XP</span><h3>${item.title}</h3><p>${item.task}</p><button class="button" data-extra="${item.id}"></button></article>`).join('');
$('#extra-grid')?.addEventListener('click', event => {
  const item = extras.find(extra => extra.id === event.target.dataset.extra);
  if (!item || !requireProfile()) return;
  show(`<h2>${item.title}</h2><p>${item.task}</p><p>Conferma dopo aver svolto l’attività. Il completamento è autodichiarato.</p><button class="button yellow" id="confirm-extra">Confermo · +${item.points} XP</button>`);
  $('#confirm-extra').onclick = async event => {
    event.currentTarget.disabled = true;
    try {
      await recordMission(item.id);
      closeModal();
      toast('Incarico completato. +' + item.points + ' XP!');
    } catch (error) {
      $('#confirm-extra').disabled = false;
      toast(error.message);
    }
  };
});

function showRouteFromURL() {
  let hash;
  try { hash = decodeURIComponent(location.hash.slice(1)); } catch { return; }
  if (hash.startsWith('tappa-')) {
    const stop = stops.find(item => item.id === hash.slice(6));
    if (!stop) return;
    if (pageTown !== stop.town || !pageStops.includes(stop)) {
      location.replace(townPages[stop.town] + location.hash);
      return;
    }
    renderStop(stop);
    openStop(stop);
    return;
  }
  const town = hash.startsWith('comune-') ? hash.slice(7) : {'esplora-brendola':'Brendola','esplora-liona':'Val Liona'}[hash];
  if (Object.hasOwn(townPages, town) && pageTown !== town) {
    location.replace(townPages[town]);
  } else if (towns.includes(town) && !pageTown) {
    if (!townHeading) location.replace('/esplora' + location.hash);
    else selectTown(town);
  } else if (location.pathname === '/') {
    const legacy = {esplora:'/esplora', missioni:'/missioni', premi:'/ricompense', comunita:'/community'};
    if (legacy[hash]) location.replace(legacy[hash]);
  }

}

$('#placecard')?.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#tappa-"]');
  if (link && link.hash === location.hash) {
    event.preventDefault();
    openStop(activeStop);
  }
});
window.addEventListener('hashchange', showRouteFromURL);
selectTown(pageTown);
renderJourney();
loadProfile().then(showRouteFromURL);
