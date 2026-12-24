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

