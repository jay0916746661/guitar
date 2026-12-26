/* 合奏 › 譜變指板：看著自己的譜，照音的高低點五線譜，馬上變成指板位置和 TAB，可以聽、可以一小節一小節練。
   歌的旋律由使用者自己點，存在這台裝置（localStorage mel-v1，曲名→音），程式不附任何歌的旋律；示範用傳統曲 When the Saints Go Marching In 開頭。
   音的存法：[級數位置, 升降]，位置 0＝譜上的 C4（下加一線），升降 null＝照調號；"|"＝小節線。照吉他記譜，實際聲音低八度。 */
(function(){
const Y=document.getElementById("jmYt"),AF=document.getElementById("jmStp");if(!Y||!AF||document.getElementById("stB"))return;
const K="mel-v1",L="CDEFGAB",PC=[0,2,4,5,7,9,11],OPEN=[64,59,55,50,45,40],LO=-5,HI=16; // 位置 -5＝E3（第六弦空弦）…16＝E6
const SG={C:0,G:1,D:2,A:3,E:4,B:5,"F♯":6,F:-1,"B♭":-2,"E♭":-3,"A♭":-4,"D♭":-5,"G♭":-6},SO=[3,0,4,1,5,2,6],FO=[6,2,5,1,4,0,3];
let db={};try{db=JSON.parse(localStorage.getItem(K)||"{}")||{}}catch(e){}const keep=()=>{try{localStorage.setItem(K,JSON.stringify(db))}catch(e){}};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},btn=(x,f,l)=>{const b=el("button","",x);b.type="button";b.onclick=f;if(l)b.setAttribute("aria-label",l);return b};
const NS="http://www.w3.org/2000/svg",sv=(t,a,x)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(x!=null)e.textContent=x;return e};
const mod=(a,n)=>(a%n+n)%n;
let song="",cur=null,bar=0,ctx=null,timer=0,on=-1,ghost=null;
const alt=n=>{if(n[1]!==null)return n[1];const k=SG[cur.k]||0,d=mod(n[0],7);return k>0&&SO.slice(0,k).includes(d)?1:k<0&&FO.slice(0,-k).includes(d)?-1:0};
const midi=n=>48+12*Math.floor(n[0]/7)+PC[mod(n[0],7)]+alt(n)+(cur.o?12:0),name=n=>L[mod(n[0],7)]+["♭","","♯"][alt(n)+1]; // 吉他：譜上 C4 彈起來是 C3（48）
// 指法：每個音找所有彈得到的位置，挑整句移動最少的；選了把位就盡量待在那 4 格
function fing(ns){const C=ns.map(n=>{const m=midi(n),o=[];OPEN.forEach((p,s)=>{const f=m-p;if(f>=0&&f<=17)o.push([s,f])});return o});let prev=null;const T=[];
  C.forEach((c,i)=>{T[i]=c.map(([s,f])=>{let b=cur.p<0?(f>12?(f-12)*2:0)+(f===0?.5:0):Math.max(0,cur.p-f,f-cur.p-3)*3;let from=-1;if(prev&&prev.length){let m=1e9;prev.forEach((q,j)=>{const mv=Math.abs(q.f-f),v=q.c+(q.f&&f?Math.max(0,mv-1)*1.5+mv*.3:.5)+Math.abs(q.s-s)*.6;if(v<m){m=v;from=j}});b+=m}return {s,f,c:b,from}});if(T[i].length)prev=T[i];else T[i]=[]});
  const R=ns.map(()=>null);let j=-1;for(let i=T.length-1;i>=0;i--){if(!T[i].length)continue;if(j<0)j=T[i].reduce((a,x,k)=>x.c<T[i][a].c?k:a,0);R[i]=T[i][j];j=T[i][j].from}return R}
const bars=()=>{const o=[[]];cur.n.forEach((n,i)=>n==="|"?o.push([]):o[o.length-1].push(i));return o};
// ---- 版面 ----
const box=el("details","jfold");box.id="stB";box.hidden=true;const sum=el("summary","","譜變指板：點音，看要按哪裡"),inn=el("div","box"),hint=el("p"),st=el("div","scroll"),say=el("b"),tl=el("div","jyb"),opt=el("div","jyb"),nk=el("div","scroll"),tb=el("div","scroll"),nav=el("div","jyb"),ft=el("p");
say.setAttribute("role","status");say.style.cssText="display:block;min-height:28px;font-size:18px;margin:6px 0";[tl,opt,nav].forEach(e=>e.style.cssText="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0");inn.append(hint,st,say,nk,tl,tb,nav,opt,ft);box.append(sum,inn);
(document.getElementById("ytB")||document.getElementById("bkB")||AF).after(box);
if(!document.getElementById("stC")){const c=el("style","","#stB button{min-height:44px;min-width:44px;padding:0 12px;border-radius:12px;background:var(--soft,rgba(120,120,128,.16));color:var(--ink)}#stB button.on{background:var(--tint);color:#fff}#stB select{min-height:44px;border-radius:12px;padding:0 10px;font-size:16px}#stB svg{display:block;touch-action:pan-x}#stB .scroll{overflow-x:auto}#stB label{display:inline-flex;align-items:center;gap:6px;font-size:15px}");c.id="stC";document.head.append(c)}
const push=n=>{cur.n.push(n);save();bar=bars().length-1;draw();if(n!=="|")beep(midi(n),0,.5)},save=()=>{if(!cur.n.length&&cur.demo)return;db[song]={n:cur.n,k:cur.k,p:cur.p,o:cur.o};if(!cur.n.length)delete db[song];keep()};
const last=()=>{for(let i=cur.n.length-1;i>=0;i--)if(cur.n[i]!=="|")return i;return -1};
const acc=v=>()=>{const i=last();if(i<0)return;cur.n[i]=[cur.n[i][0],v];save();draw();beep(midi(cur.n[i]),0,.5)};
const shift=d=>()=>{const i=last();if(i<0)return;const p=cur.n[i][0]+d;if(p<LO||p>HI)return;cur.n[i]=[p,cur.n[i][1]];save();draw();beep(midi(cur.n[i]),0,.5)};
tl.append(btn("↑",shift(1),"最後一個音高一級"),btn("↓",shift(-1),"最後一個音低一級"),btn("♭",acc(-1),"最後一個音降半音"),btn("♯",acc(1),"最後一個音升半音"),btn("♮",acc(0),"最後一個音還原"),btn("小節線",()=>{if(cur.n.length&&cur.n[cur.n.length-1]!=="|")push("|")}),btn("退一格",()=>{cur.n.pop();save();bar=Math.min(bar,bars().length-1);draw()}));
let sure=0;const clr=btn("全部清掉",()=>{if(!sure){sure=1;clr.textContent="再按一次就清掉";setTimeout(()=>{sure=0;clr.textContent="全部清掉"},3000);return}sure=0;clr.textContent="全部清掉";cur.n=[];cur.demo=0;delete db[song];keep();bar=0;draw()});
const kS=el("select"),pS=el("select");Object.keys(SG).forEach(k=>kS.append(new Option(k+" 大調／"+(L[mod(L.indexOf(k[0])+5,7)]+({C:"",G:"",D:"",A:"♯",E:"♯",B:"♯","F♯":"♯",F:"",  "B♭":"","E♭":"","A♭":"","D♭":"♭","G♭":"♭"})[k])+" 小調（"+(SG[k]?Math.abs(SG[k])+(SG[k]>0?" 個♯":" 個♭"):"沒有升降")+"）",k)));
[["自動","-1"],["開放把位","0"],["第 3 把位","3"],["第 5 把位","5"],["第 7 把位","7"],["第 10 把位","10"]].forEach(([a,b])=>pS.append(new Option(a,b)));
kS.onchange=()=>{cur.k=kS.value;save();draw()};pS.onchange=()=>{cur.p=+pS.value;save();draw()};
const oB=btn("高八度",()=>{cur.o=cur.o?0:1;save();draw()}),lb=(t,e)=>{const l=el("label","",t);l.append(e);return l};opt.append(lb("調號",kS),lb("把位",pS),oB,clr);
const pB=btn("播這小節",()=>play(bars()[bar]||[])),aB=btn("播全部",()=>play(cur.n.map((n,i)=>i).filter(i=>cur.n[i]!=="|"))),bL=el("span");bL.style.cssText="align-self:center;min-width:92px;text-align:center";
nav.append(btn("‹",()=>{bar=Math.max(0,bar-1);draw()},"上一小節"),bL,btn("›",()=>{bar=Math.min(bars().length-1,bar+1);draw()},"下一小節"),pB,aB);
const dB=btn("先看示範",()=>{cur={n:[],k:"C",p:-1,o:0,demo:1};[0,2,3,4,"|",0,2,3,4,"|",0,2,3,4,"|",2,0,2,1].forEach(x=>cur.n.push(x==="|"?x:[x,null]));bar=0;draw()});ft.append(dB);
// ---- 五線譜：點的高低就是音 ----
const S=9.5,TOP=12,yy=p=>TOP+(HI-p)*S;
function staff(){const X0=74,DX=30,ns=cur.n,W=Math.max(330,X0+ns.length*DX+70),H=TOP*2+(HI-LO)*S,g=sv("svg",{viewBox:`0 0 ${W} ${H}`,width:W,height:H,role:"img","aria-label":"五線譜，點高低加音"});
  g.append(sv("rect",{x:0,y:0,width:W,height:H,fill:"transparent"}));[2,4,6,8,10].forEach(p=>g.append(sv("line",{x1:6,x2:W-6,y1:yy(p),y2:yy(p),stroke:"currentColor","stroke-width":1.4})));
  [2,4,6,8,10].forEach(p=>g.append(sv("text",{x:8,y:yy(p)-3,"font-size":11,fill:"currentColor",opacity:.55},L[mod(p,7)])));
  const k=SG[cur.k]||0,SP=[10,7,11,8,5,9],FP=[6,9,5,8,4,7];for(let i=0;i<Math.abs(k);i++)g.append(sv("text",{x:22+i*8,y:yy((k>0?SP:FP)[i])+6,"font-size":18,fill:"currentColor"},k>0?"♯":"♭"));
  const led=(p,x)=>{for(let q=0;q>=p;q-=2)g.append(sv("line",{x1:x-13,x2:x+13,y1:yy(q),y2:yy(q),stroke:"currentColor","stroke-width":1.4}));for(let q=12;q<=p;q+=2)g.append(sv("line",{x1:x-13,x2:x+13,y1:yy(q),y2:yy(q),stroke:"currentColor","stroke-width":1.4}))};
  const B=bars()[bar]||[];ns.forEach((n,i)=>{const x=X0+i*DX+8;if(n==="|"){g.append(sv("line",{x1:x,x2:x,y1:yy(10),y2:yy(2),stroke:"currentColor","stroke-width":1.6}));return}led(n[0],x);g.append(sv("ellipse",{cx:x,cy:yy(n[0]),rx:8.5,ry:6.5,fill:i===on?"var(--tint)":B.includes(i)?"currentColor":"currentColor",opacity:B.includes(i)?1:.45}));if(n[1]!==null)g.append(sv("text",{x:x-22,y:yy(n[0])+6,"font-size":17,fill:"currentColor"},["♭","♮","♯"][n[1]+1]))});
  const gx=X0+ns.length*DX+8;if(ghost!==null){led(ghost,gx);g.append(sv("ellipse",{cx:gx,cy:yy(ghost),rx:10,ry:8,fill:"var(--tint)"}))}else g.append(sv("text",{x:gx-8,y:yy(6)+5,"font-size":14,fill:"var(--tint)"},"← 點高低加音"));
  const at=e=>{const r=g.getBoundingClientRect();return Math.max(LO,Math.min(HI,HI-Math.round((e.clientY-r.top)*H/r.height/S-TOP/S)))};let sx=0,down=false;
  g.onpointerdown=e=>{down=true;sx=e.clientX;ghost=at(e);show(ghost)};g.onpointermove=e=>{if(down){if(Math.abs(e.clientX-sx)>14){down=false;say.textContent="";return}ghost=at(e);show(ghost)}};g.onpointercancel=()=>{down=false;ghost=null};
  g.onpointerup=e=>{if(!down)return void(ghost=null);down=false;const p=at(e);ghost=null;if(cur.demo){cur={n:[],k:KEY(song),p:cur.p,o:0}}push([p,null])};
  const keepX=st.scrollLeft,end=ns.length!==staff.n&&!cur.demo;staff.n=ns.length;st.replaceChildren(g);st.scrollLeft=end?W:keepX}
const show=p=>{const n=[p,null];say.textContent="這個音是 "+name(n)};
// ---- 指板與 TAB ----
function neck(F){const ids=bars()[bar]||[],P=ids.map(i=>F[i]).filter(Boolean),fs=P.map(q=>q.f);let a=Math.max(0,Math.min(...fs,12)-1),z=Math.max(a+5,...fs);if(!fs.length){a=0;z=5}const N=z-a+1,CW=Math.max(42,Math.min(60,Math.floor(296/N))),W=26+N*CW,RH=30,H=6*RH+26,g=sv("svg",{viewBox:`0 0 ${W} ${H}`,width:W,height:H,role:"img","aria-label":"這小節在指板上的位置，數字是彈的順序"});
  for(let s=0;s<6;s++){const y=16+s*RH;g.append(sv("line",{x1:24,x2:W,y1:y,y2:y,stroke:"currentColor","stroke-width":1+s*.35,opacity:.5}),sv("text",{x:4,y:y+5,"font-size":13,fill:"currentColor"},"EBGDAE"[s]))}
  for(let f=a;f<=z;f++){const x=24+(f-a)*CW;g.append(sv("line",{x1:x+CW,x2:x+CW,y1:16,y2:16+5*RH,stroke:"currentColor","stroke-width":f===0?5:1.2,opacity:.6}),sv("text",{x:x+CW/2,y:H-2,"font-size":13,"text-anchor":"middle",fill:"currentColor"},f||"空弦"))}
  const G={};ids.forEach((i,o)=>{const q=F[i];if(q)(G[q.s+","+q.f]=G[q.s+","+q.f]||[]).push([o+1,i])});
  for(const k in G){const [s,f]=k.split(",").map(Number),x=24+(f-a)*CW+CW/2,y=16+s*RH,act=G[k].some(v=>v[1]===on),t=G[k].map(v=>v[0]).join("·");g.append(sv("rect",{x:x-Math.max(13,t.length*4.6+5),y:y-13,width:2*Math.max(13,t.length*4.6+5),height:26,rx:13,fill:act?"var(--g,#24883d)":"var(--tint)"}),sv("text",{x,y:y+5,"font-size":14,"font-weight":700,"text-anchor":"middle",fill:"#fff"},t))}
  nk.replaceChildren(g)}
function tab(F){const DX=30,W=Math.max(330,30+cur.n.length*DX+10),RH=17,H=6*RH+30,g=sv("svg",{viewBox:`0 0 ${W} ${H}`,width:W,height:H,role:"img","aria-label":"TAB"});for(let s=0;s<6;s++)g.append(sv("line",{x1:20,x2:W,y1:26+s*RH,y2:26+s*RH,stroke:"currentColor",opacity:.35}),sv("text",{x:4,y:31+s*RH,"font-size":12,fill:"currentColor"},"EBGDAE"[s]));
  cur.n.forEach((n,i)=>{const x=38+i*DX;if(n==="|")return g.append(sv("line",{x1:x,x2:x,y1:26,y2:26+5*RH,stroke:"currentColor","stroke-width":1.5}));g.append(sv("text",{x,y:13,"font-size":13,"text-anchor":"middle",fill:"currentColor",opacity:.75},name(n)));const q=F[i];if(!q)return g.append(sv("text",{x,y:31+2*RH,"font-size":13,"text-anchor":"middle",fill:"#ff3b30"},"✕"));g.append(sv("rect",{x:x-10,y:18+q.s*RH,width:20,height:16,fill:"var(--card,#fff)"}),sv("text",{x,y:31+q.s*RH,"font-size":15,"font-weight":700,"text-anchor":"middle",fill:i===on?"var(--g,#24883d)":"var(--tint)"},q.f))});tb.replaceChildren(g)}
function draw(){if(!cur)return;const idx=[],ns=[];cur.n.forEach((n,i)=>{if(n!=="|"){idx.push(i);ns.push(n)}});const R=fing(ns),F={};idx.forEach((i,j)=>F[i]=R[j]);const b=bars();bar=Math.max(0,Math.min(bar,b.length-1));
  staff();const h=ns.length>0;[nav,nk,tb].forEach(e=>e.hidden=!h);nav.style.display=h?"flex":"none";if(h){neck(F);tab(F)}kS.value=cur.k;pS.value=String(cur.p);oB.classList.toggle("on",!!cur.o);oB.setAttribute("aria-pressed",!!cur.o);bL.textContent="第 "+(bar+1)+"／"+b.length+" 小節";
  const l=last(),q=l>=0&&F[l];say.textContent=l<0?"":cur.demo?"示範：When the Saints Go Marching In 開頭":"最後一個音 "+name(cur.n[l])+(q?"：第 "+(q.s+1)+" 弦"+(q.f?"第 "+q.f+" 格":"空弦"):"：吉他彈不到，試試高八度");
  dB.hidden=h;hint.textContent=h?"指板上的數字是這小節的彈奏順序。":"翻開你的譜，看音在第幾條線，就在下面同樣的高度點一下。不用認音名，節奏聽原曲。"}
function beep(m,t,d){ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==="suspended")ctx.resume();const n=ctx.currentTime+t+.02,o=ctx.createOscillator(),g=ctx.createGain();o.type="triangle";o.frequency.value=440*Math.pow(2,(m-69)/12);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(.35,n+.01);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(ctx.destination);o.start(n);o.stop(n+d+.05)}
function stop(){clearTimeout(timer);on=-1;pB.textContent="播這小節";aB.textContent="播全部"}
function play(ids){if(on>=0){stop();draw();return}if(!ids.length)return;let j=0;pB.textContent=aB.textContent="停";const step=()=>{if(j>=ids.length){stop();draw();return}on=ids[j++];bar=bars().findIndex(b=>b.includes(on));beep(midi(cur.n[on]),0,.55);draw();timer=setTimeout(step,520)};step()}
const KEY=t=>{const s=(window.JAM_SONGS||{})[t],r=[...document.querySelectorAll("#jlL .jl")].find(x=>x.querySelector("b").textContent===t),m=r&&/^([A-G][♭♯]?)(m)?(?![a-z])/.exec((r.querySelectorAll("small")[1]||{}).textContent||"");if(!m)return "C";if(!m[2])return m[1] in SG?m[1]:"C";return ({A:"C",E:"G",B:"D","F♯":"A","C♯":"E",D:"F",G:"B♭",C:"E♭",F:"A♭","B♭":"D♭","E♭":"G♭"})[m[1]]||"C"};
function load(){const t=Y.textContent;seg=null;sB.hidden=true;if(on>=0)stop();song=t;box.hidden=!t;if(!t)return;const d=db[t];cur=d?{n:d.n.slice(),k:d.k,p:d.p,o:d.o}:{n:[],k:KEY(t),p:-1,o:0};bar=0;staff.n=-1;draw()}
// 分段練用：打開並跳到某幾小節；沒點過就請使用者照自己的譜點
let seg=null;const sB=btn("播這段",()=>{const b=bars();play(b.slice(seg[0],seg[1]+1).flat())});sB.hidden=true;nav.append(sB);
window.MEL={open(a,b){if(!cur)return;if(cur.demo)load();seg=[a,b];box.open=true;const n=bars().length;bar=Math.min(a,n-1);draw();sB.hidden=n<=a;sB.textContent="播第 "+(a+1)+"–"+(b+1)+" 小節";hint.textContent=n>a&&last()>=0?"這是你點的第 "+(a+1)+"–"+(b+1)+" 小節。":"翻開你的譜，把第 "+(a+1)+"–"+(b+1)+" 小節的音照高低點進來，每小節按一次「小節線」。";window.scrollBy({top:box.getBoundingClientRect().top-130,behavior:"smooth"})}};
new MutationObserver(load).observe(Y,{childList:true,characterData:true,subtree:true});load();
})();
