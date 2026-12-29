"""Package the standalone Audi atlas for a static host; no server or build tools required."""
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'dist' / 'pages'
CAR = 'audi-a6-2013'


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name in ('js', 'lib'):
        shutil.copytree(ROOT / name, OUT / name, dirs_exist_ok=True)
    for name in ('app.css', 'LICENSE', 'LICENSE-CC-BY-SA', 'THIRD-PARTY.md'):
        shutil.copy2(ROOT / name, OUT / name)
    (OUT / 'cars').mkdir(exist_ok=True)
    shutil.copy2(ROOT / 'cars' / 'index.js', OUT / 'cars' / 'index.js')
    shutil.copytree(ROOT / 'cars' / CAR, OUT / 'cars' / CAR, dirs_exist_ok=True)
    for model in (OUT / 'cars' / CAR / 'model').glob('*.glb.txt'):
        if model.read_bytes().startswith(b'version https://git-lfs'):
            raise RuntimeError(f'Model is an LFS pointer: {model.name}')
    (OUT / '.nojekyll').touch()
    (OUT / 'index.html').write_text('''<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Audi A6 Garage</title>
<meta http-equiv="refresh" content="0;url=cars/audi-a6-2013/atlas.html">
</head><body><p><a href="cars/audi-a6-2013/atlas.html">Abrir Audi A6 Garage</a></p></body></html>
''', encoding='utf-8')
    print(f'Static site ready: {OUT}')


if __name__ == '__main__':
    main()
