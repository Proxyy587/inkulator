// HWRT's LaTeX names -> our labels. Several names share one label when the shape on paper is the same.
const m = { '-': '-', '+': '+', '<': '<', '>': '>', '/': '/', '[': '[', ']': ']', '\\{': '{', '\\}': '}', '\\times': 'x', '\\div': '÷', '\\pm': '±', '\\leq': '≤', '\\leqslant': '≤', '\\geq': '≥', '\\geqslant': '≥',
  '\\neq': '≠', '\\approx': '≈', '\\sqrt{}': '√', '\\int': '∫', '\\sum': '∑', '\\Sigma': '∑', '\\prod': '∏', '\\Pi': '∏', '\\infty': '∞', '\\partial': '∂', '\\nabla': '∇', '\\Delta': 'Δ', '\\triangle': 'Δ', '\\vartriangle': 'Δ',
  '\\rightarrow': '→', '\\longrightarrow': '→', '\\Rightarrow': '⇒', '\\in': '∈', '\\forall': '∀', '\\exists': '∃',
  '\\pi': 'π', '\\theta': 'θ', '\\alpha': 'α', '\\beta': 'β', '\\gamma': 'γ', '\\delta': 'δ', '\\varepsilon': 'ε', '\\lambda': 'λ', '\\mu': 'μ', '\\sigma': 'σ', '\\phi': 'φ', '\\varphi': 'φ', '\\psi': 'ψ', '\\omega': 'ω', '\\Omega': 'Ω',
  o: '0', O: '0', l: '1', '|': '1', '\\mid': '1' };
for (const c of '0123456789abcdefghijkmnpqrstuvwxyz') m[c] = c;
// Capitals with a shape of their own. The rest look like their small letter, only bigger, so size has to tell them apart.
// J is left out: it looks too much like ] and ∂.
for (const c of 'ABDEFGHILMNQRT') m[c] = c;
// C K P S U V W X Y Z are left out too. Counting them as small letters taught wrong shapes: calculus lines fell from about 81% to 76%.
export default m;
