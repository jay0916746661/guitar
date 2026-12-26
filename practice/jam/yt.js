/* 合奏 › 伴奏影片：打開一首歌，就列出可以跟著彈的 YouTube 伴奏和教學。只放連結，不下載、不嵌入。
   每行：影片代號、類型（0 伴奏、1 教學）、BPM（0＝沒標）、調、說明、頻道。2026-12-26 核對過影片都在、標題相符；調和 BPM 照清單，沒有實測。 */
(function(){
const Y=document.getElementById("jmYt"),LS=document.getElementById("jlL");if(!Y||!LS||document.getElementById("ytB"))return;
const V={
"All the Things You Are":[["c35XVU8VZUw",0,150,"Fm","畫面有和弦譜，鋼琴伴奏","ピアノ調律師 関 勝史"],["CkzCI9s68BI",0,200,"A♭","真人錄的 swing","Edwin’s Jazz Jam"],["cxkNcgxkj7E",0,0,"","入門用","Learn Jazz Standards"],["uKFwWyKElhY",0,0,"","樂團感","Jazz Doblestandard"]],
"Blue Bossa":[["s6NE9jUOPQg",0,140,"Cm","中速，先用這支","Hideaki Yamakado"],["LDxfa2JooqY",0,200,"Cm","Bossa 轉 swing","Edwin’s Jazz Jam"]],
"So What":[["6LC19I11vLg",0,180,"Dm","只有貝斯，有主題","MrSunnybass"],["8M509ilB3os",0,190,"Dm","畫面有和弦","Niels Dalgaard"]],
"Autumn Leaves":[["qx-HCblpkN0",0,125,"Gm","只有鼓和貝斯，練伴奏最好用","QGVideos"]],
"Fly Me to the Moon":[["CTs17MhTCPo",0,120,"C","畫面有和弦","Aun Chatchai"],["Iz4XzsBFc2w",1,0,"C","和弦、旋律和 TAB","FretDojo.com"]],
"Summertime":[["l5V7jNjZwQs",0,74,"Am","慢板","QGVideos"],["oZtjrAOwR0E",1,0,"Am","和弦、旋律、音階","Sound Guitar Lessons With Jared"]],
"Take the A Train":[["rYIeOm3Lpy8",0,160,"","中快 swing","Jack's Guitar Trax"],["y1FmRSEU9i8",1,0,"","和弦旋律","Jazz Guitar Online"]],
"The Girl from Ipanema":[["5vwR-gF5gdg",0,130,"F","沒有鋼琴，自己彈伴奏","neajazz"],["VYxxsW10f5s",0,131,"F","畫面有音階提示","BlueJazz Relax"]],
"Misty":[["F9QgwNiWkAw",0,61,"E♭","慢板","JAMMATES"],["W3CqSboyllI",0,98,"E♭","Smooth jazz","SKj workshop"],["7vycCikfjpM",1,0,"E♭","和弦一個一個教","GuitarVersum Sandra Sherman"]],
"Giant Steps":[["4gsX8ciNWQo",0,250,"","很快，用 YouTube 降到 0.5 倍","Backing Track Center"]],
"基本功":[["Le7t6MJciMU",0,0,"E♭","大調二五一循環","Backing Tracks Channel"],["BrGVjPCwoTw",0,65,"A","慢速爵士藍調","Cliff Smith Backing Tracks"],["aFF9hOmtEDo",0,0,"","Ornithology；這個頻道有很多標準曲伴奏","Backingtracks JAZZ"]]};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const link=(u,x)=>{const a=el("a","",x);a.href=u;a.target="_blank";a.rel="noopener";a.style.cssText="display:inline-flex;align-items:center;justify-content:center;min-width:64px;min-height:44px;padding:0 12px;border-radius:12px;background:var(--tint);color:#fff;text-decoration:none;font-weight:600";return a};
const row=v=>{const d=el("div","jl"),x=el("div");x.append(el("b","",(v[1]?"教學":"伴奏")+(v[2]?"・"+v[2]+" BPM":"")+(v[3]?"・"+v[3]:"")),el("small","",v[4]),el("small","",v[5]));const a=link("https://www.youtube.com/watch?v="+v[0],v[1]?"看":"播");a.setAttribute("aria-label",v[4]+"（"+v[5]+"），開 YouTube");d.append(x,a);return d};
const box=el("div");box.id="ytB";box.hidden=true;(document.getElementById("bkB")||document.getElementById("jmStp")).after(box);
function show(){const t=Y.textContent;box.hidden=!t;if(!t)return;const g=el("div","grp"),p=el("p");(V[t]||[]).forEach(v=>g.append(row(v)));
  const m=el("a","","在 YouTube 找更多這首的伴奏");m.href="https://www.youtube.com/results?search_query="+encodeURIComponent(t+" jazz backing track");m.target="_blank";m.rel="noopener";m.style.cssText="display:inline-block;padding:12px 0";p.append(m);
  box.replaceChildren(el("h2","","跟影片彈"),...(g.children.length?[g]:[]),p)}
new MutationObserver(show).observe(Y,{childList:true,characterData:true,subtree:true});show();
const o=el("details","jfold"),n=Object.values(V).flat().length;o.id="ytO";o.append(el("summary","","伴奏影片 "+n+" 支"));Object.entries(V).forEach(([t,a])=>{const g=el("div","grp");a.forEach(v=>g.append(row(v)));o.append(el("p","jlh",t),g)});LS.before(o);
})();
