import * as T from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { WebGLPathTracer, ShapedAreaLight, GradientEquirectTexture } from 'three-gpu-pathtracer';
const C={black:'#17171b',white:'#f6f6f4',blue:'#3f7bff'};
const mat=(c,r=.42)=>new T.MeshPhysicalMaterial({color:c,roughness:r,clearcoat:.25,clearcoatRoughness:.35});
const loader=new SVGLoader();
const shapes=d=>loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths.flatMap(p=>SVGLoader.createShapes(p));
function slab(d,depth,bevel,m){const sh=shapes(d).map(q=>{const L=q.getLength(),n=150,pp=q.getSpacedPoints(n).slice(0,-1),o=[];for(const p of pp)if(!o.length||p.distanceTo(o.at(-1))>L/n*.5)o.push(p);for(let k=0;k<2;k++){const c=o.map(p=>p.clone());o.forEach((p,i)=>{const a=c.at(i-1),b=c[(i+1)%c.length];p.set((a.x+2*c[i].x+b.x)/4,(a.y+2*c[i].y+b.y)/4)})}return new T.Shape(o)});const g=new T.ExtrudeGeometry(sh,{depth:depth-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:10,curveSegments:40});g.translate(0,0,bevel);return new T.Mesh(g,m)}
function rope(pts,r,m,z=0){const g=new T.Group(),v=pts.map(p=>new T.Vector3(p[0],p[1],(p[2]??0)+z)),parts=[[v[0]]];for(let i=1;i<v.length;i++){parts.at(-1).push(v[i]);if(i<v.length-1&&v[i].clone().sub(v[i-1]).angleTo(v[i+1].clone().sub(v[i]))>1.15)parts.push([v[i]])}
 const ball=e=>{const s=new T.Mesh(new T.SphereGeometry(r,32,24),m);s.position.copy(e);g.add(s)};for(const q of parts){const c=q.length>2?new T.CatmullRomCurve3(q,false,'catmullrom',.5):new T.LineCurve3(q[0],q[1]);g.add(new T.Mesh(new T.TubeGeometry(c,Math.max(2,q.length*14),r,32,false),m));ball(q[0]);ball(q.at(-1))}return g}
// every object is drawn y-down in a box about 100 wide, lying on z=0, then scaled
const wrap=(kids,w,h)=>{const i=new T.Group(),g=new T.Group();kids.forEach(k=>i.add(k));i.position.set(-w/2,h/2,0);i.scale.set(1,-1,1);i.updateMatrixWorld(true);
 i.traverse(m=>{if(!m.isMesh)return;let q=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();q.applyMatrix4(m.matrixWorld);if(m.matrixWorld.determinant()<0)for(const k of ['position','normal','uv']){const a=q.attributes[k];if(!a)continue;const n=a.itemSize,d=a.array;for(let t=0;t<a.count;t+=3)for(let c=0;c<n;c++){const x=(t+1)*n+c,y=(t+2)*n+c,v=d[x];d[x]=d[y];d[y]=v}}g.add(new T.Mesh(q,m.material))});return g};
const NIB='M410 160H614A24 24 0 0 1 638 184V244C638 312 752 330 752 436C752 566 604 708 527 866Q512 892 497 866C420 708 272 566 272 436C272 330 386 312 386 244V184A24 24 0 0 1 410 160Z';
const O={
 nib:(b='black')=>{const f=(x,y)=>[(x-272)/4.8,(y-160)/4.8],g=wrap([(()=>{const m=slab(NIB,120,16,mat(C[b],.34));m.scale.set(1/4.8,1/4.8,1/4.8);m.position.set(-272/4.8,-160/4.8,0);return m})(),rope([[402,398],[512,386],[624,386]].map(p=>f(...p)),6.4,mat(C.white),22.5),rope([[400,512],[512,501],[626,498]].map(p=>f(...p)),6.4,mat(C.blue),22.5),rope([f(512,622),f(512,800)],2.3,mat(C.white),23.6)],100,152);return g},
 cloud:(b='black')=>wrap([slab('M26 80h46a20 20 0 0 0 3.5-39.7A29 29 0 0 0 20.6 41 19.7 19.7 0 0 0 26 80z',26,7,mat(C[b])),rope([[29,57],[36,60.5],[43,57]],3.3,mat(b==='black'?C.white:C.black),25),rope([[54,57],[61,60.5],[68,57]],3.3,mat(C.blue),25)],96,104),
 lock:(b='black')=>wrap([rope([[29,46],[29,31],[32,21],[40,14.5],[48,12.5],[56,14.5],[64,21],[67,31],[67,46]],5.6,mat('#c9ccd4',.25),13),slab('M29 39h38a15 15 0 0 1 15 15v17a15 15 0 0 1-15 15H29a15 15 0 0 1-15-15V54a15 15 0 0 1 15-15z',26,9,mat(C[b])),rope([[33,56],[63,56]],4,mat(b==='black'?C.white:C.black),25),rope([[33,70],[63,70]],4,mat(C.blue),25)],96,96),
 tag:(b='black')=>{const d='M39.5 12.5a11 11 0 0 1 17 0l17.5 21a13 13 0 0 1 3 8.3V74a13 13 0 0 1-13 13H32a13 13 0 0 1-13-13V41.8a13 13 0 0 1 3-8.3z';return wrap([slab(d,18,7,mat(C[b])),rope([[36,54],[60,54]],3.8,mat(b==='black'?C.white:C.black),17),rope([[36,68],[60,68]],3.8,mat(C.blue),17),(()=>{const m=new T.Mesh(new T.TorusGeometry(5.5,2.2,18,40),mat('#c9ccd4',.25));m.position.set(48,28,17.5);return m})(),rope([[48,28,14],[49,20,24],[56,10,22],[68,2,12],[84,2,4],[96,-10,2],[112,-10,2]],1.5,mat(C.blue))],96,96)},
 mouse:(b='black')=>wrap([slab('M48 8a26 26 0 0 1 26 26v28a26 26 0 0 1-52 0V34a26 26 0 0 1 26-26z',30,14,mat(C[b])),rope([[48,24],[48,34]],3.8,mat(b==='black'?C.white:C.black),29),rope([[37,58],[48,62.5],[59,58]],3.6,mat(C.blue),29),rope([[48,10,8],[48,0,4],[44,-14,2],[52,-30,2],[46,-50,2]],1.7,mat('#c9ccd4'))],96,96),
};
const G={
 2:[[[8,21],[14,8],[29,3],[44,9],[48,23],[41,38],[25,56],[7,75]],[[7,75],[54,74]]],3:[[[8,11],[23,3],[40,7],[45,20],[38,32],[24,37]],[[24,37],[42,41],[51,55],[45,70],[29,78],[12,75],[3,66]]],
 5:[[[50,4],[14,6]],[[14,6],[11,35]],[[11,35],[26,29],[43,34],[51,50],[46,68],[30,78],[13,75],[3,66]]],7:[[[5,7],[51,5]],[[51,5],[39,30],[28,54],[22,79]]],
 x:[[[8,16],[30,44],[52,70]],[[50,16],[29,44],[6,72]]],'+':[[[30,12],[30,68]],[[2,40],[58,40]]],'=':[[[4,28],[56,26]],[[4,54],[56,52]]],
 r:[[[0,48],[10,43]],[[10,43],[22,76]],[[22,76],[38,3]],[[38,3],[92,3]]],i:[[[50,13],[44,3],[34,4],[29,16],[28,40],[26,64],[21,77],[11,78],[5,68]]],p:[[[2,20],[12,12],[30,12],[58,10]],[[20,14],[18,44],[10,74]],[[41,13],[40,46],[44,68],[57,68]]],
 9:[[[46,22],[40,8],[26,4],[12,11],[8,25],[16,38],[31,38],[43,30],[46,22]],[[46,22],[44,50],[38,79]]],4:[[[30,3],[18,26],[6,50]],[[6,50],[56,47]],[[40,26],[38,52],[36,79]]]};
const glyph=(k,c,r=8.5)=>wrap(G[k].map(s=>rope(s,r,mat(C[c]),r)),60,80);
window.make=async(name,w,h,dark,samples)=>{
 const s=new T.Scene(),ground=(window.GROUND??(dark?'#363b4d':'#bfd5ff'));
 const floor=new T.Mesh(new T.PlaneGeometry(4000,4000),new T.MeshStandardMaterial({color:ground,roughness:.95}));s.add(floor);window.S3=s;window.FL=floor;
 const env=new GradientEquirectTexture(64);env.topColor.set('#ffffff');env.bottomColor.set('#ffffff');env.update();s.environment=env;s.environmentIntensity=dark?.34:.62;
 const put=(o,x,y,k=1,rz=0,rx=0,ry=0,z=0)=>{const g=new T.Group();o.rotation.set(rx,ry,0);g.add(o);g.rotation.z=rz;g.position.set(x,y,z);g.scale.setScalar(k);s.add(g);return g};
 const cam=new T.PerspectiveCamera(26,w/h,1,8000);
 const B=dark?'white':'black';
 if(name.startsWith('hero')){SCENES[name](put,B,dark);const H=1000;cam.position.set(0,-260,H/2/Math.tan(13*Math.PI/180)*.97);cam.lookAt(0,0,0)}
 else if(name==='end'){SCENES.end(put,B,dark);cam.fov=20;cam.position.set(0,-620,1500);cam.lookAt(0,30,20)}
 else {const o=O[name](B);put(o,name==='tag'?-6:0,name==='mouse'?-4:0,1,({cloud:.1,lock:-.16,tag:.2,mouse:-.22})[name],0,0,1);cam.fov=22;cam.position.set(0,-190,390);cam.lookAt(0,-2,8)}
 cam.updateProjectionMatrix();
 const big=name.startsWith('hero')||name==='end',R=big?1000:330,L=new ShapedAreaLight(new T.Color('#fff'),dark?30:34,R*1.1,R*1.1);L.position.set(-R*2.1,R*2.1,R*3);L.lookAt(0,0,0);s.add(L);
 const r=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(w,h);r.toneMapping=T.NeutralToneMapping??T.ACESFilmicToneMapping;r.toneMappingExposure=window.EXPO??1;document.body.replaceChildren(r.domElement);
 const p=new WebGLPathTracer(r);p.tiles.set(big?3:1,big?3:1);p.bounces=5;p.filterGlossyFactor=.5;p.renderToCanvas=true;p.fadeDuration=0;p.minSamples=0;p.renderDelay=0;p.rasterizeScene=false;p.setScene(s,cam);
 p.renderSample();for(let i=0;i<400&&(p._pathTracer?.isCompiling||i<4);i++){await new Promise(z=>setTimeout(z,50));p.renderSample()}p.reset();const t0=performance.now();while(p.samples<samples){p.renderSample();await new Promise(z=>setTimeout(z,0));if(performance.now()-t0>170000)break}
 window.out=r.domElement.toDataURL('image/png');
 if(name.startsWith('hero')){const m=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});m.setPixelRatio(1);m.setSize(w,h);const ob=new T.MeshBasicMaterial({color:'#fff'});floor.visible=false;s.overrideMaterial=ob;const bg=s.background;s.background=new T.Color('#000');m.render(s,cam);const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(m.domElement,0,0);const a=x.getImageData(0,0,w,h).data.slice();x.drawImage(r.domElement,0,0);const d=x.getImageData(0,0,w,h);for(let i=0;i<d.data.length;i+=4)d.data[i+3]=a[i];x.putImageData(d,0,0);window.cut=c.toDataURL('image/png');m.dispose()}return [name,p.samples|0,Math.round(performance.now()-t0)];
};
const SCENES={
 hero(put,B){put(O.nib(B),805,215,2.4,-.5,.1,0,4);put(glyph('x',B),-876,290,1.9,.14);put(glyph('=','blue'),-866,75,1.75,-.1);put(glyph('5','white'),-848,-160,2.05,.1);put(glyph('p','blue'),850,-285,1.75,-.1)},
 heros(put,B){put(O.nib(B),345,352,1.7,-.5,.1,0,4);put(glyph('x',B),-390,378,1.8,.14);put(glyph('=','blue'),-248,378,1.55,-.1);put(glyph('5','white'),-106,376,2.05,.1)},
 herom(put,B){put(O.nib(B),183,388,1.28,-.5,.1,0,4);put(glyph('x',B),-226,405,1.32,.14);put(glyph('=','blue'),-129,405,1.1,-.1);put(glyph('5','white'),-30,403,1.45,.1)},
 end(put,B){const g=new T.Group();put(O.nib(B),330,70,2.7,-.62,.25,0,30);put(wrap([rope([[0,40],[60,20],[120,46],[190,26],[262,38]],6,mat(C.blue),6)],0,0),-335,15,2)}
};
window.ready=1;
