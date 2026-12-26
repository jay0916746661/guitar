/* 合奏 › 聽自己彈：①錄一輪，馬上重播 ②聽你有沒有彈到綠色的 3 音、7 音。
   聲音只在這個頁面裡處理，不存檔、不上傳；做完就關麥克風。音高用自相關法，一次只能聽一個音。 */
(function(){
const B=document.getElementById("sgB"),J=window.JAM_SEG;if(!B||!J||!window.SEG||document.getElementById("mcB"))return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},btn=(x,c,f)=>{const b=el("button",c,x);b.type="button";b.onclick=f;return b};
document.head.append(el("style","","#mcB{margin:12px 0}#mcB .mcr{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 0}#mcB .mcr button{flex:1 1 130px;min-height:48px;border-radius:12px;background:var(--fill);color:var(--ink);font-size:16px}#mcB .mcr button.on{background:var(--red);color:#fff;font-weight:700}#mcB .mcn{font-size:30px;font-weight:700;line-height:1.2;margin:10px 0 0;min-height:36px}#mcB .mcn.g{color:var(--check)}#mcB canvas{display:block;width:100%;height:56px;margin:10px 0 0}#mcB label{display:flex;gap:10px;align-items:center;min-height:44px;font-size:16px}#mcB input{width:22px;height:22px}#sgB .sgx button[data-hit]::before{height:12px;background:var(--check)}#sgB .sgx button[data-hit=n]::before{background:repeating-linear-gradient(90deg,var(--i2) 0 6px,transparent 6px 12px)}.hr>*{stroke:#0071e3!important;stroke-width:5!important}.hr text{stroke:none!important}"));
const box=el("div","box");box.id="mcB";box.hidden=true;B.after(box);
let ctx=null,st=null,src=null,proc=null,an=null,mode="",old=null,ear=false,msg="",buf=[],rec=null,out=null,heard="",good=false,hits={},last=null,rounds=0,streak=0,busy=false,lb=-1,wasRun=false,t0=0;try{ear=localStorage.getItem("mic-ear")==="1"}catch(e){}
async function open(){if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw {name:"NotFoundError"};st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();await ctx.resume();src=ctx.createMediaStreamSource(st);an=ctx.createAnalyser();an.fftSize=4096;src.connect(an)}
function close(){if(proc){proc.disconnect();proc.onaudioprocess=null;proc=null}if(src){src.disconnect();src=null}if(st){st.getTracks().forEach(t=>t.stop());st=null}if(old){J.band(old);old=null}document.querySelectorAll(".hr").forEach(e=>e.classList.remove("hr"));mode=""}
const why=e=>e&&e.name==="NotFoundError"?"找不到麥克風。":"這裡開不了麥克風。Claude 手機 App 裡不能用，請用瀏覽器（Chrome）開總面板，再按「允許」。";
// 音高：降到約 24 kHz 再做自相關，回傳 MIDI（可帶小數）或 null
function pitch(x,sr){const D=Math.max(1,Math.round(sr/24000)),n=Math.floor(x.length/D),y=new Float32Array(n),r=sr/D;let e=0;for(let i=0;i<n;i++){let s=0;for(let k=0;k<D;k++)s+=x[i*D+k];y[i]=s/D;e+=y[i]*y[i]}if(Math.sqrt(e/n)<.006)return null;
  const lo=Math.floor(r/1100),hi=Math.min(Math.ceil(r/72),n>>1),N=n-hi,v=new Float32Array(hi+2);for(let l=lo-1;l<=hi;l++){let a=0,m=0;for(let i=0;i<N;i++){a+=y[i]*y[i+l];m+=y[i]*y[i]+y[i+l]*y[i+l]}v[l]=m?2*a/m:0}
  let mx=0;const pk=[];for(let l=lo;l<hi;l++)if(v[l]>0&&v[l]>v[l-1]&&v[l]>=v[l+1]){pk.push(l);mx=Math.max(mx,v[l])}if(mx<.85)return null;const l=pk.find(q=>v[q]>mx*.92),a=v[l-1],b=v[l],c=v[l+1],k=a-2*b+c;return 69+12*Math.log2(r/(l+(k?(a-c)/(2*k):0))/440)}
async function record(){if(mode==="rec"){fin();return}if(busy)return;busy=true;if(mode)close();stopOut();msg="";try{await open()}catch(e){busy=false;msg=why(e);close();draw();return}busy=false;mode="rec";lb=-1;buf=[];rec=null;wasRun=false;t0=0;
  proc=ctx.createScriptProcessor(4096,1,1);proc.onaudioprocess=e=>{const s=window.SEG.state();if(mode==="rec"&&s&&s.run&&!J.cnt())buf.push(new Float32Array(e.inputBuffer.getChannelData(0)))};src.connect(proc);proc.connect(ctx.destination);draw();const s=window.SEG.state();if(!s||!s.run)window.SEG.play()}
function fin(){const b=buf;buf=[];close();window.SEG.stop();if(!b.length){msg="沒有錄到，再試一次。";draw();return}const n=b.reduce((a,x)=>a+x.length,0),a=ctx.createBuffer(1,n,ctx.sampleRate),d=a.getChannelData(0);let p=0,mx=0;b.forEach(x=>{d.set(x,p);p+=x.length});for(let i=0;i<n;i+=8)mx=Math.max(mx,Math.abs(d[i]));if(mx>.001)for(let i=0;i<n;i++)d[i]*=.9/mx;rec=a;msg=mx<.004?"幾乎沒有聲音，麥克風離琴近一點。":"聽的時候只挑一個地方修：慢了、斷了，還是音不對。";draw();again()}
function stopOut(){if(out){out.onended=null;try{out.stop()}catch(e){}out=null}}
function again(){if(!rec)return;if(out){stopOut();draw();return}out=ctx.createBufferSource();out.buffer=rec;out.connect(ctx.destination);out.onended=()=>{out=null;draw()};out.start();draw()}
async function judge(){if(mode==="ear"){const n=rounds;close();window.SEG.stop();msg=n?"聽了 "+n+" 輪。":"";draw();return}if(busy)return;busy=true;if(mode)close();stopOut();msg="";try{await open()}catch(e){busy=false;msg=why(e);close();draw();return}busy=false;mode="ear";rounds=0;streak=0;hits={};last=null;heard="";lb=-1;wasRun=false;if(!ear)old=J.band({piano:false,bass:false});draw();const s=window.SEG.state();if(!s||!s.run)window.SEG.play()}
const slots=s=>{const o=[];for(let i=s.a;i<=s.b;i++)for(let j=0;j<J.ch(i,0).k;j++)o.push(i+"."+j);return o};
function paint(s,now){B.querySelectorAll(".sgx button").forEach((e,n)=>{const i=s.a+n,a=[];for(let j=0;j<J.ch(i,0).k;j++){const k=i+"."+j;a.push(k===now&&!hits[k]?undefined:hits[k])}if(a.every(v=>v===1))e.dataset.hit="y";else if(a.some(v=>v===0))e.dataset.hit="n";else delete e.dataset.hit})}
function round(s){const k=slots(s),g=k.filter(x=>hits[x]===1).length;rounds++;streak=g===k.length?streak+1:0;msg="上一輪 "+k.length+" 個和弦，"+g+" 個有彈到綠色的音。"+(streak>=2?"連續兩輪全中，這段可以過了。":g===k.length?"全中，再一輪一樣就過。":"");hits={};draw()}
let run=null,cnt=0,cand=0;
setInterval(()=>{if(!mode)return;const s=window.SEG.state();if(!s||(!s.run&&wasRun&&!J.on())){if(mode==="rec")fin();else{close();draw()}return}
  if(!s.run)return;wasRun=true;if(J.cnt())return;const w=J.now(),bt=w.i+w.p;
  if(bt<lb-.5){if(mode==="rec"){lb=-1;fin();return}round(s)}lb=bt;if(mode==="rec"){if(!t0)t0=Date.now();if(Date.now()-t0>9e4)fin();else wave();return}
  const id=w.i+"."+w.j;if(!(id in hits)){hits[id]=0;cnt=0}
  const x=new Float32Array(an.fftSize);an.getFloatTimeDomainData(x);const p=pitch(x,ctx.sampleRate),c=J.ch(w.i,w.j),N=box.querySelector(".mcn");document.querySelectorAll(".hr").forEach(e=>e.classList.remove("hr"));
  if(p===null){cand=0;paint(s,id);return}const m=Math.round(p);if(m!==cand){cand=m;cnt=0;return}cnt++;if(cnt<1)return;const z=(m-c.r+144)%12,G=c.g.includes(z),I=c.t.includes(z);document.querySelectorAll('#sgB .sgan [data-p="'+m+'"]').forEach(e=>e.classList.add("hr"));
  // 換和弦後 0.15 秒內還在響的，多半是上一個和弦的音，不算
  if(G&&w.q*60/(window.JAM?window.JAM.state().bpm:100)>.15&&hits[id]!==1){hits[id]=1;window.SEG.reveal(w.i,w.j)}
  if(N){N.textContent=c.s(z)+(G?"　中了":z===0?"　根音":I?"　和弦音":"　不在和弦裡");N.className="mcn"+(G?" g":"")}paint(s,id)},45);
function wave(){const c=box.querySelector("canvas");if(!c||!an)return;const x=new Float32Array(1024);an.getFloatTimeDomainData(x);const g=c.getContext("2d"),W=c.width=c.clientWidth*2,H=c.height=112;g.fillStyle=getComputedStyle(c).color;for(let i=0;i<64;i++){let m=0;for(let k=0;k<16;k++)m=Math.max(m,Math.abs(x[i*16+k]));const h=Math.max(4,Math.min(H,m*H*4));g.fillRect(i*W/64,(H-h)/2,W/64-4,h)}}
function draw(){const r=el("div","mcr"),a=btn(mode==="rec"?"● 錄音中，停":"錄一輪，馬上聽",mode==="rec"?"on":"",record),b=btn(mode==="ear"?"● 正在聽，停":"聽我彈得對不對",mode==="ear"?"on":"",judge);r.append(a,b);const o=[el("b","","聽自己彈"),r];
  if(mode==="ear")o.push(el("p","mcn","一次彈一個音"));if(mode==="rec")o.push(el("canvas"));
  if(rec&&!mode){const q=el("div","mcr");q.append(btn(out?"■ 停":"▶ 再聽一次","",again));o.push(q)}
  if(msg){const p=el("p","",msg);p.setAttribute("role","status");o.push(p)}
  if(!mode){const l=el("label"),i=el("input");i.type="checkbox";i.checked=ear;i.onchange=()=>{ear=i.checked;try{localStorage.setItem("mic-ear",ear?"1":"0")}catch(e){}};l.append(i,el("span","","我戴耳機（判斷時留著整組伴奏）"));o.push(l,el("p","","沒戴耳機時，判斷對錯只留鼓，才不會聽到伴奏的音。第一次會問麥克風權限，同意後頁面會重新載入，再按一次。聲音不會存檔也不會上傳。"))}
  box.replaceChildren(...o)}
const vis=()=>{box.hidden=B.hidden;if(B.hidden&&mode){close();draw()}};new MutationObserver(vis).observe(B,{attributes:true,attributeFilter:["hidden"]});vis();draw();
// 換歌就把上一首的錄音丟掉
new MutationObserver(()=>{if(mode)close();stopOut();rec=null;msg="";draw()}).observe(document.getElementById("jmYt"),{childList:true,characterData:true,subtree:true});
addEventListener("pagehide",close);window.MIC={pitch};
})();
