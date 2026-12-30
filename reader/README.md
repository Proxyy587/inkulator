# math-ink-reader (reader, arranger, solver, writer, graphs)

Pen strokes in, maths out: first the symbols, then what they mean together, then the answer, written back in the person's own handwriting. Runs on the device, with no internet and no dependencies.

```js
import { createReader, createWriter, curves, sketch, solve, toMathML, fromExcalidraw } from 'math-ink-reader';

const reader = createReader({ samples });      // samples: what this person taught it, or nothing
const { symbols, lines } = reader.understand(strokes);   // strokes: [[[x, y], [x, y], ...], ...], y pointing down
// symbols: [{ label: '3', confidence: .93, alternatives, lookalikes, box, strokes, ids }, ...]
// lines:   [{ tree, latex: '\\frac{x+1}{2}', text: '(x+1)/2', box }], one per written line
const answers = solve(lines, { degrees: false });   // one per line, null when nothing is asked
// [{ kind: 'solutions', answers: [{ text: 'x=5', latex, mathml, tree, approx }], note }]
element.innerHTML = toMathML(lines[0].tree);   // shown as real maths, no library needed

const writer = createWriter({ samples: mySavedHand });
writer.learn(symbols, strokes);                // picks up this person's shapes as they write
const ink = writer.answers({ symbols, lines }, answers, { width, height });
// one { strokes, box } per line, or null. Draw them, but don't feed them back to the reader
const shapes = curves(lines);                  // which lines are graphs? null for the rest
const graph = sketch(shapes, { w: 400, h: 280, writer });
// { axes, grid, ticks, curves, points, view }: pen strokes and key points, ready to draw
save(writer.exportSamples());                  // plain JSON again

reader.teach('3', strokesOfMyThree);           // learns this person's 3 at once
save(reader.exportSamples());                  // plain JSON, you decide where it lives

reader.understand(fromExcalidraw(excalidrawAPI.getSceneElements()));
```

`reader.read(strokes)` still gives single symbols without looking at the whole line.

Any whiteboard works if it can give you lists of points.

## How it works

0. `segment.js` first repairs slips of the pen: a line broken in the middle, a line drawn twice, a speck on the ink.
1. It then tries every sensible grouping of nearby strokes and keeps the most believable ones. Strokes that cross are strongly held together, and strokes that touch a little less, so a `T` is not a minus on a `1`.
2. `features.js` turns each group into 326 clues: which way the ink runs, and where.
3. `model.js` scores every symbol. It can also say "this is not a symbol", which is how bad groupings lose.
4. Taught samples are compared with the same clues. A close match overrides the model.

### Making sense of it (`sense.js`)

`understand()` keeps the 10 best groupings and tries the doubtful symbols both ways. `oddness()` scores how strange each result looks: a `lim` with nothing under it, an `∫` without a `dx`, a line ending in `×`. The least strange reading wins. It never looks at whether a sum is right, so `7 − 3 = 5` stays as written.

### The arranger (`arrange.js`)

1. `structure.js` first spots shapes that hold other symbols: a long line with things above and below is a fraction bar, and a root sign has things under its roof.
2. Roots and fractions are folded up from the inside out, so they can sit inside each other.
3. On what is left, each symbol is compared with the writing line: raised is a power, lowered is a subscript.
4. Context settles lookalikes: `3 x 4` is times, `5in` is `sin`, `)(` is not an `x`.

5. `lim`, `∑`, `∏` and `∫` collect the small writing around them, and small marks beside a letter become `f'`.
6. Maths sense: `+ → 0` must be `x → 0`, and the `4x` that ends an integral is `dx`. `finalLabels(tree)` gives the corrected labels.

7. An upright line is a `1` or half of `|x|`. Bars come in pairs, stand taller than the digits, and hold something that makes sense.
8. A tall line that turns the same way at both ends is a square bracket (`hooked` in `index.js`).
9. Tall brackets with two or more rows inside are a matrix. Columns are the empty stripes that run down through every row.

It uses rules only, no model. `tree` is what the solver will work on.

### The solver (`solve.js`, `algebra.js`, `calculus.js`, `matrix.js`)

- **Does:** exact arithmetic, equations, straight-line systems, inequalities, trigonometry, derivatives, integrals, limits, sums. Later lines can use earlier ones (`a = 3`, `f(x) = x²`).
- **Absolute values:** `|x − 3| = 5`, `|x| < 3`, `|x − 1| + |x + 2| = 3` (a whole stretch: `−2 ≤ x ≤ 1`), and areas under them.
- **Matrices:** add, subtract, multiply, powers, inverse `A⁻¹`, flip `Aᵀ`, determinant `|A|` or `det A`, and `AX = B`. Name one with `A = [ ]` and use it below. Entries can be letters.
- **Checks itself:** solutions are put back into the equation. Integrals, limits and formulas for sums are compared with plain number-crunching. If a check fails it says it cannot solve the line.
- **Tested against SymPy:** `bash train/mark.sh 1 2 3` makes random problems and lets SymPy mark them. Last run: 2,396 of 2,400 right, 0 wrong. The other 4 divide by zero and were refused, as they should be. The problem types were chosen by us, so other types may fail. 5,910 more with `|x|` and matrices were all right.
- `kind: 'unsolved'` always comes with a `note` in plain words.

### The writer (`write.js`, `font.js`)

- **Learns quietly:** symbols the reader is sure about are kept, the newest 6 of each. If half a `+` was first taken for a `1`, that is undone.
- **Fills gaps:** `C` is made from your `c`, other look-alike capitals the same way, and `≤` from your `<` and `-`. Anything else uses a drawn shape, leaned to match your `1`.
- **Finds room:** beside the line, stacked, smaller, or below. It never covers ink. With no room it returns `null`.
- **Checked:** the reader read back 180 of 188 written answers with drawn shapes, and 164 of 188 using real people's symbols (175 before capitals, which now get mixed up with small letters).

### Graphs (`graph.js`, and `curves` in `solve.js`)

- **What it draws:** `y = x²`, `f(x) = …`, `2x + y = 7`, circles and other mixes of x and y, and shaded lines such as `y < x²`. `y = 3` and `x = 3` are drawn only beside another curve.
- **Letters:** `y = mx + 1` works once `m = 2` is written above it.
- **View:** picked so crossings, turning points and meeting points fit. A circle looks round.
- **Breaks:** `1/x` and `tan x` are not joined across their gaps.
- **Points:** found with plain numbers, so they are very close, not exact. Values that look like simple fractions are shown as those.
- **Choosing a place:** `findRoom(boxes, { width, height })` finds an empty spot. `describe(shapes, graph.points)` gives the points in words.

## Accuracy

Measured on 366 real people from HWRT. Each was read by a model that never saw their writing.

| | First guess right | Right one in the top 3 |
|---|---|---|
| Digits | 95.5% | 99.1% |
| Maths signs | 97.5% | 99.8% |
| Greek letters | 96.3% | 99.5% |
| Letters a to z, and 14 capitals | 89.6% | 97.8% |

Whole plain lines, without the sense step: 77.4% fully right over all writers. These lines are put together from real single symbols, because HWRT has no whole lines. `=`, `(` and `)` in them are drawn by us.

Whole expressions, every symbol and position right. Half the writers were used while improving the reader. These scores are from the **other half**:

| | Before capitals and matrices | Now |
|---|---|---|
| 16 new calculus-style lines, written for this exam | 82.1% | **80.0%** |
| Older calculus exam | 81.8% | 80.9% |
| New powers, fractions and roots | 87.3% | 85.1% |
| Expressions used while building | 86.6% | 85.7% |
| Lines with `\|x\|` | – | 93.6% |
| Lines with capitals | – | 85.5% |
| More lines with capitals, not looked at while fixing | – | **88.6%** |
| Lines with matrices | – | 81.2% |

Each score above is one random draw. A later check over four draws gave 76.0% for the new calculus lines (72.9 to 77.7) and 88.8% and 89.9% for two sets of powers, fractions and roots.

Learning 14 more symbols cost the older exams 1 to 2.5 points. The new rows come from `train/eval-more.js`, and these writers were also looked at while fixing problems, so treat them as slightly kind.

The arranger alone, told the right symbols, gets 99.6%. Nearly all remaining mistakes are misread symbols. These exams were also used once to choose how many fast shapes to practise, so treat them as slightly kind. Training again moves each score by 1 or 2 points.

Two lines written close together (`train/eval-pages.js`): 83.3% of pages fully right. With fast, joined-up `x 1 y 2 = +` it is 71.8%, and was 4.7% without practising them. Those fast shapes are drawn by us, not collected from people. Told the right symbols, the line splitting alone gets 98.0%.

The symbols are real people's. Their placing, and the root signs and fraction bars, are made by `train/layout.js`, so real pages may score differently.

HWRT's own test split shares nearly all its writers with its training split, so we do not use it.

## Commands

- `npm run demo`, then open http://localhost:4173/demo/
- `npm test`
- `npm run train` rebuilds `src/model.js`. Without the dataset it uses drawn shapes only.
- `train/folds.sh` trains four test models and measures them on unseen people. Then:
  - `node train/lines.js --real` for whole lines
  - `node train/eval-teach.js` for teaching
  - `node train/eval-pages.js` for two lines close together
  - `node train/eval-more.js` for `|x|`, capitals and matrices
  - `node train/eval-arrange.js [--real] [--messy | --exam | --exam2 | --calc]` for whole expressions

To get the data again, put `2015-01-28-data.tar` from https://zenodo.org/records/50022 at `../datasets/hwrt/data.tar`, take `symbols.csv` out of it, and run `node train/import-hwrt.js ../datasets/hwrt`.

## Limits today

- The arranger does not know `max`/`min`, or closed integrals (`∮`) yet.
- The solver cannot do eigenvalues, dividing by a matrix (use `A⁻¹`), complex numbers, or equations about slopes (`dy/dx = y`) yet.
- Graphs: polar curves and 3D are not supported. Very sharp or very crowded curves can lose detail until you zoom in. A hole, as in `(x²−1)/(x−1)`, is not marked.
- The writer cannot draw a symbol it has neither seen nor has a shape for. Then the answer is `null`.
- Two sums written very close side by side are read as one line.
- A value such as `x = 1` is used in lines below it, and in `y = ...` lines above it.
- The solver trusts the reader. If a `1` is read as a `7`, the answer is right for the wrong question, so always show what was read.
- About 1 calculus line in 5 still has a mistake for a new person. The usual ones: `5` read as `s`, `6` or `3`, a `1` with a foot read as `2`, `n` as `m`. Teaching your own symbols helps.
- `0/o`, `1/l` and `x/×` look the same, so they are reported as `lookalikes`.
- `g` and `q` are often read as `9`. Common symbols win when a shape is doubtful.
- Capitals are still a little weaker than digits: `B` can be read as `D`, and `A` as `x`.
- `C K O P S U V W X Y Z` have the same shape big and small. They are read as capitals only beside another capital of the same height, so `E = mc²` can come out as `mC²`.
- Capital `J` and some Greek letters are not known. They can be taught.
- `|x|` needs bars a little taller than the writing. With short bars, `|3|` can be read as `131`.
- Ready-made whiteboard plug-ins are in `../excalidraw` and `../tldraw`; their shared part is `../board`.

## Data credit

The model is trained partly on the [HWRT database of handwritten symbols](https://zenodo.org/records/50022) (Martin Thoma, with data from Daniel Kirsch's Detexify), under the Open Database License (ODbL) 1.0. Keep this credit when you ship the package.
