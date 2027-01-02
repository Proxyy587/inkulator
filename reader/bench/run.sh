#!/bin/bash
# bench/run.sh   the whole reading benchmark, two rounds, written to bench/results.json   (about 2 minutes)
cd "$(dirname "$0")/.."; T=$(mktemp -d)
for seed in 2027 2028; do for s in Arithmetic,Algebra,Trigonometry Calculus Series,Matrices Complex,Graphs; do echo "$seed $s"; done; done | xargs -P 4 -L 1 sh -c 'SEED=$1 node bench/read.js 80 $2 > "$0/$1-$2.json"' "$T"
node bench/symbols.js > "$T/symbols.json"
node -e '
const fs = require("fs"), d = process.argv[1], R = fs.readdirSync(d).filter(f => /^\d/.test(f)).map(f => JSON.parse(fs.readFileSync(d + "/" + f))), subjects = {}, questions = {}, all = [0, 0];
for (const r of R) { for (const [k, [a, b]] of Object.entries(r.subjects)) { const s = subjects[k] ??= [0, 0]; s[0] += a; s[1] += b; all[0] += a; all[1] += b; } for (const [k, v] of Object.entries(r.questions)) questions[k] = (questions[k] ?? 0) + v / 2; }
fs.writeFileSync("bench/results.json", JSON.stringify({ people: R[0].people, real: R.reduce((n, r) => n + r.real, 0) / R.length, all, subjects, questions, symbols: JSON.parse(fs.readFileSync(d + "/symbols.json")) }, null, 1) + "\n");
' "$T"; rm -r "$T"; cat bench/results.json
