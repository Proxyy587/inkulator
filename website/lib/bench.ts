import data from '@/content/bench.json';

const NAMES: Record<string, string> = {
  '144÷12=': '144 ÷ 12', '12×4=': '12 × 4', '5+3=': '5 + 3', '8-5=': '8 − 5', '{1/2}+{1/3}=': '1/2 + 1/3', '2^3+√{49}=': '2³ + √49', '5!=': '5!', '2^{10}=': '2¹⁰', '3.5+2.25=': '3.5 + 2.25',
  '3x+5=20': '3x + 5 = 20', 'x^2-5x+6=0': 'x² − 5x + 6 = 0', '2^x=8': '2ˣ = 8', '|x-3|=5': '|x − 3| = 5', 'x^3=1': 'x³ = 1', 'x^2+1=0': 'x² + 1 = 0', '2x+3<11': '2x + 3 < 11', '√{x+1}=3': '√(x + 1) = 3',
  'sin30^°=': 'sin 30°', 'cos60^°=': 'cos 60°', 'sin(x)=1': 'sin(x) = 1', 'tan({π/4})=': 'tan(π/4)', 'sin^2(x)+cos^2(x)=': 'sin²(x) + cos²(x)',
  '{d/dx}x^3=': 'd/dx x³', '{d/dx}sin(x)=': 'd/dx sin(x)', 'I{}x^2dx=': '∫ x² dx', 'I{0/1}x^2dx=': '∫₀¹ x² dx', 'I{0/π}sin(x)dx=': '∫ sin(x) dx from 0 to π', 'I{}e^{-x^2}dx=': '∫ e^(−x²) dx', 'L{x→0}{sin(x)/x}=': 'lim sin(x)/x', "y^'=2y": 'y′ = 2y',
  'e^{iπ}+1=': 'e^(iπ) + 1', '√{-4}=': '√−4', '(1+i)^2=': '(1 + i)²', 'y=x^2-2': 'y = x² − 2', 'y=2x': 'y = 2x', 'y=sin(x)': 'y = sin(x)', 'x^2+y^2=9': 'x² + y² = 9', 'y=ax^2': 'y = ax²', 'y=|x|': 'y = |x|', 'y<x^2': 'y < x²',
  'S{n=1/∞}{1/n^2}=': '∑ 1/n², to infinity', 'S{i=1/10}i^2=': '∑ i², 1 to 10', '1+2+3+…+100=': '1 + 2 + 3 + … + 100', '⟦[1,2;3,4⟧^{-1}=': 'Inverse of a 2×2 matrix', '⟦[1,2;3,4⟧⟦[1,0;2,1⟧=': '2×2 matrix times 2×2 matrix', 'det⟦[1,2;3,4⟧=': 'Determinant',
};
const TITLES: Record<string, string> = { Complex: 'Complex numbers' };
const questions = Object.entries(data.questions);

export const total = { right: data.all[0], of: data.all[1], percent: (100 * data.all[0]) / data.all[1] };
export const subjects = Object.entries(data.subjects).map(([k, [a, b]]) => ({ name: TITLES[k] ?? k, percent: (100 * a) / b, of: b })).sort((a, b) => b.percent - a.percent);
export const everyQuestion = questions.map(([k, v]) => ({ name: NAMES[k] ?? k, percent: 100 * v })).sort((a, b) => b.percent - a.percent);
export const people = data.people;
export const realInk = Math.round(data.real * 100);
export const symbols = { right: 100 * data.symbols.right, top3: 100 * data.symbols.top3, samples: data.symbols.samples, labels: data.symbols.labels };
