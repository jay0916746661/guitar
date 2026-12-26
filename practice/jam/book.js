/* 合奏 › 書：把 Mark Levine《爵士樂寶典》（簡體中文版，趙貝露譯）的頁碼對到每首歌。
   只有頁碼、主題名和我們自己寫的練法，不放書的內文、譜例或掃描頁。獨立一個檔，不動 jam.js。
   IX＝書後索引裡那首歌的頁碼；W＝和弦特徵對到哪一頁；ORD＝建議讀的順序。讀過的記在 localStorage book-v1。window.BOOK_MORE（曲名→一行字）可以另外補自己的頁碼，沒有就略過。 */
(function(){
const Y=document.getElementById("jmYt"),ST=document.getElementById("jmStp"),LS=document.getElementById("jlL"),S=window.JAM_SONGS;if(!Y||!ST||!LS||!S||document.getElementById("bkB"))return;
const OFF=15; // Jim 的 PDF：書上第 1 頁＝PDF 第 16 頁
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const IX={"So What":"30、192、394、417","Mercy, Mercy, Mercy":"390","Straight, No Chaser":"254、466","Footprints":"225","There Is No Greater Love":"386","Wave":"87、309、387","All the Things You Are":"22–23、27、92、261、264、343、393、403、416–417","Stella by Starlight":"15、28、38、41、64、67、77、92、120–126 等","Blue Bossa":"182、277、310、389、393","Mr. P.C.":"225","All of Me":"416","Black Orpheus":"388","Solar":"230","Recorda Me":"11、389、392–394","There Will Never Be Another You":"182、345、418、480","Just Friends":"20–21、205、325","On Green Dolphin Street":"105、344、417–418","Four":"5、109、114、388","Autumn Leaves":"185、245","Summertime":"60、237、273–274、276、341","Take the A Train":"285、386、392、413、418","Giant Steps":"6、15、95、202–207、247、352–353、389、416"};
const W={
 mblues:["小調藍調","225",225,"先只用小調五聲彈一輪，第二輪每次換和弦都落在新和弦的 3 音。"],
 blues:["藍調的和弦與音階","220–236",220,"第一輪整首只用藍調音階；第二輪改成跟著和弦走，聽兩種差在哪。"],
 vamp:["調式爵士和 Dorian","29–30、36",29,"和弦不動，靠節奏和留白撐住。每 2 小節只彈一句，句尾換停不同的音。"],
 mii:["小調二五一","54、70、75",75,"把這幾小節單獨循環。先只彈每個和弦的 3 音和 7 音，再加屬和弦的 ♭9。"],
 ii:["大調二五一","19–23",19,"找出 7 音往下半音變成下一個 3 音的地方，先只彈這兩個音，再把中間填滿。"],
 tri:["三全音替代","260–271",260,"這裡的屬七是往下半音解決。先彈根音聽低音怎麼走，再改用它的 3 音和 7 音。"],
 alt:["變化屬七與減音階","70–72、81–83",70,"屬和弦故意彈一個 ♭9 或 ♯9，下一個和弦一定要落回和弦音，才聽得出緊和鬆。"],
 dim:["減七和弦","84–87",84,"減七的形狀每 3 格重複一次。同一個指型往上搬 3 格，再接到下一個和弦。"],
 lyd:["帶 ♯11 的和弦","39–42、64–65",39,"在這個和弦停久一點，把 ♯11 當長音，聽它跟一般大七、屬七哪裡不同。"],
 sus:["sus 和弦","43–47",43,"先不要急著彈 3 音，用 4 音和 9 音做句子，再聽它怎麼打開。"],
 slash:["斜線和弦","103–110",103,"上面的和弦照彈，心裡聽著低音。先跟貝斯彈一輪低音，再回到單音。"],
 mix:["屬七和混合利底亞","36–37",36,"整首幾乎都是屬七。每換一個和弦，先彈它的 3 音，再用 ♭7 收句。"],
 dom:["比波普屬音階","173–174",173,"同一個屬七停很久時用。下行八分音符慢慢彈，讓和弦音都落在正拍。"],
 aaba:["AABA 曲式","386–387",386,"不彈，先跟著伴奏數段落。能說出現在是第幾個 A，再開始即興。"],
 abac:["ABAC 曲式","388",388,"前半和後半開頭一樣，只有結尾不同。先單獨練兩個結尾。"],
 mem:["怎麼把歌背起來","411–414",411,"關掉畫面，用唸的把和弦講一遍。卡住的那兩小節，就是今天要練的。"]};
const PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function parse(c){const B=[],sec=[];for(const t of c.replace(/\[([^\]]*)\]/g,(m,a)=>" §"+a.replace(/\s/g,"")+" ").trim().split(/\s+/)){if(t[0]==="§"){sec.push(t.slice(1));continue}if(t[0]==="@")continue;
  if(t==="%"){const p=B[B.length-1];B.push([p[p.length-1]]);continue}
  B.push(t.split("_").map(x=>{const m=/^([A-G])([b#]?)([^/:]*)(\/[A-G][b#]?)?/.exec(x);return {r:(PC[m[1]]+(m[2]==="b"?11:m[2]==="#"?1:0))%12,q:m[3],s:!!m[4]}}))}return {B,sec}}
const isM=q=>/^m(7|9|6)?$/.test(q),isD=q=>/^(7|9|13)/.test(q)&&!/sus/.test(q);
function find(c){const {B,sec}=parse(c),h={},add=(k,i)=>{(h[k]=h[k]||new Set()).add(i+1)},F=B.flatMap((b,i)=>b.map(x=>({...x,i})));
  F.forEach((x,n)=>{const y=F[n+1];if(/alt|b9|#9|#5/.test(x.q))add("alt",x.i);if(x.q==="dim7")add("dim",x.i);if(/#11/.test(x.q))add("lyd",x.i);if(/sus/.test(x.q))add("sus",x.i);if(x.s)add("slash",x.i);if(!y)return;
    if((x.r+5)%12===y.r&&isD(y.q)){const k=x.q==="m7b5"?"mii":/^m[79]$/.test(x.q)?"ii":"";if(k){add(k,x.i);add(k,y.i)}}
    if(isD(x.q)&&(x.r+11)%12===y.r)add("tri",x.i)});
  for(let i=0,n=1;i<B.length;i+=n){n=1;const a=B[i];if(a.length>1)continue;while(B[i+n]&&B[i+n].length===1&&B[i+n][0].r===a[0].r&&B[i+n][0].q===a[0].q)n++;if(n>=4&&isM(a[0].q))for(let j=0;j<n;j++)add("vamp",i+j);if(n>=2&&/^(7|9|13)$/.test(a[0].q))for(let j=0;j<n;j++)add("dom",i+j)}
  const g=sec.map(x=>x[0]).join("");if(/小調藍調/.test(sec[0]||""))h.mblues=new Set();else if(/藍調/.test(sec[0]||""))h.blues=new Set();if(g==="AABA")h.aaba=new Set();if(g==="ABAC")h.abac=new Set();
  if(!h.dom&&!h.blues&&F.filter(x=>isD(x.q)).length>F.length/2)h.mix=new Set();
  const k=["mblues","blues","vamp","mii","ii","tri","alt","dim","lyd","sus","slash","dom","mix"].filter(k=>h[k]&&!(k==="alt"&&h.mii)).slice(0,3);k.push(h.aaba?"aaba":h.abac?"abac":"mem");return k.map(x=>[x,[...(h[x]||[])].sort((a,b)=>a-b)])}
const span=a=>{const o=[];for(let i=0;i<a.length;i++){let j=i;while(a[j+1]===a[j]+1)j++;o.push(i===j?""+a[i]:a[i]+"–"+a[j]);i=j}return o.length>4?o.slice(0,4).join("、")+" 等":o.join("、")};
let rd={};try{rd=JSON.parse(localStorage.getItem("book-v1")||"{}")||{}}catch(e){}
const tog=(b,k)=>{const f=()=>{b.className=rd[k]?"s2":"";b.textContent=rd[k]?"✓ 讀過":"讀過";b.setAttribute("aria-pressed",!!rd[k])};b.type="button";b.dataset.k=k;f();b.onclick=()=>{rd[k]=rd[k]?0:1;try{localStorage.setItem("book-v1",JSON.stringify(rd))}catch(e){}document.querySelectorAll("#bkB [data-k],#bkO [data-k]").forEach(x=>x.sync&&x.sync())};b.sync=f;return b};
const row=(k,ttl,sub,tail)=>{const d=el("div","jl"),x=el("div");x.append(el("b","",ttl),el("small","",sub));if(tail)x.append(tail);d.append(x,tog(el("button"),k));return d};
// 這首歌要讀哪幾頁
const box=el("div");box.id="bkB";box.hidden=true;ST.after(box);
function show(){const t=Y.textContent,c=S[t]&&S[t].c;box.hidden=!c;if(!c)return;const g=el("div","grp");
  find(c).forEach(([k,b])=>{const w=W[k];g.append(row(k,w[0]+"・第 "+w[1]+" 頁",(b.length?"用在第 "+span(b)+" 小節。":"")+w[3]))});
  const p=el("p","",(IX[t]?"書裡也提到這首：第 "+IX[t]+" 頁。":"書後索引沒有這首，照和弦對到上面幾頁。")+"PDF 頁數＝書頁加 "+OFF+"，例如第 "+W[find(c)[0][0]][2]+" 頁是 PDF 第 "+(W[find(c)[0][0]][2]+OFF)+" 頁。");
  const M=window.BOOK_MORE&&window.BOOK_MORE[t];if(M)p.append(el("br"),M);box.replaceChildren(el("h2","","這首對到《爵士樂寶典》"),g,p)}
new MutationObserver(show).observe(Y,{childList:true,characterData:true,subtree:true});show();
// 整本書先讀哪裡
const ORD=[["ii","1. 大調二五一","第 15–23 頁","Blue Bossa"],["vamp","2. 調式：和弦不動怎麼彈","第 29–30、36 頁","So What"],["blues","3. 藍調","第 219–236 頁","Billie's Bounce"],["mii","4. 小調二五一","第 54–55、67–77 頁","Softly, as in a Morning Sunrise"],["prac","5. 音階怎麼練、找共同音","第 95–102、155–161 頁","Solar"],["dom","6. 比波普音階","第 171–180 頁","Doxy"],["tri","7. 三全音替代","第 260–271 頁","There Is No Greater Love"],["mem","8. 曲式和背歌","第 384–391、411–414 頁","All of Me"],["clave","9. Salsa 和 clave","第 461–472 頁，會跳舞更好懂",""]];
const o=el("details","jfold"),m=el("summary","","《爵士樂寶典》先讀哪幾頁"),G=el("div","grp");o.id="bkO";
if(!document.querySelector(".jfold"))document.head.append(el("style","",".jfold{margin:12px 0}.jfold>summary{cursor:pointer;background:var(--card);border-radius:14px;padding:14px 16px;font-weight:600;min-height:48px}"));
ORD.forEach(([k,t,p,s])=>{let b;if(s){b=el("button","jp","配這首練："+s);b.type="button";b.style.cssText="display:block;margin-top:6px;padding:0 12px;min-height:44px;text-align:left";b.onclick=()=>{const r=[...LS.querySelectorAll(".jl")].find(x=>x.querySelector("b").textContent===s);if(r)r.querySelector(".jp").click()}}G.append(row(k,t,p,b))});
o.append(m,el("p","","500 頁不用從頭讀。照這個順序，一次一個主題，讀完馬上用在一首歌上。頁碼是簡體中文版的書頁。"),G);LS.before(o);
})();
