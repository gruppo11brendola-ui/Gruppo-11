let signedIn = false;
let profileReady = false;

function signInLink() {
  const returnTo = location.pathname + location.search + location.hash;
  return '/signin-with-chatgpt?return_to=' + encodeURIComponent(returnTo);
}

function requireProfile() {
  if (signedIn) return true;
  show(`<h2>Accedi al tuo profilo</h2><p>Accedi con ChatGPT per completare gli incarichi, salvare gli XP e vedere le ricompense sbloccate.</p><a class="button yellow" target="_top" href="${signInLink()}">Accedi con ChatGPT</a>`);
  return false;
}

async function profileRequest(activity) {
  const response = await fetch('/api/profile', activity ? {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({activity})
  } : {});
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || 'Accedi di nuovo per salvare i progressi.');
  return payload;
}

function renderProfile() {
  const box = $('#profile-content');
  if (!box) return;
  if (!profileReady) {
    box.textContent = 'Profilo temporaneamente non disponibile. Ricarica la pagina per riprovare.';
    return;
  }
  if (!signedIn) {
    box.innerHTML = '<p>Accedi per completare le tappe e ritrovare i tuoi progressi anche su un altro dispositivo.</p><a class="button yellow" target="_top" href="/signin-with-chatgpt?return_to=%2Fprofilo">Accedi con ChatGPT</a>';
    return;
  }
  const done = stops.filter(stop => state.done.includes(stop.id));
  box.innerHTML = `<p><strong>${totalXP()} XP</strong> · ${done.length} di ${stops.length} tappe completate</p>${done.length ? '<ul>'+done.map(stop=>'<li>'+stop.title+'</li>').join('')+'</ul>' : '<p>Scegli un percorso per cominciare.</p>'}<div class="profile-actions"><a class="button yellow" href="/esplora">Scegli un percorso</a><a class="button" href="/ricompense">Vedi le ricompense</a><a href="/signout-with-chatgpt?return_to=%2Fprofilo" target="_top">Esci</a></div>`;
}

async function loadProfile() {
  try {
    const profile = await profileRequest();
    signedIn = profile.signedIn;
    state.done = profile.done || [];
    profileReady = true;
  } catch {
    state.done = [];
  }
  render();
  renderProfile();
}

async function recordMission(id) {
  if (!requireProfile() || state.done.includes(id)) return;
  const profile = await profileRequest(id);
  state.done = profile.done;
  render();
  renderProfile();
}
