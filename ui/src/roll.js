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

