/* online.js: load AFTER game.js. Set->spike combo + online rooms (PeerJS, no Supabase/Firebase) */
let NET=null;
const r2=x=>Math.round(x*100)/100,bcast=(m,ex)=>NET&&NET.host&&NET.conns.forEach(c=>c!==ex&&c.open&&c.send(m));
const killRematch=()=>{const b=$('pbox').querySelector('button');if(b&&/Rematch/.test(b.textContent))b.remove()};
const tr=t=>NET.t?(t.startsWith('Opponent scores')?'You score'+t.slice(15):t.startsWith('You score')?'Opponent scores'+t.slice(9):t.startsWith('Opponent serves')?'Your serve: press K (set) or L (spike)':t.startsWith('Your serve')?'Opponent serves':t):t;

/* ---- Combo: a set picks a teammate who is sent to spike it ---- */
const _ai=ai;ai=function(p){
 if(p.net){p.ax=p.rin.x;p.az=p.rin.z;return[p.rin.x,p.rin.z]}
 if(G.state=='play'&&G.spk&&G.spk.t==p.t&&G.last==p.t&&G.touch==2&&G.ch)G.ch[p.t]=G.spk;
 return _ai(p)};
const _hit=hit;hit=function(p,k){
 const net=p.net;let ax;if(net){ax=p.ax;p.isP=1;p.ax=(p.ax||0)*(p.t?-1:1)}
 const wasSpk=G.spk===p&&k=='spike'&&B.y>2;
 try{_hit(p,k)}finally{if(net){p.isP=0;p.ax=ax}}
 if(G.state!='play')return;
 if(wasSpk&&G.last==p.t){G.spk=null;msg('Combo!');G.slow=Math.max(G.slow,.25)}
 else if(k=='set'&&G.touch==2&&G.last==p.t){const ms=PL.filter(q=>q.t==p.t&&q!=p);
  if(ms.length){const L=land(14*S.grav*G.md.g,1.1);G.spk=ms.reduce((a,b)=>Math.abs(a.z-L.z)<=Math.abs(b.z-L.z)?a:b)}}};
const _sa=startAct;startAct=function(p,k,dx,dz){if(p.net&&G.state=='serve'){if(G.srv==p.t&&p.i==0)serveHit(p);return}_sa(p,k,dx,dz)};

/* ---- Online: host runs the match, clients send input and render snapshots ---- */
const _msg=msg;msg=function(t){_msg(t);if(NET&&NET.go&&NET.host)bcast({k:'msg',t})};
const _end=end;end=function(w){if(NET&&NET.go&&NET.host)bcast({k:'end',w});_end(w);if(NET&&NET.go)killRematch()};
const _quit=quit;quit=function(){if(NET){try{NET.peer.destroy()}catch(e){}NET=null}_quit()};
const _press=press;press=function(k){if(NET&&NET.go&&!NET.host){if(G&&!G.over&&!G.pause&&NET.c.open)NET.c.send({k:'act',a:k})}else _press(k)};
const _upd=upd;upd=function(dt){
 if(!NET||!NET.go)return _upd(dt);
 if(NET.host){_upd(dt);NET.tk=(NET.tk||0)+dt;if(NET.tk>.033){NET.tk=0;bcast(snap())}}else ctick(dt)};
$('ci').onkeydown=e=>{if(e.key=='Enter'){const v=$('ci').value.trim();if(v){const t=U+': '+v;say(t);
 if(NET&&NET.go){if(NET.host)bcast({k:'chat',t});else NET.c.send({k:'chat',t})}}$('ci').value='';$('ci').hidden=1;$('ci').blur()}
 else if(e.key=='Escape'){$('ci').hidden=1;$('ci').blur()}};

const snap=()=>({k:'s',b:[B.x,B.y,B.z,B.vx,B.vy,B.vz].map(r2),p:PL.map(p=>[r2(p.x),r2(p.y),r2(p.z),r2(p.fx),r2(p.fz),p.pose,r2(p.at)]),sc:G.sc,st:G.state});
function snapApply(d){const m=NET.m;
 d.p.forEach((a,i)=>{const p=PL[i];if(!p)return;p.tx=a[0]*m;p.y=a[1];p.tz=a[2]*m;p.fx=a[3]*m;p.fz=a[4]*m;p.pose=a[5];p.at=a[6]});
 const b=d.b;NET.bt=[b[0]*m,b[1],b[2]*m];B.vx=b[3]*m;B.vy=b[4];B.vz=b[5]*m;G.state=d.st;
 const s=m>0?d.sc:[d.sc[1],d.sc[0]];if(s[0]!=G.sc[0]||s[1]!=G.sc[1]){G.sc=s;sb()}}
function ctick(dt){const k=Math.min(1,dt*18),m=NET.m;
 PL.forEach(p=>{if(p.tx!=null){p.x+=(p.tx-p.x)*k;p.z+=(p.tz-p.z)*k}p.ph+=dt*10*(p.pose=='run'?1:0)});
 if(NET.bt){B.x+=(NET.bt[0]-B.x)*k;B.y+=(NET.bt[1]-B.y)*k;B.z+=(NET.bt[2]-B.z)*k}
 G.M=land(14*G.md.g,.3);NET.it=(NET.it||0)+dt;
 if(NET.it>.04){NET.it=0;if(NET.c.open)NET.c.send({k:'in',x:cl(joy.y+K('w','arrowup')-K('s','arrowdown'),-1,1)*m,z:cl(joy.x+K('d','arrowright')-K('a','arrowleft'),-1,1)*m})}}

function start0(cfg,T,slot){$('sm').value=cfg.mp;$('sd').value=cfg.md;$('sz').value=cfg.n;$('sf').value=1;start();
 if(T!=null){NET.go=1;NET.m=T?-1:1;NET.t=T;PL.forEach(p=>p.isP=0);PL[slot].isP=1}}
function lob(){const n=[U,...NET.conns.map(c=>c.u)];$('ol').textContent='Room code: '+NET.code+' | Players: '+n.join(', ')+' (empty slots become bots)';$('os').hidden=0;bcast({k:'lobby',n,code:NET.code})}
function host(){if(NET){try{NET.peer.destroy()}catch(e){}}
 const code=Array.from({length:4},()=>'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[rnd()*31|0]).join(''),peer=new Peer('rvb-'+code);
 NET={host:1,t:0,m:1,conns:[],code,peer};
 peer.on('open',()=>lob());
 peer.on('error',e=>{if(e.type=='unavailable-id')host();else $('ol').textContent='Network error: '+e.type});
 peer.on('connection',c=>{
  c.on('open',()=>{if(NET.go||NET.conns.length>=2*(+$('oz').value)-1){c.send({k:'full'});setTimeout(()=>c.close(),300);return}c.u='Player';NET.conns.push(c);lob()});
  c.on('data',d=>hd(c,d));
  c.on('close',()=>{NET.conns=NET.conns.filter(x=>x!==c);if(c.p)c.p.net=0;if(!NET.go)lob()})})}
function hd(c,d){if(!d)return;
 if(d.k=='hello'){c.u=String(d.u).slice(0,16);lob()}
 else if(c.p&&d.k=='in')c.p.rin={x:cl(+d.x||0,-1,1),z:cl(+d.z||0,-1,1)};
 else if(c.p&&d.k=='act'&&DUR[d.a]&&G&&!G.over&&!G.pause){let k=d.a;if(S.assist&&k=='bump'&&B.y>2.4&&G.state=='play')k='spike';startAct(c.p,k)}
 else if(d.k=='chat'){const t=String(d.t).slice(0,120);say(t);bcast({k:'chat',t},c)}}
function hstart(){const n=+$('oz').value,cnt=[1,0];NET.go=1;
 NET.conns.forEach(c=>{let t=cnt[0]<=cnt[1]?0:1;if(cnt[t]>=n)t^=1;c.t=t;c.i=cnt[t]++});
 const cfg={mp:+$('om').value,md:+$('od').value,n};
 NET.conns.forEach(c=>c.send({k:'start',cfg,t:c.t,slot:c.t*n+c.i}));
 start0(cfg);NET.conns.forEach(c=>{c.p=PL[c.t*n+c.i];c.p.net=1;c.p.rin={x:0,z:0}})}
function join(){const code=$('oc').value.trim().toUpperCase();if(code.length!=4)return;if(NET){try{NET.peer.destroy()}catch(e){}}
 const peer=new Peer();NET={host:0,t:0,m:1,peer};
 peer.on('error',e=>$('ol').textContent=e.type=='peer-unavailable'?'Room not found.':'Network error: '+e.type);
 peer.on('open',()=>{const c=NET.c=peer.connect('rvb-'+code);
  c.on('open',()=>{c.send({k:'hello',u:U});$('ol').textContent='Joined room '+code+'. Waiting for the host to start...'});
  c.on('data',cd);
  c.on('close',()=>{if(NET&&NET.go){alert('The host left the match.');quit()}else $('ol').textContent='Disconnected.'})})}
function cd(d){if(!d)return;
 if(d.k=='lobby')$('ol').textContent='Room '+d.code+' | '+d.n.join(', ');
 else if(d.k=='full')$('ol').textContent='Room is full or already started.';
 else if(d.k=='start')start0(d.cfg,d.t,d.slot);
 else if(d.k=='s'&&G&&NET.go)snapApply(d);
 else if(d.k=='msg'&&G)_msg(tr(String(d.t)));
 else if(d.k=='end'&&G&&!G.over){_end(d.w^NET.t);killRematch()}
 else if(d.k=='chat')say(String(d.t).slice(0,120))}
const t0=setInterval(()=>{if(!D)return;clearInterval(t0);
 fill('om',D.maps.map(m=>m.n));fill('od',D.modes.map(m=>m.n));
 $('oz').innerHTML=[1,2,3,4,5].map(n=>`<option value=${n}>${n}v${n}</option>`).join('');$('oz').value=2;
 $('oh').onclick=host;$('oj').onclick=join;$('os').onclick=hstart},100);
