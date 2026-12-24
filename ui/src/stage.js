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
window.claude?.hot?.snapshot?.(()=>({S,sel,tab}));
const go=d=>{if(d&&ok(d.S)){S=mig(d.S);if(P.includes(d.sel))sel=d.sel;if(['klang','noten','fx'].includes(d.tab))tab=d.tab}ui();requestAnimationFrame(frame)};
window.claude?.hot?.ready?window.claude.hot.ready(go):go(window.claude?.hot?.data);
window.__qt={midi,get level(){const b=new Float32Array(2048);if(!ac)return 0;M.an.getFloatTimeDomainData(b);return Math.max(...b.map(Math.abs))},get S(){return S},get live(){return live.size},events,setMC(x){MC={...MC,...x}},calcMC,get takes(){return takes},get err(){return !!three}};
}
</script></body></html>
