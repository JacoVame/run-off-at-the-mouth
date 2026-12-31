// Is the 13 x 13 mesh wide enough for gravity (RV31F)? Run from the repository root after `npx astro build`: node path/to/gravity.ts
import { readFileSync } from 'node:fs';
const { snapToLattice, XGRID, CELL, relief } = await import(process.cwd() + '/src/lib/graph/stage.ts');
const s = readFileSync('dist/esplora/index.html','utf8');
const d = JSON.parse(s.match(/id="map-data"[^>]*>(.*?)<\/script>/s)![1]);
const c = snapToLattice(d.nodes, d.view, XGRID), P = d.nodes.map((n:any)=>({id:n.id.slice(2),m:n.pagerank,c:c.get(n.id)!}));
const nn = P.map((p:any)=>Math.min(...P.filter((q:any)=>q!==p).map((q:any)=>Math.hypot(p.c[0]-q.c[0],p.c[1]-q.c[1]))));
console.log('cells', P.map((p:any)=>p.id.slice(0,14)+'@'+p.c+' m'+p.m.toFixed(2)).join(' | '));
console.log('nearest neighbour, cells: min',Math.min(...nn).toFixed(2),'median',nn.sort((a:number,b:number)=>a-b)[8].toFixed(2));
let lo=1e9,hi=-1e9; for(let x=0;x<=XGRID*CELL;x+=15)for(let y=0;y<=XGRID*CELL;y+=15){const z=relief(x,y);lo=Math.min(lo,z);hi=Math.max(hi,z);} console.log('decorative relief',lo.toFixed(0),hi.toFixed(0));
for (const law of ['pr','equal']) for (const eps of [0.35,0.5,0.8,1.2]) {
  const phi=(x:number,y:number,cut:number)=>P.reduce((t:number,q:any)=>{const r=Math.hypot(x-q.c[0],y-q.c[1]);return t-(law==='pr'?q.m:0.5)*Math.max(0,1/Math.hypot(r,eps)-1/Math.hypot(cut,eps));},0);
  for (const cut of [3,6,13]) {
    const own=P.map((p:any)=>phi(p.c[0],p.c[1],cut)), deep=Math.min(...own);
    let sep=0,tot=0; P.forEach((p:any,i:number)=>{ let dir=0; // a well reads as separate if along the way to its nearest neighbour the floor rises by >=10% of the deepest well
      const q=P.filter((o:any)=>o!==p).sort((a:any,b:any)=>Math.hypot(a.c[0]-p.c[0],a.c[1]-p.c[1])-Math.hypot(b.c[0]-p.c[0],b.c[1]-p.c[1]))[0];
      let top=-1e9; for(let t=0;t<=1;t+=0.05) top=Math.max(top,phi(p.c[0]+(q.c[0]-p.c[0])*t,p.c[1]+(q.c[1]-p.c[1])*t,cut));
      tot++; if(top-own[i]>=-0.1*deep) sep++; });
    let edge=0; for(let k=0;k<=12;k++) edge=Math.min(edge,phi(k,-2,cut),phi(k,14,cut),phi(-2,k,cut),phi(14,k,cut));
    console.log(law,'eps',eps,'cutoff',cut,'separate wells',sep+'/'+tot,'edge sinks to',(100*edge/deep).toFixed(0)+'% of the deepest');
  }
}
export {};
