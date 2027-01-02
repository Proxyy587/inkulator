/** Typed into Apple Notes on a Mac, macOS 26.6.2, on 2 January 2027. null means it showed no answer. */
export const typed: { q: string; apple: string | null; ours: string }[] = [
  { q: '5 + 3', apple: '8', ours: '8' },
  { q: '√4', apple: '2', ours: '2' },
  { q: '5!', apple: '120', ours: '120' },
  { q: 'y = k² − 2', apple: 'Offers a graph', ours: 'Draws a graph' },
  { q: '2x + 6 = 20', apple: null, ours: 'x = 7' },
  { q: 'u² − 5u + 6 = 0', apple: null, ours: 'u = 2, u = 3' },
  { q: '2ʷ = 8', apple: null, ours: 'w = 3' },
  { q: '√−4', apple: null, ours: '2i' },
  { q: '∫ x² dx', apple: null, ours: 'x³/3 + C' },
];
/** From Apple's own guides and our test. */
export const features: { what: string; ours: string; apple: string }[] = [
  { what: 'Solve for an unknown', ours: 'Yes', apple: 'No answer in our test' },
  { what: 'Integrals', ours: 'Yes', apple: 'No answer in our test' },
  { what: 'Derivatives, limits, sums, matrices', ours: 'Yes', apple: 'Not in Apple’s guide' },
  { what: 'Graphs of y = f(x)', ours: 'Yes', apple: 'Yes' },
  { what: 'Answers in your handwriting', ours: 'Yes', apple: 'Yes, on iPad and iPhone' },
  { what: '3D graphs', ours: 'No', apple: 'Yes' },
  { what: 'Units and currency', ours: 'No', apple: 'Yes' },
  { what: 'Adding numbers in a column', ours: 'No', apple: 'Yes' },
  { what: 'Runs on', ours: 'Any modern browser', apple: 'Apple devices' },
  { what: 'Inside Excalidraw and tldraw', ours: 'Yes', apple: 'No' },
  { what: 'Open source', ours: 'Yes, MIT', apple: 'No' },
];
