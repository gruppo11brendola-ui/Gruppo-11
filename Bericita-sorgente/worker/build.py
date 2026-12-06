from pathlib import Path
import base64
import json
import subprocess
import sys
from pages import site_pages

root = Path('dist')
pages = [*root.glob('*.html'), *root.glob('*.css'), *root.glob('*.js'), *sorted((root / 'assets').iterdir())]
assets = {}
for path in pages:
    content = path.read_bytes()
    if '--originali' not in sys.argv and path.suffix == '.jpg' and path.name != 'mappa-progetto.jpg':
        content = subprocess.check_output(['convert', str(path), '-auto-orient', '-resize', '1350x1350>', '-strip', '-quality', '78', 'jpeg:-'])
    assets['/' + path.relative_to(root).as_posix()] = base64.b64encode(content).decode('ascii')
for path, page in site_pages((root / 'index.html').read_text()):
    assets[path] = base64.b64encode(page.encode()).decode('ascii')
output = root / 'server' / 'index.js'
output.parent.mkdir(exist_ok=True)
output.write_text(Path('worker/index.mjs').read_text() + '\nconst assets = ' + json.dumps(assets) + ';\n')
