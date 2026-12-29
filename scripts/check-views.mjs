// Finds moves where the coach hides an arm or a leg through the whole rep, turns the camera as little as possible until all four can be seen,
// and writes the new angles to src/data/turns.ts. Start `npm run dev -- --port 5200` first and set TURNS in turns.ts to ''.
// Run four at once, `node scripts/check-views.mjs all 0/4` to `3/4`, then `node scripts/check-views.mjs join 4`.
import { readFileSync } from 'fs';
import { createRequire } from 'module'; import {writeFileSync} from 'fs'; const { chromium } = createRequire(import.meta.url)('playwright-core');
const [,,which='base',part='0/1',fig='m.1.2.short.1.tee.1.studio.red',orb='0']=process.argv,[pi,pn]=part.split('/').map(Number);
const { tmpdir } = await import('os');
if (which === 'join') {
  const d = Object.assign({}, ...Array.from({ length: Number(part) }, (_, i) => JSON.parse(readFileSync(`${tmpdir()}/repboard-turn-all-${i}.json`, 'utf8')))), t = [];
  for (const [k, [c, , before]] of Object.entries(d)) { const ref = d[k.split('~')[0]][0]; if (before >= 17 || (k.includes('~') && c.join() === ref.join())) continue; t.push(`${k}:${((c[0] + 540) % 360) - 180}${c[1] > 0.16 ? `:${Math.round(c[1] * 100)}` : ''}`); }
  const f = new URL('../src/data/turns.ts', import.meta.url); writeFileSync(f, readFileSync(f, 'utf8').replace(/const TURNS = '.*';/, `const TURNS = '${t.join(' ')}';`)); console.log(t.length, 'angles written'); process.exit();
}
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']}),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:5200/');
const r=await p.evaluate(async({which,pi,pn,fig,orb})=>{
 const {Stage}=await import('/src/coach/stage.ts'),X=await import('/src/data/exercises.ts'),{cycle}=await import('/src/coach/pose.ts'),{BONES}=await import('/src/coach/skeleton.ts');
 const t0=performance.now();
 const S=96,st=new Stage(document.createElement('canvas'),{lowPower:true,figure:fig,shadows:false});st.size(S,S,1);const gl=st.renderer.getContext(),out={},px=new Uint8Array(S*S*4);
 const list=(which==='base'?X.EXERCISES:which==='all'?X.EXERCISES:which.split(',').map(i=>X.BY_ID[i]).filter(Boolean)).filter((_,i)=>i%pn===pi);
 const cols=[[255,0,0],[0,255,0],[0,0,255],[255,255,0]];
 // limb ids painted as flat vertex colours through the material's emissive stage
 let tagged=null;const tag=()=>{if(tagged===st.model)return;tagged=st.model;st.model.traverse(o=>{if(!o.isSkinnedMesh)return;const g=o.geometry,si=g.getAttribute('skinIndex'),sw=g.getAttribute('skinWeight'),n=si.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){let k=0;const w=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)];for(let q=1;q<4;q++)if(w[q]>w[k])k=q;const B=BONES[[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)][k]],l=/^(upper|fore|hand)/.test(B)?0:/^(thigh|shin|foot)/.test(B)?2:-1,id=l<0?-1:l+(B.endsWith('R')?1:0);if(id>=0)c.set(cols[id].map(v=>v/255),i*3);else c.set([1,0,1],i*3)}
  g.setAttribute('limb',new (g.getAttribute('position').constructor)(c,3));const m=o.material,old=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{old&&old(s,r);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 limb;varying vec3 vLimb;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLimb=limb;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLimb;').replace(/}\s*$/,'gl_FragColor=vec4(vLimb,1.0);}')};m.customProgramCacheKey=()=>'limb'+o.id;m.needsUpdate=true})};

 const see=(e,N=4)=>{st.setExercise(e,{weighted:true});tag();const c=cycle(e.frames),best=[0,0,0,0];let mean=0;
  for(let i=0;i<N;i++){st.draw(c*(i+0.5)/N);gl.readPixels(0,0,S,S,gl.RGBA,gl.UNSIGNED_BYTE,px);const k=[0,0,0,0];for(let j=0;j<px.length;j+=4){const R=px[j],G=px[j+1],Bb=px[j+2];const id=R>250&&G<5&&Bb<5?0:G>250&&R<5&&Bb<5?1:Bb>250&&R<5&&G<5?2:R>250&&G>250&&Bb<5?3:-1;if(id>=0)k[id]++}
   k.forEach((v,q)=>best[q]=Math.max(best[q],v));mean+=Math.min(...k)/N}
  return Math.min(Math.min(...best),mean*1.6)};
 const GOOD=17,turns=[];for(const v of [0.16,0.38])for(const d of [0,12,-12,24,-24,36,-36,48,-48,62,-62])if(d||v>0.16)turns.push([d,v,Math.abs(d)/12+(v>0.16?1.6:0)]);turns.sort((a,b)=>a[2]-b[2]);
 const best=(e,from)=>{const base={...e,cam:from[0],elv:from[1]};let s=see(base);if(s>=GOOD)return [from,s,s];const s0=s;let top=[from,s];const mine=turns.map(t=>{const a=Math.abs(((from[0]+t[0]+540)%360)-180);return [t[0],t[1],t[2]+(a>112&&a>Math.abs(((from[0]+540)%360)-180)?2.5:0)]}).sort((a,b)=>a[2]-b[2]);for(const [d,v] of mine){let c=from[0]+d;const w=see({...e,cam:c,elv:v});if(w>=GOOD)return [[c,v],w,s0];if(w>top[1]+1.5)top=[[c,v],w]}return [...top,s0]};
 st.setTool('db');
 for(const e of list){const r=best(e,[e.cam0??e.cam,0.16]);out[e.id]=r;if(which==='all')for(const x of X.familyOf(e)){const q=best(x,x.cam===e.cam?r[0]:[x.cam,0.16]);out[x.id]=q}}
 return {out,ms:performance.now()-t0,n:list.length}},{which,pi,pn,fig,orb});
writeFileSync(`${tmpdir()}/repboard-turn-${which}-${pi}.json`,JSON.stringify(r.out));console.log(r.n,Math.round(r.ms),JSON.stringify(Object.entries(r.out).slice(0,3)));await b.close();
