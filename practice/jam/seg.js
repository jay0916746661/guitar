/* 合奏 › 分段練：把一首歌切成 4 小節一段，一次只練一段，兩段過了就接起來，最後整首。
   和弦一模一樣的段落只練一次。循環用 jam.js 的 window.JAM_SEG，點過的旋律用 staff.js 的 window.MEL。過關記在 localStorage seg-v1（曲名→段落）。 */
(function(){
const Y=document.getElementById("jmYt"),AF=document.getElementById("jmStp"),J=window.JAM_SEG;if(!Y||!AF||!J||document.getElementById("sgB"))return;
const K="seg-v1";let db={};try{db=JSON.parse(localStorage.getItem(K)||"{}")||{}}catch(e){}const keep=()=>{try{localStorage.setItem(K,JSON.stringify(db))}catch(e){}};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},btn=(x,c,f)=>{const b=el("button",c,x);b.type="button";b.onclick=f;return b};
const TIP=["第一輪只彈和弦的 3 音和 7 音，第二輪彈旋律，第三輪放開彈。","先不看指板，唱出每個和弦的根音，再拿吉他彈。","一句彈兩小節，接著空兩小節，聽伴奏在做什麼。","同一個指型留在原地，看這 4 小節能不能都不換把位。"];
let song="",ST=[],now=0,pct=.7,all=false,want="",live=false;
// 切段：跟著段落走，每 4 小節一段；尾巴剩 1–2 小節就併到前一段
function plan(){const {c,sec}=J.info(),n=c.length,S=[];let a=0;const cut=Object.keys(sec).map(Number).filter(i=>i>0);
  while(a<n){let b=Math.min(a+3,n-1);const k=cut.find(i=>i>a&&i<=b);if(k)b=k-1;S.push([a,b]);a=b+1}
  for(let i=S.length-1;i>0;i--)if(S[i][1]-S[i][0]<2&&!(S[i][0] in sec)&&S[i][1]-S[i-1][0]<7){S[i-1][1]=S[i][1];S.splice(i,1)}
  const tx=(a,b)=>c.slice(a,b+1).join("|"),seen={},out=[],add=(a,b,t)=>{const k=tx(a,b);if(k in seen){out[seen[k]].same.push([a,b]);return}seen[k]=out.length;out.push({a,b,t,same:[],c:c.slice(a,b+1)})};
  let m=0;S.forEach((s,i)=>{const u=out.length;add(s[0],s[1],"seg");if(out.length>u)out[u].no=++m;if(i%2&&S.length>2)add(S[i-1][0],s[1],"join")});if(n>4)add(0,n-1,"all");return out}
const rg=s=>(s.a+1)+"–"+(s.b+1),key=s=>s.a+"-"+s.b,ok=s=>!!(db[song]&&db[song][key(s)]),ttl=s=>s.t==="seg"?"第 "+s.no+" 段":s.t==="join"?"接起來":"整首";
const next=()=>{const i=ST.findIndex(s=>!ok(s));return i<0?ST.length-1:i};
const box=el("div");box.id="sgB";box.hidden=true;AF.before(box);
const css=el("style","","#sgB .sgc{padding:16px}#sgB .sgc b{display:block;font-size:20px}#sgB .sgx{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:12px 0}#sgB .sgx span{padding:10px 2px;border-radius:10px;background:rgba(120,120,128,.14);text-align:center;font-weight:600;font-size:15px;overflow-wrap:anywhere}#sgB .sgx span.on{background:var(--tint);color:#fff}#sgB .sgr{display:flex;gap:8px;margin:10px 0;flex-wrap:wrap}#sgB .sgr button{flex:1 1 90px;min-height:46px;border-radius:12px;background:rgba(120,120,128,.16);color:var(--ink);font-size:16px}#sgB .sgr button.on,#sgB .sgr button.go{background:var(--tint);color:#fff;font-weight:600}#sgB .sgd{display:flex;gap:4px;margin:12px 0 0}#sgB .sgd i{flex:1;height:8px;border-radius:4px;background:rgba(120,120,128,.25)}#sgB .sgd i.f{background:#24883d}#sgB .sgd i.n{background:var(--tint)}#sgB .jl button{min-width:64px}");document.head.append(css);
function go(i){now=i;const s=ST[i];draw();J.play(s.a,s.b,pct);live=true;tick()}
// 播放時：按鈕變「停止」，正在彈的那一小節變色
function tick(){if(box.hidden||!ST[now])return;const o=live&&J.on(),p=o?J.pos():-1,b=box.querySelector(".go");if(!J.on())live=false;if(b&&b.textContent!==(o?"停止":"循環這段"))b.textContent=o?"停止":"循環這段";box.querySelectorAll(".sgx span").forEach((e,i)=>e.classList.toggle("on",p>=0&&ST[now].a+i===p))}
setInterval(tick,100);
function pass(){const s=ST[now];db[song]=db[song]||{};db[song][key(s)]=ok(s)?0:1;db[song].n=ST.length;keep();J.mark(song);if(ok(s)){J.stop();const n=ST.findIndex((x,i)=>i>now&&!ok(x));now=n<0?next():n}draw()}
function draw(){const s=ST[now];if(!s)return;const d=ST.filter(ok).length,uq=ST.filter(x=>x.t==="seg").length,card=el("div","box sgc"),g=el("div","sgx"),r1=el("div","sgr"),r2=el("div","sgr"),dots=el("div","sgd");
  card.append(el("b","",ttl(s)+"・第 "+rg(s)+" 小節"));if(s.t!=="all"){s.c.forEach(x=>g.append(el("span","",x)));card.append(g)}else card.append(el("p","","每一段都練過了，從頭到尾彈一次。"));
  if(s.same.length)card.append(el("small","","第 "+s.same.map(x=>(x[0]+1)+"–"+(x[1]+1)).join("、")+" 小節的和弦一樣，練這段就一起會了。"));
  card.append(el("p","",s.t==="join"?"注意接縫：前一段最後一小節和下一段第一小節，多彈幾次。":s.t==="all"?"彈錯不要停，下一個和弦跟上就好。":TIP[(s.no-1)%TIP.length]));
  [[.6,"慢"],[.8,"中"],[1,"原速"]].forEach(([p,x])=>{const b=btn(x,Math.abs(p-pct)<.11&&!(p===.8&&pct<.75)?"on":"",()=>{pct=p;go(now)});b.setAttribute("aria-pressed",b.className==="on");r1.append(b)});
  r2.append(btn("循環這段","go",()=>{if(live&&J.on()){J.stop();live=false;tick()}else go(now)}),btn(ok(s)?"✓ 取消":"過了","",pass));if(window.MEL)r2.append(btn("看旋律","",()=>window.MEL.open(s.a,s.b)));
  ST.forEach((x,i)=>dots.append(el("i",i===now?"n":ok(x)?"f":"")));card.append(r1,r2,dots);
  const p=el("p","",d===ST.length?"全部過了。換下一首，或把速度調到原速再來一次。":"不重複的只有 "+uq+" 段。已過 "+d+"／"+ST.length+" 關，一天過一關就好。"),t=btn(all?"收起全部段落":"看全部段落","",()=>{all=!all;draw()});t.style.cssText="min-height:44px;color:var(--tint);padding:0;background:none";
  const L=el("div","grp");L.hidden=!all;if(all)ST.forEach((x,i)=>{const q=el("div","jl"+(i===now?" cur":"")),m=el("div");m.append(el("b","",ttl(x)+"・"+rg(x)),el("small","",(ok(x)?"✓ 過了　":"")+(x.t==="all"?"整首循環":x.c.join("｜"))));q.append(m,btn("練","jp",()=>go(i)));L.append(q)});
  box.replaceChildren(el("h2","",song+"・分段練"),card,p,t,L)}
function load(){const t=Y.textContent,c=t&&(window.JAM_SONGS||{})[t];song=t;box.hidden=!(c&&c.c);if(box.hidden)return;setTimeout(()=>{if(Y.textContent!==t||J.info().song!==t)return;ST=plan();now=next();all=false;pct=.6;live=false;draw();if(want===t){want="";go(now)}},0)}
// 給「今天練」用：這首分段練到哪、直接接著練
window.SEG={info(t){const r=db[t]||{},d=Object.keys(r).filter(k=>k.includes("-")&&r[k]).length;return !((window.JAM_SONGS||{})[t]||{}).c||(r.n&&d>=r.n)?"":d?"分段練：已過 "+d+"／"+r.n+" 關，接著練":"分段練：從第 1 段開始"},start(t){if(song===t&&J.info().song===t&&ST.length)go(next());else{want=t;J.open(t)}}};
new MutationObserver(load).observe(Y,{childList:true,characterData:true,subtree:true});load();
})();
