/* 合奏 › Logic 伴奏：爵士101 網站的五段循環，用 Logic Pro 錄的分軌（jam/logic/*.mp3）。
   獨立一個檔，不動 jam.js；速度和調固定。每段檔案前後各多留一點，循環點在中間。 */
(function(){
const P=document.getElementById("p-jam");if(!P||document.getElementById("lgB"))return;
const PAD=.06,AC=window.AudioContext||window.webkitAudioContext;
const L=[["iivi-0","二五一","C・100",9.6,"Dm7 G7 Cmaj7 Cmaj7"],["walking-1","一六二五","C・120",8,"Cmaj7 Am7 Dm7 G7"],["comping-1","二五一六","C・126",16*60/126,"Dm7 G7 Cmaj7 A7"],
 ["blues-0","F 藍調，慢","F・112",48*60/112,"F7 Bb7 F7 F7 Bb7 Bb7 F7 D7 Gm7 C7 F7 C7"],["blues-1","F 藍調，快","F・168",48*60/168,"F7 Bb7 F7 F7 Bb7 Bb7 F7 D7 Gm7 C7 F7 C7"]].map(([id,n,k,len,c])=>({id,n,k,len,c:c.split(" ")}));
const R={C:0,D:2,E:4,F:5,G:7,A:9,Bb:10},Q={maj7:[0,4,7,11],m7:[0,3,7,10],"7":[0,4,7,10]},IV={0:"1",3:"♭3",4:"3",7:"5",10:"♭7",11:"7"},K=[["piano","鋼琴"],["bass","低音提琴"],["drums","鼓"]];
const on={piano:true,bass:true,drums:true},buf={};let cur=L[0],ctx,play=null,ver=0,shown=-1,busy=false;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},nice=s=>s.replace("Bb","B♭");
const box=el("div","box");box.id="lgB";
const pick=el("div","mood"),now=el("div","jch"),big=el("b"),nx=el("span"),info=el("small"),bars=el("div","jbar"),go=el("button","big"),part=el("div","jpt"),sc=el("div","scroll"),msg=el("p"),note=el("p","","紅色是根音，綠色是 3 音和 7 音。速度和調固定，要調速度用下面的三重奏。");
pick.setAttribute("role","group");pick.setAttribute("aria-label","選伴奏");pick.style.flexWrap="wrap";part.setAttribute("role","group");part.setAttribute("aria-label","誰上場");msg.setAttribute("role","status");msg.hidden=true;go.type="button";
now.append(big,nx,info);box.append(pick,now,bars,go,msg,part,sc,note);
// 可收合的一塊；開關狀態記在這台裝置
window.jamFold=function(id,title,nodes,prev){const d=el("details","jfold"),m=el("summary","",title),K="jfold-"+id;d.id=id;d.append(m,...nodes);try{d.open=localStorage.getItem(K)==="1"}catch(e){}d.ontoggle=()=>{try{localStorage.setItem(K,d.open?"1":"0")}catch(e){}};const a=prev||document.getElementById("jmTd");if(a)a.after(d);else P.prepend(d);return d};
const css=el("style","",".jfold{margin:0 0 12px}.jfold>summary{cursor:pointer;background:var(--card);border-radius:14px;padding:14px 16px;font-size:17px;font-weight:600;min-height:20px;box-shadow:var(--sh)}.jfold[open]>summary{margin-bottom:10px}");document.head.append(css);
const fold=window.jamFold("lgF","Logic 伴奏（五段）",[box]);
function neck(c){const m=/^([A-G]b?)(.*)$/.exec(c),r=R[m[1]],t=Q[m[2]];let s="";
  for(let f=0;f<=12;f++)s+=`<line x1="${34+f*48}" x2="${34+f*48}" y1="18" y2="158" stroke="var(--i3)" stroke-width="${f?1.5:5}"/>`+(f?`<text x="${10+f*48}" y="184" text-anchor="middle" font-size="13" fill="var(--i2)">${f}</text>`:"");
  [64,59,55,50,45,40].forEach((p,i)=>{const y=18+i*28;s+=`<line x1="34" x2="610" y1="${y}" y2="${y}" stroke="var(--i2)" stroke-width="${1+i*.3}"/>`});
  [64,59,55,50,45,40].forEach((p,i)=>{for(let f=0;f<=12;f++){const d=(p+f-r+144)%12;if(!t.includes(d))continue;const x=f?10+f*48:16,y=18+i*28;s+=`<circle cx="${x}" cy="${y}" r="12.5" fill="${d===0?"#c8372d":d===7?"#6b7280":"#2e7d4f"}"/><text x="${x}" y="${y+4.5}" text-anchor="middle" font-size="12" font-weight="600" fill="#fff">${IV[d]}</text>`}});
  sc.innerHTML=`<svg viewBox="0 0 624 194" style="min-width:560px;width:100%" role="img" aria-label="${nice(c)} 在指板上的位置">${s}</svg>`}
function show(i){shown=i;const n=cur.c.length;big.textContent=nice(cur.c[i]);nx.textContent="下一個 "+nice(cur.c[(i+1)%n]);info.textContent=(i+1)+"／"+n+" 小節・"+cur.k;[...bars.children].forEach((b,k)=>b.classList.toggle("on",k===i));neck(cur.c[i])}
function ui(){go.textContent=busy?"載入伴奏…":play?"停止":"開始伴奏";go.classList.toggle("on",!!play);[...pick.children].forEach((b,i)=>{b.classList.toggle("on",L[i]===cur);b.setAttribute("aria-pressed",L[i]===cur)});[...part.children].forEach((b,i)=>{b.classList.toggle("on",on[K[i][0]]);b.setAttribute("aria-pressed",on[K[i][0]])})}
function stop(){ver++;busy=false;if(play){const p=play;play=null;p.g.gain.setTargetAtTime(0,ctx.currentTime,.04);setTimeout(()=>{p.s.forEach(x=>x.stop());p.g.disconnect()},300)}ui()}
const load=async k=>{const u="jam/logic/"+cur.id+"-"+k+".mp3";if(!buf[u]){const r=await fetch(u);if(!r.ok)throw Error(u);const a=await r.arrayBuffer();buf[u]=await new Promise((ok,no)=>ctx.decodeAudioData(a,ok,no))}return buf[u]};
async function start(bar){stop();const v=ver;msg.hidden=true;ctx=ctx||new AC();ctx.resume();const G=document.getElementById("jmG");if(G&&G.classList.contains("on"))G.click();   // 另一個伴奏先停
  busy=true;ui();try{const c=cur,b=await Promise.all(K.map(([k])=>load(k)));if(v!==ver)return;const g=ctx.createGain();g.connect(ctx.destination);const off=bar*c.len/c.c.length,t=ctx.currentTime+.06,m={};
    const s=b.map((x,i)=>{const n=ctx.createBufferSource(),q=ctx.createGain();n.buffer=x;n.loop=true;n.loopStart=PAD;n.loopEnd=PAD+c.len;q.gain.value=on[K[i][0]]?1:0;m[K[i][0]]=q;n.connect(q);q.connect(g);n.start(t,PAD+off);return n});
    busy=false;play={g,s,m,t0:t-off};ui();loop()}
  catch(e){if(v===ver){busy=false;ui();msg.textContent="伴奏沒有載入，再按一次開始。";msg.hidden=false}}}
function loop(){if(!play)return;if(!box.offsetParent)return stop();const x=Math.max(0,ctx.currentTime-play.t0)%cur.len,i=Math.min(cur.c.length-1,Math.floor(x/cur.len*cur.c.length+1e-6));if(i!==shown)show(i);requestAnimationFrame(loop)}
function grid(){bars.replaceChildren(...cur.c.map((c,i)=>{const b=el("button","",nice(c));b.type="button";b.setAttribute("aria-label","從第 "+(i+1)+" 小節開始，"+nice(c));b.onclick=()=>{show(i);start(i)};return b}))}
pick.append(...L.map(t=>{const b=el("button","",t.n);b.type="button";b.onclick=()=>{const p=!!play;stop();cur=t;grid();show(0);ui();if(p)start(0)};return b}));
part.append(...K.map(([k,n])=>{const b=el("button","",n);b.type="button";b.dataset.k=k;b.onclick=()=>{on[k]=!on[k];if(play)play.m[k].gain.setTargetAtTime(on[k]?1:0,ctx.currentTime,.02);ui()};return b}));
go.onclick=()=>{if(play||busy)stop();else start(shown<0?0:shown)};
document.addEventListener("click",e=>{if(play&&e.isTrusted&&e.target.closest&&(e.target.closest("#jmG,#pgB .big,#pgB .jbar button")||e.target.closest(".jp,.s1")))stop()},true);
grid();show(0);ui();
})();
