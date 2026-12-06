from pathlib import Path

def site_pages(template):
    header, rest = template.split('<main id="promozione">', 1)
    main, footer = rest.split('</main>', 1)
    header = header.replace('href="#"', 'href="/"').replace('href="#territori"', 'href="/#territori"')
    header = header.replace('href="#esplora"', 'href="/esplora"').replace('href="#missioni"', 'href="/missioni"').replace('href="#premi"', 'href="/ricompense"')
    footer = footer.replace('href="#"', 'href="/"')
    main = main.replace('href="#esplora-brendola"', 'href="/brendola"').replace('href="#esplora-liona"', 'href="/val-liona"')
    main = main.replace('href="#esplora"', 'href="/esplora"')
    home, rest = main.split('<section id="esplora"', 1)
    explore, rest = ('<section id="esplora"' + rest).split('<section id="missioni"', 1)
    missions, rest = ('<section id="missioni"' + rest).split('<section class="rewards"', 1)
    rewards, rest = ('<section class="rewards"' + rest).split('<section id="comunita"', 1)
    events, ending = ('<section id="comunita"' + rest).split('<section class="end"', 1)
    home += '<section class="end"' + ending
    picker = Path('dist/itinerari.html').read_text()
    profile = '<section class="itinerary-picker"><h1>Il tuo profilo</h1><div id="profile-content" aria-live="polite">Caricamento del passaporto…</div></section>'
    pages = {
        '/index.html': ('Berici.tà', home, ''),
        '/esplora': ('Percorsi · Berici.tà', picker + explore, ''),
        '/brendola': ('Brendo.là · Berici.tà', explore, 'Brendola'),
        '/val-liona': ('Vai.liona · Berici.tà', explore, 'Val Liona'),
        '/profilo': ('Profilo · Berici.tà', profile, ''),
        '/missioni': ('Missioni · Berici.tà', missions + events, ''),
        '/ricompense': ('Ricompense · Berici.tà', rewards, ''),
    }
    for path, (title, content, town) in pages.items():
        page_header = header.replace('<title>Berici.tà — Brendo.là e Vai.liona</title>', f'<title>{title}</title>')
        page_footer = footer if 'id="board-map"' in content else footer.replace('<script src="mappa.js"></script>', '')
        if town:
            start = content.index('<div class="tabs album-towns"')
            end = content.index('</div>', start) + len('</div>')
            content = content[:start] + content[end:]
            content = content.replace('<h3>Album dei Berici</h3>', f'<h3>Album di {town}</h3>')
            if town == 'Val Liona':
                content = content.replace('#tappa-centro', '#tappa-acque').replace('Inizia dal centro di Brendola', 'Inizia dalle Acque di Grancona')
        yield path, f'{page_header}<main id="promozione" data-town="{town}">{content}</main>{page_footer}'
