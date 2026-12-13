#!/usr/bin/env python3
"""Rebuild live/ (the input of build_view.py) without reading the tracker database.

Starts from the data snapshot already inside the repo's index.html (the last GitHub copy)
and lays the docs that this run created or changed on top of it. Use it when the tracker
data can't be saved to files in full (the db tools only show it on screen).

usage: python3 merge_snap.py <repo index.html> <live dir> <input dir> [<input dir> ...]

An input dir may hold, in any mix:
  drer.json, mgr.json, <id>.log.json, <id>.daily.json   (what tools/ingest/ingest.js writes)
  rs_<date>.json, mi_<date>.json                          (Lighthouse docs, collection lh)
  <collection>/<id>.json  for logs, drer, mgr, daily, lh, ota
A doc with the same id as an old one replaces it. Prints the doc count per collection.
"""
import json, os, sys, glob, re

def norm(x):
    # JS JSON has no 316.0: store whole floats as ints, like the database returns them
    if isinstance(x, float) and x.is_integer():
        return int(x)
    if isinstance(x, list):
        return [norm(v) for v in x]
    if isinstance(x, dict):
        return {k: norm(v) for k, v in x.items()}
    return x

def doc_id(col, d):
    if col == 'logs':
        return d['id']
    if col in ('drer', 'mgr'):
        return d['rep']
    if col == 'daily':
        return d['rep'] + '_' + d['mon'][:7]
    if col == 'lh':
        return d['kind'] + '_' + d['rep']
    raise ValueError(col)

old_html, live, *inputs = sys.argv[1:]
s = open(old_html, encoding='utf-8').read()
i = s.index('const SNAP=') + len('const SNAP=')
j = s.index(';\n(()=>{logs=SNAP.logs', i)
snap = json.loads(s[i:j])

docs = {c: {} for c in ('logs', 'drer', 'mgr', 'daily', 'lh', 'ota')}
for c in ('logs', 'drer', 'mgr', 'daily', 'lh'):
    for d in snap[c]:
        docs[c][doc_id(c, d)] = d
docs['ota'] = dict(snap['ota'])
refrat = snap['refrat']

added = {c: 0 for c in docs}
def put(col, did, d):
    d = norm(d)
    added[col] += 1
    docs[col][did] = d

for src in inputs:
    for f in sorted(glob.glob(os.path.join(src, '*.json'))):
        b = os.path.basename(f)
        d = json.load(open(f, encoding='utf-8'))
        if b == 'drer.json':
            put('drer', d['rep'], d)
        elif b == 'mgr.json':
            put('mgr', d['rep'], d)
        elif b.endswith('.log.json'):
            put('logs', d['id'], d)
        elif b.endswith('.daily.json'):
            put('daily', doc_id('daily', d), d)
        elif re.match(r'(rs|mi)_\d{4}-\d{2}-\d{2}\.json$', b):
            put('lh', b[:-5], d)
    for c in docs:
        for f in sorted(glob.glob(os.path.join(src, c, '*.json'))):
            put(c, os.path.basename(f)[:-5], json.load(open(f, encoding='utf-8')))

for c, m in docs.items():
    os.makedirs(os.path.join(live, c), exist_ok=True)
    for did, d in m.items():
        json.dump(d, open(os.path.join(live, c, did + '.json'), 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
os.makedirs(os.path.join(live, 'settings'), exist_ok=True)
json.dump(refrat, open(os.path.join(live, 'settings', 'refratings.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('docs:', {c: len(m) for c, m in docs.items()}, 'new or replaced:', added)
print('newest report in logs:', max(d['rep'] for d in docs['logs'].values()))
