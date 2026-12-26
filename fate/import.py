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


# Hand-measured centres and crop widths on a uniform 120 × 150 preview.
# These are deliberately independent of the full-body animation landmarks.
portrait = {
    'aRankAdventurer': (52, 20, 35), 'alchemyArtisan': (58, 42, 82),
    'alisa': (86, 36, 39), 'alto': (51, 28, 32), 'am': (58, 43, 51),
    'ancientDragon': (78, 42, 69), 'archWizard': (53, 24, 33),
    'archer': (56, 25, 37), 'archmage': (52, 36, 46), 'armoredWereboar': (78, 38, 67),
    'ashenThroneDemon': (64, 44, 55), 'bahamut': (58, 44, 57),
    'baranikuOtoko': (61, 17, 32), 'baranikuo': (62, 14, 29),
    'basilisk': (73, 36, 78), 'bearKid': (62, 19, 39), 'bearyu': (85, 34, 51),
    'behemoth': (75, 39, 74), 'champion': (63, 45, 58), 'championRobot': (56, 12, 30),
    'chimera': (73, 52, 64), 'cragGoat': (68, 42, 72), 'crimsonDragon': (54, 56, 76),
    'darkAdept': (71, 46, 81), 'darkFelica': (71, 30, 32), 'darkKnight': (56, 16, 26),
    'dragonFelica': (66, 38, 38), 'dragoon': (56, 37, 42), 'dreamTapir': (76, 42, 81),
    'eclipseBladeDemon': (66, 39, 35), 'endwinterEmperor': (50, 36, 40),
    'endwinterEmperorExposed': (58, 41, 43), 'esterKun': (55, 28, 30),
    'felica': (51, 32, 50), 'fenrir': (73, 32, 62), 'gemPrincessHuman': (60, 33, 55),
    'gemPrincessLion': (46, 40, 60), 'gladomThorn': (65, 43, 79), 'goreShin': (69, 36, 57),
    'griffin': (66, 21, 43), 'hawkeye': (43, 36, 57), 'heavyKnight': (50, 15, 27),
    'heiseiGyaru': (59, 24, 35), 'heroFelica': (53, 34, 31), 'heroInTraining': (59, 29, 48),
    'highPriest': (57, 35, 44), 'holyBeast': (43, 48, 79), 'humbaba': (61, 46, 76),
    'ikemen': (57, 24, 51), 'jinmenBall': (61, 74, 113),
    'junshou': (59, 25, 35), 'kai': (49, 27, 47), 'konyan': (63, 62, 84),
    'lancer': (55, 22, 35), 'linea': (42, 42, 34), 'lordKnight': (53, 21, 28),
    'lrFelica': (51, 36, 36), 'luck': (63, 36, 56), 'lunarDrakeKnight': (68, 35, 69),
    'mage': (59, 24, 32), 'matchmakerBaku': (54, 35, 70), 'merchant': (56, 24, 49),
    'mimic': (55, 55, 99), 'minotaur': (51, 21, 44), 'mirei': (51, 25, 34),
    'mirrorDragon': (62, 24, 37), 'moeka': (61, 16, 33), 'monsterRaiou': (58, 35, 39),
    'moonTideSiren': (51, 22, 51), 'mossSlime': (63, 64, 102), 'murata': (68, 44, 78),
    'nightDragon': (85, 41, 59), 'noah': (44, 43, 41), 'noxia': (52, 21, 32),
    'obsidianGolem': (61, 34, 47), 'ogre': (57, 32, 58), 'ohMyGod': (60, 66, 114),
    'orc': (53, 36, 58), 'paladin': (54, 24, 30), 'preacher': (53, 51, 77),
    'priest': (54, 22, 34), 'raiou': (66, 47, 42), 'ranger': (49, 25, 33),
    'reactorSaur': (87, 36, 64), 'rockHermitCrab': (65, 67, 92),
    'sage': (56, 20, 32), 'shunri': (70, 20, 33), 'silverBlueDragon': (51, 47, 71),
    'silverWolfDrake': (59, 26, 51), 'sparkLizard': (73, 60, 84), 'spellblade': (50, 21, 34),
    'spiceAlchemist': (79, 39, 80), 'stormDragon': (57, 43, 59), 'stretchman': (49, 36, 31),
    'sugurun': (64, 38, 46), 'superIkemen': (61, 21, 45), 'superPi': (61, 35, 55),
    'superPiBeast': (66, 24, 49), 'superPiSword': (68, 18, 43), 'swordsman': (52, 22, 34),
    'taisei': (64, 33, 46), 'takaomin': (60, 45, 72), 'thief': (51, 22, 41),
    'thunderhornBeast': (75, 48, 75), 'uko': (59, 21, 44), 'unbrokenPact': (61, 42, 47),
    'unbrokenPactHuman': (58, 39, 70), 'urBaranikuo': (60, 24, 48), 'wearyMan': (56, 26, 51),
    'wereboar': (70, 24, 58), 'wildSlime': (85, 63, 60), 'worldKing': (65, 25, 47),
    'wyvern': (79, 39, 61), 'yuten': (57, 17, 29),
}


def make_portrait(source):
    name = source.stem
    slug = re.sub('([A-Z])', r'-\1', name).lower()
    cards = sorted((game / 'card-art').glob(slug + '-v?.*'))
    image = cards[-1] if cards else source
    width, height = map(int, subprocess.check_output(
        ['magick', 'identify', '-ping', '-format', '%w %h', str(image)], text=True).split())
    cx, cy, size = portrait[name]
    side = min(width, height, round(width * size / 120))
    left = max(0, min(width-side, round(cx*width/120-side/2)))
    top = max(0, min(height-side, round(cy*height/150-side/2)))
    subprocess.run(['magick', str(image), '-crop', f'{side}x{side}+{left}+{top}', '+repage',
                    '-strip', '-resize', '128x128', '-unsharp', '0x0.7+0.45+0.015',
                    '-quality', '88', str(out / f'face-{name}.webp')], check=True)


with ThreadPoolExecutor(max_workers=4) as pool:
    list(pool.map(make_portrait, sorted((game / 'field-art').glob('*.webp'))))
if '--portraits' in sys.argv[2:]:
    sys.exit(0)


scenery = ['story-art/road', 'battle-art/gate', 'story-art/library',
           'pack-art/seal', 'battle-art/arena']
for i, path in enumerate(scenery):
    encode(game / (path + '.webp'), f'bg{i}', 960, 84)
encode(game / 'character-art/dragon-felica-star-tomb-card.webp', 'hero', 1080, 82)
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
    # Avoid another lossy encoding pass on models already sized for mobile.
    if src.stat().st_size <= 92_000:
        shutil.copyfile(src, out / src.name)
    else:
        encode(src, name, 576, 84)
    return name, config


with ThreadPoolExecutor(max_workers=4) as pool:
    poses.update(pool.map(actor, sorted((game / 'field-art').glob('*.webp'))))
(out / 'motion.json').write_text(json.dumps(poses, separators=(',', ':')), encoding='utf-8')
print(len(poses), "actors,", sum('layers' in pose for pose in poses.values()), "articulated")
