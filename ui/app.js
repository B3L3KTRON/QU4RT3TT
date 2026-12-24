{
const $=i=>document.getElementById(i),clone=o=>JSON.parse(JSON.stringify(o)),rnd=n=>Math.floor(Math.random()*n),pick=a=>a[rnd(a.length)],clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const N=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],ROM=['I','II','III','IV','V','VI','VII'];
const MODES={Moll:[0,2,3,5,7,8,10],Dur:[0,2,4,5,7,9,11],Dorisch:[0,2,3,5,7,9,10],Mixolydisch:[0,2,4,5,7,9,10],Lydisch:[0,2,4,6,7,9,11],Phrygisch:[0,1,3,5,7,8,10],'Harmonisch Moll':[0,2,3,5,7,8,11]};
const COL={Klar:[0,2,4],Samt:[0,2,4,6],Neun:[0,2,4,6,8],Schwebend:[0,3,4],Offen:[0,4,8],Nacht:[0,2,6,8]};
const P=['bass','chord','phrase','melody'],PN={bass:'Bass',chord:'Akkorde',phrase:'Phrase',melody:'Melodie'},PC={bass:'#ff6a3d',chord:'#f2c14b',phrase:'#7aa7ff',melody:'#4fe0b0'};
const ENG={analog:'Analog',fm:'FM',glas:'Glas',chor:'Chor',zupf:'Saite'};
const p=(eng,cut,res,att,rel,wide,col,drive,sus)=>({eng,cut,res,att,rel,wide,col,drive,sus});
// cut/res/att/rel/wide/col/drive/sus: alle 0..1
const PRE={bass:{Tiefbau:p('analog',.38,.2,0,.12,.1,.2,.25,.8),Gummi:p('fm',.5,.1,0,.15,.05,.35,.1,.5),Kontrabass:p('zupf',.45,.1,0,.2,0,.3,.1,.8),Wumme:p('analog',.3,.5,0,.1,.3,.9,.6,.7)},
chord:{Samtkissen:p('analog',.5,.1,.35,.5,.45,.1,.05,.8),Rohrpost:p('fm',.7,.1,0,.4,.2,.25,.05,.35),Kathedrale:p('chor',.7,.1,.4,.6,.5,.4,0,.9),Milchglas:p('glas',.65,.1,.15,.6,.3,.5,0,.6),Nylon:p('zupf',.7,.1,0,.4,0,.5,0,.8)},
phrase:{Kiesel:p('zupf',.75,.1,0,.3,0,.6,.05,.8),Tropfen:p('fm',.7,.1,0,.25,.1,.5,0,.1),Spieluhr:p('glas',.8,.1,0,.4,.1,.7,0,.1),Nadel:p('analog',.52,.45,0,.15,.2,.7,.2,.25)},
melody:{Pfeife:p('analog',.6,.1,.08,.25,.08,0,0,.8),Eule:p('chor',.75,.1,.12,.3,.2,.7,0,.9),Laterne:p('fm',.7,.1,.02,.4,.12,.15,0,.6),Funke:p('analog',.68,.3,.02,.25,.35,.5,.3,.7)}};
const PAR={cut:'Helligkeit',res:'Resonanz',att:'Anschwellen',rel:'Ausklang',wide:'Breite',col:'Farbe',drive:'Zerrung',sus:'Haltepegel'};
const FX={echo:'Echo',hall:'Hall',chorus:'Chorus',pump:'Pumpen',tape:'Bandleiern',bright:'Höhen',swing:'Swing',human:'Menschlich',vol:'Lautstärke'};
// [Schritt, Länge, Skalenstufe] über 16 Schritte
const MOT={bass:{Liegend:'s',Puls:[0,2,4,6,8,10,12,14].map(s=>[s,1.6,0]),Oktaven:[0,4,8,12].flatMap(s=>[[s,1.6,0],[s+2,1.4,7]]),Synkope:[[0,2.6,0],[3,2.6,0],[6,3,0],[10,1.6,4],[12,3,0]],Galopp:[0,4,8,12].flatMap(s=>[[s,1.5,0],[s+2,.8,0],[s+3,.8,0]])},
chord:{Fläche:'s',Anschlag:'g',Stoß:[[0,1.5],[3,1.5],[6,1.5],[10,1.5],[12,2]],Achtel:[0,2,4,6,8,10,12,14].map(s=>[s,1.2]),Offbeat:[2,6,10,14].map(s=>[s,1.4]),Gitarre:[[0,2.8,1],[3,2.6,1],[6,1.8,-1],[8,2.6,1],[11,1.6,-1],[14,1.6,-1]],'Arp auf':'u','Arp ab':'d','Arp Zickzack':'z'},
phrase:{Aufwärts:[0,2,4,7],Abwärts:[7,4,2,0],Pendel:[0,4,2,4,7,4,2,4],Dreier:[0,4,7],Zufall:null},melody:{Ruhig:.28,Singend:.45,Dicht:.72}};
const PROG={dur:[[0,4,5,3],[0,5,3,4],[5,3,0,4],[0,2,3,4],[3,4,2,5],[0,3,5,4]],moll:[[0,5,2,6],[0,3,5,4],[0,6,5,6],[5,6,0,0],[0,2,6,3],[3,5,0,6]]};

function mkPhrase(name){const a=Array(32).fill(null),m=MOT.phrase[name];if(m){for(let i=0;i<32;i+=2)a[i]={d:m[(i/2)%m.length],l:1.5}}else for(let i=0;i<32;i++)if(i%2==0?Math.random()<.75:Math.random()<.2)a[i]={d:pick([0,0,2,4,4,7,8,9]),l:1};return a}
function mkMelody(name){const dens=MOT.melody[name],a=Array(32).fill(null);let d=pick([4,7,9]),on=[];
 for(let i=0;i<16;i++){const w=i%4==0?1.25:i%2==0?1:.35;if(i==0||Math.random()<dens*w)on.push(i)}
 const mot=on.map(i=>{d=clamp(d+pick([-2,-1,-1,1,1,2,pick([-3,3])]),2,12);return[i,d]});
 const put=(o,e)=>mot.forEach(([i,v],k)=>{const nx=(mot[k+1]||[16])[0];let q=v;if(e&&k>=mot.length-2)q=k==mot.length-1?pick([7,4,9]):clamp(v+pick([-1,1]),2,12);a[i+o]={d:q,l:Math.max(1,Math.min(6,(nx-i)*.92))}});
 put(0,0);put(16,1);return a}
const part=(pr,mo,x,z,k)=>({pr,mo,x,z,mute:false,oct:0,...clone(PRE[k][pr])});
let S={v:1,root:9,mode:'Moll',bpm:104,color:'Samt',latch:true,kick:false,lean:true,prog:[0,5,2,6,-1,-1,-1,-1],
 parts:{bass:part('Tiefbau','Synkope',-.15,.12,'bass'),chord:part('Samtkissen','Fläche',-.62,.5,'chord'),phrase:part('Kiesel','Pendel',.6,.45,'phrase'),melody:part('Laterne','Singend',.22,.18,'melody')},
 fx:{echo:.35,hall:.45,chorus:.25,pump:.2,tape:.12,bright:.7,swing:.1,vol:.75},phrase:mkPhrase('Pendel'),melody:mkMelody('Singend')};
S.melody=Array(32).fill(null);[[0,7,3],[3,8,1],[4,9,4],[8,8,2],[10,7,2],[12,4,4],[16,7,3],[19,8,1],[20,11,4],[24,9,2],[26,8,2],[28,7,4]].forEach(([i,d,l])=>S.melody[i]={d,l});
const KEY='qu4rt3tt-1';
const ok=o=>o&&o.v===1&&P.every(k=>o.parts&&o.parts[k])&&MODES[o.mode]&&COL[o.color]&&Array.isArray(o.melody)&&Array.isArray(o.phrase)&&o.fx;
// Ältere Stände ergänzen
const mig=o=>{o.macro={sp:.5,na:.5,di:.5,dr:.5,...o.macro};o.chords??={};o.flip??={};o.link??=true;o.arc??=false;o.fx.human??=.25;P.forEach(k=>{o.parts[k].glide??=0;o.parts[k].strum??=0});return o};
S.parts.melody.x=.4;S.parts.phrase.x=.78;S.parts.phrase.z=.6;
S=mig(S);
let sel='chord',undo=[],saveT;
const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{sync()},300)};
const mark=()=>{undo.push(JSON.stringify(S));if(undo.length>60)undo.shift()};

/* Harmonie */
const sn=d=>{const s=MODES[S.mode],o=Math.floor(d/7);return S.root+12*o+s[d-o*7]};
const wrap12=(n,lo)=>lo+(((n-lo)%12)+12)%12;
const third=d=>sn(d+2)-sn(d),flipBy=d=>S.flip[d]?(third(d)==3?1:-1):0;
function chordNotes(deg){const own=S.chords[deg];if(own){const b=wrap12(sn(deg),50);return own.map(o=>b+sn(deg+o)-sn(deg))}
 const off=[...COL[S.color]];if(MC.sp>.66&&!off.includes(6))off.push(6);if(MC.sp>.86&&!off.includes(8))off.push(8);
 const a=[...new Set(off.map(o=>wrap12(sn(deg+o),55)))].sort((x,y)=>x-y);if(S.color=='Offen')a[1]+=12;return a}
function cname(deg){const r=sn(deg),t=third(deg)+flipBy(deg),f=sn(deg+4)-r;return N[((r%12)+12)%12]+(t==3?(f==6?'°':'m'):f==8?'+':'')}
function leanTo(d,deg){let best=d,bd=9;for(let q=d-2;q<=d+2;q++){const r=(((q-deg)%7)+7)%7;if((r==0||r==2||r==4)&&Math.abs(q-d)<bd){bd=Math.abs(q-d);best=q}}return best}
/* Zusammenspiel: wer nah beieinander steht, reagiert aufeinander */
const LINKS=[['phrase','melody','Antwort','Die Phrase macht Platz, wenn die Melodie ansetzt, und antwortet in den langen Tönen.'],['bass','chord','Groove','Die Akkorde übernehmen den Rhythmus des Basses.'],['chord','melody','Duett','Die Melodie bekommt eine zweite Stimme aus dem Akkord.'],['bass','phrase','Akzent','Die Phrase betont genau die Schläge des Basses.'],['chord','phrase','Färbung','Die Phrase spielt nur Töne, die im Akkord liegen.'],['bass','melody','Fill','Der Bass spielt am Taktende den Rhythmus der Melodie mit.']];
function linked(a,b){if(!S.link)return false;const p=S.parts[a],q=S.parts[b];return !p.mute&&!q.mute&&Math.hypot((p.x-q.x)*5,(p.z-q.z)*6)<2.3}
/* Makros und Spannungsbogen. MC = wirksame Werte dieses Takts */
const SECT=['Auftakt','Aufbau','Höhepunkt','Ausklang'];
function calcMC(ab=-1){const m=S.macro;if(ab<0)return{...m,ab};const i=ab>>3,t=(ab%8)/7,L=(a,b)=>a+(b-a)*t;
 const c=[{di:L(.2,.42),sp:L(.38,.48),na:L(.25,.5),dr:.45},{di:L(.5,.85),sp:L(.55,.95),na:L(.5,.62),dr:L(.5,.65)},{di:.8,sp:.6,na:.72,dr:.6},{di:L(.55,.15),sp:L(.5,.32),na:L(.5,.1),dr:L(.5,.42)}][i],o={ab};
 for(const k in c)o[k]=clamp(c[k]+m[k]-.5,0,1);o.kick=i==2;o.mask=ab<4?['chord','phrase']:ab<8?['chord','phrase','bass']:ab==15?['melody']:ab>27?['chord','melody']:null;return o}
let MC=calcMC();
const hsh=i=>{const x=Math.sin(i*127.1+11.7)*43758.5;return x-Math.floor(x)},rank=s=>s==0?0:s==8?.15:s%4==0?.32:s%2==0?.6:.85;
const near=(d,set)=>{for(let g=0;g<4;g++)for(const q of[d-g,d+g])if(set.includes(((q%7)+7)%7))return q;return d};
const singing=s=>!!(S.melody[s]||S.melody[(s+31)%32]);
// Liefert alle Noten eines 16tel-Schritts. Wiedergabe und MIDI-Export nutzen dieselbe Funktion.
function events(step,deg,fresh){const s16=step%16,rest=16-s16,ev=[],M=MC,di=M.di,keep=di>=.5||rank(s16)<=di*1.9+.02,extra=di>.5?(di-.5)*2:0,fl=flipBy(deg),fp=((sn(deg+2)%12)+12)%12;
 const add=(k,m,l,v,o=0)=>{if(M.mask&&!M.mask.includes(k))return;if(fl&&((m%12)+12)%12==fp)m+=fl;ev.push({k,m:m+12*S.parts[k].oct,l,v,o})};
 // Bass: bei viel Spannung bleibt er als Orgelpunkt auf dem Grundton liegen
 const bm=MOT.bass[S.parts.bass.mo],bd=M.sp>.8?0:deg,br=wrap12(sn(bd),33),bh=bm=='s'?null:bm.find(x=>x[0]==s16),me=S.melody[step];
 if(!bh&&bm!='s'&&linked('bass','melody')&&s16>=10&&me)add('bass',br+(s16%4?sn(bd+4)-sn(bd):12),1.2,.75);
 else if(bm=='s'){if(fresh||s16==0)add('bass',br,rest-.1,.9)}else if(bh&&keep)add('bass',br+sn(bd+bh[2])-sn(bd),bh[1],s16%4?.75:.95);
 else if(!bh&&s16%2&&hsh(step)<extra*.45)add('bass',br+12,.6,.45);
 const cn=chordNotes(deg),cp=S.parts.chord,cm=MOT.chord[cp.mo],st=cp.strum*.055,hit=(l,v,dir=1,min=0)=>cn.forEach((m,i)=>add('chord',m,l,v,(dir>0?i:cn.length-1-i)*Math.max(st,min)));
 if(linked('bass','chord')&&bm!='s'){if(bh&&keep)hit(bh[1],s16%4?.65:.8)}
 else if(cm=='s'||cm=='g'){if(fresh||s16==0)hit(rest-.1,.7,1,cm=='g'?.035:0)}
 else if(typeof cm=='string'){const d16=di>.62,i=d16?step:step/2;if((d16||step%2==0)&&keep){const a=[...cn,cn[0]+12],n=a.length,z=2*n-2,q=i%z;add('chord',a[cm=='u'?i%n:cm=='d'?n-1-i%n:q<n?q:z-q],d16?.9:1.7,s16%4?.65:.85)}}
 else{const h=cm.find(x=>x[0]==s16);if(h&&keep)hit(h[1],s16%4?.6:.78,h[2]||1,h[2]?.014:0)}
 const base=60+0,pd=deg>3?deg-7:deg,ph=S.phrase[step],set=(S.chords[deg]||COL[S.color]).map(o=>((o%7)+7)%7),pv=q=>base+sn(pd+(linked('chord','phrase')?near(q,set):q)),quiet=linked('phrase','melody')&&singing(step)&&!(M.mask&&!M.mask.includes('melody'));
 if(!quiet){const ac_=linked('bass','phrase')?(bh||(bm=='s'&&s16==0)?.98:.38):step%4?.6:.8;if(ph){if(keep)add('phrase',pv(ph.d),ph.l,ac_)}else{const b=S.phrase[(step+31)%32];if(b&&hsh(step+40)<extra*.7)add('phrase',pv(b.d+7),.8,ac_*.6)}}
 if(me&&(keep||(M.mask&&M.mask.length==1))){const d=S.lean&&step%4==0?leanTo(me.d,deg):me.d,v=step%4?.75:.9;add('melody',base+sn(d),me.l,v);if(linked('chord','melody')){let q=d-2;while(![0,2,4].includes((((q-deg)%7)+7)%7))q--;add('melody',base+sn(q),me.l,v*.7)}}
 return ev}

/* Brücke zur C++-Engine: gleiche Namen wie Audio- und Taktteil des Prototyps */
const BK=window.__JUCE__.backend,wait=new Map();let callId=0;
BK.addEventListener('__juce__complete',({promiseId,result})=>{wait.get(promiseId)?.(result);wait.delete(promiseId)});
const call=(...params)=>new Promise(r=>{wait.set(++callId,r);BK.emitEvent('__juce__invoke',{name:'qt',params,resultId:callId})});
const ac={get currentTime(){return performance.now()/1000},state:'running'},M={},B={};
P.forEach((k,i)=>{const w=B[k]={w:new Float32Array(128)};w.an={getFloatTimeDomainData(a){for(let j=0;j<a.length;j++){const x=j/a.length*127,n=x|0;a[j]=w.w[n]+(w.w[n+1]-w.w[n])*(x-n)}}}});
const boot=()=>{};let sendT=0,lastJ='',ready=false;
const flush=()=>{clearTimeout(sendT);sendT=0;if(!ready)return;const j=JSON.stringify(S);if(j!==lastJ){lastJ=j;call('state',j)}},sync=()=>{if(!sendT)sendT=setTimeout(flush,16)};
let vid=0;function voice(k,m,t,dur,v){const id=vid=vid%900+1;pulses.push({k,t:ac.currentTime,m});call('solo',id,P.indexOf(k),m,dur,v);return{off(){call('soloOff',id)}}}
let arc0=0,log=[],takes=[],edDeg=0;try{const t=JSON.parse(localStorage.getItem('qu4rt3tt-takes'));if(Array.isArray(t))takes=t.filter(x=>Array.isArray(x)&&x.every(d=>d>=0&&d<7)).slice(0,8)}catch(e){}
let run=false,mode=null,step=0,cur=-1,held=[],fresh=false,slotNow=-1,startSlot=0,queue=[],pulses=[],hostRuns=false;
const slots=()=>S.prog.map((d,i)=>[d,i]).filter(x=>x[0]>=0);
function start(m){if(m!='loop')return;flush();keepTake();log=[];mode=m;run=true;call('play',startSlot);ui()}
function keepTake(){if(mode!='live'||log.length<2)return;const t=log.flatMap(([s,d],i)=>Array(Math.max(1,Math.round(((log[i+1]||[step])[0]-s)/16))).fill(d)).slice(0,8),j=t.join();takes=[t,...takes.filter(x=>x.join()!=j)].slice(0,8);try{localStorage.setItem('qu4rt3tt-takes',JSON.stringify(takes))}catch(e){}}
function stop(){if(hostRuns){msg('Der Takt kommt gerade von der DAW. Stoppen bitte dort.');return}call('stop');ended()}
function ended(){keepTake();log=[];run=false;mode=null;MC=calcMC();cur=-1;slotNow=-1;held=[];queue=[];ui()}
const record=d=>{if(writing){mark();S.prog[wcur]=d;wcur=(wcur+1)%8;save()}edDeg=d;if(mode!='loop')log.push([run?step:0,d])};
function press(d){flush();const off=S.latch&&run&&mode=='live'&&cur===d&&!held.length;held=held.filter(x=>x!==d);held.push(d);if(!off){record(d);if(!run){run=true;mode='live';step=0}cur=d}call('press',d);ui()}
function release(d){if(!held.includes(d))return;held=held.filter(x=>x!==d);call('release',d);ui()}
let writing=false,wcur=0,quietT=0;
BK.addEventListener('qt',e=>{
 e.w.forEach((a,k)=>{const w=B[P[k]].w;for(let i=0;i<128;i++)w[i]=a[i]/1000});
 (e.press||[]).forEach(record);(e.pulses||[]).forEach(([k,m])=>pulses.push({k:P[k],t:ac.currentTime,m}));
 (e.steps||[]).forEach(([st,sl,d,ab])=>{step=st+1;MC=ab<0?calcMC():calcMC(ab);queue.push({t:0,step:st%32,slot:sl,deg:d})});
 let ch=!!e.press;if(e.par){for(const k in e.par)(k in S.macro?S.macro:S.fx)[k]=e.par[k];lastJ=JSON.stringify(S);refresh.forEach(f=>f())}
 if(e.host!=hostRuns){hostRuns=e.host;$('bpm').disabled=hostRuns;ch=true}if(hostRuns&&document.activeElement!=$('bpm'))$('bpm').value=Math.round(e.bpm*10)/10;
 // Start und Stopp der Engine übernehmen, kurze Übergänge der eigenen Klicks überbrücken
 if(e.run!=run){if(++quietT>3){quietT=0;if(e.run){run=true;mode=e.loop?'loop':'live';ch=true}else{ended();return}}}else quietT=0;
 if(run){const m=e.loop?'loop':'live';if(m!=mode&&quietT==0){mode=m;ch=true}if(cur!=e.deg){cur=e.deg;ch=true}}
 if(ch)ui()});

/* Oberfläche */
const ROLE=['Zuhause','Übergang','Weich','Öffnet','Spannung','Gefühl','Sog'],NEXT=[[3,5,4],[4,6],[5,3],[4,0,6],[0,5],[3,2,6],[0,2]];
let tab='klang',keyMode='ak';const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const chips=(id,list,on,fn)=>{const e=$(id),f=e.contains(document.activeElement)?[...e.children].indexOf(document.activeElement):-1;e.replaceChildren(...list.map(([k,l])=>{const b=el('button','',l);b.setAttribute('aria-pressed',k===on);b.onclick=()=>fn(k);return b}));if(f>=0)e.children[f]?.focus({preventScroll:true})};
const change=f=>{mark();f();save();sync();ui()};
function holdable(b,dn,up){b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}dn()});['pointerup','pointercancel'].forEach(x=>b.addEventListener(x,up));b.addEventListener('contextmenu',e=>e.preventDefault());b.addEventListener('keydown',e=>{if(e.key=='Enter'&&!e.repeat){e.preventDefault();dn()}});b.addEventListener('keyup',e=>{if(e.key=='Enter')up()})}
for(let d=0;d<7;d++){const b=el('button');b.append(el('strong'),el('small','',ROLE[d]),el('em','',d+1));b.dataset.h='Taste '+(d+1)+'. Der rote Punkt zeigt Akkorde, die jetzt gut folgen.';holdable(b,()=>press(d),()=>release(d));$('keys').append(b)}
const soloV={},LET='ASDFGHJKL';
function soloOn(i){boot();soloOff(i);const v=voice('melody',60+sn(i)+12*S.parts.melody.oct,ac.currentTime,8,.95);v.solo=1;soloV[i]=v;$('solo').children[i].classList.add('on')}
function soloOff(i){if(soloV[i]){soloV[i].off(ac.currentTime);delete soloV[i]}$('solo').children[i].classList.remove('on')}
for(let i=0;i<15;i++){const b=el('button');holdable(b,()=>soloOn(i),()=>soloOff(i));$('solo').append(b)}
for(let i=0;i<8;i++){const b=el('button');b.onclick=()=>{if(writing){wcur=i;ui();return}const n=slots().findIndex(x=>x[1]==i);if(n<0){writing=true;wcur=i;ui();return}if(run)stop();startSlot=n;start('loop')};$('slots').append(b)}
N.forEach((n,i)=>$('root').add(new Option(n,i)));Object.keys(MODES).forEach(m=>$('mode').add(new Option(m)));
$('root').onchange=e=>change(()=>S.root=+e.target.value);$('mode').onchange=e=>change(()=>S.mode=e.target.value);
$('bpm').onchange=e=>change(()=>S.bpm=clamp(+e.target.value||104,60,180));
$('play').onclick=()=>{if(run)stop();else if(slots().length){startSlot=0;writing=false;start('loop')}else msg('Die Folge ist noch leer. Drück Aufnehmen und spiel ein paar Akkorde.')};
$('undo').onclick=()=>{if(undo.length){S=mig(JSON.parse(undo.pop()));save();sync();ui()}};
$('latch').onclick=()=>{S.latch=!S.latch;if(!S.latch&&mode=='live')stop();save();ui()};$('kick').onclick=()=>{S.kick=!S.kick;save();ui()};
$('write').onclick=()=>{writing=!writing;if(writing){if(mode=='loop')stop();keyMode='ak';const f=S.prog.indexOf(-1);wcur=f<0?0:f}ui()};const FORM={Solisten:{chord:[-.72,.55],bass:[-.22,.08],melody:[.36,.2],phrase:[.8,.62]},Paare:{bass:[-.66,.18],chord:[-.4,.44],melody:[.42,.18],phrase:[.72,.42]},Duett:{chord:[-.2,.36],melody:[.14,.14],bass:[-.76,.12],phrase:[.78,.55]},Kreis:{bass:[-.22,.1],chord:[-.22,.47],phrase:[.22,.47],melody:[.22,.1]}};
const atForm=n=>P.every(k=>Math.abs(S.parts[k].x-FORM[n][k][0])<.03&&Math.abs(S.parts[k].z-FORM[n][k][1])<.03);
function setForm(n){P.forEach(k=>{[S.parts[k].x,S.parts[k].z]=FORM[n][k]});S.link=true}
$('arc').onclick=()=>{S.arc=!S.arc;arc0=run?(step>>4)+1:0;save();if(S.arc&&mode!='loop'&&slots().length){if(run)stop();startSlot=0;start('loop')}else ui()};
$('back').onclick=()=>{backOpen=!backOpen;if(backOpen)keepTake();ui()};let backOpen=false;
$('flip').onclick=()=>change(()=>{S.flip[edDeg]?delete S.flip[edDeg]:S.flip[edDeg]=1;fresh=true});$('cres').onclick=()=>change(()=>{delete S.chords[edDeg];delete S.flip[edDeg];fresh=true});
for(let o=0;o<14;o++){const b=el('button');b.onclick=()=>change(()=>{const a=[...(S.chords[edDeg]||COL[S.color])],i=a.indexOf(o);if(i>=0){if(a.length>1)a.splice(i,1)}else if(a.length<8)a.push(o);S.chords[edDeg]=a.sort((x,y)=>x-y);fresh=true});$('ce').append(b)}
$('clear').onclick=()=>change(()=>{S.prog[wcur]=-1});
$('m-ak').onclick=()=>{keyMode='ak';ui()};$('m-so').onclick=()=>{keyMode='so';ui()};
['klang','noten','fx'].forEach(t=>$('t-'+t).onclick=()=>{tab=t;ui()});
const diceProg=()=>{const major=['Dur','Mixolydisch','Lydisch'].includes(S.mode),a=pick(PROG[major?'dur':'moll']);S.prog=[...a,...(Math.random()<.5?[-1,-1,-1,-1]:pick(PROG[major?'dur':'moll']))]};
$('dice').onclick=()=>change(()=>{diceProg();fresh=true});
$('diceall').onclick=()=>{change(()=>{diceProg();S.chords={};S.flip={};setForm(pick(Object.keys(FORM)));S.color=pick(Object.keys(COL));P.forEach(k=>{setPre(k,pick(Object.keys(PRE[k])));S.parts[k].mo=pick(Object.keys(MOT[k]))});S.phrase=mkPhrase(S.parts.phrase.mo);S.melody=mkMelody(S.parts.melody.mo);fresh=true});if(mode!='loop'){if(run)stop();startSlot=0;start('loop')}};
let mt,tip='';function msg(t){$('msg').textContent=t;clearTimeout(mt);mt=setTimeout(()=>{mt=0;help()},5000)}
function help(){if(mt)return;$('msg').textContent=tip||(writing?'Aufnahme läuft: Spiel Akkorde, das umrandete Feld wird gefüllt. Aufnehmen nochmal drücken beendet.':run?'Zieh die Stimmen auf der Bühne oder wähl oben eine aus, um ihren Klang zu ändern.':'Los geht es mit Abspielen, Neue Idee oder einer Akkordtaste (1 bis 7).')}
const over=e=>{const h=e.target.closest?.('[data-h]');const n=h?h.dataset.h:'';if(n!=tip){tip=n;help()}};document.addEventListener('pointerover',over);document.addEventListener('focusin',over);
function setPre(k,n){hop(k);Object.assign(S.parts[k],clone(PRE[k][n]),{pr:n})}
$('lean').onclick=()=>change(()=>S.lean=!S.lean);$('wipe').onclick=()=>change(()=>S[sel]=Array(32).fill(null));
function slider(host,id,label,get,set,h='',min=0,max=1,fmt=v=>Math.round(v*100)+'',st=.01,bi){const l=el('label',bi?'f bi':'f'),o=el('span'),i=el('input');i.type='range';i.id=id;i.min=min;i.max=max;i.step=st;if(h)l.dataset.h=h;l.append(el('span','',label),o,i);const show=v=>{l.style.setProperty('--v',(v-min)/(max-min)*99+'%');if(bi)biSet(l,v);o.textContent=fmt(v)};let armed=true;i.oninput=()=>{if(armed){mark();armed=false}set(+i.value);show(+i.value);sync();save();placeAll();drawPad()};i.onchange=()=>armed=true;if(bi)i.ondblclick=()=>change(()=>set(.5));$(host).append(l);return()=>{i.value=get();show(+get())}}
const biSet=(l,v)=>{l.style.setProperty('--a',Math.min(v,.5)*99+'%');l.style.setProperty('--b',Math.max(v,.5)*99+'%')};
const refresh=[],sp=(host,k,l,h)=>refresh.push(slider(host,'p-'+k,l,()=>S.parts[sel][k],v=>S.parts[sel][k]=v,h));
const MAC={sp:['Spannung','Alle vier: heller, schärfer, reichere Akkorde. Ganz rechts bleibt der Bass auf dem Grundton liegen.'],na:['Nähe','Holt das ganze Quartett heran oder schickt es in den Hall.'],di:['Dichte','Links nur das Nötigste, rechts immer mehr Noten.'],dr:['Dreck','Links sauber, rechts Zerrung, Bandleiern und Knistern.']};
Object.entries(MAC).forEach(([k,[l,h]])=>refresh.push(slider('mac','m-'+k,l,()=>S.macro[k],v=>{S.macro[k]=v;if(!run)MC=calcMC()},h+' Doppelklick: Mitte.',0,1,v=>{const n=Math.round((v-.5)*200);return(n>0?'+':'')+n},.01,true)));$('mac').append($('arc'));
sp('how','glide','Gleiten','Töne rutschen vom vorigen Ton zum nächsten.');sp('how','strum','Anschlagen','Akkordtöne kommen nacheinander wie auf einer Gitarre.');
sp('main','att','Einschwingen','Links schlägt der Ton sofort an, rechts blendet er weich ein.');sp('main','rel','Ausklang','Wie lange der Ton nach dem Loslassen nachklingt.');sp('main','wide','Breite','Macht den Klang breiter und schwebender.');sp('main','drive','Zerrung','Von sauber bis kaputt.');
sp('params','cut','Helligkeit');sp('params','col','Charakter');sp('params','res','Resonanz','Betont die Filterkante. Viel davon pfeift.');sp('params','sus','Haltepegel','Lautstärke, solange die Taste gehalten wird.');
refresh.push(slider('params','p-oct','Oktave',()=>S.parts[sel].oct,v=>S.parts[sel].oct=v,'',-2,2,v=>(v>0?'+':'')+v,1));
refresh.push(slider('params','p-x','Links, rechts',()=>S.parts[sel].x,v=>S.parts[sel].x=v,'Position im Stereobild.',-1,1,v=>Math.abs(v)<.02?'Mitte':(v<0?'L':'R')+Math.round(Math.abs(v)*100)));
refresh.push(slider('params','p-z','Entfernung',()=>S.parts[sel].z,v=>S.parts[sel].z=v,'Weiter weg heißt leiser und mehr Hall.'));
const FH={echo:'Wiederholungen im Takt.',hall:'Größe des Raums.',chorus:'Schwebende Verdopplung.',pump:'Musik weicht auf jedem Schlag kurz zurück.',tape:'Tonhöhe eiert wie bei einem alten Band.',bright:'Höhenregler für die Summe.',human:'Kleine Schwankungen in Zeit und Lautstärke, wie von Hand gespielt.',swing:'Verschiebt jede zweite Sechzehntel.',vol:'Gesamtlautstärke.'};
Object.entries(FX).forEach(([k,l])=>refresh.push(slider('fx','f-'+k,l,()=>S.fx[k],v=>S.fx[k]=v,FH[k])));
const jump={bass:1,chord:1,phrase:1,melody:1};function hop(k){jump[k]=0}
const cards={},tags={},amp={bass:0,chord:0,phrase:0,melody:0};
P.forEach(k=>{const c=el('div','vc'),b=el('button'),m=el('button','m','M'),i=el('canvas');c.style.setProperty('--c',PC[k]);b.append(el('b','',PN[k]),el('small'));b.onclick=()=>{sel=k;if(tab=='fx')tab='klang';ui()};m.setAttribute('aria-label',PN[k]+' stumm');m.dataset.h='Stimme stumm schalten. Doppelklick: nur diese Stimme hören.';m.onclick=()=>change(()=>S.parts[k].mute=!S.parts[k].mute);m.ondblclick=()=>change(()=>{const only=P.every(j=>S.parts[j].mute==(j!=k));P.forEach(j=>S.parts[j].mute=only?false:j!=k)});b.dataset.h=PN[k]+' auswählen, um Klang und Noten zu bearbeiten.';c.append(b,m,i);$('voices').append(c);cards[k]={c,b,m,i};const t=el('span','tag',PN[k]);t.style.setProperty('--c',PC[k]);$('stage').append(t);tags[k]=t});
const press_=(i,v)=>$(i).setAttribute('aria-pressed',!!v);
function ui(){const q=S.parts[sel];$('root').value=S.root;$('mode').value=S.mode;$('bpm').value=S.bpm;$('undo').disabled=!undo.length;$('undo').style.opacity=undo.length?1:.45;
 $('play').textContent=run?'Stopp':'Abspielen';$('play').classList.toggle('run',run);press_('latch',S.latch);press_('kick',S.kick);press_('write',writing);press_('lean',S.lean);
 $('m-ak').setAttribute('aria-selected',keyMode=='ak');$('m-so').setAttribute('aria-selected',keyMode=='so');$('keys').hidden=keyMode!='ak';$('solo').hidden=keyMode!='so';
 [['klang','klang'],['noten','noten'],['fx','effekte']].forEach(([t,p])=>{$('t-'+t).setAttribute('aria-selected',tab==t);$(p).hidden=tab!=t});
 [...$('keys').children].forEach((b,d)=>{b.children[0].textContent=cname(d);b.children[1].textContent=S.chords[d]?'Eigener Akkord':ROLE[d]});
 [...$('solo').children].forEach((b,i)=>{b.textContent=N[((sn(i)%12)+12)%12];b.classList.toggle('r',i%7==0)});
 [...$('slots').children].forEach((b,i)=>{const d=S.prog[i];b.textContent=d<0?'+':cname(d);b.setAttribute('aria-label','Takt '+(i+1)+': '+(d<0?'leer':cname(d)));b.classList.toggle('e',d<0);b.classList.toggle('cur',writing&&i==wcur)});
 $('clear').style.display=writing?'':'none';
 chips('colors',Object.keys(COL).map(k=>[k,k]),S.color,k=>change(()=>{S.color=k;fresh=true}));
 P.forEach(k=>{const c=cards[k];c.c.classList.toggle('on',k==sel);c.c.classList.toggle('off',S.parts[k].mute);c.b.setAttribute('aria-current',k==sel);c.b.lastChild.textContent=S.parts[k].pr+', '+S.parts[k].mo;c.m.setAttribute('aria-pressed',S.parts[k].mute)});
 $('insp').style.setProperty('--pc',PC[sel]);press_('arc',S.arc);press_('back',backOpen);press_('flip',S.flip[edDeg]);arcText();
 chips('forms',[...Object.keys(FORM).map(k=>[k,k])],Object.keys(FORM).find(atForm),k=>change(()=>setForm(k)));
 $('takes').hidden=!backOpen;if(backOpen)$('takes').replaceChildren(...(takes.length?takes.map(t=>{const b=el('button','',t.map(cname).join('  '));b.onclick=()=>{change(()=>S.prog=[...t,...Array(8-t.length).fill(-1)]);msg('In die Folge übernommen.')};return b}):[el('span','lab','Noch leer. Spiel ein paar Akkorde frei, sie landen automatisch hier.')]));
 $('ced').hidden=sel!='chord';$('p-strum').parentNode.style.display=sel=='chord'?'':'none';$('cedlab').textContent='Töne von '+cname(edDeg)+' ('+(edDeg+1)+'). Drück unten eine andere Akkordtaste, um sie zu bearbeiten.';
 {const a=S.chords[edDeg]||COL[S.color],fp=((sn(edDeg+2)%12)+12)%12;[...$('ce').children].forEach((b,o)=>{let n=((sn(edDeg+o)%12)+12)%12;if(n==fp)n+=flipBy(edDeg);b.textContent=N[(n+12)%12];b.setAttribute('aria-pressed',a.includes(o));b.setAttribute('aria-label',N[(n+12)%12]+(o>6?' hoch':''))})}
 chips('presets',Object.keys(PRE[sel]).map(k=>[k,k]),q.pr,k=>change(()=>{setPre(sel,k);fresh=true}));chips('engines',Object.entries(ENG),q.eng,k=>change(()=>{q.eng=k;fresh=true}));
 $('motlab').textContent={bass:'Bewegung',chord:'Bewegung',phrase:'Muster',melody:'Neue Melodie schreiben, nochmal drücken für eine andere'}[sel];
 chips('motions',Object.keys(MOT[sel]).map(k=>[k,k]),q.mo,k=>change(()=>{S.parts[sel].mo=k;fresh=true;if(sel=='phrase')S.phrase=mkPhrase(k);if(sel=='melody')S.melody=mkMelody(k)}));
 const ed=sel=='phrase'||sel=='melody';$('rollbtn').style.display=ed?'':'none';$('lean').style.display=sel=='melody'?'':'none';
 $('rolllab').textContent=ed?'Tippen setzt oder löscht eine Note, nach rechts ziehen verlängert sie.':'Vorschau über zwei Takte. Die Noten ergeben sich aus Akkord und Bewegung.';
 refresh.forEach(f=>f());placeAll();lit();draw();drawPad();help()}
let shown=-1;
function arcText(){const a=MC.ab;const t=S.arc&&run&&a>=0?SECT[a>>3]+' '+(a%8+1)+'/8':'Bogen';if($('arc').textContent!=t)$('arc').textContent=t}
function lit(){const now=run?(shown>=0?shown:cur):-1;[...$('keys').children].forEach((b,d)=>{b.classList.toggle('on',d==now);b.classList.toggle('good',now>=0&&NEXT[now].includes(d))});[...$('slots').children].forEach((b,i)=>b.classList.toggle('now',run&&i==slotNow))}

/* Klangfeld: x = Helligkeit, y = Charakter */
const PD=$('pad'),pc=PD.getContext('2d'),wav=new Float32Array(256);
function drawPad(){const w=PD.clientWidth,h=PD.clientHeight;if(!w)return;const D=Math.min(2,devicePixelRatio||1);if(PD.width!=(w*D|0))PD.width=w*D;if(PD.height!=(h*D|0))PD.height=h*D;const q=S.parts[sel],c=PC[sel],x=q.cut*w,y=(1-q.col)*h;pc.setTransform(D,0,0,D,0,0);pc.clearRect(0,0,w,h);
 pc.fillStyle='#24282a';for(let i=1;i<16;i++)for(let j=1;j<6;j++)pc.fillRect(i*w/16-1,j*h/6-1,2,2);
 pc.globalAlpha=.16;pc.fillStyle=c;pc.fillRect(0,y,x,h-y);pc.globalAlpha=1;pc.strokeStyle='#4a5053';pc.lineWidth=1;pc.beginPath();pc.moveTo(x,0);pc.lineTo(x,h);pc.moveTo(0,y);pc.lineTo(w,y);pc.stroke();
 if(ac)B[sel].an.getFloatTimeDomainData(wav);pc.strokeStyle=c;pc.lineWidth=2;pc.beginPath();for(let i=0;i<256;i++){const Y=h/2-clamp(wav[i]*1.6,-1,1)*h*.44;i?pc.lineTo(i/255*w,Y):pc.moveTo(0,Y)}pc.stroke();
 pc.fillStyle='#f1f2ee';pc.beginPath();pc.arc(clamp(x,9,w-9),clamp(y,9,h-9),8,0,7);pc.fill();pc.fillStyle='#a3a9ab';pc.font='13px Geist,sans-serif';pc.textAlign='right';pc.fillText('heller',w-9,h-9);pc.textAlign='left';pc.fillText('mehr Charakter',9,18)}
let padOn=false;const padSet=e=>{const b=PD.getBoundingClientRect(),q=S.parts[sel];q.cut=clamp((e.clientX-b.left)/b.width,0,1);q.col=clamp(1-(e.clientY-b.top)/b.height,0,1);refresh.forEach(f=>f());drawPad()};
PD.addEventListener('pointerdown',e=>{mark();padOn=true;PD.setPointerCapture(e.pointerId);padSet(e)});PD.addEventListener('pointermove',e=>padOn&&padSet(e));['pointerup','pointercancel'].forEach(t=>PD.addEventListener(t,()=>{if(padOn){padOn=false;save();ui()}}));new ResizeObserver(drawPad).observe(PD);

/* Noteneditor */
const R=$('roll'),rc=R.getContext('2d');let ph=-1,cx=0,cy=7;const rows=()=>sel=='melody'?[0,14]:[-2,11];
function draw(){const w=R.clientWidth,h=R.clientHeight,dpr=Math.min(2,devicePixelRatio||1);if(!w)return;if(R.width!=(w*dpr|0)){R.width=w*dpr}if(R.height!=(h*dpr|0))R.height=h*dpr;rc.setTransform(dpr,0,0,dpr,0,0);rc.clearRect(0,0,w,h);
 const sw=w/32;for(let i=0;i<32;i++){if(i%8<4){rc.fillStyle='#191c1e';rc.fillRect(i*sw,0,sw,h)}}rc.fillStyle='#596064';rc.fillRect(w/2-1,0,2,h);
 const deg=cur>=0?cur:(S.prog.find(d=>d>=0)??0);
 if(sel=='melody'||sel=='phrase'){const [lo,hi]=rows(),n=hi-lo+1,rh=h/n;for(let r=0;r<n;r++){const d=hi-r;if((d%7+7)%7==0){rc.fillStyle='rgba(255,255,255,.13)';rc.fillRect(0,r*rh,w,rh)}}
  S[sel].forEach((o,i)=>{if(!o)return;const y=(hi-o.d)*rh;rc.fillStyle=i==ph?'#fff':PC[sel];rc.beginPath();rc.rect(i*sw+1,y+1.5,Math.min(o.l*sw,w-i*sw)-2,rh-3);rc.fill();if(rh>15&&sw*o.l>22){rc.fillStyle='#111';rc.font='500 12px Geist,sans-serif';rc.textBaseline='middle';const m=sel=='melody'?sn(o.d):sn((deg>3?deg-7:deg)+o.d);rc.fillText(N[((m%12)+12)%12],i*sw+5,y+rh/2+1)}});
  if(document.activeElement==R){rc.strokeStyle='#fff';rc.lineWidth=2;rc.strokeRect(cx*sw+1,(hi-cy)*rh+1,sw-2,rh-2)}}
 else{const ev=[];for(let i=0;i<32;i++)events(i,deg,i==0).filter(e=>e.k==sel).forEach(e=>ev.push([i,e.m,e.l]));if(ev.length){const lo=Math.min(...ev.map(e=>e[1]))-2,hi=Math.max(...ev.map(e=>e[1]))+2,rh=h/(hi-lo+1);ev.forEach(([i,m,l])=>{rc.fillStyle=ph>=i&&ph<i+l?'#fff':PC[sel];rc.fillRect(i*sw+1,(hi-m)*rh+1,l*sw-2,Math.max(3,rh-2))})}}
 if(ph>=0){rc.fillStyle='rgba(255,255,255,.35)';rc.fillRect(ph*sw,0,2,h)}}
const cell=e=>{const b=R.getBoundingClientRect(),[lo,hi]=rows();return[clamp((e.clientX-b.left)/b.width*32,0,31.99),clamp(hi-Math.floor((e.clientY-b.top)/b.height*(hi-lo+1)),lo,hi)]};let dr=null;
const under=(x,d)=>S[sel].findIndex((o,i)=>o&&o.d==d&&x>=i&&x<i+Math.max(1,o.l));
R.addEventListener('pointerdown',e=>{if(sel!='melody'&&sel!='phrase')return;const [x,d]=cell(e);mark();const u=under(x,d);if(u>=0){S[sel][u]=null}else{const i=x|0;S[sel][i]={d,l:1};dr=i;boot();voice(sel,60+sn(d)+12*S.parts[sel].oct,ac.currentTime,.2,.8)}R.setPointerCapture(e.pointerId);save();$('undo').disabled=false;$('undo').style.opacity=1;draw()});
R.addEventListener('pointermove',e=>{if(dr===null||!S[sel][dr])return;const [x]=cell(e);S[sel][dr].l=clamp(Math.ceil(x-dr),1,16);draw()});['pointerup','pointercancel'].forEach(t=>R.addEventListener(t,()=>{dr=null;save()}));
R.addEventListener('keydown',e=>{if(sel!='melody'&&sel!='phrase')return;const [lo,hi]=rows(),m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(m){cx=clamp(cx+m[0],0,31);cy=clamp(cy+m[1],lo,hi)}else if(e.key=='Enter'){mark();const o=S[sel][cx];S[sel][cx]=o&&o.d==cy?null:{d:cy,l:1};save()}else return;e.preventDefault();draw()});R.addEventListener('focus',draw);R.addEventListener('blur',draw);
new ResizeObserver(draw).observe(R);

/* Tastatur */
const typing=e=>/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&e.target.type!='range';
addEventListener('keydown',e=>{if(e.repeat||e.metaKey&&e.key!='z'||e.ctrlKey&&e.key!='z'||e.altKey||typing(e))return;if((e.metaKey||e.ctrlKey)&&e.key=='z'){e.preventDefault();$('undo').click();return}if(e.code=='Space'){if(e.target.tagName=='BUTTON')e.target.blur();e.preventDefault();$('play').click();return}const n=+e.key;if(n>=1&&n<=7)press(n-1);const l=LET.indexOf(e.key.toUpperCase());if(l>=0&&e.key.length==1)soloOn(l)});
addEventListener('keyup',e=>{if(e.code=='Space'&&!typing(e)){e.preventDefault();return}const n=+e.key;if(n>=1&&n<=7)release(n-1);const l=e.key.length==1?LET.indexOf(e.key.toUpperCase()):-1;if(l>=0)soloOff(l)});
addEventListener('blur',()=>{held.slice().forEach(release);Object.keys(soloV).forEach(i=>soloOff(+i))});

$('midi').onclick=async()=>{flush();msg(await call('midi'))};

/* Bühne */
let three=null;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function placeAll(){if(!three)return;P.forEach(k=>{const q=S.parts[k];three.to[k]=[q.x*three.W,2.6-q.z*6];if(calm||three.drag==k||!three.set){three.obj[k].position.x=three.to[k][0];three.obj[k].position.z=three.to[k][1]}});three.set=1}
try{const cv=$('gl'),ren=new THREE.WebGLRenderer({canvas:cv,antialias:true}),sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,2,.1,60),st=$('stage');ren.setPixelRatio(Math.min(1.75,devicePixelRatio||1));ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.setClearColor(0x0d0e0f);ren.outputEncoding=THREE.sRGBEncoding;
 sc.fog=new THREE.Fog(0x0d0e0f,13,24);
 // Studiolicht als Umgebung, damit das Metall echte Kanten spiegelt
 const es=new THREE.Scene();es.background=new THREE.Color(0x0c0d0e);[[0,7,0,9,.3,5,5],[-8,3,3,.3,5,5,4],[8,2,-1,.3,4,3,2.4],[0,2,9,7,1.2,.3,2.2]].forEach(([x,y,z,a,b,c,i])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),new THREE.MeshBasicMaterial());m.material.color.setScalar(i);m.position.set(x,y,z);es.add(m)});const pm=new THREE.PMREMGenerator(ren);sc.environment=pm.fromScene(es,.03).texture;
 const sun=new THREE.DirectionalLight(0xffffff,1.1);sun.position.set(-4,10,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=5;Object.assign(sun.shadow.camera,{left:-10,right:10,top:8,bottom:-8});sc.add(sun);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(90,60),new THREE.MeshStandardMaterial({color:0x07080a,roughness:.6,metalness:.1,envMapIntensity:.12}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;sc.add(floor);
 // Entfernungsbögen vom Hörplatz aus
 const lm=new THREE.LineBasicMaterial({color:0x33393c}),V=(x,z)=>new THREE.Vector3(x,.012,z);
 for(let r=3;r<=15;r+=3)sc.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({length:129},(_,i)=>{const a=i/128*Math.PI;return V(Math.cos(a)*r,5.6-Math.sin(a)*r)})),lm));
 // Wellenfeld: 16 laufende Wellen, eine pro Note, in der Farbe ihrer Stimme
 const NW=16,rp=Array.from({length:NW},()=>new THREE.Vector4(0,0,-99,0)),rcl=Array.from({length:NW},()=>new THREE.Color(0,0,0)),NX=230,NZ=110,pos=new Float32Array(NX*NZ*3);
 for(let j=0,q=0;j<NZ;j++)for(let i=0;i<NX;i++){pos[q++]=(i/(NX-1)-.5)*34;pos[q++]=0;pos[q++]=6.5-j/(NZ-1)*20}
 const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const field=new THREE.Points(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{r:{value:rp},c:{value:rcl},T:{value:0},px:{value:1},K:{value:0}},vertexShader:`
uniform vec4 r[16];uniform vec3 c[16];uniform float T,px,K;varying vec3 vc;varying float va;
void main(){vec3 p=position;float h=.035+.03*sin(p.x*.7+T*.8)*sin(p.z*.6-T*.6);vec3 col=vec3(.36,.39,.41);float e=0.;h+=K*fract(sin(dot(p.xz,vec2(12.98,78.23))+floor(T*14.))*43758.5);
for(int i=0;i<16;i++){float a=T-r[i].z;if(a<0.||a>4.)continue;float d=distance(p.xz,r[i].xy),f=a*4.2-d;if(f<-.3)continue;float w=smoothstep(-.3,.25,f)*exp(-max(f,0.)*.85)*exp(-a*.75)*r[i].w;float s=.5+.5*cos(f*5.2);h+=w*s*.75;float g=w*s*1.7;col+=c[i]*g;e+=g;}
vc=col;p.y=h;vec4 m=modelViewMatrix*vec4(p,1.);va=(1.-smoothstep(13.,23.,-m.z))*min(1.,.7+e);gl_Position=projectionMatrix*m;gl_PointSize=px*(26.+min(e,1.5)*34.)/-m.z;}`,fragmentShader:`varying vec3 vc;varying float va;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);if(d>.5)discard;gl_FragColor=vec4(min(vc,vec3(1.)),va*smoothstep(.5,.38,d));}`}));field.frustumCulled=false;sc.add(field);let wi=0;
 const col=k=>new THREE.Color(PC[k]).convertSRGBToLinear(),mat=k=>new THREE.MeshStandardMaterial({color:col(k),roughness:.3,metalness:.55,emissive:col(k),emissiveIntensity:.06}),steel=()=>new THREE.MeshStandardMaterial({color:0x8d9496,roughness:.26,metalness:.95});
 const mesh=(g,k,x=0,y=0,z=0,m)=>{const e=new THREE.Mesh(g,m||mat(k));e.position.set(x,y,z);e.castShadow=e.receiveShadow=true;e.userData.k=k;return e},grp=(...a)=>{const g=new THREE.Group(),i=new THREE.Group();i.add(...a);g.add(i);g.inner=i;sc.add(g);return g},cyl=(a,b,h,s=64)=>new THREE.CylinderGeometry(a,b,h,s);
 const obj={bass:grp(...[0,1,2,3,4].map(i=>mesh(cyl(1.05-i*.05,1.05-i*.05,.2,6),'bass',0,.12+i*.27,0,i%2?steel():0))),
  chord:grp(...[0,1,2,3].map(i=>{const m=mesh(new THREE.TorusGeometry(.92,.085,20,96),'chord',0,.12+i*.4);m.rotation.x=Math.PI/2;return m}),mesh(cyl(.07,.07,1.7),'chord',0,.85,0,steel())),
  phrase:grp(...Array.from({length:12},(_,i)=>{const a=i*Math.PI/6,h=.35+(.5+.5*Math.sin(i*1.05))*1.1,m=mesh(new THREE.BoxGeometry(.2,h,.2),'phrase',Math.cos(a)*.8,h/2,Math.sin(a)*.8,i%3==1?steel():0);m.rotation.y=-a;m.h=h;return m})),
  melody:grp(mesh(cyl(.035,.42,1.9),'melody',0,.95,0,steel()),mesh(new THREE.SphereGeometry(.3,48,32),'melody',0,2.05),mesh(new THREE.TorusGeometry(.55,.035,16,80),'melody',0,2.05))};
 const mark3=new THREE.Mesh(new THREE.RingGeometry(1.32,1.38,96),new THREE.MeshBasicMaterial({color:0xffffff}));mark3.rotation.x=-Math.PI/2;mark3.position.y=.015;sc.add(mark3);
 // Notenkörper: jede Note wirft einen Chip hoch, höhere Töne fliegen höher
 const cg=cyl(.13,.13,.045,32),coins=Array.from({length:44},()=>{const m=new THREE.Mesh(cg,mat('bass'));m.castShadow=true;m.visible=false;m.v=new THREE.Vector3();m.life=0;sc.add(m);return m});let ci=0;
 three={obj,W:4,to:{},hitN(p){const o=obj[p.k].position,w=field.material.uniforms;hitv[p.k]=1;const i=wi++%NW;rp[i].set(o.x,o.z,w.T.value,p.k=='bass'?1:p.k=='chord'?.42:.55);rcl[i].set(PC[p.k]);if(calm)return;const c=coins[ci++%44];c.visible=true;c.life=0;c.material.color.copy(col(p.k));c.material.emissive.copy(col(p.k));c.material.emissiveIntensity=.35;const a=Math.random()*6.28,s=.5+Math.random()*.9;c.position.set(o.x,p.k=='bass'?1.4:1.9,o.z);c.v.set(Math.cos(a)*s,2.6+clamp((p.m-33)/50,0,1)*3.4,Math.sin(a)*s);c.spin=4+Math.random()*7}};
 const size=()=>{const w=st.clientWidth,h=st.clientHeight,a=w/h;ren.setSize(w,h,false);cam.aspect=a;const wide=matchMedia('(min-width:901px)').matches,ix=wide?$('insp').offsetWidth+14:0,iy=wide?118:0,fa=(w-ix)/(h-iy);three.W=clamp(fa*2.3,3.2,6);const s=(fa<1.6?1.32:1.04)*(h/(h-iy));three.cam=[0,5.6*s,11.2*s];cam.setViewOffset(w,h,ix/2,-iy/2,w,h);field.material.uniforms.px.value=ren.getPixelRatio()*h/500;cam.updateProjectionMatrix();placeAll()};new ResizeObserver(size).observe(st);size();
 const ray=new THREE.Raycaster(),pl=new THREE.Plane(new THREE.Vector3(0,1,0),0),v2=new THREE.Vector2(),hit=new THREE.Vector3();let drag=null;
 const aim=e=>{const b=cv.getBoundingClientRect();v2.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(v2,cam)};
 cv.addEventListener('pointerdown',e=>{aim(e);if(!ray.ray.intersectPlane(pl,hit))return;const h=ray.intersectObjects(Object.values(obj),true)[0];let k=h?.object.userData.k;if(!k){let bd=1.7;P.forEach(j=>{const o=obj[j].position,d=Math.hypot(o.x-hit.x,o.z-hit.z);if(d<bd){bd=d;k=j}})}if(!k)return;mark();three.drag=k;drag={k,dx:obj[k].position.x-hit.x,dz:obj[k].position.z-hit.z};sel=k;cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing';ui()});
 cv.addEventListener('pointermove',e=>{if(!drag)return;aim(e);if(!ray.ray.intersectPlane(pl,hit))return;const q=S.parts[drag.k];q.x=clamp((hit.x+drag.dx)/three.W,-1,1);q.z=clamp((2.6-(hit.z+drag.dz))/6,0,1);sync();placeAll();refresh.forEach(f=>f())});
 ['pointerup','pointercancel'].forEach(t=>cv.addEventListener(t,()=>{if(drag){drag=null;three.drag=null;cv.style.cursor='';save();ui()}}));
 // Verbindungen: Perlen laufen zwischen zwei Stimmen hin und her
 const bead=new THREE.SphereGeometry(.075,14,10),conn=LINKS.map(([a,b,n])=>{const ms=Array.from({length:14},(_,i)=>{const m=new THREE.Mesh(bead,new THREE.MeshBasicMaterial({color:col(a).lerp(col(b),i/13)}));m.visible=false;sc.add(m);return m}),e=el('span','ltag'),dot=k=>{const i=el('i');i.style.setProperty('--c',PC[k]);return i};e.append(dot(a),dot(b),n);e.dataset.h=LINKS.find(l=>l[2]==n)[3];e.hidden=true;$('links').append(e);return{a,b,ms,e,on:null,g:0}});
 const pv=new THREE.Vector3(),hitv={bass:0,chord:0,phrase:0,melody:0},drop={bass:-.1,chord:-.28,phrase:-.46,melody:-.64};let last=0,mx=0,my=0,bump=0;three.kick=()=>bump=1;
 addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5});const cp=new THREE.Vector3(0,9,17);
 const bounce=x=>x<=0?1:x<.36?1-(x/.36)**2:x<.73?.22*(1-((x-.545)/.185)**2):x<1?.05*(1-((x-.865)/.135)**2):0;
 three.frame=t=>{const dt=Math.min(.05,(t-last)/1000||.016);last=t;field.material.uniforms.T.value+=dt;bump*=Math.exp(-dt*7);
  const [bx,by,bz]=three.cam;if(calm)cp.set(bx,by,bz);else{const g=1-Math.exp(-dt*2.2);cp.x+=(bx+Math.sin(t*.00016)*.9+mx*1.5-cp.x)*g;cp.y+=(by+Math.sin(t*.00021)*.3-my*.7-cp.y)*g;cp.z+=(bz*(1+(.5-MC.na)*.3)-cp.z)*g}cam.position.copy(cp);cam.position.z-=calm?0:bump*.22;cam.lookAt(0,.6,-.5);cam.updateMatrixWorld();field.material.uniforms.K.value=calm?0:Math.max(0,MC.dr-.55)*.9;
  if(!calm)P.forEach(k=>{if(three.drag==k)return;const p=obj[k].position,g=1-Math.exp(-dt*6);p.x+=(three.to[k][0]-p.x)*g;p.z+=(three.to[k][1]-p.z)*g});
  conn.forEach((c,ci)=>{const on=linked(c.a,c.b);if(on!==c.on){if(on&&c.on===false){msg(LINKS[ci][2]+': '+LINKS[ci][3]);hitv[c.a]=hitv[c.b]=1}c.on=on;c.e.hidden=!on}c.g+=((on?1:0)-c.g)*Math.min(1,dt*7);const A=obj[c.a].position,Z=obj[c.b].position,vis=c.g>.03;c.ms.forEach((m,i)=>{m.visible=vis;if(!vis)return;const u=calm?i/13:(i/14+t*.00022)%1,h=Math.sin(u*Math.PI);m.position.set(A.x+(Z.x-A.x)*u,1.1+h*1.75,A.z+(Z.z-A.z)*u);m.scale.setScalar(c.g*(.6+h*.7+(hitv[c.a]+hitv[c.b])*.5))});});
  coins.forEach(m=>{if(!m.visible)return;m.life+=dt;m.v.y-=9.5*dt;m.position.addScaledVector(m.v,dt);m.rotation.x+=m.spin*dt;m.rotation.z+=m.spin*.6*dt;if(m.position.y<.06&&m.v.y<0){m.position.y=.06;m.v.y*=-.42;m.v.x*=.6;m.v.z*=.6;m.spin*=.5}const s=clamp((2.4-m.life)*2,0,1);m.scale.setScalar(s||.001);if(m.life>2.4)m.visible=false});
  P.forEach(k=>{hitv[k]*=Math.exp(-dt*6);const a=calm?0:Math.min(1.2,amp[k]*.6+hitv[k]*.6),o=obj[k],n=o.inner,mu=S.parts[k].mute,c=n.children;
   if(calm){n.position.y=0}else{drop[k]+=dt*1.05;let y=drop[k]<1?bounce(drop[k])*7:0,r=0;if(jump[k]<1){jump[k]=Math.min(1,jump[k]+dt*1.5);const q=jump[k];y+=Math.sin(q*Math.PI)*1.9;r=(1-(1-q)**3)*Math.PI*2}n.position.y=y;o.rotation.y=r;n.scale.y+=(1+(MC.sp-.5)*.45-n.scale.y)*Math.min(1,dt*5)}
   if(k=='bass')c.forEach((m,j)=>{m.position.y=.12+j*(.27+a*.2);m.rotation.y=j*a*.32});
   if(k=='chord')for(let j=0;j<4;j++){c[j].position.y=.12+j*.4;c[j].scale.setScalar(1+a*.45*Math.sin(j*1.3+t*.004))}
   if(k=='phrase'){n.rotation.y=calm?0:t*.0004;c.forEach((m,j)=>{const s=1+a*1.1*Math.max(0,Math.sin(t*.01-j));m.scale.y=s;m.position.y=m.h*s/2})}
   if(k=='melody'){c[1].position.y=2.05+a*.5;c[2].position.y=2.05+a*.5;c[2].rotation.x=1.2+(calm?0:t*.0011);c[2].rotation.y=calm?0:t*.0007;c[2].scale.setScalar(1+a*.6)}
   c.forEach(m=>{const q=m.material;q.transparent=mu;q.opacity=mu?.18:1;if(q.emissiveIntensity!==undefined&&q.metalness<.9)q.emissiveIntensity=.06+a*.7});
   pv.set(o.position.x,0,o.position.z+1.35).project(cam);const tw=tags[k].offsetWidth/2+4,W=st.clientWidth,H=st.clientHeight;tags[k].style.opacity=mu?.4:1;tags[k].style.transform=`translate(${clamp((pv.x+1)/2*W,tw,W-tw)}px,${clamp((1-pv.y)/2*H,0,H-26)}px) translateX(-50%)`});
  mark3.position.x=obj[sel].position.x;mark3.position.z=obj[sel].position.z;mark3.material.color.copy(col(sel));
  mark3.scale.setScalar(1+(calm?0:Math.sin(t*.004)*.03+hitv[sel]*.12));ren.render(sc,cam)}
}catch(e){console.warn(e);three=null;$('gl').style.display='none';P.forEach((k,i)=>tags[k].style.cssText+=`;left:${8+i*24}%;top:45%`)}
const lq=[...document.querySelectorAll('#logo path[class]')],LK=['chord','phrase','melody','bass'],lvb=new Float32Array(256);
let kb=-1;const DIR=[[-1,-1],[1,-1],[-1,1],[1,1]];
function scope(k){const e=cards[k].i,w=e.clientWidth,h=e.clientHeight,x=e.getContext('2d'),D=Math.min(2,devicePixelRatio||1);if(!w)return;if(e.width!=(w*D|0)||e.height!=(h*D|0)){e.width=w*D;e.height=h*D}x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,w,h);x.strokeStyle=k==sel?'#111':PC[k];x.lineWidth=2;x.beginPath();for(let i=0;i<=w;i+=2){const z=i/w,s=ac?lvb[z*255|0]:0,y=h/2-clamp(s*2.6,-1,1)*h*.42*Math.sin(z*Math.PI);i?x.lineTo(i,y):x.moveTo(i,y)}x.stroke()}
function frame(t){const now=ac?ac.currentTime:0;let d=false;while(queue.length&&queue[0].t<=now){const q=queue.shift();if(q.step!==undefined)ph=q.step;if(q.slot!==undefined)slotNow=q.slot;if(q.deg!==undefined)shown=q.deg;d=true}while(pulses.length&&pulses[0].t<=now){const q=pulses.shift();if(!document.hidden&&now-q.t<.3&&three)three.hitN(q)}pulses.length>1&&pulses.sort((a,b)=>a.t-b.t);if(run&&ph>=0&&ph%4==0&&ph!==kb){kb=ph;if(S.kick||MC.kick||S.fx.pump>.01)three?.kick()}if(ph%4)kb=-1;if(d){arcText();if(S.arc&&run)for(const k in MAC)biSet($('m-'+k).parentNode,MC[k])}if(d&&ph>=0){const p=(ph%16+1)/16;$('keys').style.setProperty('--p',p);$('slots').style.setProperty('--p',p)}if(!run&&ph>=0){ph=-1;shown=-1;d=true}if(d){lit();draw()}
 let any=0;if(ac)P.forEach(k=>{let l=0;B[k].an.getFloatTimeDomainData(lvb);for(const x of lvb)l=Math.max(l,Math.abs(x));l=Math.min(1,l*2.2);amp[k]+=(l-amp[k])*(l>amp[k]?.5:.12);any=Math.max(any,amp[k]);scope(k)});
 lq.forEach((p,i)=>p.style.transform=calm?'':`translate(${DIR[i][0]*amp[LK[i]]*4}px,${DIR[i][1]*amp[LK[i]]*4}px)`);if(any>.002&&tab=='klang')drawPad();
 if(three)three.frame(t);requestAnimationFrame(frame)}
const go=d=>{if(d&&ok(d.S)){S=mig(d.S);if(P.includes(d.sel))sel=d.sel;if(['klang','noten','fx'].includes(d.tab))tab=d.tab}ui();requestAnimationFrame(frame)};
call('init').then(i=>{let s=null;try{s=JSON.parse(i.state)}catch(e){}ready=true;go(s&&{S:s});lastJ='';flush()});
}
