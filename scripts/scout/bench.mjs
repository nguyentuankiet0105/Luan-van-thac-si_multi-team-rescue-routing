// So quét ưu tiên (scout.ts) với bay xoắn ốc và bay luống, trên các kịch bản do scenarios.py sinh.
// Chạy: python scripts/scout/scenarios.py && node scripts/scout/bench.mjs 2000 2040
// wait = quãng bay trung bình (m) một người phải chờ tới khi đã được thấy và có tuyến đường bộ đã quét, thông tới trạm (chặn trên 8 km).
import fs from "node:fs"; import zlib from "node:zlib";
const {scout}=await import(process.env.M||"../../apps/web/lib/scene3d/scout.ts");
const G=JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL("../../data/graphs/danang-hamnghi.json.gz",import.meta.url)))),S=JSON.parse(fs.readFileSync("/tmp/scout-scenarios.json")),O=[108.2105,16.0635],K=[106973.58,110650],W=[-745,-690,745,695],R=125,C=6,STEP=10;
const xy=([lat,lon])=>({x:(lon-O[0])*K[0],z:-(lat-O[1])*K[1]}),nodes=G.nodes.map(n=>xy(n));
const roads=G.edges.map(e=>{let g=e.geom.map(xy),L=0,d=[0];for(let i=1;i<g.length;i++)d.push(L+=Math.hypot(g[i].x-g[i-1].x,g[i].z-g[i-1].z));let i=1;while(i<g.length-1&&d[i]<L/2)i++;const t=(L/2-d[i-1])/((d[i]-d[i-1])||1);return{u:e.u,v:e.v,len:e.len,x:g[i-1].x+(g[i].x-g[i-1].x)*t,z:g[i-1].z+(g[i].z-g[i-1].z)*t}});
const nx=Math.ceil((W[2]-W[0])/C),nz=Math.ceil((W[3]-W[1])/C),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),box=(x,z)=>({x:clamp(x,W[0]+70,W[2]-70),z:clamp(z,W[1]+70,W[3]-70)});
function spiral(){const w=[];let x=0,z=-20;for(let k=1,d=0;k<=8;k++)for(let t=0;t<2;t++,d++){x+=[0,235,0,-235][d%4]*k;z+=[-235,0,235,0][d%4]*k;w.push(box(x,z));}return w}
function lawn(){const w=[];let f=0;for(let x=W[0]+110;x<W[2]+110;x+=235,f^=1){const a=box(x,f?W[3]:W[1]),b=box(x,f?W[1]:W[3]);w.push(a,b)}return w}
function run(mode,s,shut){ // start giống game
 const hit=new Uint8Array(nx*nz);let n=0,p={x:0,z:-20},way=mode==="spiral"?spiral():mode==="lawn"?lawn():[],to=null,flown=0;
 const at=q=>{const i=Math.floor((q.x-W[0])/C),j=Math.floor((q.z-W[1])/C);return i<0||j<0||i>=nx||j>=nz?1:hit[j*nx+i]};
 const all=shut[0].filter(e=>shut.every(l=>l.includes(e))),dead=new Set(all),ban=shut.map(l=>new Set(l)),ppl=new Map(s.sites);
 const path=known=>{const seen=new Set();for(const b of ban){const m=new Set(s.stations),t=[...s.stations];while(t.length)for(const [q,id] of adj[t.pop()])if(!b.has(id)&&!m.has(q)&&(!known||at(roads[id]))){m.add(q);t.push(q)}m.forEach(x=>seen.add(x))}return seen};
 const truth=path(false),need=s.sites.filter(([q])=>truth.has(q)).reduce((a,b)=>a+b[1],0),tot=s.sites.reduce((a,b)=>a+b[1],0),res={found:[],ok:[]};
 const sweep=()=>{const cx=(p.x-W[0])/C,cz=(p.z-W[1])/C,q=R/C;for(let j=Math.max(0,Math.floor(cz-q));j<=Math.min(nz-1,cz+q);j++)for(let i=Math.max(0,Math.floor(cx-q));i<=Math.min(nx-1,cx+q);i++)if(!hit[j*nx+i]&&(i-cx)**2+(j-cz)**2<q*q){hit[j*nx+i]=1;n++}};
 const covered=(a,b)=>{for(let k=1;k<=6;k++)if(!at({x:a.x+(b.x-a.x)*k/6,z:a.z+(b.z-a.z)*k/6}))return false;return true};
 const gap=()=>{let b=1e12,o=null;for(let x=W[0]+12;x<W[2];x+=24)for(let z=W[1]+12;z<W[3];z+=24)if(!at({x,z})){const d=(x-p.x)**2+(z-p.z)**2;if(d<b){b=d;o={x,z}}}return o};
 const K0={roads,nodes,stations:s.stations,seenRoad:i=>!!at(roads[i]),seenNode:i=>!!at(nodes[i]),shut:i=>dead.has(i),people:i=>at(nodes[i])?ppl.get(i)??0:0};
 let full=0,allr=0;while(flown<40000){sweep();if(flown%50===0){const f=s.sites.filter(([q])=>at(nodes[q])).reduce((a,b)=>a+b[1],0)/tot,kn=path(true);res.found.push(f);res.ok.push(need?s.sites.filter(([q])=>at(nodes[q])&&kn.has(q)).reduce((a,b)=>a+b[1],0)/need:1);}
  if(!allr&&roads.every(r=>at(r))&&nodes.every(r=>at(r)))allr=flown;
  if(n/(nx*nz)>.96){full=flown;break}
  if(mode==="scout"){if(!to||Math.hypot(to.x-p.x,to.z-p.z)<26||at(to)&&flown%100===0)to=scout(K0,[p],R)[0]??gap()}
  else{while(way[0]&&(Math.hypot(way[0].x-p.x,way[0].z-p.z)<26||covered(p,way[0])))way.shift();to=way[0]??gap()}
  if(!to){full=flown;break}const l=Math.hypot(to.x-p.x,to.z-p.z)||1,m=Math.min(STEP,l);p={x:p.x+(to.x-p.x)/l*m,z:p.z+(to.z-p.z)/l*m};flown+=STEP}
 const first=(a,v)=>{const i=a.findIndex(x=>x>=v-1e-9);return i<0?NaN:i*50},auc=a=>{let t=0;for(let i=0;i<160;i++)t+=1-(a[i]??a.at(-1));return t*50};
 return{full,allr:allr||NaN,f50:first(res.found,.5),f100:first(res.found,1),ok50:first(res.ok,.5),ok90:first(res.ok,.9),wait:auc(res.ok)}}
const adj=G.nodes.map(()=>[]);roads.forEach((r,i)=>{adj[r.u].push([r.v,i]);adj[r.v].push([r.u,i])});
const [lo,hi]=process.argv.slice(2).map(Number),med=a=>{a=a.filter(x=>!isNaN(x)).sort((x,y)=>x-y);return a[a.length>>1]};
for(const step of [0,1]){const list=S.filter(s=>s.seed>=lo&&s.seed<hi),r={};for(const m of (process.env.ONLY?["scout"]:["spiral","lawn","scout"]))r[m]=list.map(s=>run(m,s,s.shut[step]));
 for(const m in r)console.log(step?"nặng":"đầu",m,Object.keys(r[m][0]).map(k=>k+"="+Math.round(med(r[m].map(x=>x[k])))).join(" "),"wait tb",Math.round(r[m].reduce((a,x)=>a+x.wait,0)/list.length));
 if(!process.env.ONLY)for(const b of ["spiral","lawn"])for(const k of ["wait","ok90","allr"])console.log("  scout hơn",b,k,r.scout.filter((x,i)=>x[k]<r[b][i][k]).length,"thua",r.scout.filter((x,i)=>x[k]>r[b][i][k]).length)}
