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
SKIP = re.compile(r'(people|personnel|captains|commanders|sailors|images|in_fiction|[Ff]ictional|films|video_games|songs|albums|battles|museums|squadrons|units_and_formations|accidents|incidents|manufacturers|companies|operators|[Aa]mmunition|components|[Ss]hipwrecks_in|template|stubs|crash|warheads|torpedo_boats|torpedo_bombers|Variants_of|replicas|named_after|Lists_of|designers|User|Wikipedia|warfare$|minelayers_of_WW|crew|deaths|massacres|survivors)')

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

def tree(root):
    root = root.replace(' ', '_')
    seen, layer = {root}, [root]
    for _ in range(DEPTH):
        nxt = []
        for c in layer:
            for k in kids.get(cat_id.get(c), ()):
                if k not in seen and not SKIP.search(k): seen.add(k); nxt.append(k)
        layer = nxt
    return seen

trees = {c: tree(c) for p in prompts for c in p['any'] + p.get('all', []) + p.get('not', [])}
wanted = {cat_id[c] for t in trees.values() for c in t if c in cat_id}
(work / 'wanted.txt').write_text('\n'.join(wanted) + '\n')
# filter the very large page-to-category table outside Python
subprocess.run(f"awk -F'\\t' 'NR==FNR{{w[$1];next}} $2==\"page\" && ($3 in w)' {work}/wanted.txt {work}/cl.tsv > {work}/cl_pages.tsv", shell=True, check=True)
members = collections.defaultdict(set)
for page, _, target in rows('cl_pages.tsv'): members[cat_name[target]].add(page)
need = set().union(*members.values()) if members else set()
title = {}
for i, _, t, redir in rows('page0.tsv'):
    if i in need and redir == '0': title[i] = t
by_title = {t: i for i, t in title.items()}
red = {}
for src, t, frag in rows('redirect.tsv'):
    if t in by_title: red[src] = (by_title[t], frag)
alias = collections.defaultdict(list)
for i, _, t, redir in rows('page0.tsv'):
    if i in red: alias[red[i][0]].append((t, red[i][1]))
desc = {r[0]: r[1] for r in rows('desc.tsv') if r[0] in title and len(r) > 1}

def pages(cats): return set().union(*(members.get(c, set()) for root in cats for c in trees[root]))
used, res = set(), []
for p in prompts:
    ids = pages(p['any'])
    if p.get('all'): ids &= pages(p['all'])
    if p.get('not'): ids -= pages(p['not'])
    ids = {i for i in ids if i in title}
    used |= ids
    res.append({**p, 'pages': sorted(ids, key=int), 'cats': sorted(set().union(*(trees[c] for c in p['any'])))})
names = {t for i in used for t in [title[i], *(a for a, _ in alias[i])]}
(work / 'names.txt').write_text('\n'.join(sorted(names)) + '\n')
json.dump({'prompts': res, 'pages': {i: {'t': title[i].replace('_', ' '), 'd': desc.get(i, ''), 'r': alias[i]} for i in used}}, open(out, 'w'), ensure_ascii=False)
print(len(res), 'prompts,', len(used), 'articles,', len(names), 'names')
