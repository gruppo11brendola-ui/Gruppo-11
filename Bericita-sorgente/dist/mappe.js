const gallery = document.querySelector('#shared-maps');
const status = document.querySelector('#route-map-status');

function renderMaps(posts) {
  gallery.replaceChildren();
  for (const post of [...posts, ...examples]) {
    if (post.kind !== 'Percorso' || !post.route) continue;
    const stages = routeStages(post.route);
    if (stages.length < 2) continue;
    const card = document.createElement('article');
    card.id = 'percorso-' + post.id;
    const meta = document.createElement('span');
    meta.className = 'eyebrow';
    meta.textContent = post.town + (post.comments ? ' · Esempio' : ' · Dalla Community');
    const title = document.createElement('h2');
    title.textContent = post.title;
    const author = document.createElement('p');
    author.textContent = post.author;
    card.append(meta,title,author,createRouteDiagram(stages));
    gallery.append(card);
  }
  const id = location.hash.slice(1);
  if (id) document.getElementById(id)?.scrollIntoView();
}

async function loadMaps() {
  renderMaps([]);
  try {
    const response = await fetch('/api/community?kind=Percorso');
    if (!response.ok) throw new Error();
    renderMaps(await response.json());
  } catch {
    status.textContent = 'I percorsi condivisi sono temporaneamente indisponibili. Puoi consultare gli esempi qui sotto.';
  }
}

loadMaps();
