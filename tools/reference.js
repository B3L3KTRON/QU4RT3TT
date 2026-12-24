// Erzeugt tests/events.json: zufällige Zustände und die Noten, die der Prototyp dafür spielt.
const fs=require('fs');const src=fs.readFileSync(process.argv[2],'utf8');const core=src.slice(0,src.indexOf('/* Audio */'));
let seed=7;Math.random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const f=new Function('document','localStorage','fs',core+`
const R=Math.random,out=[];
for(let c=0;c<160;c++){S.root=rnd(12);S.mode=pick(Object.keys(MODES));S.color=pick(Object.keys(COL));S.lean=R()<.7;S.link=R()<.85;S.arc=R()<.4;
P.forEach(k=>{const q=S.parts[k];Object.assign(q,clone(PRE[k][pick(Object.keys(PRE[k]))]));q.mo=pick(Object.keys(MOT[k]));q.x=R()*2-1;q.z=R();if(R()<.5){q.x*=.3;q.z*=.4}q.mute=R()<.08;q.oct=rnd(3)-1;q.strum=R()<.5?0:R()});
S.phrase=mkPhrase(S.parts.phrase.mo);S.melody=mkMelody(S.parts.melody.mo);S.chords={};S.flip={};for(let d=0;d<7;d++){if(R()<.2)S.chords[d]=[...new Set(Array.from({length:1+rnd(6)},()=>rnd(14)))].sort((a,b)=>a-b);if(R()<.2)S.flip[d]=1}
for(const k of ['sp','na','di','dr'])S.macro[k]=R()<.3?.5:R();const ab=S.arc?rnd(32):-1;MC=calcMC(ab);const deg=rnd(7),ev=[];for(let i=0;i<32;i++)ev.push(events(i,deg,i==3).map(e=>[P.indexOf(e.k),e.m,+e.l.toFixed(6),+e.v.toFixed(6),+e.o.toFixed(6)]));out.push({state:clone(S),deg,ab,ev})}
fs.writeFileSync(${JSON.stringify(process.argv[3])},JSON.stringify(out));console.log(out.length,'Fälle',out.reduce((a,c)=>a+c.ev.flat().length,0),'Noten')`);
f({getElementById:()=>null},{getItem:()=>null},fs);
