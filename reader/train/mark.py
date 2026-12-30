"""Marks answers from check.js using SymPy. Reads the arranger's tree with its own separate reader, so a shared bug can't hide."""
import json, sys, math, signal
import sympy as sp, mpmath as mp
FN = dict(sin=sp.sin, cos=sp.cos, tan=sp.tan, ln=sp.log, arcsin=sp.asin, arccos=sp.acos, arctan=sp.atan)
def S(l): return {'π': sp.pi, 'e': sp.E, '∞': sp.oo}.get(l) or sp.Symbol(l, real=True)
def row(t):
    its = t['items']; terms = []; sign = 1; cur = None; op = '*'; i = 0
    def arg(i):
        n = its[i]
        if n['type'] == 'group': return row(n['inside']), 1, None
        if n['type'] == 'power' and n['base']['type'] == 'group': return row(n['base']['inside']), 1, row(n['sup'])
        j = i
        while j < len(its) and not (its[j]['type'] == 'symbol' and its[j]['label'] in '+-×·÷/') and not (j > i and its[j]['type'] == 'function'): j += 1
        return row({'items': its[i:j]}), j - i, None
    while i < len(its):
        n = its[i]; ty = n['type']; lab = n.get('label')
        if ty == 'symbol' and lab in '+-':
            if cur is not None: terms.append(sign * cur); cur = None; sign = 1
            if lab == '-': sign = -sign
            i += 1; op = '*'; continue
        if ty == 'symbol' and lab in '×·÷/': op = '/' if lab in '÷/' else '*'; i += 1; continue
        fn = n if ty == 'function' else n['base'] if ty == 'power' and n['base']['type'] == 'function' else None
        if fn:
            x, used, after = arg(i + 1); i += 1 + used; sup = row(n['sup']) if ty == 'power' and n.get('sup') else None
            if fn['name'] == 'log': v = sp.log(x) / sp.log(row(n['sub']) if n.get('sub') else 10)
            elif sup == -1 and fn['name'] in ('sin', 'cos', 'tan'): v = FN['arc' + fn['name']](x)
            else: v = FN[fn['name']](x); v = v ** sup if sup is not None else v
            if after is not None: v = v ** after
        else: v = atom(n); i += 1
        cur = v if cur is None else cur / v if op == '/' else cur * v; op = '*'
    if cur is not None: terms.append(sign * cur)
    return sp.Add(*terms)
def atom(n):
    ty = n['type']
    if ty == 'number': return sp.Rational(n['value'])
    if ty == 'symbol': return S(n['label'])
    if ty == 'group': r = row(n['inside']); return sp.Abs(r) if n['open'] == '|' else r
    if ty == 'frac': return row(n['top']) / row(n['bottom'])
    if ty == 'root': return sp.real_root(row(n['inside']), row(n['index'])) if n.get('index') else sp.sqrt(row(n['inside']))
    if ty == 'power': return atom(n['base']) ** row(n['sup'])
    raise ValueError(ty)
def cut(t, chars):
    for i, n in enumerate(t['items']):
        if n['type'] == 'symbol' and n['label'] in chars: return {'items': t['items'][:i]}, {'items': t['items'][i+1:]}
    return None, t
x = sp.Symbol('x', real=True)
def num(e, **env): return complex(sp.N(e.subs({sp.Symbol(k, real=True): v for k, v in env.items()}), 20))
def eq(a, b, tol=1e-6): return abs(a - b) <= tol * (1 + abs(a) + abs(b))
def agree(a, b):
    if a == b or a - b == 0: return True
    free = sorted((a - b).free_symbols, key=str)
    if not free: return eq(num(a), num(b))
    good = 0
    for v in (.12, .37, .81, 1.21, 2.6, 4.3, 7.9, 12.3, 19.7, -.4, -1.7, -6.1):
        try: p, q = num(a, **{str(s): v for s in free}), num(b, **{str(s): v for s in free})
        except Exception: continue
        if abs(p.imag) > 1e-9 or p != p: continue
        if not eq(p, q): return False
        good += 1
    if good < 2: raise ValueError('no place to test')
    return True
def big(o): b = o['qtree']['items'][0]; return b, {'items': o['qtree']['items'][1:]}
def mark(o):
    """True right, False wrong, None: gave no answer although there is one."""
    ans = [cut(t, '=≈')[1] for t in o['tree']]; T = o['topic']; none = not ans
    if T == 'number': return None if none else agree(row(ans[0]), row(o['qtree']))
    if T in ('equation', 'trig'):
        l, r = cut(o['qtree'], '='); f = row(l) - row(r); lam = sp.lambdify(x, f, 'mpmath'); got = sorted(float(num(row(a)).real) for a in ans)
        lo, hi = (0, 2 * math.pi - 1e-9) if T == 'trig' else (-120, 120); want = []
        def g(v):
            try: y = complex(lam(mp.mpf(v))); return y.real if abs(y.imag) < 1e-12 and y == y else None
            except Exception: return None
        N = 6000; prev = None
        for i in range(N + 1):
            v = lo + (hi - lo) * i / N + (0 if i in (0, N) else 1.234e-5); y = g(v)
            if y == 0: want.append(v)
            elif prev and y is not None and prev[1] is not None and prev[1] * y < 0:
                a, b = prev[0], v
                for _ in range(60):
                    m = (a + b) / 2; z = g(m)
                    if z is None: break
                    if z * prev[1] > 0: a = m
                    else: b = m
                if g(a) is not None and abs(g(a)) < 1e-5: want.append((a + b) / 2)
            prev = (v, y)
        for v in got:
            y = g(v)
            if y is None or abs(y) > 1e-4 * (1 + abs(v)) ** 3: return False
        miss = [w for w in want if not any(abs(w - v) < 1e-4 * (1 + abs(w)) for v in got)]
        if miss: return None if none and o['kind'] == 'unsolved' else False
        return True
    if T == 'slope': return None if none else agree(row(ans[0]), sp.diff(row(o['qtree']['items'][1]['inside']), x))
    if T in ('area', 'between'):
        b, rest = big(o); its = rest['items']; f = row({'items': its[:-2]})
        if T == 'area': return None if none else agree(sp.diff(row(ans[0]).subs(sp.Symbol('C', real=True), 0), x), f)
        a, c = row(b['below']), row(b['above']); F = sp.integrate(f, (x, a, c)); F = sp.oo if F is sp.nan or F.is_finite is False else F
        if none: return True if (F in (sp.oo, sp.nan) or not sp.sympify(F).is_finite) else None
        return F != sp.oo and eq(num(row(ans[0])), num(F))
    if T == 'limit':
        b, rest = big(o); v, to = cut(b['below'], '→'); a = row(to); f = row(rest); R = sp.limit(f, x, a, '+' if a != sp.oo else '-'); L = R if a == sp.oo else sp.limit(f, x, a, '-')
        if 'ln(x)' in o['q'] and a == 0: L = R
        exists = R == L and not isinstance(R, sp.AccumBounds)
        if none: return True if not exists else None
        g = row(ans[0]); return exists and (g == R if not R.is_finite else eq(num(g), num(R)))
    if T == 'sum':
        b, rest = big(o); v, a = cut(b['below'], '='); v = row(v); a = row(a); c = row(b['above']); f = row(rest); g = None if none else row(ans[0])
        if c == sp.oo: W = sp.summation(f.subs(v, sp.Symbol('m', integer=True, positive=True)), (sp.Symbol('m', integer=True, positive=True), a, sp.oo)); return (W == sp.oo or None) if none else W.is_finite and eq(num(g), num(W))
        if none: return None
        if c.is_number: return eq(num(g), num(sum(f.subs(v, i) for i in range(int(a), int(c) + 1))))
        return all(eq(num(g.subs(c, n)), num(sum(f.subs(v, i) for i in range(int(a), n + 1)))) for n in (5, 8, 13))
tot = {}
def late(*_): raise TimeoutError
signal.signal(signal.SIGALRM, late)
for line in sys.stdin:
    o = json.loads(line); t = tot.setdefault(o['topic'], dict(right=0, none=0, wrong=0, unsure=0, ms=0)); t['ms'] = max(t['ms'], o['ms'])
    if o['kind'] == 'CRASH': print('CRASH', o['q'], o['note'][:200]); t['wrong'] += 1; continue
    try: signal.alarm(6); r = mark(o); signal.alarm(0)
    except TimeoutError: t['unsure'] += 1; print('  SLOW MARK', o['q'], o['text']); continue
    except Exception as e: signal.alarm(0); t['unsure'] += 1; print('  UNMARKED', o['q'], o['text'], type(e).__name__, str(e)[:80]); continue
    t['right' if r is True else 'none' if r is None else 'wrong'] += 1
    if r is False or r is None: print('WRONG   ' if r is False else 'no answer', o['q'], o['text'], o['note'])
for k, t in tot.items(): print(k.ljust(9), t)
