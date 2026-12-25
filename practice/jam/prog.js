/* 合奏 › 和弦進行庫：資料在 prog-data.js。自己排鋼琴、低音、鼓（用 jam/samples 的真樂器），任何調、任何速度。獨立一個檔，不動 jam.js。 */
(function(){
const P=document.getElementById("p-jam"),DATA=window.PROGS,SRC=window.PROG_SRC;if(!P||!DATA||document.getElementById("pgB"))return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},btn=(x,c,f)=>{const b=el("button",c,x);b.type="button";b.onclick=f;return b};
const NM=["C","D♭","D","E♭","E","F","G♭","G","A♭","A","B♭","B"],DG={1:0,2:2,3:4,4:5,5:7,6:9,7:11},RM=["","I","II","III","IV","V","VI","VII"];
const Q={maj:["",[0,4,7],""],m:["m",[0,3,7],""],"7":["7",[0,4,7,10],"7"],maj7:["maj7",[0,4,7,11],"maj7"],m7:["m7",[0,3,7,10],"7"],m7b5:["m7♭5",[0,3,6,10],"ø7"],dim7:["dim7",[0,3,6,9],"°7"],"7b9":["7♭9",[0,4,7,10,1],"7♭9"],m6:["m6",[0,3,7,9],"6"],mMaj7:["mMaj7",[0,3,7,11],"maj7"],sus4:["sus4",[0,5,7],"sus4"]};
const tok=s=>{const m=/^([b#]?)([1-7])\.(.+)$/.exec(s);return {pc:(DG[m[2]]+(m[1]==="b"?11:m[1]==="#"?1:0))%12,q:m[3],rn:(m[1]==="b"?"♭":m[1]==="#"?"♯":"")+(/^(m(?!aj)|dim)/.test(m[3])?RM[m[2]].toLowerCase():RM[m[2]])+Q[m[3]][2]}};
const parse=p=>{if(p.bars)return p;p.bars=[];p.c.split(" ").forEach(b=>p.bars.push(b==="%"?[p.bars[p.bars.length-1].slice(-1)[0]]:b.split("_").map(tok)));p.rn=p.c.split(" ").filter(b=>b!=="%").map(b=>b.split("_").map(x=>tok(x).rn).join("–")).join(" – ");return p};
const ALL=DATA.flatMap(([g,a])=>a.map(p=>Object.assign(parse(p),{g})));
const ch=(t,k)=>NM[(t.pc+k)%12]+Q[t.q][0];
const KEY="prog-v1";let sv={};try{sv=JSON.parse(localStorage.getItem(KEY)||"{}")||{}}catch(e){}const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(sv))}catch(e){}};sv.fav=sv.fav||{};
let cur=ALL[0],key=sv.key|0,bpm=cur.b,grp=DATA[0][0],ctx,buf={},play=null,ver=0,busy=false,shown="",on={piano:true,bass:true,drums:true},open=null;
// ---- 版面 ----
const box=el("div","box");box.id="pgB";
const now=el("div","jch"),big=el("b"),nx=el("span"),inf=el("small"),ttl=el("p"),bars=el("div","jbar"),go=btn("","big",()=>{play||busy?stop():start()}),msg=el("p"),part=el("div","jpt"),sc=el("div","scroll");msg.hidden=true;msg.setAttribute("role","status");
const row=(t,i,o)=>{const l=el("label","jrow",t);l.append(i,o);return l},kI=el("select","srch"),kO=el("output"),vI=el("input"),vO=el("output");kI.setAttribute("aria-label","調");NM.forEach((n,i)=>{const o=el("option","",n);o.value=i;kI.append(o)});kI.style.margin="0";Object.assign(vI,{type:"range",min:50,max:220});
const q=el("input","srch"),cat=el("div","mood"),list=el("div"),cnt=el("p");q.placeholder="搜尋歌名、進行名或級數，例如 Misty、251";q.setAttribute("aria-label","搜尋和弦進行");cat.style.flexWrap="wrap";
now.append(big,nx,inf);box.append(ttl,now,bars,go,msg,part,row("調",kI,kO),row("速度",vI,vO),sc);const lb=el("div");lb.append(q,cat,cnt,list);
const h=window.jamFold("pgF","和弦進行庫（"+ALL.length+" 個進行）",[box,lb],document.getElementById("lgF"));
[["piano","鋼琴"],["bass","低音提琴"],["drums","鼓"]].forEach(([k,n])=>part.append(btn(n,"",()=>{on[k]=!on[k];if(play)play.g[k].gain.setTargetAtTime(on[k]?1:0,ctx.currentTime,.02);ui()})));
const IV=["1","♭9","9","♭3","3","4","♭5","5","♭6","6","♭7","7"];
function neck(t){const r=(t.pc+key)%12,iv=Q[t.q][1],G=[3,4,9,10,11].filter(d=>iv.includes(d));let s="";
  for(let f=0;f<=12;f++)s+=`<line x1="${34+f*48}" x2="${34+f*48}" y1="18" y2="158" stroke="var(--i3)" stroke-width="${f?1.5:5}"/>`+(f?`<text x="${10+f*48}" y="184" text-anchor="middle" font-size="13" fill="var(--i2)">${f}</text>`:"");
  [64,59,55,50,45,40].forEach((p,i)=>{const y=18+i*28;s+=`<line x1="34" x2="610" y1="${y}" y2="${y}" stroke="var(--i2)" stroke-width="${1+i*.3}"/>`});
  [64,59,55,50,45,40].forEach((p,i)=>{for(let f=0;f<=12;f++){const d=(p+f-r+144)%12;if(!iv.includes(d))continue;const x=f?10+f*48:16,y=18+i*28;s+=`<circle cx="${x}" cy="${y}" r="12.5" fill="${d===0?"#c8372d":G.includes(d)?"#2e7d4f":"#6b7280"}"/><text x="${x}" y="${y+4.5}" text-anchor="middle" font-size="12" font-weight="600" fill="#fff">${IV[d]}</text>`}});
  sc.innerHTML=`<svg viewBox="0 0 624 194" style="min-width:560px;width:100%" role="img" aria-label="${ch(t,key)} 在指板上的位置">${s}</svg>`}
function show(i,j){const k=[cur.n,key,i,j].join();if(k===shown)return;shown=k;const b=cur.bars[i],t=b[j],n=j<b.length-1?b[j+1]:cur.bars[(i+1)%cur.bars.length][0];big.textContent=ch(t,key);nx.textContent="下一個 "+ch(n,key);inf.textContent=(i+1)+"／"+cur.bars.length+" 小節・"+t.rn;[...bars.children].forEach((e,x)=>e.classList.toggle("on",x===i));neck(t)}
function grid(){bars.replaceChildren(...cur.bars.map((b,i)=>btn(b.map(t=>ch(t,key)).join(" "),"",()=>{stop();show(i,0);start(i)})));ttl.replaceChildren(el("b","",cur.n),document.createTextNode("　"+cur.rn))}
function ui(){go.textContent=busy?"載入樂器…":play?"停止":"開始伴奏";go.classList.toggle("on",!!play);[...part.children].forEach((b,i)=>{const k=["piano","bass","drums"][i];b.classList.toggle("on",on[k]);b.setAttribute("aria-pressed",on[k])});kI.value=key;kO.textContent="";vI.value=bpm;vO.textContent=bpm}
kI.onchange=()=>{key=+kI.value;sv.key=key;keep();const p=!!play;stop();shown="";grid();show(0,0);draw();if(p)start()};vI.oninput=()=>{vO.textContent=vI.value};vI.onchange=()=>{bpm=+vI.value;const p=!!play;stop();if(p)start()};
function choose(p,g){stop();cur=p;bpm=p.b;shown="";grid();show(0,0);ui();if(g){h.open=true;h.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});start()}}
// ---- 清單 ----
function draw(){const s=q.value.trim().toLowerCase().replace(/[–—\-\s]/g,""),N=x=>x.toLowerCase().replace(/[–—\-\s]/g,""),num=p=>p.c.replace(/%/g,"").replace(/\.[^ _]+/g,"").replace(/[ _]/g,"");
  const a=ALL.filter(p=>(s||grp==="全部"||(grp==="收藏"?sv.fav[p.n]:p.g===grp))&&(!s||N(p.n).includes(s)||p.s.some(x=>N(x).includes(s))||N(p.rn).includes(s)||num(p).includes(s)));
  cnt.textContent=a.length+" 個進行・"+new Set(a.flatMap(p=>p.s.map(x=>x.replace(/（.*?）/g,"")))).size+" 首歌";let g="";list.replaceChildren(...a.flatMap(p=>{const o=[];if(p.g!==g){g=p.g;o.push(el("p","jlh",g))}
    const r=el("div","jl"),d=el("div");d.style.cursor="pointer";d.append(el("b","",p.n+(p.v===0?"（待查）":"")),el("small","",p.rn),el("small","",p.bars.map((b,i)=>b.map(t=>ch(t,key)).join(" ")).join(" | ")));
    const so=el("small","","例子：");p.s.forEach((x,i)=>{const l=el("a","",x);l.href="https://www.youtube.com/results?search_query="+encodeURIComponent(x.replace(/[（）]/g," ")+" song");l.target="_blank";l.rel="noopener";if(i)so.append("、");so.append(l)});d.append(so);
    if(p.t)d.append(el("small","",p.t));const sr=el("small","",p.r?"出處：":"出處：待查");p.r.split(" ").filter(Boolean).forEach((c,i)=>{const l=el("a","",SRC[c][0]);l.href=SRC[c][1];l.target="_blank";l.rel="noopener";if(i)sr.append("、");sr.append(l)});d.append(sr);
    const w=el("div");w.style.display="grid";w.style.gap="6px";const f=btn(sv.fav[p.n]?"已收藏":"收藏",sv.fav[p.n]?"s2":"",()=>{sv.fav[p.n]?delete sv.fav[p.n]:sv.fav[p.n]=1;keep();draw()});w.append(btn("練這個","s1",()=>choose(p,1)),f);r.append(d,w);o.push(r);return o}))}
["全部","收藏"].concat(DATA.map(x=>x[0])).forEach(n=>cat.append(btn(n,n===grp?"on":"",e=>{grp=n;q.value="";[...cat.children].forEach(b=>b.classList.toggle("on",b.textContent===n));draw()})));let qt;q.oninput=()=>{clearTimeout(qt);qt=setTimeout(draw,120)};
// ---- 聲音 ----
const PF={57:"A3",60:"C4",63:"Ds4",66:"Fs4",69:"A4",72:"C5",75:"Ds5",78:"Fs5"},BF=[24,27,31,34,38,41,45,48,52,55],BC={24:-18,27:-22,34:-17,38:8,45:-6},DF={ride:["ride-3","ride-4"],pedal:["pedal-1","pedal-2"],hat:["closedHat-1","closedHat-2"],snare:["snare-3","snare-4"],hard:["snare-5","snare-6"],kick:["kick-3","kick-4"]};
const pk={},peak=u=>{if(pk[u])return pk[u];const d=buf[u].getChannelData(0);let m=0;for(let i=0;i<d.length;i+=2){const a=Math.abs(d[i]);if(a>m)m=a}return pk[u]=m||1},near=(a,m)=>a.reduce((x,y)=>Math.abs(y-m)<Math.abs(x-m)?y:x);
const U={p:n=>"jam/samples/piano/"+PF[n]+".mp3",b:n=>"jam/samples/bass/rubner/"+n+".mp3",d:n=>"jam/samples/drums/"+n+".mp3"};
const load=()=>Promise.all([...Object.keys(PF).map(U.p),...BF.map(U.b),...Object.values(DF).flat().map(U.d)].map(async u=>{if(buf[u])return;const r=await fetch(u);if(!r.ok)throw Error(u);const a=await r.arrayBuffer();buf[u]=await new Promise((ok,no)=>ctx.decodeAudioData(a,ok,no))}));
function hit(o,u,rate,t,d,a){const s=ctx.createBufferSource(),g=ctx.createGain();a/=peak(u);s.buffer=buf[u];s.playbackRate.value=rate;g.gain.setValueAtTime(a,t);if(d){g.gain.setValueAtTime(a,t+d);g.gain.exponentialRampToValueAtTime(a*.001,t+d+.14)}s.connect(g);g.connect(o);s.start(t);if(d)s.stop(t+d+.16)}
let rr=0;const pn=(m,t,d,a)=>{const r=near(Object.keys(PF).map(Number),m);hit(play.g.piano,U.p(r),2**((m-r)/12),t,d,a)},bs=(m,t,d,a)=>{const r=near(BF,m);hit(play.g.bass,U.b(r),2**((m-r-(BC[r]||0)/100)/12),t,d,a)},dr=(k,t,a)=>hit(play.g.drums,U.d(DF[k][rr++%2]),1,t,0,a);
const nr=(pc,to,lo,hi)=>{let b=null;for(let p=lo;p<=hi;p++)if((p-pc+144)%12===0&&(b===null||Math.abs(p-to)<Math.abs(b-to)))b=p;return b};
const DR={swing:[["ride",0,.16],["ride",1,.19],["ride",1.67,.11],["ride",2,.16],["ride",3,.19],["ride",3.67,.11],["pedal",1,.1],["pedal",3,.1]],shuffle:[0,1,2,3].flatMap(b=>[["hat",b,.13],["hat",b+.67,.09]]).concat([["snare",1,.3],["snare",3,.3],["kick",0,.4],["kick",2,.4]]),
 bossa:[0,.5,1,1.5,2,2.5,3,3.5].map(b=>["hat",b,b%1?.07:.1]).concat([["kick",0,.35],["kick",1.5,.24],["kick",2,.35],["kick",3.5,.24],["snare",0,.13],["snare",1.5,.13],["snare",3,.13]]),ballad:[["ride",0,.11],["ride",1,.1],["ride",2,.11],["ride",3,.1],["pedal",1,.08],["pedal",3,.08]],
 pop:[0,.5,1,1.5,2,2.5,3,3.5].map(b=>["hat",b,b%1?.08:.12]).concat([["kick",0,.5],["kick",2.5,.38],["snare",1,.34],["snare",3,.34]]),rock:[0,.5,1,1.5,2,2.5,3,3.5].map(b=>["hat",b,b%1?.1:.14]).concat([["kick",0,.58],["kick",2,.5],["kick",2.5,.42],["hard",1,.42],["hard",3,.42]]),
 funk:[0,.5,1,1.5,2,2.5,3,3.5].map(b=>["hat",b,b%1?.09:.13]).concat([["kick",0,.55],["kick",.75,.38],["kick",2.5,.48],["snare",1,.38],["snare",3,.38],["snare",2.25,.08]])};
const CP={swing:[[0,.45],[1.67,.4]],shuffle:[[.67,.3],[2.67,.3]],bossa:[[0,.5],[1.5,.4],[2.5,.9]],ballad:[[0,1.9],[2,1.8]],pop:[[0,1.9],[2,1.8]],rock:[[0,.9],[1,.9],[2,.9],[3,.9]],funk:[[0,.3],[1.75,.25],[2.5,.5]]};
function bar(i,t){const sp=60/bpm,b=cur.bars[i],L=4/b.length,f=cur.f,h=()=>Math.random()*.006;
  DR[f].forEach(([k,x,a])=>dr(k,t+x*sp+h(),a));
  b.forEach((c,j)=>{const s=j*L,r=(c.pc+key)%12,iv=Q[c.q][1],nc=j<b.length-1?b[j+1]:cur.bars[(i+1)%cur.bars.length][0],n=(nc.pc+key)%12;
    let w=(iv.length>3?[iv[1],iv[3],iv[4]!==undefined?iv[4]:iv[2],0]:iv).slice(0,f==="swing"||f==="bossa"||f==="funk"?3:4).map(z=>nr((r+z)%12,play.mid,56,74)).filter((x,k,a)=>a.indexOf(x)===k);play.mid=Math.min(68,Math.max(61,w.reduce((a,c)=>a+c,0)/w.length));
    CP[f].filter(([x])=>x<L-.05).forEach(([x,d])=>w.forEach((m,k)=>pn(m,t+(s+x)*sp+k*.006+h(),Math.min(d,L-x)*sp,f==="ballad"?.13:.12)));
    const R=nr(r,play.low,30,46),N=nr(n,R,30,46),V=nr((r+(iv.includes(6)&&!iv.includes(7)?6:7))%12,R+5,30,50),T=nr((r+iv[1])%12,R+4,30,50),A=N===R?V:N+(N>R?-1:1);play.low=Math.min(42,Math.max(34,R));const B=(x,m,d,a)=>{if(x<L-.05)bs(m,t+(s+x)*sp+h(),Math.min(d,L-x)*sp,a)};
    if(f==="swing"||f==="shuffle")for(let x=0;x<L;x++)B(x,x===0?R:x===L-1?A:x===1?T:V,.92,x%2?.36:.42);
    else if(f==="bossa"){B(0,R,1.4,.42);B(1.5,V,.45,.32);B(2,V,1.4,.38);B(3.5,A,.45,.3)}else if(f==="ballad"){B(0,R,1.9,.4);B(2,V,1.9,.34)}
    else if(f==="funk"){B(0,R,.6,.46);B(.75,R,.2,.32);B(1.5,V,.4,.36);B(2.5,R,.4,.42);B(3.5,A,.35,.34)}else for(let x=0;x<L;x+=f==="rock"?.5:1)B(x,R,(f==="rock"?.45:.92),x%1?.32:.4)})}
function stop(){ver++;busy=false;if(play){const p=play;play=null;clearInterval(p.i);p.m.gain.setTargetAtTime(0,ctx.currentTime,.04);setTimeout(()=>p.m.disconnect(),300)}ui()}
async function start(from){stop();const v=ver;msg.hidden=true;ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();ctx.resume();[["jmG"],["lgB"]].forEach(([i])=>{const e=document.getElementById(i),b=e&&(i==="lgB"?e.querySelector(".big.on"):e.classList.contains("on")&&e);if(b)b.click()});
  busy=true;ui();try{await load();if(v!==ver)return;const m=ctx.createDynamicsCompressor();m.threshold.value=-12;m.ratio.value=3;const o=ctx.createGain();m.connect(o);o.connect(ctx.destination);const g={};["piano","bass","drums"].forEach(k=>{g[k]=ctx.createGain();g[k].gain.value=on[k]?1:0;g[k].connect(m)});
    busy=false;const n=from||0;play={m:o,g,mid:64,low:38,next:ctx.currentTime+.08,bar:n,log:[],i:0};const tick=()=>{if(!play)return;if(!box.offsetParent)return stop();while(play.next<ctx.currentTime+.6){bar(play.bar,play.next);play.log.push([play.next,play.bar]);if(play.log.length>6)play.log.shift();play.next+=240/bpm;play.bar=(play.bar+1)%cur.bars.length}
      const l=play.log.filter(x=>x[0]<=ctx.currentTime).pop();if(l){const B=cur.bars[l[1]];show(l[1],Math.min(B.length-1,Math.floor((ctx.currentTime-l[0])/(240/bpm)*B.length)))}};play.i=setInterval(tick,40);tick();ui()}
  catch(e){if(v===ver){busy=false;ui();msg.textContent="樂器沒有載入，再按一次開始。";msg.hidden=false}}}
document.addEventListener("click",e=>{if(play&&e.isTrusted&&e.target.closest&&(e.target.closest("#jmG,.jp")&&!lb.contains(e.target)||e.target.closest("#lgB .big,#lgB .jbar button")))stop()},true);
window.PROG={all:ALL,choose,state:()=>({n:cur.n,key,bpm,playing:!!play})};
grid();show(0,0);draw();ui();
})();
