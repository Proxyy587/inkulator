"""SymPy marks the problems from check-more.js."""
import json,sys
from sympy import *
x=symbols('x'); ok={};bad=[]
def P(s): return sympify(s.replace('≈',''))
for q in json.load(open(sys.argv[1])):
    op=q['op'];g=q['got'];r=False
    try:
        if 'A' in q:
            A=Matrix(q['A']);D=Matrix(q['D']);E=Matrix(q['E']);d=q['d']; sing=A.det()==0
            if op in('inv','sys') and sing: r = g is None and '0' in (q['note'] or '')
            elif op=='det': r=P(g[0])==A.det()
            else:
                w={'mul':lambda:A*E,'inv':lambda:A.inv(),'lin':lambda:d*A-D.T,'pow':lambda:A**d,'sys':lambda:A.inv()*E}[op]()
                r=g is not None and Matrix([[P(c) for c in l] for l in g])==w
        else:
            a,b,c,d,e=[q[k] for k in 'abcde']; f=lambda t:abs(a*t+b); h=lambda t:abs(a*t+b)+(abs(c*t+d) if op=='abs2' else 0)-e
            if op=='int': r=simplify(P(g[0].lstrip('= '))-integrate(Abs(a*x+b),(x,*q['lim'])))==0
            else:
                br=sorted({Rational(-b,a)}|({Rational(-d,c)} if op=='abs2' else set())); pts=set(br)
                for s1 in(1,-1):
                    for s2 in(1,-1):
                        k=s1*a+(s2*c if op=='abs2' else 0);m=s1*b+(s2*d if op=='abs2' else 0)-e
                        if k: pts.add(Rational(-m,k))
                pts=sorted(pts); test=[pts[0]-1]+[z for i,p in enumerate(pts) for z in ([p,(p+pts[i+1])/2] if i+1<len(pts) else [p])]+[pts[-1]+1]
                cond={'abs1':lambda t:h(t)==0,'abs2':lambda t:h(t)==0,'lt':lambda t:h(t)<0,'ge':lambda t:h(t)>=0}[op]
                import re
                def says(t):
                    if q['kind']=='always': return True
                    for s in g:
                        p=re.split('([<>≤≥=])',s); v=[t if z.strip()=='x' else (z if z in '<>≤≥=' else P(z)) for z in p]
                        o={'<':lambda u,w:u<w,'>':lambda u,w:u>w,'≤':lambda u,w:u<=w,'≥':lambda u,w:u>=w,'=':lambda u,w:u==w}
                        if all(o[v[i]](v[i-1],v[i+1]) for i in range(1,len(v),2)): return True
                    return False
                r=all(says(t)==bool(cond(t)) for t in test) and q['kind']!='unsolved'
    except Exception as ex: q['err']=str(ex)
    ok.setdefault(op,[0,0]);ok[op][1]+=1;ok[op][0]+=r
    if not r: bad.append({k:q.get(k) for k in('op','t','A','E','got','note','err')})
print(ok);print(len(bad),*bad[:6],sep='\n')
