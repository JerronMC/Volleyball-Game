'use strict';
const $=i=>document.getElementById(i),LS=localStorage,rnd=Math.random,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),J=(k,d='{}')=>JSON.parse(LS[k]||d),esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';'),K=(a,b)=>(keys[a]||keys[b])?1:0;
let D,U,ud,S={},defs=[],G,R,sc,cam,B,sun,net,mk,ball,PL=[],keys={},joy={x:0,y:0},last=0,fc=0,ft=0,ac,bc,LP=0,mt,FD=.016;
const DUR={bump:.35,set:.35,spike:.5,dive:.6};
/* ---------- boot / auth ---------- */
(async()=>{D=await(await fetch('data.json')).json();
fill('sm',D.maps.map(m=>m.n));fill('sd',D.modes.map(m=>m.n));fill('sf',D.diff.map(m=>m.n),1);
$('sz').innerHTML=[1,2,3,4,5].map(n=>`<option value=${n}>${n}v${n}</option>`).join('');$('sz').value=2;
$('un').value=LS.rv_last||'';bc=new BroadcastChannel('rv_chat');bc.onmessage=gren;addEventListener('storage',gren);
$('li').onclick=()=>auth(0);$('su').onclick=()=>auth(1);$('gu').onclick=()=>{LS.rv_sess='Guest';U='Guest';ud=J('rv_guest');init();menu()};
document.querySelectorAll('nav [data-p]').forEach(b=>b.onclick=()=>pick(b.dataset.p));
$('lo').onclick=()=>{delete LS.rv_sess;U=null;show('login')};$('go').onclick=start;$('gs').onclick=gsend;$('gi').onkeydown=e=>e.key=='Enter'&&gsend();
$('fs').onclick=$('fs2').onclick=fs;$('sl').oninput=sset;if(LS.rv_sess){U=LS.rv_sess;ud=U=='Guest'?J('rv_guest'):(J('rv_users')[U]||{}).d;if(ud){init();menu()}}

})();
const fill=(id,a,v=0)=>{$(id).innerHTML=a.map((n,i)=>`<option value=${i}>${n}</option>`).join('');$(id).value=v};
const chk=()=>$('rot').hidden=innerWidth>innerHeight;addEventListener('resize',chk);chk();
async function fs(){try{await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape')}catch(e){}}
const show=id=>document.querySelectorAll('.scr').forEach(e=>e.hidden=e.id!=id);
async function H(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('ronn'+s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function auth(reg){const n=$('un').value.trim(),p=$('pw').value,e=$('lerr');if(n.length<3||p.length<4)return e.textContent='Use a name of 3+ characters and a password of 4+.';
const us=J('rv_users'),h=await H(p);if(reg){if(us[n])return e.textContent='That name is taken.';us[n]={h,d:{}}}else if(!us[n]||us[n].h!==h)return e.textContent='Wrong name or password.';
LS.rv_users=JSON.stringify(us);LS.rv_last=n;LS.rv_sess=n;U=n;ud=us[n].d;e.textContent='';init();menu()}
function init(){ud.rank??=100;ud.w??=0;ud.l??=0;ud.s??={};defs=[];S={};let g='';
D.settings.forEach(r=>{if(r[0]=='#'){g=r.slice(1);return}const[id,l,t,d,x]=r.split('|');defs.push({id,l,t,x,g});S[id]=t=='c'?d=='1':t=='s'?+d:d});
Object.assign(S,ud.s);if(ud.s.tcshow===undefined)S.tcshow=matchMedia('(pointer:coarse)').matches;applyS()}
function save(){ud.s=S;const us=J('rv_users');if(us[U]){us[U].d=ud;LS.rv_users=JSON.stringify(us)}else LS.rv_guest=JSON.stringify(ud)}
const tier=()=>D.ranks[Math.min(5,Math.floor(ud.rank/250))];
function menu(){show('menu');$('who').textContent=`${U} · ${tier()} ${ud.rank}`;buildSet();pick('pPlay');gren()}
function pick(id){document.querySelectorAll('.pn').forEach(e=>e.hidden=e.id!=id);if(id=='pRank')rankP();if(id=='pChat')gren()}
function rankP(){const i=Math.min(5,Math.floor(ud.rank/250));$('pRank').innerHTML=`<h2>${D.ranks[i]} · ${ud.rank} RP</h2><p>Wins ${ud.w} · Losses ${ud.l}</p><progress max="250" value="${ud.rank%250}" style="width:100%"></progress><p>${D.ranks.map((r,j)=>j==i?`<b>${r}</b>`:r).join(' › ')}</p><p class="dim">+25 RP per win (× difficulty), −15 per loss. Tier changes every 250 RP.</p>`}
function buildSet(){let h='',g='';defs.forEach(f=>{if(f.g!=g){g=f.g;h+=`<h3>${g}</h3>`}const v=S[f.id];let i;
if(f.t=='c')i=`<input type=checkbox data-i=${f.id} ${v?'checked':''}>`;else if(f.t=='s'){const[a,b,s]=f.x.split(',');i=`<input type=range data-i=${f.id} min=${a} max=${b} step=${s} value=${v}><b>${v}</b>`}
else if(f.t=='k')i=`<input type=color data-i=${f.id} value=${v}>`;else i=`<select data-i=${f.id}>${f.x.split(',').map(o=>`<option ${o==v?'selected':''}>${o}</option>`).join('')}</select>`;h+=`<label>${f.l}${i}</label>`});$('sl').innerHTML=h}
function sset(e){const el=e.target,id=el.dataset.i;if(!id)return;S[id]=el.type=='checkbox'?el.checked:el.type=='range'?+el.value:el.value;if(el.type=='range')el.nextSibling.textContent=el.value;save();applyS()}
/* ---------- chat ---------- */
function gsend(){const m=$('gi').value.trim();if(!m)return;const o={u:U,m:m.slice(0,120)},l=J('rv_chat','[]');l.push(o);LS.rv_chat=JSON.stringify(l.slice(-40));bc.postMessage(o);$('gi').value='';gren()}
function gren(){const l=$('gl');if(!l)return;l.innerHTML=J('rv_chat','[]').map(o=>`<p><b>${esc(o.u)}</b> ${esc(o.m)}</p>`).join('');l.scrollTop=1e5}
function say(t){const p=document.createElement('p');p.textContent=t;$('cl').append(p);while($('cl').children.length>6)$('cl').firstChild.remove();setTimeout(()=>p.remove(),9000)}
$('ci').onkeydown=e=>{if(e.key=='Enter'){const v=$('ci').value.trim();if(v)say(U+': '+v);$('ci').value='';$('ci').hidden=1;$('ci').blur()}else if(e.key=='Escape'){$('ci').hidden=1;$('ci').blur()}};
$('cb2').onclick=()=>{$('ci').hidden=!$('ci').hidden;if(!$('ci').hidden)$('ci').focus()};
/* ---------- settings apply ---------- */
function applyS(){const st=document.documentElement.style;[['tco',S.tco],['tcc',S.tcc],['jx',S.joyx],['jy',S.joyy],['bx',S.btnx],['by',S.btny],['js',S.joys*S.tcs],['bs',S.btns*S.tcs],['uis',S.uis]].forEach(([k,v])=>st.setProperty('--'+k,v));
$('tc').hidden=!S.tcshow;$('tc').className=S.tcl?'sw':'';$('hud').style.opacity=S.hudo;$('game').classList.toggle('nohud',!!S.hudhide);$('cl').hidden=!S.showchat;$('cb2').hidden=!S.showchat;$('hints').hidden=!S.hints;$('fpsd').hidden=!S.showfps;$('cl').style.opacity=S.chatop;
if(!R)return;R.setPixelRatio(Math.min(devicePixelRatio||1,2)*S.pr);rs();R.shadowMap.enabled=!!S.shadows;cam.fov=+S.fov;cam.updateProjectionMatrix();
if(sc&&G){sc.fog=S.fog?new THREE.FogExp2(G.mp.fog,S.fogd):null;sun.intensity=G.mp.sun*S.bright;net.material.color.set(S.netc);sc.traverse(o=>{if(o.material)o.material.needsUpdate=true})}}
function rs(){if(!R)return;R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}addEventListener('resize',rs);
const snd=(f,d=.1)=>{if(S.hapt&&navigator.vibrate&&f>200)navigator.vibrate(25);if(!S.sfx||!S.vol)return;try{ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=.2*S.vol;o.connect(g);g.connect(ac.destination);o.start();g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.stop(ac.currentTime+d)}catch(e){}};
/* ---------- 3D build ---------- */
const mat=c=>new THREE.MeshLambertMaterial({color:c});
function mesh(g,c,x,y,z,P){const m=new THREE.Mesh(g,mat(c));m.position.set(x,y,z);m.castShadow=true;(P||sc).add(m);return m}
const BX=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
function figure(col){const g=new THREE.Group(),pv=new THREE.Group(),sk=0xf1c27d,dk=0x2b2f3a;pv.position.y=.9;g.add(pv);
mesh(BX(.8,.25,.4),dk,0,.125,0,pv);mesh(BX(.8,.6,.4),col,0,.55,0,pv);mesh(BX(.5,.5,.5),sk,0,1.15,0,pv);
mesh(BX(.07,.09,.02),0,-.12,1.22,.26,pv);mesh(BX(.07,.09,.02),0,.12,1.22,.26,pv);mesh(BX(.22,.04,.02),0,0,1.04,.26,pv);
const arm=s=>{const sh=new THREE.Group();sh.position.set(s*.55,.78,0);pv.add(sh);mesh(BX(.3,.4,.3),col,0,-.2,0,sh);const el=new THREE.Group();el.position.y=-.4;sh.add(el);mesh(BX(.27,.4,.27),sk,0,-.2,0,el);return[sh,el]};
const leg=s=>{const hp=new THREE.Group();hp.position.set(s*.2,0,0);pv.add(hp);mesh(BX(.36,.45,.36),dk,0,-.225,0,hp);const kn=new THREE.Group();kn.position.y=-.45;hp.add(kn);mesh(BX(.34,.45,.34),sk,0,-.225,0,kn);return[hp,kn]};
const a=arm(-1),b=arm(1),l=leg(-1),r=leg(1);g.j=[a[0],b[0],a[1],b[1],l[0],r[0],l[1],r[1],pv];return g}
function decor(i){for(let k=0;k<40;k++){const a=k/40*6.283,r=22+rnd()*14,x=Math.cos(a)*r*1.4,z=Math.sin(a)*r;
if(i==0){mesh(new THREE.CylinderGeometry(.25,.35,6),0x8b5a2b,x,3,z);mesh(new THREE.ConeGeometry(2.2,1.5,6),0x2e8b3a,x,6.5,z)}
else if(i==1){const h=8+rnd()*8;mesh(BX(5,h,3),k%2?0x303642:0x3d4452,x,h/2,z)}
else if(i==2){const h=6+rnd()*30;mesh(BX(6,h,6),[0x6b7a99,0x8a6b6b,0x5a6272][k%3],x*1.3,h/2,z*1.3)}
else if(i==3){mesh(new THREE.ConeGeometry(2,6+rnd()*3,8),0xeef6ff,x,3.5,z);mesh(new THREE.CylinderGeometry(.3,.3,1),0x5a3a1a,x,.5,z)}
else{const h=3+rnd()*3;mesh(BX(5,h,2),k%2?0x2255aa:0xaa2222,x,h/2,z)}}
if(i==4)[[-14,-9],[-14,9],[14,-9],[14,9]].forEach(([x,z])=>{mesh(new THREE.CylinderGeometry(.15,.15,10),0x888888,x,5,z);const l=new THREE.PointLight(0xfff2cc,.5,45);l.position.set(x,10,z);sc.add(l)})}
function build3D(i){const m=D.maps[i];sc=new THREE.Scene();sc.background=new THREE.Color(m.sky);sc.add(new THREE.HemisphereLight(0xffffff,0x667788,.75));
sun=new THREE.DirectionalLight(0xffffff,m.sun);sun.position.set(10,25,8);sun.castShadow=true;const c=sun.shadow.camera;c.left=c.bottom=-22;c.right=c.top=22;c.far=70;sun.shadow.mapSize.set(1024,1024);sc.add(sun);
const pl=(w,h,x,z,col,y)=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({color:col}));p.rotation.x=-Math.PI/2;p.position.set(x,y,z);p.receiveShadow=true;sc.add(p)};
pl(300,300,0,0,m.fl,0);pl(18,9,0,0,m.ct,.01);[[18,.1,0,4.5],[18,.1,0,-4.5],[.1,9,9,0],[.1,9,-9,0],[.1,9,0,0],[.08,9,3,0],[.08,9,-3,0]].forEach(a=>pl(a[0],a[1],a[2],a[3],m.ln,.02));
[-4.8,4.8].forEach(z=>mesh(new THREE.CylinderGeometry(.06,.06,2.5),0xcccccc,0,1.25,z));
net=new THREE.Mesh(new THREE.PlaneGeometry(9.6,.95,48,5),new THREE.MeshBasicMaterial({color:S.netc,wireframe:true,side:2}));net.rotation.y=Math.PI/2;net.position.y=1.95;sc.add(net);mesh(BX(.05,.1,9.6),0xffffff,0,2.43,0);
decor(i);const cv=document.createElement('canvas');cv.width=64;cv.height=32;const x=cv.getContext('2d');x.fillStyle=S.cball;x.fillRect(0,0,64,32);x.fillStyle='#e0a020';for(let k=0;k<4;k++)x.fillRect(k*16,0,6,32);x.fillStyle='#2060c0';x.fillRect(0,13,64,5);
ball=new THREE.Mesh(new THREE.SphereGeometry(.3,16,12),new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(cv)}));ball.castShadow=true;ball.scale.setScalar(S.bsize);sc.add(ball);
mk=new THREE.Mesh(new THREE.RingGeometry(.35,.5,24),new THREE.MeshBasicMaterial({color:0xffe14d,side:2}));mk.rotation.x=-Math.PI/2;sc.add(mk)}
/* ---------- match ---------- */
function start(){try{start2()}catch(e){alert('Start error: '+e.message)}}function start2(){const mp=+$('sm').value,md=D.modes[+$('sd').value],df=D.diff[+$('sf').value],n=+$('sz').value;fs();
if(!R){R=new THREE.WebGLRenderer({canvas:$('cv'),antialias:true});cam=new THREE.PerspectiveCamera(60,1,.1,200)}
G={mp:D.maps[mp],md,df,n,sc:[0,0],run:1,pause:0,over:0,slow:0,t:0,L:{x:0,z:0},M:{x:0,z:0}};B={x:0,y:2,z:0,vx:0,vy:0,vz:0};
build3D(mp);cam.position.set(-15,7,0);PL=[];
for(let t=0;t<2;t++)for(let i=0;i<n;i++){const f=figure(t?S.cb:S.ca);f.scale.setScalar(S.pscale);sc.add(f);PL.push({t,i,isP:!t&&!i,f,x:0,z:0,y:0,vy:0,fx:t?-1:1,fz:0,act:null,at:0,cd:0,hit:0,pose:'idle',ph:0,q:new Array(10).fill(0)})}
show('game');$('pause').hidden=1;$('cl').innerHTML='';applyS();sb();serve(rnd()<.5?0:1);const id=++LP;last=performance.now();ft=last;requestAnimationFrame(t=>loop(t,id))}
function home(p){const d=p.t?-1:1,n=G.n;p.hx=-d*(4.5+(p.i%2)*3);p.hz=(p.i-(n-1)/2)*Math.min(3,8/n);p.x=p.hx;p.z=p.hz;p.fx=d;p.fz=0}
function serve(t){G.state='serve';G.srv=t;G.st=0;G.touch=0;G.last=-1;G.dd=0;PL.forEach(p=>{home(p);p.act=null;p.y=0;p.vy=0;p.cd=0});const s=PL.find(p=>p.t==t&&p.i==0);s.x=(t?1:-1)*10.5;s.z=0;msg(t?'Opponent serves':'Your serve: press K (set) or L (spike)')}
function msg(t){const m=$('msg');m.textContent=t;m.style.opacity=1;clearTimeout(mt);mt=setTimeout(()=>m.style.opacity=0,1800)}
function sb(){$('sb').innerHTML=`<span style="color:${S.ca}">●</span> ${G.sc[0]} : ${G.sc[1]} <span style="color:${S.cb}">●</span><small>${G.mp.n} | ${G.md.n} | first to ${S.pts||G.md.pts}</small>`}
function point(w,why){if(G.state!='play')return;G.state='dead';G.dd=0;G.nx=w;G.sc[w]++;sb();msg((w?'Opponent scores':'You score')+' ('+why+')');snd(180,.3);
const a=G.sc[0],b=G.sc[1],pts=S.pts||G.md.pts;if(Math.max(a,b)>=pts&&(G.md.nl||Math.abs(a-b)>=2))end(a>b?0:1);else if(w==0&&rnd()<.3)say('Bot: nice one')}
function end(w){G.over=1;G.state='over';if(!w){ud.rank+=Math.round(25*G.df.m);ud.w++}else{ud.rank=Math.max(0,ud.rank-15);ud.l++}save();say('Bot: gg');
$('pbox').innerHTML=`<h2>${w?'Defeat':'Victory'}</h2><p>${G.sc[0]} - ${G.sc[1]} | ${tier()} ${ud.rank} RP</p><button onclick="start()">Rematch</button><button class="alt" onclick="quit()">Menu</button>`;$('pause').hidden=0}
function quit(){LP++;G=null;$('pause').hidden=1;menu()}
$('pz').onclick=()=>{if(!G||G.over)return;G.pause=1;$('pbox').innerHTML='<h2>Paused</h2><button onclick="G.pause=0;$(\'pause\').hidden=1">Resume</button><button class="alt" onclick="quit()">Quit to menu</button>';$('pause').hidden=0};
function land(g,h){const t=(B.vy+Math.sqrt(Math.max(0,B.vy*B.vy+2*g*(B.y-h))))/g;return{x:B.x+B.vx*t,z:B.z+B.vz*t,t}}
function launch(tx,ty,tz,T){const g=14*S.grav*G.md.g;let t=T/(S.bspd*G.md.b),vx,vy,vz;for(let i=0;i<14;i++){vx=(tx-B.x)/t;vz=(tz-B.z)/t;vy=(ty-B.y+.5*g*t*t)/t;const tn=-B.x/vx;if(!(tn>0&&tn<t)||B.y+vy*tn-.5*g*tn*tn>2.7)break;t+=.12}B.vx=vx;B.vy=vy;B.vz=vz}
function serveHit(p){if(G.state!='serve')return;const d=p.t?-1:1;G.state='play';G.last=p.t;G.touch=1;p.act='serve';p.at=.4;p.hit=1;p.cd=.5;p.fx=d;p.fz=0;launch(d*(3+rnd()*6),0,(rnd()-.5)*7,1.5);snd(300)}
function hit(p,k){const d=p.t?-1:1,sd=-d;if(G.last!=p.t)G.touch=0;G.touch++;G.last=p.t;if(G.touch>3){point(1-p.t,'4 touches');return}
const mates=PL.filter(q=>q.t==p.t&&q!=p),e=p.isP?.3:G.df.err,aF=p.isP?cl(p.ax||0,-1,1):0,aZ=p.isP?cl(p.az||0,-1,1):0;let tx,ty=0,tz,T;
const over=()=>{tx=d*(3+(p.isP?(aF+1)*2.5:rnd()*6));tz=p.isP?aZ*3.8:(rnd()-.5)*8;T=1.3};
if(k=='spike'&&B.y>2){tx=d*(2+(p.isP?(aF+1)*3:rnd()*7));tz=p.isP?aZ*3.8:(rnd()-.5)*8;T=.5;if(S.slowmo)G.slow=.35}
else if(k=='set'&&mates.length&&G.touch<3){const m=mates[(rnd()*mates.length)|0];tx=sd*1.8;tz=m.z;ty=2.4;T=.9}
else if(G.touch==1&&mates.length&&k!='dive'){tx=sd*2.5;tz=0;ty=2.2;T=1}
else over();
if(ty==0&&!(k=='spike'&&B.y>2)||ty==0){tx+=(rnd()-.5)*e*2;tz+=(rnd()-.5)*e*2}
launch(tx,ty,tz,T);snd(k=='spike'?420:260)}
function startAct(p,k,dx,dz){if(p.cd>0||p.act)return;if(G.state=='serve'){if(p.isP&&G.srv==p.t&&p.i==0)serveHit(p);return}if(G.state!='play')return;
p.act=k;p.at=DUR[k];p.hit=0;p.cd=p.at+.2;if(k=='spike')p.vy=7.5*S.jumph;
if(k=='dive'){let x=dx??p.ax??0,z=dz??p.az??0;if(Math.hypot(x,z)<.1){x=p.t?-1:1;z=0}const l=Math.hypot(x,z);p.dx=x/l;p.dz=z/l;p.fx=p.dx;p.fz=p.dz}else{p.fx=p.t?-1:1;p.fz=0}}
function ai(p){const d=p.t?-1:1,sd=-d;let tx=p.hx,tz=p.hz;
if(G.state=='serve'&&G.srv==p.t&&p.i==0){tx=p.x;tz=p.z;if(G.st>1.4*G.df.d)serveHit(p)}
else if(G.state=='play'){const L=G.L;if(Math.sign(L.x)==sd&&(G.last!=p.t||G.touch<3)&&G.ch[p.t]==p){tx=L.x;tz=L.z;const dh=Math.hypot(B.x-p.x,B.z-p.z);
if(!p.act&&p.cd<=0&&B.y<3.2&&B.y>.3&&dh<2.2){p.rw=(p.rw||0)+FD;if(p.rw>G.df.d*.12/S.react){p.rw=0;const T=G.last==p.t?G.touch:0;startAct(p,T==1&&G.n>1?'set':T>=2&&B.y>2.1?'spike':'bump')}}else p.rw=0;
if(!p.act&&p.cd<=0&&B.y<1&&dh>2.2&&dh<4.5)startAct(p,'dive',L.x-p.x,L.z-p.z)}else tz=p.hz*.6+B.z*.3}
const dx=tx-p.x,dz=tz-p.z,l=Math.hypot(dx,dz);return l<.15?[0,0]:[dx/l*Math.min(1,l),dz/l*Math.min(1,l)]}
function press(k){if(!G||!G.run||G.pause||G.over)return;const p=PL.find(p=>p.isP);if(S.assist&&k=='bump'&&B.y>2.4&&G.state=='play')k='spike';startAct(p,k)}
/* ---------- loop ---------- */
function loop(now,id){try{loop2(now,id)}catch(e){if(!window.LE){window.LE=1;alert('Loop error: '+e.message)}}}function loop2(now,id){if(id!=LP||!G||!G.run)return;requestAnimationFrame(t=>loop(t,id));if(now-last<1000/+S.fps-2)return;let dt=Math.min(.05,(now-last)/1000);last=now;
fc++;if(now-ft>500){$('fpsd').textContent=Math.round(fc*1000/(now-ft))+' FPS';fc=0;ft=now}
if(G.slow>0){G.slow-=dt;dt*=.35}FD=dt;if(!G.pause)upd(dt);draw(dt)}
function upd(dt){const g=14*S.grav*G.md.g;G.t+=dt;
if(G.state=='play'){G.L=land(g,1.1);G.M=land(g,.3);G.ch=[0,1].map(t=>PL.filter(p=>p.t==t).reduce((a,b)=>Math.hypot(a.x-G.L.x,a.z-G.L.z)<=Math.hypot(b.x-G.L.x,b.z-G.L.z)?a:b))}
if(G.state=='serve')G.st+=dt;
PL.forEach(p=>{const d=p.t?-1:1,sd=-d;p.cd-=dt;let mx=0,mz=0,sp=5.5*S.pspd;
if(p.isP){mx=joy.y+K('w','arrowup')-K('s','arrowdown');mz=joy.x+K('d','arrowright')-K('a','arrowleft');p.ax=cl(mx,-1,1);p.az=cl(mz,-1,1)}else{sp*=G.df.spd;const r=ai(p);mx=r[0];mz=r[1]}
const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}
if(p.act){p.at-=dt;if(p.at<=0)p.act=null}
if(p.act=='dive'){const k=8*S.dive*Math.max(0,p.at/.6);p.x+=p.dx*k*dt;p.z+=p.dz*k*dt}else if(l>.05&&!p.act){p.x+=mx*sp*dt;p.z+=mz*sp*dt;p.fx=mx;p.fz=mz}
if(p.y>0||p.vy>0){p.vy-=26*dt;p.y+=p.vy*dt;if(p.y<=0){p.y=0;p.vy=0}}
p.x=sd<0?cl(p.x,-14,-.6):cl(p.x,.6,14);p.z=cl(p.z,-8,8);
if(p.act&&!p.hit&&G.state=='play'){const k=p.act,ps=S.pscale,hy=p.y+(k=='spike'?2.4:k=='set'?2.1:k=='bump'?.9:.3)*ps,r=1.5*S.reach*ps+(k=='dive'?.6:0);
if(Math.hypot(B.x-p.x,B.y-hy,B.z-p.z)<r+.3*S.bsize){p.hit=1;hit(p,k)}}
p.pose=p.act||(l>.05?'run':'idle');p.ph+=dt*sp*1.8*(l>.05)});
if(G.state=='serve'){const s=PL.find(p=>p.t==G.srv&&p.i==0);B.x=s.x;B.y=2.3;B.z=s.z;B.vx=B.vy=B.vz=0;if(s.isP&&S.autoserve&&G.st>2*S.serveT)serveHit(s)}
else{const r=.3*S.bsize,px=B.x;B.vy-=g*dt;B.x+=B.vx*dt;B.y+=B.vy*dt;B.z+=B.vz*dt;
if(G.state=='play'&&(px<0)!=(B.x<0)&&B.y<2.43+r){B.x=px;B.vx*=-.3;B.vz*=.6;snd(150)}
if(B.y<=r){B.y=r;if(G.state=='play'){const ins=Math.abs(B.x)<=9&&Math.abs(B.z)<=4.5;point(ins?(B.x<0?1:0):1-G.last,ins?'in':'out')}B.vy=Math.abs(B.vy)*.55;if(G.state!='play'&&B.vy<1)B.vy=0;B.vx*=.85;B.vz*=.85}
if(G.state=='dead'){G.dd+=dt;if(G.dd>1.8*S.serveT&&!G.over)serve(G.nx)}}}
const Z=p=>{const s=Math.sin(p.ph),a=p.at>.28;return{idle:[0,0,.1,.1,0,0,0,0,0,0],run:[s*.9,-s*.9,-.3,-.3,-s*.9,s*.9,Math.max(0,s)*.9,Math.max(0,-s)*.9,.15,0],bump:[-1,-1,0,0,-.5,-.5,.8,.8,.2,-.15],set:[-2.7,-2.7,-.5,-.5,-.2,-.2,.4,.4,-.05,0],spike:[-2.4,a?-3:-1.6,0,a?1.6:0,-.5,.5,.8,.2,.1,0],serve:[-2.4,a?-3:-1.6,0,a?1.6:0,-.5,.5,.8,.2,.1,0],dive:[-3,-3,0,0,.4,-.3,.6,.2,1.4,-.45]}};
function draw(dt){PL.forEach(p=>{const f=p.f,q=p.q,tg=Z(p)[p.pose];for(let i=0;i<10;i++)q[i]+=(tg[i]-q[i])*Math.min(1,dt*14);for(let i=0;i<9;i++)f.j[i].rotation.x=q[i];
f.position.set(p.x,p.y+q[9]*S.pscale,p.z);let df=Math.atan2(p.fx,p.fz)-f.rotation.y;df=((df+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;f.rotation.y+=df*Math.min(1,dt*12)});
ball.position.set(B.x,B.y,B.z);ball.rotation.x+=B.vz*dt*2;ball.rotation.z-=B.vx*dt*2;mk.visible=!!S.mark&&G.state=='play';mk.position.set(G.M.x,.05,G.M.z);
const P=PL.find(p=>p.isP),tz=P.z*S.follow+S.rot*.5;cam.position.set(-S.camd-2,S.camh,cam.position.z+(tz-cam.position.z)*Math.min(1,dt*5));cam.lookAt(3,1.2,cam.position.z*.85);R.render(sc,cam)}
/* ---------- input ---------- */
addEventListener('keydown',e=>{if(e.target.tagName=='INPUT')return;const k=e.key.toLowerCase();keys[k]=1;if(!G||!G.run)return;
if(k=='j')press('bump');if(k=='k')press('set');if(k=='l')press('spike');if(k==' '){press('dive');e.preventDefault()}
if(k=='enter'){$('ci').hidden=0;$('ci').focus();e.preventDefault()}if(k=='escape')$('pz').click()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0);
const jy=$('joy');let jid=null;
const jm=e=>{const r=jy.getBoundingClientRect(),h=r.width/2;let x=(e.clientX-r.left-h)/h,y=(e.clientY-r.top-h)/h;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}$('kn').style.transform=`translate(${x*h*.6}px,${y*h*.6}px)`;const m=l<S.dz?0:1;joy.x=x*m;joy.y=-y*m};
jy.onpointerdown=e=>{jid=e.pointerId;jy.setPointerCapture(jid);jm(e)};jy.onpointermove=e=>{if(e.pointerId==jid)jm(e)};jy.onpointerup=jy.onpointercancel=()=>{jid=null;joy.x=joy.y=0;$('kn').style.transform=''};
document.querySelectorAll('#bt button').forEach(b=>b.onpointerdown=e=>{e.preventDefault();press(b.dataset.a)});
