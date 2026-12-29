"""Package the standalone Audi atlas for a static host; no server or build tools required."""
from pathlib import Path
import os
import shutil
import re

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'dist' / 'pages'
CAR = 'audi-a6-2013'


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name in ('js', 'lib', 'data'):
        shutil.copytree(ROOT / name, OUT / name, dirs_exist_ok=True)
    for name in ('app.css', 'LICENSE', 'LICENSE-CC-BY-SA', 'THIRD-PARTY.md'):
        shutil.copy2(ROOT / name, OUT / name)
    (OUT / 'cars').mkdir(exist_ok=True)
    shutil.copy2(ROOT / 'cars' / 'index.js', OUT / 'cars' / 'index.js')
    shutil.copytree(ROOT / 'cars' / CAR, OUT / 'cars' / CAR, dirs_exist_ok=True)
    for model in (OUT / 'cars' / CAR / 'model').glob('*.glb.txt'):
        if model.read_bytes().startswith(b'version https://git-lfs'):
            raise RuntimeError(f'Model is an LFS pointer: {model.name}')
    for module in OUT.rglob('*.js'):
        for target in re.findall(r'''(?:\bfrom\s*|\bimport\s*)['"](\.[^'"]+)['"]''', module.read_text(encoding='utf-8')):
            if not (module.parent / target.split('?')[0]).is_file():
                raise RuntimeError(f'Missing static dependency: {module.relative_to(OUT)} -> {target}')
    (OUT / '.nojekyll').touch()
    (OUT / 'index.html').write_text('''<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Audi A6 Garage</title>
<meta http-equiv="refresh" content="0;url=cars/audi-a6-2013/atlas.html">
</head><body><p><a href="cars/audi-a6-2013/atlas.html">Abrir Audi A6 Garage</a></p></body></html>
''', encoding='utf-8')
    # Keep the module graph and models on one release when a browser has an older cache.
    revision = os.environ.get('GITHUB_SHA', 'preview')[:12]
    asset = re.compile(r"""(['"`])(\.[^'"`\n]+?\.(?:js|css))(?:\?[^'"`\n]*)?\1""")
    for page in [*OUT.rglob('*.js'), *OUT.rglob('*.html')]:
        text = page.read_text(encoding='utf-8')
        text = asset.sub(lambda m: m[1]+m[2]+'?v='+revision+m[1], text)
        if page == OUT / 'index.html':
            text = text.replace('atlas.html', 'atlas.html?v='+revision)
        page.write_text(text, encoding='utf-8')
    print(f'Static site ready: {OUT} (revision {revision})')


if __name__ == '__main__':
    main()
