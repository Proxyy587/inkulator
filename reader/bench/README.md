# Benchmarks

`sh run.sh` (about 2 minutes) writes 46 questions 160 times each with symbols from people the tested models never saw, and saves `results.json`. It needs the handwriting data, see [the reader's README](../README.md).

- `questions.js`: the questions.
- `read.js`: does it read the line and give the right answer? `SEED=5 WHY=1 node read.js 40 Algebra` lists the mistakes.
- `symbols.js`: single symbols.

Each symbol in a line comes from a different person, and a program places them. About 78% of the symbols are real ink. The rest are drawn by our program.

## The same test on an iPad

Apple Math Notes reads handwriting only on an iPad or iPhone, so this part has to be done by hand. It takes about five minutes.

1. On the iPad, open Notes, make a new Math Note and set results to appear by themselves.
2. Write each line below once, in your normal writing. Don't fix or rewrite anything.
3. Mark it: right, wrong or no answer. For a graph, mark whether it offers one.
4. Open the Inkulator board in Safari on the same iPad and do the same.
5. Note the iPad model and its iPadOS version.

| # | Write this | Right answer | Apple | Inkulator |
|---|---|---|---|---|
| 1 | 12 × 4 = | 48 | | |
| 2 | 144 ÷ 12 = | 12 | | |
| 3 | 1/2 + 1/3 = (stacked) | 5/6 or 0.83 | | |
| 4 | √49 + 2³ = | 15 | | |
| 5 | sin 30° = | 1/2 | | |
| 6 | 3x + 5 = 20 | x = 5 | | |
| 7 | x² − 5x + 6 = 0 | x = 2, x = 3 | | |
| 8 | 2x + 3 < 11 | x < 4 | | |
| 9 | y = x² − 2 | a graph | | |
| 10 | x² + y² = 9 | a graph | | |
| 11 | d/dx x³ = | 3x² | | |
| 12 | ∫ x² dx = | x³/3 + C | | |
| 13 | ∫ x² dx from 0 to 3 = | 9 | | |
| 14 | lim x→0 of sin(x)/x = | 1 | | |
| 15 | ∑ i², i from 1 to 10 = | 385 | | |
| 16 | 2×2 matrix inverse | the inverse | | |
