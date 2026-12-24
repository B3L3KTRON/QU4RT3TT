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
$('undo').onclick=()=>{if(undo.length){S=JSON.parse(undo.pop());save();sync();ui()}};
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

