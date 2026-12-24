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
try{const o=JSON.parse(localStorage.getItem(KEY));if(ok(o))S=o}catch(e){}S=mig(S);
let sel='chord',undo=[],saveT;
const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}},300)};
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

/* Audio */
let ac,M={},B={},live=new Set(),lv={},noiseB;
const curve=a=>{const n=1024,c=new Float32Array(n),k=1+a*24;for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(k*x)/Math.tanh(k)}return c};
function boot(){if(ac){if(ac.state!='running')ac.resume();return}
 const AC=window.AudioContext||window.webkitAudioContext;ac=new AC({latencyHint:'interactive'});ac.resume();
 const g=v=>{const n=ac.createGain();n.gain.value=v;return n},c=(...a)=>a.reduce((x,y)=>(x.connect(y),y));
 M.bus=g(1);M.pump=g(1);M.tone=ac.createBiquadFilter();M.tone.type='highshelf';M.tone.frequency.value=4500;
 M.vol=g(.7);M.lim=ac.createDynamicsCompressor();M.lim.threshold.value=-8;M.lim.ratio.value=16;M.lim.attack.value=.002;M.lim.release.value=.12;
 const lfo=(f,d,param)=>{const o=ac.createOscillator(),a=g(d);o.frequency.value=f;c(o,a);a.connect(param);o.start();return a.gain};
 M.tapeD=ac.createDelay(.1);M.tapeD.delayTime.value=.012;M.t1=lfo(.7,0,M.tapeD.delayTime);M.t2=lfo(5.3,0,M.tapeD.delayTime);
 // Limiter, danach weiche Kappe: die Summe bleibt immer unter 0 dBFS
 M.out=ac.createWaveShaper();{const c=new Float32Array(2049);for(let i=0;i<2049;i++){const x=(i/1024-1),a=Math.abs(x);c[i]=Math.sign(x)*(a<.6?a:.6+.35*Math.tanh((a-.6)/.35))}M.out.curve=c}const trim=g(.84);
 c(M.bus,M.pump,M.tapeD,M.tone,M.vol,M.lim,trim,M.out,ac.destination);
 M.cho=g(0);[[.013,.31,-.8],[.021,.23,.8]].forEach(([t,f,pn])=>{const d=ac.createDelay(.1),q=ac.createStereoPanner();d.delayTime.value=t;q.pan.value=pn;lfo(f,.003,d.delayTime);c(M.cho,d,q,M.pump)});
 M.echo=g(0);M.ed=ac.createDelay(2);M.fb=g(.4);const lp=ac.createBiquadFilter();lp.frequency.value=2600;const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=250;c(M.echo,hp,M.ed,lp,M.pump);lp.connect(M.fb);M.fb.connect(M.ed);
 M.hall=g(0);const cv=ac.createConvolver(),len=ac.sampleRate*3.2|0,ir=ac.createBuffer(2,len,ac.sampleRate);
 for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let y=0;for(let i=0;i<len;i++){const t=i/len,k=.75-.6*t;y+=k*((Math.random()*2-1)-y);d[i]=y*Math.pow(1-t,3.2)*Math.min(1,i/900)}}
 cv.buffer=ir;const hh=ac.createBiquadFilter();hh.type='highpass';hh.frequency.value=180;c(M.hall,hh,cv,M.pump);
 P.forEach(k=>{const b=B[k]={in:g(1),sh:ac.createWaveShaper(),post:g(1),lev:g(1),pan:ac.createStereoPanner(),se:g(0),sh2:g(0),an:ac.createAnalyser()};b.an.fftSize=256;b.sh.oversample='2x';c(b.in,b.sh,b.post,b.lev,b.pan,M.bus);b.lev.connect(b.an);b.pan.connect(b.se);b.se.connect(M.echo);b.pan.connect(b.sh2);b.sh2.connect(M.hall);b.pan.connect(M.cho)});
 const im=n=>ac.createPeriodicWave(new Float32Array(n.length),new Float32Array(n));M.glas=[im([0,1,0,.3,0,0,.18,0,0,.1]),im([0,1,.5,.1,.35,0,0,.2,0,0,0,.12,0,.08])];
 {const n=ac.sampleRate*5,bf=ac.createBuffer(1,n,ac.sampleRate),d=bf.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*.03;for(let j=0;j<60;j++){const p0=rnd(n-200),a=.2+Math.random()*.6;for(let i=0;i<120;i++)d[p0+i]+=(Math.random()*2-1)*a*Math.exp(-i/18)}const o=ac.createBufferSource();o.buffer=bf;o.loop=true;M.noise=g(0);c(o,M.noise,M.tone);o.start()}
 M.an=ac.createAnalyser();M.out.connect(M.an);sync()}
const strings={};
function pluck(m,col){const id=m+'|'+(col*8|0);if(strings[id])return strings[id];const sr=ac.sampleRate,f=440*2**((m-69)/12),L=Math.max(2,Math.round(sr/f-.5)),n=sr*2.4|0,buf=ac.createBuffer(1,n,sr),d=buf.getChannelData(0),r=new Float32Array(L);let y=0;const sm=.15+.8*col;
 for(let i=0;i<L;i++){y+=sm*((Math.random()*2-1)-y);r[i]=y}let mean=0;for(const x of r)mean+=x/L;let mx=0;for(let i=0;i<L;i++){r[i]-=mean;mx=Math.max(mx,Math.abs(r[i]))}for(let i=0;i<L;i++)r[i]*=.9/mx;
 const loss=Math.pow(.001,1/(f*(m<50?3.5:2.2)));for(let i=0,q=0;i<n;i++){const a=r[q],b=r[(q+1)%L];d[i]=a;r[q]=loss*.5*(a+b);q=(q+1)%L}
 buf._r=f*(L+.5)/sr;return strings[id]=buf}
const GAIN={bass:.42,chord:.17,phrase:.26,melody:.27},EG={analog:1,fm:1.35,glas:2,chor:2,zupf:2.2};
const prevN={};
function voice(k,m,t,dur,v,from){const q0=S.parts[k],q={...q0,cut:clamp(q0.cut+(MC.sp-.5)*.3,0,1),res:clamp(q0.res+Math.max(0,MC.sp-.5)*.45,0,1)},f=440*2**((m-69)/12),b=B[k],src=[],flt=ac.createBiquadFilter(),amp=ac.createGain();
 const a=Math.min(.003+q.att*q.att*2.2,dur*.85),r=.04+q.rel*q.rel*3.2,top=clamp(80*2**(q.cut*7.8),60,18000),pk=v*GAIN[k]*(k=='bass'?Math.min(1.5,EG[q.eng]):EG[q.eng]);
 flt.type='lowpass';flt.Q.value=.5+q.res*14;const envA=q.eng=='analog'?2.4:1.3;flt.frequency.setValueAtTime(Math.min(18000,top*envA*(.6+.4*v)),t);flt.frequency.setTargetAtTime(top,t+a,.12+q.rel*.3);
 const osc=(type,fr,g,det=0)=>{const o=ac.createOscillator(),x=ac.createGain();typeof type=='string'?o.type=type:o.setPeriodicWave(type);o.frequency.value=fr;o.detune.value=det;x.gain.value=g;o.connect(x);x.connect(flt);src.push(o);return o};
 const w=q.wide*22;
 if(q.eng=='analog'){const sw=q.col;osc('sawtooth',f,.42*Math.min(1,sw*2+.15),-w);osc('sawtooth',f,.42*Math.min(1,sw*2+.15),w);osc('triangle',f,.8*(1-sw));osc('square',f,.3*Math.max(0,sw*2-1));if(k=='bass')osc('sine',f,.6)}
 else if(q.eng=='fm'){[-w,w].forEach((d,i)=>{const o=osc('sine',f,.5,d*.5),mo=ac.createOscillator(),mg=ac.createGain();mo.frequency.value=f*(i&&k!='bass'?3.999:1.001);const ix=f*(.3+q.col*7)*(i?.45:1);mg.gain.setValueAtTime(ix,t);mg.gain.setTargetAtTime(ix*.12,t,.12+q.sus*.5);mo.connect(mg);mg.connect(o.frequency);src.push(mo)})}
 else if(q.eng=='glas'){osc(M.glas[0],f,.6*(1-q.col*.6),-w*.4);osc(M.glas[1],f,.6*(.3+q.col*.7),w*.4);osc('sine',f*2.003,.15)}
 else if(q.eng=='chor'){const mix=ac.createGain();[-w,0,w].forEach(d=>{const o=ac.createOscillator(),vb=ac.createOscillator(),vg=ac.createGain();o.type='sawtooth';o.frequency.value=f;o.detune.value=d;vb.lfo=1;vb.frequency.value=4.6+Math.random();vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(9,t+.6);vb.connect(vg);vg.connect(o.detune);o.connect(mix);src.push(o,vb)});
  const c=q.col;[[350+450*c,1],[1900-750*c,.55],[2700,.25]].forEach(([fr,g])=>{const bp=ac.createBiquadFilter(),x=ac.createGain();bp.type='bandpass';bp.frequency.value=fr;bp.Q.value=4.5;x.gain.value=g;mix.connect(bp);bp.connect(x);x.connect(flt)});osc('sine',f,.18)}
 else{const o=ac.createBufferSource();o.buffer=pluck(m,q.col);o.playbackRate.value=o.buffer._r;o.connect(flt);src.push(o)}
 const plucked=q.eng=='zupf',su=plucked?1:Math.max(.0001,q.sus);
 amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(pk,t+a);if(!plucked)amp.gain.setTargetAtTime(pk*su,t+a,.09+q.sus*.25);
 const end=t+dur;amp.gain.setTargetAtTime(0,end,r/3.5);flt.connect(amp);amp.connect(b.in);
 const gl=q0.glide>.01&&from!==undefined&&from!==m?Math.min(.03+q0.glide**2*.7,dur*.8):0;if(gl)src.forEach(o=>{if(o.lfo||!o.detune)return;const d=o.detune.value;o.detune.setValueAtTime(d+(from-m)*100,t);o.detune.linearRampToValueAtTime(d,t+gl)});
 const kill=end+r*1.7+.05;src.forEach(o=>{o.start(t);o.stop(kill)});
 const vo={k,end,off(x){if(x>=this.end)return;this.end=x;if(amp.gain.cancelAndHoldAtTime)amp.gain.cancelAndHoldAtTime(x);else{const y=amp.gain.value;amp.gain.cancelScheduledValues(x);amp.gain.setValueAtTime(y,x)}amp.gain.setTargetAtTime(0,x,r/3.5);src.forEach(o=>o.stop(x+r*1.7+.05))}};
 live.add(vo);src[0].onended=()=>{live.delete(vo);amp.disconnect()};pulses.push({k,t,m});return vo}
function kick(t){if(S.kick||MC.kick){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(46,t+.09);g.gain.setValueAtTime(.75,t);g.gain.exponentialRampToValueAtTime(.001,t+.32);o.connect(g);g.connect(M.vol);o.start(t);o.stop(t+.35)}
 if(S.fx.pump>.01){const g=M.pump.gain,lo=1-S.fx.pump*.85,T=60/S.bpm;g.setValueAtTime(1,t);g.linearRampToValueAtTime(lo,t+.012);g.linearRampToValueAtTime(1,t+T*.72)}}
function sync(){if(!ac)return;const t=ac.currentTime,s=(a,v)=>a.setTargetAtTime(v,t,.03),F=S.fx;
 s(M.vol.gain,F.vol*F.vol*1.25);s(M.tone.gain,(F.bright-.7)*26);s(M.cho.gain,F.chorus*.5);const tp=clamp(F.tape+Math.max(0,MC.dr-.55)*.9,0,1);s(M.noise.gain,run?Math.max(0,MC.dr-.62)*.35:0);s(M.t1,tp*.0022);s(M.t2,tp*.00022);s(M.echo.gain,F.echo*.9);s(M.fb.gain,.2+F.echo*.45);s(M.ed.delayTime,60/S.bpm*.75);s(M.hall.gain,F.hall*2.4);
 P.forEach(k=>{const p0=S.parts[k],b=B[k],q={...p0,z:clamp(p0.z+(.5-MC.na)*1.1,0,1),drive:clamp(p0.drive+(MC.dr-.5)*(MC.dr>.5?1.3:.8),0,1)};s(b.lev.gain,q.mute?0:1.1-.72*q.z);s(b.pan.pan,clamp(q.x,-1,1)*(k=='bass'?.5:.9));s(b.se.gain,k=='bass'?q.z*.2:.12+q.z*.6);s(b.sh2.gain,k=='bass'?q.z*.35:.08+q.z*.75);if(b.dr!==q.drive){b.dr=q.drive;b.sh.curve=q.drive<.01?null:curve(q.drive);b.post.gain.value=1/(1+q.drive*1.1)}})}

/* Takt */
let arc0=0,log=[],takes=[],edDeg=0;try{const t=JSON.parse(localStorage.getItem('qu4rt3tt-takes'));if(Array.isArray(t))takes=t.filter(x=>Array.isArray(x)&&x.every(d=>d>=0&&d<7)).slice(0,8)}catch(e){}
let run=false,mode=null,step=0,next=0,cur=-1,held=[],fresh=false,slotNow=-1,startSlot=0,timer,queue=[],pulses=[];
const slots=()=>S.prog.map((d,i)=>[d,i]).filter(x=>x[0]>=0);
function start(m){boot();run=true;mode=m;step=0;arc0=0;fresh=true;next=ac.currentTime+.05;clearInterval(timer);timer=setInterval(tick,25);tick();ui()}
// Rückblick: jedes freie Spiel wird taktweise gemerkt
function keepTake(){if(mode!='live'||log.length<2)return;const t=log.flatMap(([s,d],i)=>Array(Math.max(1,Math.round(((log[i+1]||[step])[0]-s)/16))).fill(d)).slice(0,8),j=t.join();takes=[t,...takes.filter(x=>x.join()!=j)].slice(0,8);try{localStorage.setItem('qu4rt3tt-takes',JSON.stringify(takes))}catch(e){}}
function stop(){keepTake();log=[];run=false;mode=null;MC=calcMC();sync();clearInterval(timer);if(ac){const t=ac.currentTime;live.forEach(v=>v.off(t));M.pump.gain.cancelScheduledValues(t);M.pump.gain.setTargetAtTime(1,t,.02)}cur=-1;slotNow=-1;held=[];queue=[];ui()}
function tick(){if(!run)return;if(next<ac.currentTime-.2)next=ac.currentTime+.03;
 while(run&&next<ac.currentTime+.11){const T=60/S.bpm/4;let deg=cur;MC=calcMC(S.arc?(((step>>4)-arc0)%32+32)%32:-1);if(step%2==0)sync();
  if(mode=='loop'){const a=slots();if(!a.length){stop();return}const [d,i]=a[(startSlot+Math.floor(step/16))%a.length];if(!held.length){deg=d;if(d!==cur||step%16==0)fresh=fresh||d!==cur;cur=d}if(step%16==0||slotNow<0)queue.push({t:next,slot:i,deg})}
  const at=next+(step%2?T*S.fx.swing*.6:0);
  if(deg>=0){if(fresh)live.forEach(v=>{if((v.k=='bass'||v.k=='chord')&&!v.solo)v.off(at)});const H=S.fx.human,cnt={},now_={};events(step%32,deg,fresh).forEach(e=>{const i=cnt[e.k]=(cnt[e.k]??-1)+1,pr=prevN[e.k];(now_[e.k]??=[]).push(e.m);if(!S.parts[e.k].mute)voice(e.k,e.m,at+e.o+Math.random()*H*.028,e.l*T,clamp(e.v*(1+(Math.random()-.5)*H*.5),.05,1.1),pr&&pr[Math.min(i,pr.length-1)])});Object.assign(prevN,now_);if(fresh)queue.push({t:at,ring:1,deg});fresh=false}
  if(step%4==0)kick(next);queue.push({t:next,step:step%32});step++;next+=T}}
function press(d){boot();held=held.filter(x=>x!==d);if(S.latch&&run&&mode=='live'&&cur===d&&!held.length){stop();return}
 held.push(d);if(writing){mark();S.prog[wcur]=d;wcur=(wcur+1)%8;save()}cur=d;edDeg=d;fresh=true;if(mode!='loop')log.push([run?step:0,d]);if(!run)start('live');ui()}
function release(d){if(!held.includes(d))return;held=held.filter(x=>x!==d);if(mode=='loop'){fresh=true;ui();return}if(held.length){cur=held[held.length-1];fresh=true}else if(!S.latch)stop();ui()}
let writing=false,wcur=0;

