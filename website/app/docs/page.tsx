import type { Metadata } from 'next';
import { Code, CodeTabs } from '@/components/code';
import { Page } from '@/components/frame';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { KIT } from '@/lib/content';
import { GITHUB } from '@/lib/links';

export const metadata: Metadata = { title: 'Docs', description: 'Add handwritten maths to your own whiteboard.' };
const OPTIONS = [['degrees', 'false', 'Reads sin 90 as degrees. Calculus always uses radians'], ['graphs', 'true', 'Draws graphs for lines such as y = x²'], ['animate', 'true', 'Writes the answer stroke by stroke'], ['storage', 'localStorage', 'Where learned handwriting is kept. Use null to keep nothing'], ['onUpdate', 'none', 'Gets every line that was read, its LaTeX and its answers']];
const ADAPTER = `import { attach } from 'inkulator/board';

attach({
  ink: () => strokes,          // [{ id, version, points: [[x, y], ...] }]
  version: () => counter,      // changes whenever the ink changes
  ours: () => drawnByUs,       // [{ id, box, data }]
  others: () => otherBoxes,    // places the answer must not cover
  selected: () => [],          // ids the person has selected
  busy: () => penIsDown,
  view: () => ({ x, y, w, h, zoom }),
  watch: changed => board.onChange(changed),
  change(add, removeIds) { /* draw these, remove those */ },
});`;

export default function Docs() {
  return (
    <Page title="Docs">
      <section id="install" style={{ marginTop: '2rem' }}><h2>Install</h2><p>The package is not on npm yet. For now, build it from the <a href={GITHUB}>repository</a> with Node 24 or newer, then install the folder in your app.</p>
        <Code>{`git clone ${GITHUB}\ncd inkulator/inkulator\nnpm install && npm run build\n\n# then, inside your own app\nnpm install ../path/to/inkulator/inkulator`}</Code>
        <CodeTabs list={KIT} />
        <h3>Without build tools</h3><p>Copy <code>dist/inkulator.global.js</code> next to your page.</p>
        <Code>{`<div id="board" style="height: 500px"></div>\n<script src="inkulator.global.js"></script>\n<script>Inkulator.createBoard(document.querySelector('#board'))</script>`}</Code></section>
      <section id="options"><h2>Options</h2>
        <Table><TableHeader><TableRow><TableHead>Option</TableHead><TableHead>Default</TableHead><TableHead>What it does</TableHead></TableRow></TableHeader><TableBody>{OPTIONS.map(r => <TableRow key={r[0]}><TableCell><code>{r[0]}</code></TableCell><TableCell><code>{r[1]}</code></TableCell><TableCell>{r[2]}</TableCell></TableRow>)}</TableBody></Table>
        <Code>{`const maths = attachMaths(api, {\n  degrees: true,\n  onUpdate({ lines }) {\n    for (const line of lines) console.log(line.latex, line.answers);\n  },\n});\n\nmaths.teach('7', selectedStrokeIds);  // learn this person's 7\nmaths.stop();`}</Code></section>
      <section id="adapter"><h2>Any other whiteboard</h2><p>Tell Inkulator where the ink is and how to draw. It takes care of timing, graphs, undo and erased lines. The full list is in <a href={`${GITHUB}/blob/main/board/src/index.d.ts`}>the type file</a>.</p>
        <Code>{ADAPTER}</Code></section>
    </Page>
  );
}
