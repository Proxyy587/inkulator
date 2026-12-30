// Random |x| and matrix problems, solved here. SymPy marks them:
//   node train/check-more.js 1 > /tmp/a.json; uv run --no-project --with sympy python train/mark-more.py /tmp/a.json
const B = '../';const {solve}=await import(B+'src/solve.js'),{tree}=await import(B+'train/notation.js'),{rng}=await import(B+'train/augment.js');
const R=rng(+process.argv[2]),n=()=>Math.floor(R.r(-6,7)),out=[];const mat=(r,c)=>Array.from({length:r},()=>Array.from({length:c},n)),T=m=>`⟦[${m.map(r=>r.join(',')).join(';')}⟧`,un=t=>t&&{rows:t.rows?.map(r=>r.map(c=>c))};
const {toText}=await import(B+'src/arrange.js');const py=t=>toText(t).replace(/\^/g,'**').replace(/√/g,'sqrt').replace(/(\d)(sqrt|\()/g,'$1*$2').replace(/\)\(/g,')*(').replace(/\)sqrt/g,')*sqrt');
const cell=a=>{const t=a?.answers[0]?.tree.items.at(-1);return t?.type==='matrix'?t.rows.map(r=>r.map(py)):null},val=a=>a?.answers[0]?a.answers.map(z=>py({type:'row',items:z.tree.items.slice(z.tree.items.findIndex(i=>i.label==='=')+1)})):null;
for(let i=0;i<120;i++){const k=1+Math.floor(R.r(1,4)),A=mat(k,k),D=mat(k,k),c=1+Math.floor(R.r(0,3)),E=mat(k,c),d=Math.floor(R.r(2,6));const run=(op,ls,f=cell)=>{let r;try{r=solve(ls.map(tree)).at(-1)}catch(e){r={note:'CRASH '+e.message,answers:[]}}out.push({op,A,D,E,d,got:f(r),note:r?.note})};
 run('mul',[`A=${T(A)}`,`B=${T(E)}`,'AB']);run('inv',[`A=${T(A)}`,'A^{-1}']);run('det',[`A=${T(A)}`,'|A|'],val);run('lin',[`A=${T(A)}`,`B=${T(D)}`,`${d}A-B^T`]);run('pow',[`A=${T(A)}`,`A^${d}`]);run('sys',[`A=${T(A)}`,`B=${T(E)}`,'AX=B']);}
for(let i=0;i<250;i++){let a=n()||1,b=n(),c=n()||1,d=n(),e=Math.floor(R.r(0,12)),s=(a,b)=>`|${a===1?'':a===-1?'-':a}x${b<0?b:'+'+b}|`;const q=(op,t)=>{let r;try{r=solve([tree(t)])[0]}catch(x){r={note:'CRASH '+x.message,answers:[]}}out.push({op,t,a,b,c,d,e,kind:r?.kind,got:r?.answers.map(z=>py(z.tree)),note:r?.note})};
 q('abs1',`${s(a,b)}=${e}`);q('abs2',`${s(a,b)}+${s(c,d)}=${e}`);q('lt',`${s(a,b)}<${e}`);q('ge',`${s(a,b)}≥${e}`);q('int',`I{${-Math.abs(n())}/${Math.abs(n())}}${s(a,b)}dx`);out.at(-1).lim=out.at(-1).t.match(/\{(-?\d+)\/(-?\d+)\}/).slice(1).map(Number);}
console.log(JSON.stringify(out));
