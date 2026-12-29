"""Step 1 of the data build: read the prepared Wikipedia dump tables and write raw.json.

usage: extract.py WORKDIR OUT   (see README for how WORKDIR is made)
"""
import collections, json, re, subprocess, sys
from pathlib import Path

work, out = Path(sys.argv[1]), Path(sys.argv[2])
prompts = json.loads(subprocess.check_output(
    ['node', '-e', "import(process.argv[1]).then(m=>console.log(JSON.stringify(m.default)))", str(Path(__file__).with_name('prompts.mjs').resolve())]))
DEPTH = 6
# Subcategories that are about something other than the vehicles, ships or weapons themselves.
SKIP = re.compile(r'(people|personnel|captains|commanders|sailors|images|in_fiction|[Ff]ictional|films|video_games|songs|albums|battles(_|$)|museums|squadrons|units_and_formations|accidents|incidents|manufacturers|companies|operators|[Aa]mmunition|components|[Ss]hipwrecks_in|template|stubs|crash|warheads|torpedo_boats|torpedo_bombers|Variants_of|replicas|named_after|Lists_of|designers|User|Wikipedia|warfare$|minelayers_of_WW|_crews?(_|$)|deaths|[Mm]assacres?|[Ss]hootings?|[Aa]ttacks|[Mm]urders|involving|[Ee]vents|survivors|Britney)')

def rows(name):
    with open(work / name, encoding='utf-8', errors='replace') as f:
        for line in f:
            yield line.rstrip('\n').split('\t')

cat_id = {}
cat_name = {}
for i, t in rows('ltcat.tsv'):
    cat_id[t] = i; cat_name[i] = t
page_cat = {r[0]: r[2] for r in rows('page14.tsv')}
kids = collections.defaultdict(list)
for child, _, parent in rows('cl_subcat.tsv'):
    if child in page_cat: kids[parent].append(page_cat[child])

# A subcategory is followed only if it is named after the same kind of thing as the category above it.
KINDS = [
    r'tanks|vehicles?|carriers|armou?red_cars|half-tracks|tankettes|bridges|engineering|assault_guns|destroyers|artillery|self-propelled|howitzers',
    r'ironclads|ironclad_warships',
    r'aircraft(?!_carrier)|helicopters|bombers|fighters|gliders|flying_boats|tiltrotors?|autogyros|tankers',
]
NOUN = re.compile(r'([A-Za-z-]+)(?=(_of_|_by_|_in_|_\(|$))')
def kind(root):
    for k in KINDS:
        if re.search(rf'(^|_)({k})(_|$)', root, re.I): return re.compile(rf'(^|_|\b)({k})(_|\b|$)', re.I)
    noun = NOUN.search(root).group(1).rstrip('s')
    return re.compile(rf'(^|_|\b|-){re.escape(noun)}e?s(_|\b|$)', re.I)
SINGLE = {'M4_Sherman_tanks', 'Individual_tanks', 'Individual_aircraft'}  # sets of parts, variants or preserved examples

# Wikipedia does not always link "Assault rifles of X" back to "Assault rifles", so also find those by name.
norm = lambda t: t.replace(' ', '_').lower().replace('armored', 'armoured')
root_names = {norm(c) for p in prompts for c in p['any']}
same_name = collections.defaultdict(list)
for c in set(page_cat.values()):
    t = norm(c)
    heads = [t] + [t[:m.start()] for m in re.finditer(r'_(of|by|in|introduced)_', t)]
    for h in heads:
        w = h.split('_')
        for i in range(len(w)):
            if '_'.join(w[i:]) in root_names: same_name['_'.join(w[i:])].append(c)
def tree(root, depth=DEPTH):
    root = root.replace(' ', '_')
    seen, layer, like = {root}, [root], kind(root)
    if depth == DEPTH:
        layer += [c for c in same_name[norm(root)] if c != root and not SKIP.search(c) and c not in SINGLE]
        seen |= set(layer)
    for _ in range(depth):
        nxt = []
        for c in layer:
            for k in kids.get(cat_id.get(c), ()):
                if k not in seen and not SKIP.search(k) and k not in SINGLE and like.search(k): seen.add(k); nxt.append(k)
        layer = nxt
    return seen

ALWAYS_NOT = ['Individual aircraft', 'Individual tanks']
trees = {(c, p.get('depth', DEPTH)): tree(c, p.get('depth', DEPTH)) for p in prompts for c in p['any']}
trees |= {(c, None): tree(c) for p in prompts for c in p.get('all', []) + p.get('not', [])} | {(c, None): tree(c, 1) for c in ALWAYS_NOT}
wanted = {cat_id[c] for t in trees.values() for c in t if c in cat_id}
(work / 'wanted.txt').write_text('\n'.join(wanted) + '\n')
# filter the very large page-to-category table outside Python
(work / 'join.awk').write_text('BEGIN{FS="\\t"} NR==FNR{w[$1];next} ($3 in w)\n')
subprocess.run(f"rm -f {work}/*.hit; ls {work}/cl_part* | xargs -P4 -I@ sh -c 'awk -f {work}/join.awk {work}/wanted.txt @ > @.hit' && cat {work}/*.hit > {work}/cl_pages.tsv && rm {work}/*.hit", shell=True, check=True)
members = collections.defaultdict(set)
for page, _, target in rows('cl_pages.tsv'): members[cat_name[target]].add(page)
by_hand = {t.replace(' ', '_') for p in prompts for t in p.get('add', [])}
(work / 'hand.txt').write_text('\n'.join(by_hand) + '\n')
hand = {}
for l in subprocess.run(f"awk -F'\\t' 'NR==FNR{{w[$1];next}} ($3 in w) && $4==0' {work}/hand.txt {work}/page0.tsv", shell=True, check=True, capture_output=True).stdout.decode().splitlines():
    r = l.split('\t'); hand[r[2]] = r[0]
print('not found by hand:', by_hand - set(hand))
need = set().union(*members.values()) | set(hand.values())
def pick(name, col, values, test='1'):  # rows whose column is in a set, filtered by awk because the tables are huge
    (work / 'pick.txt').write_text('\n'.join(values) + '\n')
    cmd = f"awk -F'\\t' 'NR==FNR{{w[$1];next}} (${col} in w) && {test}' {work}/pick.txt {work}/{name}"
    return [l.split('\t') for l in subprocess.run(cmd, shell=True, check=True, capture_output=True).stdout.decode('utf-8', 'replace').split('\n') if l]
title = {r[0]: r[2] for r in pick('page0.tsv', 1, need, '$4==0')}
by_title = {t: i for i, t in title.items()}
red = {r[0]: (by_title[r[1]], r[2]) for r in pick('redirect.tsv', 2, by_title)}
alias = collections.defaultdict(list)
for r in pick('page0.tsv', 1, red): alias[red[r[0]][0]].append((r[2], red[r[0]][1]))
desc = {r[0]: r[1] for r in rows('desc.tsv') if r[0] in title and len(r) > 1}

def pages(cats, depth=None): return set().union(*(members.get(c, set()) for root in cats for c in trees[root, depth]))
used, res = set(), []
for p in prompts:
    ids = pages(p['any'], p.get('depth', DEPTH)) - (set() if p['c'] == 'ships' else pages(ALWAYS_NOT))
    if p.get('all'): ids &= pages(p['all'])
    if p.get('not'): ids -= pages(p['not'])
    ids |= {hand[t.replace(' ', '_')] for t in p.get('add', []) if t.replace(' ', '_') in hand}
    ids = {i for i in ids if i in title}
    used |= ids
    res.append({**p, 'pages': sorted(ids, key=int), 'cats': sorted(set().union(*(trees[c, p.get('depth', DEPTH)] for c in p['any'])))})
names = {t for i in used for t in [title[i], *(a for a, _ in alias[i])]}
(work / 'names.txt').write_text('\n'.join(sorted(names)) + '\n')
json.dump({'prompts': res, 'pages': {i: {'t': title[i].replace('_', ' '), 'd': desc.get(i, ''), 'r': alias[i]} for i in used}}, open(out, 'w'), ensure_ascii=False)
print(len(res), 'prompts,', len(used), 'articles,', len(names), 'names')
