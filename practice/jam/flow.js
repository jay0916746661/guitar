/* 合奏 › 版面順序：今天練 → 換歌（收合、可搜尋）→ 分段練 → 伴奏和指板 → 這首的資料（一次看一種）→ 其他伴奏。
   只搬動別的檔案做好的區塊，不改它們的內容。要最後載入。 */
(function(){
const $=i=>document.getElementById(i),P=$("p-jam"),J=window.JAM_SEG;if(!P||!J||$("flS"))return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
document.head.append(el("style","",".ses #flS,.ses #flO{display:none!important}#flS{margin:10px 0}#flS>.srch{margin:8px 0;width:100%}.jld{margin:0 0 8px}.jld>summary{display:flex;align-items:center;justify-content:space-between;min-height:46px;padding:0 30px 0 4px;font-size:16px;font-weight:600;cursor:pointer}.jld>summary small{color:var(--i2);font-weight:400}.jld>summary small{margin-left:auto}#flT{margin:24px 0 10px}#sgB{scroll-margin-top:calc(118px + env(safe-area-inset-top,0px))}#flD>[data-off]{display:none}"));
const h=e=>e&&e.previousElementSibling&&e.previousElementSibling.tagName==="H2"?e.previousElementSibling:null;
// 換歌
const S=el("details","jfold"),sm=el("summary","","選一首歌（47 首）"),q=el("input","srch"),n=$("jlN"),L=$("jlL"),lh=h(n);S.id="flS";S.open=true;q.id="jlQ";q.type="search";q.placeholder="搜尋歌名、作者或調";q.setAttribute("aria-label",q.placeholder);q.oninput=()=>J.list();
if(lh)lh.remove();S.append(sm,q,n,L);$("jmTd").after(S);sm.textContent="選一首歌（"+L.querySelectorAll(".jl").length+" 首）";
if($("sgB"))S.after($("sgB"));if($("mcB"))$("sgB").after($("mcB"));
// 這首的資料：一次只看一種
const D=el("div"),T=el("div","sg2"),A=[["六步",["jmStp"]],["譜變指板",["stB"]],["書",["bkB"]],["影片",["ytB"]],["我的譜",["jmY"]]].map(([x,i])=>[x,i.map($).filter(Boolean)]).filter(a=>a[1].length);D.id="flD";T.id="flT";T.setAttribute("role","group");T.setAttribute("aria-label","這首的資料");
let cur=0;const tab=i=>{cur=i;A.forEach(([,e],z)=>e.forEach(x=>x.toggleAttribute("data-off",z!==i)));T.querySelectorAll("button").forEach((b,z)=>{b.className=z===i?"on":"";b.setAttribute("aria-pressed",z===i)})};
T.append(...A.map(([x],i)=>{const b=el("button","",x);b.type="button";b.onclick=()=>{tab(i);if(x==="譜變指板")$("stB").open=true};return b}));
$("jmP").after(T,D);D.append(...A.flatMap(a=>a[1]));tab(0);
// 其他伴奏
const O=el("div");O.id="flO";O.append(el("h2","","其他伴奏和資料"),...["jmS","lgF","pgF","bkO","ytO"].map($).filter(Boolean));D.after(O);
const top=p=>{const s=$("sgB"),c=p&&s&&!s.hidden&&s.querySelector(".sgx");(c&&c.children.length?c:s&&!s.hidden?s:$("jmTop")).scrollIntoView({behavior:"smooth",block:"start"})};
const show=()=>{T.hidden=D.hidden=!$("jmYt").textContent};show();new MutationObserver(show).observe($("jmYt"),{childList:true,characterData:true,subtree:true});
window.FLOW={top,opened(c){S.open=false;sm.textContent="換一首歌";tab(c?0:A.findIndex(a=>a[0]==="我的譜"));show();setTimeout(()=>c?top():T.scrollIntoView({behavior:"smooth",block:"center"}),60)}};
if(window.MEL){const o=window.MEL.open;window.MEL.open=(a,b)=>{tab(A.findIndex(x=>x[0]==="譜變指板"));o(a,b)}}
J.today();
})();
