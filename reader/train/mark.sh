#!/bin/bash
# train/mark.sh 1 2 3   random problems (one set per number), solved here and marked by SymPy
cd "$(dirname "$0")/.."; T=$(mktemp -d); export N=${N:-25}
one() { SEED=$1 node train/check.js > "$2/$1.jsonl"; nice uv run --offline --no-project --with sympy python train/mark.py < "$2/$1.jsonl" > "$2/$1.txt" 2>&1; }; export -f one
printf '%s\n' "$@" | xargs -P 3 -I{} bash -c "one {} $T"
cat "$T"/*.txt | grep -vE "^[a-z]+ +\{'right"
cat "$T"/*.txt | grep -E "^[a-z]+ +\{'right" | python3 -c "
import sys, ast, collections
t = collections.OrderedDict()
for l in sys.stdin:
    k, d = l.split(None, 1); d = ast.literal_eval(d); o = t.setdefault(k, collections.Counter()); ms = max(o['slowest ms'], d.pop('ms')); o.update(d); o['slowest ms'] = ms
for k, o in t.items(): print(k.ljust(9), dict(o))
s = sum(t.values(), collections.Counter()); print('ALL right', s['right'], ' no answer', s['none'], ' WRONG', s['wrong'], ' could not be marked', s['unsure'])"
rm -r "$T"
