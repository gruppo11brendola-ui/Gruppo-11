const $=s=>document.querySelector(s);let state;try{state=JSON.parse(localStorage.getItem('brendola-v1'))||{done:[],interests:[],redeemed:[]}}catch{state={done:[],interests:[],redeemed:[]}}state.done=[];const modal=$('#modal');const photos=[['IMG_7732','Patrimonio'],['IMG_7733','Paesaggio'],['IMG_7743','Patrimonio'],['IMG_7747','Patrimonio'],['IMG_7751','Paesaggio'],['IMG_7780','Patrimonio'],['IMG_7784','Paesaggio'],['IMG_7796','Patrimonio'],['IMG_7819','Patrimonio'],['IMG_7820','Paesaggio'],['IMG_7838','Paesaggio'],['IMG_7845','Paesaggio'],['IMG_7853','Paesaggio'],['IMG_7872','Acqua'],['IMG_7885','Acqua'],['IMG_7886','Paesaggio'],['IMG_7906','Paesaggio'],['IMG_7912','Paesaggio'],['IMG_7938','Paesaggio']];function save(){try{const local=JSON.parse(localStorage.getItem('brendola-v1')||'{}');local.interests=state.interests;localStorage.setItem('brendola-v1',JSON.stringify(local))}catch{toast('Salvataggio locale non disponibile in questo browser.')}}function toast(s){$('#toast').textContent=s;$('#toast').style.display='block';clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>$('#toast').style.display='none',4500)}function show(html){$('#modalcontent').innerHTML=html;if(!modal.open)modal.showModal()}function closeModal(){modal.close();speechSynthesis.cancel()}modal.addEventListener('close',()=>speechSynthesis.cancel());modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});async function complete(id) {
  if (!requireProfile() || state.done.includes(id)) return;
  try {
    await recordMission(id);
    toast('Missione completata. +50 XP al tuo passaporto!');
  } catch (error) { toast(error.message); }
}
function render(){[['quiz','quizbtn'],['care','carebtn'],['audio','audiobtn']].forEach(([id,btn])=>{if(state.done.includes(id)&&$('#'+btn))$('#'+btn).innerHTML='Completata ✓ <span>Rivedi ↗</span>'});if(typeof renderJourney==='function')renderJourney()}const brendolaPhotos = [
  ['brendola-rocca', 'Patrimonio', 'Rocca dei Vescovi'],
  ['brendola-borgo', 'Panorami', 'Veduta del borgo alto e della Rocca'],
  ['brendola-incompiuta', 'Patrimonio', 'L’Incompiuta'],
  ['brendola-san-michele', 'Patrimonio', 'Chiesa di San Michele Arcangelo'],
  ['brendola-veduta', 'Panorami', 'Veduta aerea di Brendola'],
  ['brendola-vigneti', 'Panorami', 'Vigneti e colline di Brendola'],
  ['brendola-sentieri', 'Paesaggio', 'Segnaletica dei sentieri nel bosco'],
  ['brendola-aereo', 'Patrimonio', 'Aereo esposto con la Rocca sullo sfondo'],
  ['brendola-panorama', 'Panorami', 'Veduta sulla valle dalle mura']
];
const valLionaPhotos = photos.map(([id, category]) => [id, category, category + ' di Val Liona']);
let albumTown = '';
let visiblePhotos = [];

function setAlbum(town) {
  albumTown = town;
  document.querySelectorAll('[data-album]').forEach(button => {
    const active = button.dataset.album === town;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  galleryFilter();
}

function galleryFilter(category = 'Tutti') {
  if (!$('#gallery')) return;
  document.querySelectorAll('#filters button').forEach(button => {
    button.classList.toggle('active', button.dataset.filter === category);
  });
  const catalog = [
    ...(albumTown !== 'liona' ? brendolaPhotos.map(photo => [...photo, 'Brendola']) : []),
    ...(albumTown !== 'brendola' ? valLionaPhotos.map(photo => [...photo, 'Val Liona']) : [])
  ];
  visiblePhotos = catalog.filter(([, type]) => category === 'Tutti' || category === type);
  $('#gallery').innerHTML = visiblePhotos.map(([id, type, title, town], index) =>
    `<button class="photo" type="button" onclick="openPhoto(${index})"><img loading="lazy" src="assets/${id}.jpg" alt=""><span>${title}</span><small>${town} · ${type}</small></button>`
  ).join('') || '<p>Nessuna foto in questa categoria.</p>';
}
document.querySelectorAll('#filters button').forEach(button => button.onclick = () => galleryFilter(button.dataset.filter));
document.querySelectorAll('[data-album]').forEach(button => button.onclick = () => setAlbum(button.dataset.album));

function openPhoto(index) {
  const [id, category, title, town] = visiblePhotos[index];
  const count = visiblePhotos.length;
  show(`<span class="eyebrow">${town} · ${category} · ${index + 1} / ${count}</span><h2>${title}</h2><img src="assets/${id}.jpg" alt="${title}">${count > 1 ? `<div class="photo-controls"><button onclick="openPhoto(${(index + count - 1) % count})">Precedente</button><button onclick="openPhoto(${(index + 1) % count})">Successiva</button></div>` : ''}`);
}
const questions=[['Che cosa racconta il paesaggio rurale?',['Solo la vegetazione spontanea','Le relazioni tra natura e attività umane','Soltanto i confini comunali'],1],['Quale gesto aiuta a tutelare un ambiente naturale?',['Seguire i percorsi consentiti e portare via i propri rifiuti','Raccogliere piante come ricordo','Aprire scorciatoie nella vegetazione'],0],['Come sostieni la vita economica del territorio?',['Acquistando dalle attività locali','Limitandoti a scattare una foto','Evitando di incontrare chi ci abita'],0]];let q=0;function openQuiz(){if (!requireProfile()) return;q=0;quizQuestion()}function quizQuestion(){let x=questions[q];show(`<span class="eyebrow">MISSIONE CONOSCENZA / ${q+1} DI 3</span><h2>${x[0]}</h2>${x[1].map((v,i)=>`<button class="choice" onclick="answer(${i})">${v}</button>`).join('')}<p id="feedback" role="status"></p>`)}function answer(i){if(i!==questions[q][2]){$('#feedback').textContent='Riprova. Pensa alle relazioni e alla cura dei luoghi.';return}q++;if(q<questions.length)quizQuestion();else{complete('quiz');show('<span class="eyebrow">MISSIONE COMPLETATA / +50 XP</span><h2>Occhi nuovi.<br>Nuove possibilità.</h2><p>Hai fatto il primo passo. Ora porta la tua curiosità sul territorio.</p><button class="button yellow" onclick="closeModal()">Torna all’avventura ↗</button>')}}function openCare(){if (!requireProfile()) return;show(`<span class="eyebrow">MISSIONE TUTELA / +50 XP</span><h2>Il rispetto si vede<br>dai piccoli gesti.</h2><p>Un impegno personale da portare con te nella prossima uscita.</p><label><input type="checkbox" class="pledge">Resto sui percorsi consentiti e rispetto proprietà e indicazioni.</label><label><input type="checkbox" class="pledge">Porto via i miei rifiuti e lascio intatti piante e habitat.</label><label><input type="checkbox" class="pledge">Rispetto chi abita qui, i suoi spazi e la tranquillità dei luoghi.</label><button class="button yellow" onclick="pledge()">Confermo il mio impegno ↗</button><p id="feedback" role="status"></p>`)}function pledge(){if([...document.querySelectorAll('.pledge')].every(c=>c.checked)){complete('care');closeModal()}else $('#feedback').textContent='Seleziona tutti e tre gli impegni per completare la missione.'}const audioText='Il territorio si scopre rallentando. Tra Brendola e Val Liona, osserva come le colline incontrano i campi, come le strade collegano gli insediamenti e come i margini dei boschi disegnano il paesaggio. Le architetture e i percorsi custodiscono le tracce di chi ha abitato questi luoghi. Il tuo viaggio può contribuire a mantenerli vivi: rispetta gli accessi, segui le indicazioni e scegli di incontrare le attività locali.';function openAudio(){if (!requireProfile()) return;show(`<span class="eyebrow">AUDIORACCONTO / PAESAGGIO</span><h2>Prima di partire,<br>mettiti in ascolto.</h2><p>${audioText}</p><button class="button yellow" onclick="playAudio()">▶ Ascolta</button><button class="button" onclick="speechSynthesis.cancel()">■ Ferma</button><button class="button" onclick="complete('audio');closeModal()">Ho letto o ascoltato · Completa +50 XP</button><p class="caption">Voce sintetica del browser. I racconti specifici sui monumenti saranno sviluppati con contenuti verificati.</p>`)}function playAudio(){if(!('speechSynthesis' in window)){toast('Leggi la trascrizione per completare la missione.');return}speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(audioText);u.lang='it-IT';u.rate=.9;speechSynthesis.speak(u)}function interest(name){if(!state.interests.includes(name)){state.interests.push(name);save();toast('Interesse salvato nel tuo passaporto. Il calendario è in progettazione.')}else toast('Hai già salvato questa proposta nel tuo passaporto.')}function resetProgress(){show('<h2>Ricominciare?</h2><p>Puoi azzerare missioni e interessi salvati su questo dispositivo.</p><button class="button yellow" onclick="state={done:[],interests:[],redeemed:[]};save();localStorage.removeItem(&quot;berici-mappa-risposte&quot;);location.reload()">Azzera i progressi</button>')}galleryFilter();render();
