"""Build private art from a local, authorized checkout. No server access."""
import hashlib
import json
import re
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

root = Path(sys.argv[1]).resolve()
game = root / "game"
archive = root / "scripts/harness/model/field-705"
out = Path(__file__).resolve().parent / 'public/art'
out.mkdir(parents=True, exist_ok=True)


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def verified(path, digest):
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Model does not match rig: {path}")
    return path


def encode(src, name, maxsize, quality):
    target = out / f'{name}.webp'
    if not re.fullmatch('[A-Za-z0-9-]+', name):
        raise ValueError(name)
    subprocess.run(['magick', str(src), '-strip', '-resize', f'{maxsize}x{maxsize}>',
                    '-quality', str(quality), str(target)], check=True)
    if (target.stat().st_size > src.stat().st_size and
            src.stat().st_size < 80000):
        shutil.copyfile(src, target)


scenery = ['story-art/road', 'battle-art/gate', 'story-art/library',
           'pack-art/seal', 'battle-art/arena']
for i, path in enumerate(scenery):
    encode(game / (path + '.webp'), f'bg{i}', 960, 84)
shutil.copyfile(game / 'character-art/dragon-felica-star-tomb-card.webp', out / 'hero.webp')
for src in sorted((game / 'awakening-art').glob('*-special.webp')):
    id_ = re.sub(r'-([a-z])', lambda m: m[1].upper(), src.stem.removesuffix('-special'))
    encode(src, 'cut-' + id_, 800, 80)

figures = {}
for f in sorted(archive.glob('figures-*.json')):
    figures.update(read(f)['figures'])
poses = {}


def actor(src):
    name = src.stem
    config = {}
    cast = game / f'observatory/cast/{name}.json'
    if cast.is_file():
        info = read(cast)
        form = info.get('forms', {}).get(name, {})
        config = dict(period=info.get('period', 1), role=info.get('role'),
                      face=form.get('face'), grip=form.get('grip'), tip=form.get('tip'))
    fig = figures.get(name, {})
    if name in ('fenrir', 'ancientDragon'):
        src = verified(archive / src.name, fig['fieldModel'])
    layers = fig.get('layers', [])
    if layers and (name == 'gemPrincessLion' or all('cut' in l for l in layers)):
        config.update(size=fig['motion']['rig']['size'], layers=[])
        for layer in layers:
            part = {k: layer[k] for k in ['name', 'parent', 'pivot', 'cut', 'delay', 'swing',
                                          'tracks', 'box', 'behind'] if k in layer}
            if 'image' in layer:
                if not re.fullmatch('[a-zA-Z]+', part['name']):
                    raise ValueError(part['name'])
                image = f"{name}-{part['name']}.webp"
                shutil.copyfile(verified(archive / image, layer['image']), out / image)
            config['layers'].append(part)
    sword = game / f'examples/hd2d/{name}.json'
    if sword.is_file():
        rig = read(sword)['hd2d']['sword']
        rows = rig['sections'][5:]
        shape = [r[:2] for r in rows] + [r[2:4] for r in reversed(rows)]
        config.update(size=rig['size'], layers=[dict(
            name='blade', parent='body', pivot=rig['joints'][4:6], cut=shape,
            swing=0.6, tracks={'source': [[0, 0], [100, -2], [235, 11], [510, 0]]})])
    encode(src, name, 512, 80)
    return name, config


with ThreadPoolExecutor(max_workers=4) as pool:
    poses.update(pool.map(actor, sorted((game / 'field-art').glob('*.webp'))))
(out / 'motion.json').write_text(json.dumps(poses, separators=(',', ':')), encoding='utf-8')
print(len(poses), "actors,", sum('layers' in pose for pose in poses.values()), "articulated")
