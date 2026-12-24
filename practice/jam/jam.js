/* 練習 › 合奏：三重奏伴奏、和弦、指板、Claude 編曲。引擎在 trio-lib.js（window.Trio）。 */
(function(){
const T=window.Trio,$=i=>document.getElementById(i),KEY="jam-v1";
const N=["C","D♭","D","E♭","E","F","F♯","G","A♭","A","B♭","B"],SH={C:0,"C#":1,Db:1,D:2,"D#":3,Eb:3,E:4,F:5,"F#":6,Gb:6,G:7,"G#":8,Ab:8,A:9,"A#":10,Bb:10,B:11};
// 和弦種類：顯示名稱、組成音（半音）
const Q={maj9:["maj9",[0,4,7,11,2]],maj7:["maj7",[0,4,7,11]],"6":["6",[0,4,7,9]],"69":["6/9",[0,4,7,9,2]],"7":["7",[0,4,7,10]],"9":["9",[0,4,7,10,2]],"13":["13",[0,4,7,10,9]],"7b9":["7♭9",[0,4,7,10]],"7alt":["7♭9♭13",[0,4,10,1,8]],m7:["m7",[0,3,7,10]],m9:["m9",[0,3,7,10,2]],m6:["m6",[0,3,7,9]],maj:["",[0,4,7]],m:["m",[0,3,7]],"9sus":["9sus4",[0,5,7,10,2]],"7#11":["7♯11",[0,4,7,10,6]],"maj7#11":["maj7♯11",[0,4,7,11,6]],"7#9":["7♯9",[0,4,7,10,3]],"7#5":["7♯5",[0,4,8,10]],m7b5:["m7♭5",[0,3,6,10]],dim7:["dim7",[0,3,6,9]]};
const IV=["1","♭9","9","♭3","3","11","♭5","5","♭13","13","♭7","7"];
const C=s=>{const m=/^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(s);const q=m&&(m[2]||"maj");return m&&Q[q]&&m[1] in SH?{r:SH[m[1]],q,b:m[3]?SH[m[3]]:SH[m[1]],s:!!m[3]}:null};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

// 小節 → 音符。chord 可一小節一個或兩個（前兩拍、後兩拍）
function build(id,name,key,bpm,feel,bars){
  const notes=[],add=(channel,pitch,startBeat,durationBeats,velocity)=>notes.push({id:id+"-"+notes.length,channel,pitch,startBeat,durationBeats,velocity});
  bars.forEach((b,i)=>{
    const s=i*4,last=i===bars.length-1,two=b.voicing2&&b.voicing2.length;
    b.bass.forEach(([t,p,d,v])=>add(1,p,s+t,d,v));
    const comp=feel==="ballad"?[0,2.5]:feel==="bossa"?[0,1.5,2.5]:i%2?[.67,2.67]:[0,1.67];
    comp.forEach(t=>(t>=2&&two?b.voicing2:b.voicing).forEach((p,k)=>{if(!b.melody.some(m=>m[1]===p&&m[0]<t+.6&&m[0]+m[2]>t))add(0,p,s+t+k*.008,feel==="ballad"?1.2:.45,52+k*2)}));
    b.melody.forEach(([t,p,d,v])=>add(0,p,s+t,d,v));
    const dr=feel==="ballad"?[[0,51,38],[1,44,45],[2,51,42],[3,44,42],[3,38,34]]:feel==="bossa"?[[0,36,58],[0,42,44],[.5,42,36],[1,42,45],[1.5,38,46],[2,36,54],[2,42,44],[2.5,42,38],[3,38,45],[3.5,42,40]]:[[0,51,57],[1,51,65],[1.67,51,40],[2,51,54],[3,51,66],[3.67,51,43],[1,44,64],[3,44,64],...(i%2?[[2.67,38,44]]:[[0,36,43]]),...(last?[[3.33,38,52]]:[])];
    dr.forEach(([t,p,v])=>add(9,p,s+t,.12,v));
  });
  return {id,name,key,bpm,timeSignature:[4,4],beats:bars.length*4,notes:notes.sort((a,b)=>a.startBeat-b.startBeat),chords:bars.map(b=>b.chord2?[b.chord,b.chord2]:[b.chord])};
}

// 每首都補上小節起點、每個和弦的拍數（拍號可以中途換）
function lay(t){if(t.len)return t;t.len=t.chords.map(()=>4);t.seg=t.chords.map(a=>a.map(()=>4/a.length));t.at=t.chords.map((_,i)=>i*4);return t}

// 和弦譜 → 伴奏：自動排鋼琴和弦、低音線、鼓；guide＝導音線（每個和弦的 3 音或 7 音，挑最近的走）
function chart(name,src,key,guide){
  const chords=[],len=[],seg=[],at=[],sec={};let n=4,pos=0;
  (src.c.match(/\[[^\]]*\]|[^\s\[]+/g)||[]).forEach(k=>{
    if(k[0]==="["){sec[chords.length]=k.slice(1,-1);return}if(k[0]==="@"){n=+k.slice(1);return}
    if(k==="%"){const i=chords.length-1;chords.push([chords[i][chords[i].length-1]]);seg.push([n])}
    else{const a=k.split("_").map(x=>x.split(":"));chords.push(a.map(x=>x[0]));seg.push(a.map(x=>x[1]?+x[1]:n/a.length))}
    len.push(n);at.push(pos);pos+=n});
  const notes=[],id="s-"+name,feel=src.feel,add=(channel,pitch,startBeat,durationBeats,velocity)=>notes.push({id:id+"-"+notes.length,channel,pitch,startBeat,durationBeats,velocity});
  const flat=[];chords.forEach((a,i)=>{let s=at[i];a.forEach((c,j)=>{flat.push({x:C(c),s,d:seg[i][j]});s+=seg[i][j]})});
  const near=(pc,to,lo,hi)=>{let best=null;for(let p=lo;p<=hi;p++)if((p-pc+144)%12===0&&(best===null||Math.abs(p-to)<Math.abs(best-to)))best=p;return best};
  let mid=64,low=36,lead=71;
  flat.forEach((f,k)=>{const {x,s,d}=f,t=Q[x.q][1],nx=flat[(k+1)%flat.length].x;
    // 鋼琴：3 音、7 音加一兩個色彩音，靠近上一個和弦的位置
    const want=(t.length>3?[t[1],t[3],t[4]!==undefined?t[4]:t[2],t[2]]:t).filter((v,i,a)=>a.indexOf(v)===i).slice(0,4);
    const v=want.map(z=>near((x.r+z)%12,mid,57,74)).filter((p,i,a)=>a.indexOf(p)===i).sort((a,b)=>a-b);mid=clamp(v.reduce((a,b)=>a+b,0)/v.length,62,68);
    const hits=(feel==="ballad"?[0,2.5]:feel==="bossa"||feel==="latin"?[0,1.5,2.5]:feel==="funk"?[0,1.75,2.5]:k%2?[.67,2.67]:[0,1.67]).filter(q=>q<d-.1);if(!hits.length)hits.push(0);
    hits.forEach((q,h)=>v.forEach((p,i)=>add(0,p,s+q+i*.008,feel==="ballad"?Math.min(1.8,d-q):feel==="funk"?.28:.45,(guide?42:52)+i*2-h*3)));
    // 低音
    const root=near(x.b,low,31,47),nr=near(nx.b,root,31,47),five=near((x.b+(x.s?0:t.includes(6)&&!t.includes(7)?6:7))%12,root+5,31,50),third=near((x.r+t[1])%12,root+4,31,50),lead2=nr===root?five:nr+(nr>root?-1:1);low=clamp(root,34,43);
    const B=(q,p,l,vel)=>{if(q<d-.05)add(1,p,s+q+.01,Math.min(l,d-q),vel)};
    if(feel==="swing"){for(let q=0;q<d;q++)B(q,q===0?root:q===d-1?lead2:q===1?third:five,.82,[80,68,74,66][q%4])}
    else if(feel==="ballad"){B(0,root,1.8,76);B(2,five,1.4,64);B(3.5,lead2,.4,56)}
    else if(feel==="funk"){B(0,root,.6,84);B(.75,root,.2,58);B(1.5,five,.4,70);B(2.5,root,.4,76);B(3.5,lead2,.35,64)}
    else{B(0,root,1.3,80);B(1.5,five,.4,66);B(2,five,1.3,74);B(3.5,lead2,.4,60)}
    if(guide){const o=[t[1],t[3]===undefined?t[2]:t[3]].map(z=>near((x.r+z)%12,lead,65,79));lead=Math.abs(o[0]-lead)<=Math.abs(o[1]-lead)?o[0]:o[1];add(0,lead,s,d*.92,84)}});
  len.forEach((l,i)=>{const s=at[i],end=i===len.length-1||sec[i+1];
    const dr=feel==="ballad"?[[0,51,38],[1,44,45],[2,51,42],[3,44,42],[3,38,34]]:feel==="bossa"||feel==="latin"?[[0,36,58],[0,42,44],[.5,42,36],[1,42,45],[1.5,38,46],[1.5,36,44],[2,36,54],[2,42,44],[2.5,42,38],[3,38,45],[3.5,42,40]]:feel==="funk"?[[0,36,72],[1,38,70],[1.5,36,56],[2.5,36,66],[3,38,72],...[0,.5,1,1.5,2,2.5,3,3.5].map(q=>[q,42,q%1?38:52])]:[[0,51,57],[1,51,65],[1.67,51,40],[2,51,54],[3,51,66],[3.67,51,43],[1,44,64],[3,44,64],...(i%2?[]:[[0,36,43]])];
    if(end&&l>=3)dr.push([l-.67,38,54],[l-.33,feel==="ballad"?38:45,56]);
    dr.filter(e=>e[0]<l).forEach(([q,p,v])=>add(9,p,s+q,.12,v))});
  return {id,name,key,bpm:src.bpm,timeSignature:[4,4],beats:pos,notes:notes.sort((a,b)=>a.startBeat-b.startBeat),chords,len,seg,at,sec,song:name};
}
const walk=a=>a.map((p,i)=>[i+.01,p,.8,[80,68,74,65][i]]);
const V={G13:[59,64,65,69],C13:[58,62,64,69],E7b9:[62,65,68,71],Am9:[60,64,67,71],D13:[60,64,66,71]};
const blues=[["G13",[43,47,50,52]],["C13",[48,52,50,49]],["G13",[43,45,47,50]],["G13",[53,50,47,49]],["C13",[48,43,45,47]],["C13",[48,52,49,44]],["G13",[43,47,50,47]],["E7b9",[40,44,47,46]],["Am9",[45,48,52,51]],["D13",[50,48,45,44]],["G13",[43,47,40,44]],["D13",[38,42,45,44]]]
  .map(([c,w])=>({chord:c==="E7b9"?"E7b9":c,voicing:V[c],bass:walk(w),melody:[]}));
const CH={"after-hours":[["F13"],["Bb9"],["Cm9"],["F13"],["Dm9"],["Gm9","C13"],["C9"],["F69"]],"window-light":[["Gmaj9"],["Em9"],["Am9"],["D9"],["Bm9"],["Em9"],["Am9","D7"],["Gmaj9"]],"side-street":[["Dm9"],["G13"],["Gm9"],["A7alt"],["Dm9"],["Bbmaj9"],["Em7b5","A7alt"],["Dm9"]]};
const BASE=[build("blues-g","12 小節藍調","G",120,"swing",blues),...T.jukeboxTracks.map(t=>({...t,chords:CH[t.id],key:t.key.replace(" major","").replace(" minor","m")}))];

let mine=[];try{mine=(JSON.parse(localStorage.getItem(KEY)||"{}").mine||[]).map(m=>build(m.id,m.name,m.key,m.bpm,m.feel,m.bars))}catch(e){mine=[]}
let raw=[];try{raw=JSON.parse(localStorage.getItem(KEY)||"{}").mine||[]}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({mine:raw}))}catch(e){}};

let song=null,guide=false,cur=BASE[0],bpm=cur.bpm,tr=0,on={piano:true,bass:true,drums:true},sel="piano",eng,pit,play,scene,st="idle",at=0,ver=0,shown="",loop=true,visible=false;
BASE.forEach(lay);mine.forEach(lay);
const all=()=>BASE.concat(cur.song?[cur]:[],mine);
const nice=s=>s.replace(/b(?!\d)/g,"♭").replace(/#(?!\d)/g,"♯");
const label=(c,h)=>{const x=C(c);if(x&&!h){const m=/^([A-G][#b]?)([^/]*)(\/.*)?$/.exec(c);return nice(m[1])+Q[x.q][0]+nice(m[3]||"")}return x?N[(x.r+h+12)%12]+Q[x.q][0]+(x.s?"/"+N[(x.b+h+12)%12]:""):c};
const barAt=b=>{let i=0;while(i<cur.at.length-1&&cur.at[i+1]<=b+1e-6)i++;return i};
const chordAt=b=>{const i=barAt(b),a=cur.chords[i];let j=0,q=cur.at[i];while(j<a.length-1&&b+1e-6>=q+cur.seg[i][j]){q+=cur.seg[i][j];j++}return [i,j,a]};
function nextOf(i,j){const a=cur.chords[i];return j<a.length-1?a[j+1]:cur.chords[(i+1)%cur.chords.length][0]}
const keyName=()=>{const m=/^([A-G][#b♭♯]?)(.*)$/.exec(cur.key),k=m&&m[1].replace("♭","b").replace("♯","#");return m&&k in SH?N[(SH[k]+tr+12)%12]+(/^\s*m(?!aj)/.test(m[2])?"m":""):cur.key};

function chips(){$("jmS").replaceChildren(...all().map(t=>{const b=document.createElement("button");b.type="button";b.textContent=t.name;b.className=t===cur?"on":"";b.onclick=()=>pick(t);return b}));$("jmD").hidden=!mine.includes(cur)}
function grid(){$("jmB").replaceChildren(...cur.chords.flatMap((a,i)=>{const b=document.createElement("button");b.type="button";b.textContent=a.map(c=>label(c,tr)).join(" ");b.setAttribute("aria-label","從第 "+(i+1)+" 小節開始，"+b.textContent);b.onclick=()=>{at=cur.at[i];st==="idle"?draw(true):start()};if(cur.sec&&cur.sec[i]){const h=document.createElement("p");h.className="jsec";h.textContent=cur.sec[i];return [h,b]}return [b]}))}
function neck(c){const x=C(c),o=[64,59,55,50,45,40];let h="";for(let f=0;f<=12;f++)h+=`<line x1="${34+f*48}" x2="${34+f*48}" y1="18" y2="158" stroke="var(--i3)" stroke-width="${f?1.5:5}"/>`+(f?`<text x="${10+f*48}" y="184" text-anchor="middle" font-size="13" fill="var(--i2)">${f}</text>`:"");
  o.forEach((p,s)=>{const y=18+s*28;h+=`<line x1="34" x2="610" y1="${y}" y2="${y}" stroke="var(--i2)" stroke-width="${1+s*.3}"/>`});
  if(x){const r=(x.r+tr+12)%12,t=Q[x.q][1];o.forEach((p,s)=>{for(let f=0;f<=12;f++){const d=(p+f-r+144)%12;if(!t.includes(d))continue;const cx=f?10+f*48:16,y=18+s*28,g=d===3||d===4||d===10||d===11;h+=`<circle cx="${cx}" cy="${y}" r="12.5" fill="${d?g?"var(--check)":"var(--i2)":"var(--red)"}"/><text x="${cx}" y="${y+4.5}" text-anchor="middle" font-size="12" fill="var(--card)">${IV[d]}</text>`}})}
  $("jmF").innerHTML=h}
function keys(c){const box=$("jmK");let list;
  if(sel==="drums")list=T.pads.map(p=>[{kick:"大鼓",snare:"小鼓",tom:"中鼓",closedHat:"閉鈸",openHat:"開鈸",pedal:"踩鈸",ride:"節奏鈸"}[p.id],()=>hit(p.id)]);
  else{const x=C(c),r=(x.r+tr+12)%12,t=Q[x.q][1];list=[];for(let p=sel==="piano"?60:33;list.length<8;p++)if(t.includes((p-r+144)%12)){const q=p;list.push([N[p%12]+(Math.floor(p/12)-1),()=>note(q)])}}
  box.replaceChildren(...list.map(([n,f])=>{const b=document.createElement("button");b.type="button";b.textContent=n;b.onpointerdown=e=>{e.preventDefault();f()};b.onclick=e=>{if(!e.detail)f()};return b}));
  $("jmT").textContent={piano:"鋼琴：按這個和弦裡的音",bass:"低音提琴：按這個和弦裡的音",drums:"鼓：點一下就打"}[sel]}
function draw(force){const b=play?play.getBeat():at,[i,j,a]=chordAt(b),c=a[j],k=[cur.id,i,j,tr].join();if(!force&&k===shown)return;shown=k;
  $("jmC").textContent=label(c,tr);$("jmN").textContent="下一個 "+label(nextOf(i,j),tr);$("jmI").textContent=(i+1)+"／"+cur.chords.length+" 小節・"+keyName();
  [...$("jmB").querySelectorAll("button")].forEach((e,n)=>e.classList.toggle("on",n===i));neck(c);keys(c)}
function ui(){$("jmG").textContent=st==="idle"?"開始伴奏":st==="load"?"載入樂器…":"停止";$("jmG").classList.toggle("on",st==="play");$("jmL").classList.toggle("on",loop);$("jmL").setAttribute("aria-pressed",loop);
  $("jmV").value=bpm;$("jmVo").textContent=bpm;$("jmR").value=tr;$("jmRo").textContent=keyName();
  document.querySelectorAll("#jmP button").forEach(b=>{b.classList.toggle("on",on[b.dataset.k]);b.setAttribute("aria-pressed",on[b.dataset.k])})}
const say=t=>{$("jmM").textContent=t||"";$("jmM").hidden=!t};

function audio(){eng=eng||new T.DrumAudio();pit=pit||new T.PitchedAudio(eng.context);return eng.ready()}
function stop(){ver++;if(play)play.stop();play=null;st="idle";ui()}
async function start(){const from=at;stop();at=from;const v=ver;st="load";ui();say("");
  try{await audio();await Promise.all([pit.prepare("piano"),pit.prepare("bass"),eng.prepare()]);if(v!==ver)return;
    // 移調後超出取樣範圍的低音往上搬八度
    const notes=cur.notes.map(n=>n.channel===9?n:{...n,pitch:n.channel===1&&n.pitch+tr<28?n.pitch+tr+12:n.pitch+tr});
    play=T.startTrioPlayback(eng,pit,on,{hit:(...a)=>scene&&scene.hit(...a),note:(...a)=>scene&&scene.note(...a)},()=>{play=null;st="idle";at=0;ui();draw(true)},{track:{...cur,notes,bpm},loop,startBeat:from});
    st="play";ui()}
  catch(e){if(v===ver){st="idle";ui();say("聲音沒有載入，再按一次開始。")}}}
function restart(){if(st==="idle")return draw(true);if(play)at=play.getBeat();start()}
function pick(t){const go=st!=="idle";stop();cur=t;if(!t.song)song=null;sheet();bpm=t.bpm;tr=0;at=0;chips();grid();ui();draw(true);if(go)start()}
async function hit(d){try{await audio();await eng.prepare(d==="openHat"?["openHat","closedHat"]:[d]);const t=eng.trigger(d,.82);if(scene)scene.hit(d,t,.82)}catch(e){say("聲音沒有載入，再點一次。")}}
let nid=0;async function note(p){const id="tap"+nid++,part=sel;try{await audio();await pit.play(id,part,p,.82);if(scene){scene.note(part,id,p,.82,true);scene.showLiveNote(part,N[p%12])}setTimeout(()=>{pit.release(id);if(scene)scene.note(part,id,p,0,false)},700)}catch(e){say("聲音沒有載入，再點一次。")}}
function choose(p){sel=p;document.querySelectorAll("#jmW button").forEach(b=>b.classList.toggle("on",b.dataset.k===p));draw(true)}

function stage(){const h=$("jmH");h.addEventListener("wheel",e=>e.stopPropagation(),{capture:true,passive:true});
  try{scene=T.createTrioScene(h,()=>eng?eng.time:0);scene.ready.then(()=>{$("jmX").textContent="點樂器拉近看，再點一次回全景";setTimeout(()=>$("jmX").textContent="",5000)},()=>{$("jmX").textContent="立體樂器沒載入，伴奏照樣能用"});
    let d;h.addEventListener("pointerdown",e=>{d=[e.clientX,e.clientY]});h.addEventListener("pointerup",e=>{if(d&&Math.hypot(e.clientX-d[0],e.clientY-d[1])<6){const p=scene.pickInstrument(e.clientX,e.clientY);if(p){choose(p);scene.focus(p)}}d=null});
    new IntersectionObserver(x=>{const y=x[x.length-1].isIntersecting;if(y!==visible||!y){visible=y;scene.run(y)}}).observe(h)}
  catch(e){$("jmX").textContent="這台開不了立體畫面，伴奏照樣能用"}}

// ---- Claude 編曲 ----
const ASK=(t,n)=>`Compose a jazz trio backing with a lead melody. Request (from a guitarist, may be Chinese): ${JSON.stringify(t)}
Return only JSON: {"name": short Traditional Chinese title (max 8 characters, original, never an existing song title), "key": like "G" or "Dm", "bpm": 60-180, "feel": "swing"|"ballad"|"bossa", "bars": [${n} bars]}.
Each bar: {"chord": string, "chord2": string or omitted (starts on beat 3), "voicing": 3-4 MIDI pitches 57-84 rootless, "voicing2": same, only with chord2, "bass": [[beat,pitch,duration,velocity]] pitches 28-55 monophonic, "melody": [[beat,pitch,duration,velocity]] pitches 67-84, sparse, may be []}.
Chord format: root (C, C#, Db, D, Eb, E, F, F#, Gb, G, Ab, A, Bb, B) + one of: ${Object.keys(Q).join(", ")}. Example "Bbmaj7", "Am7b5".
Beats are 0 to under 4 in each bar, quarter note = 1. Swing: walking bass on every beat, offbeats at .67. Bossa: root on 0 and 1.5, fifth on 2. Ballad: two notes a bar. Voicings and bass must match the chord names. The last bar must lead back to the first, since it loops. If the request wants only a backing, leave every melody empty. Do not copy the melody of any existing song.`;
function check(d){const num=(v,a,b)=>typeof v==="number"&&isFinite(v)&&v>=a&&v<=b,ev=(a,lo,hi)=>(Array.isArray(a)?a:[]).filter(e=>Array.isArray(e)&&num(e[0],0,3.99)&&num(e[1],lo,hi)).map(e=>[e[0],Math.round(e[1]),clamp(+e[2]||.5,.1,4-e[0]),Math.round(clamp(+e[3]||66,20,110))]);
  const vo=a=>(Array.isArray(a)?a:[]).filter(p=>num(p,55,86)).map(Math.round).slice(0,5);
  if(!d||!Array.isArray(d.bars)||d.bars.length<4||d.bars.length>16)throw Error("bars");
  const bars=d.bars.map(b=>{if(!b||!C(String(b.chord)))throw Error("chord");const two=b.chord2&&C(String(b.chord2)),o={chord:String(b.chord),voicing:vo(b.voicing),bass:ev(b.bass,28,55),melody:ev(b.melody,57,86)};if(two){o.chord2=String(b.chord2);o.voicing2=vo(b.voicing2)}if(!o.voicing.length||!o.bass.length)throw Error("empty");return o});
  return {id:"m"+Date.now(),name:String(d.name||"新曲").slice(0,12),key:String(d.key||"C").slice(0,4),bpm:Math.round(clamp(+d.bpm||110,60,180)),feel:["swing","ballad","bossa"].includes(d.feel)?d.feel:"swing",bars}}
let busy=false;
async function compose(){const t=$("jmQ").value.trim();if(busy)return;if(!t){$("jmQ").focus();return}busy=true;$("jmA").disabled=true;$("jmA").textContent="編曲中…";$("jmE").textContent="大約要等半分鐘到一分鐘，伴奏可以繼續放。";
  try{const s=window.claude&&await window.claude.use("sample");if(!s)throw {code:"none"};
    const n=/12|十二|藍調|blues/i.test(t)?12:8,m=check(await s.json(ASK(t,n),{cache:false}));raw.push(m);raw=raw.slice(-20);const b=build(m.id,m.name,m.key,m.bpm,m.feel,m.bars);mine.push(lay(b));mine=mine.slice(-20);save();$("jmQ").value="";pick(b);$("jmE").textContent="編好了：「"+m.name+"」，存在這台裝置。"}
  catch(e){$("jmE").textContent=e&&e.code==="rate_limited"?"用量到上限了，晚點再試。":e&&(e.code==="none"||e.code==="not_granted")?"這裡叫不到 Claude。請在 claude.ai 開面板，並同意使用。":"這次編得不完整，再按一次。"}
  busy=false;$("jmA").disabled=false;$("jmA").textContent="編曲"}

$("jmG").onclick=()=>{if(st==="idle")start();else{if(play)at=cur.at[barAt(play.getBeat())];stop();draw(true)}};
$("jmL").onclick=()=>{loop=!loop;ui();restart()};
$("jmV").oninput=e=>{bpm=+e.target.value;$("jmVo").textContent=bpm};$("jmV").onchange=restart;
$("jmR").oninput=e=>{tr=+e.target.value;$("jmRo").textContent=keyName()};$("jmR").onchange=()=>{grid();restart()};
$("jmP").onclick=e=>{const k=e.target.dataset.k;if(!k)return;on={...on,[k]:!on[k]};if(scene)scene.setEnabled(k,on[k]);if(play)play.setEnabled(k,on[k]);ui()};
$("jmW").onclick=e=>{if(e.target.dataset.k)choose(e.target.dataset.k)};
$("jmA").onclick=compose;$("jmQ").onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing)compose()};
$("jmD").onclick=()=>{const i=mine.indexOf(cur);if(i<0)return;raw=raw.filter(m=>m.id!==cur.id);mine.splice(i,1);save();pick(BASE[0])};
setInterval(()=>{if(play)draw()},50);
// 離開合奏就停：分頁或分段切走時舞台不再佔用效能
new MutationObserver(()=>{if(!$("p-jam").offsetParent&&st!=="idle"){if(play)at=cur.at[barAt(play.getBeat())];stop()}}).observe($("t-prac"),{attributes:true,subtree:true,attributeFilter:["hidden"]});
if(!AudioParam.prototype.cancelAndHoldAtTime)AudioParam.prototype.cancelAndHoldAtTime=function(t){this.cancelScheduledValues(t);return this.setValueAtTime(this.value,t)};
// ---- 即興練習清單：曲名、作者或代表版本、調、形式。「?」＝調還沒查到可靠來源 ----
const LIST=[["先練：和弦少、好上手",[
["So What","Miles Davis","D Dorian → E♭ Dorian","AABA 32 小節"],["Cold Duck Time","Eddie Harris","F","放克律動"],["The Chicken","Pee Wee Ellis，Jaco Pastorius 版最有名","B♭","16 分放克"],["Watermelon Man","Herbie Hancock","F","16 小節藍調"],["Mercy, Mercy, Mercy","Joe Zawinul","B♭","靈魂爵士"],["Straight, No Chaser","Thelonious Monk","原曲 B♭，也常用 F","12 小節藍調"],["Billie's Bounce","Charlie Parker","F","12 小節藍調"],["Footprints","Wayne Shorter","Cm","小調藍調，三拍子"],["Little Wing","Jimi Hendrix","Em","慢板"],["Strasbourg / St. Denis","Roy Hargrove","B♭m 起","兩小節循環"]]],
["再來：會一直換和弦",[
["Au Privave","Charlie Parker","F","12 小節藍調"],["The Days of Wine and Roses","Henry Mancini","F","32 小節"],["There Is No Greater Love","Isham Jones","B♭","AABA 32 小節"],["How Insensitive","Antônio Carlos Jobim","Dm","Bossa"],["Wave","Antônio Carlos Jobim","D","Bossa"],["All the Things You Are","Jerome Kern","A♭","36 小節，中間換好幾個調"],["Cause We've Ended as Lovers","Stevie Wonder，Jeff Beck 版最有名","Cm","慢板"],["Make Me a Memory (Sad Samba)","Grover Washington Jr.","Gm","Samba"],["Night Rhythms","Lee Ritenour","?","融合爵士"],["Travels","Pat Metheny、Lyle Mays","G","慢板"],["James","Pat Metheny、Lyle Mays","D","輕快八分音符"]]],
["之後：快，或和弦密",[
["Stella by Starlight","Victor Young","B♭","32 小節"],["Joy Spring","Clifford Brown","F","每段升半音"],["500 Miles High","Chick Corea","Em","拉丁"],["Bright Size Life","Pat Metheny","D","大跳音程"],["Room 335","Larry Carlton","A","融合爵士"],["Tune 88","Jeff Lorber","?","融合爵士"],["Spain","Chick Corea","Bm","快速拉丁"]]]];
const LK="impro-v1",LS=["想練","練習中","會了"];let ls={};try{ls=JSON.parse(localStorage.getItem(LK)||"{}")||{}}catch(e){}
const SONGS=window.JAM_SONGS||{};
function open(t,key){const go=st!=="idle";stop();song=t;const c=SONGS[t]||{};if(c.c){pick(chart(t,c,(/[A-G][♭♯]?m?(?![a-z])/.exec(key)||["C"])[0],guide));if(go)start()}else sheet();$(c.c?"jmH":"jmY").scrollIntoView({behavior:"smooth",block:"start"})}
// 我的譜：照片存在這台裝置（IndexedDB），不會傳出去
const DB=new Promise((ok,no)=>{try{const q=indexedDB.open("jam-scores",1);q.onupgradeneeded=()=>q.result.createObjectStore("s");q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}catch(e){no(e)}});DB.catch(()=>{});
const kv=async(m,f)=>{const s=(await DB).transaction("s",m).objectStore("s");return new Promise((ok,no)=>{const q=f(s);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)})};
let urls=[];
async function sheet(){const box=$("jmY");box.hidden=!song;if(!song)return;const c=SONGS[song]||{},t=song;$("jmYt").textContent=song;
  $("jmYn").textContent=c.c?(c.ok?"和弦對過公開來源。":"和弦照常見版本整理，沒有逐小節核對，練之前請對一下你的譜。")+(c.note||""):"這首沒有查到可靠的完整和弦，先放你自己的譜。";
  $("jmYg").hidden=!c.c;$("jmYg").textContent=guide?"導音線：開":"導音線：關";$("jmYg").classList.toggle("on",guide);$("jmYg").setAttribute("aria-pressed",guide);
  $("jmYl").hidden=!c.url;if(c.url)$("jmYl").href=c.url;
  let a=[];try{a=await kv("readonly",s=>s.get(t))||[]}catch(e){}if(t!==song)return;urls.forEach(URL.revokeObjectURL);urls=[];
  $("jmYi").replaceChildren(...a.map((f,i)=>{const d=document.createElement("div"),m=document.createElement("img"),x=document.createElement("button"),u=URL.createObjectURL(f);urls.push(u);m.src=u;m.alt=t+" 我的譜第 "+(i+1)+" 頁";x.type="button";x.textContent="拿掉這頁";x.onclick=async()=>{a.splice(i,1);try{await kv("readwrite",s=>s.put(a,t))}catch(e){}sheet()};d.append(m,x);return d}))}
$("jmYf").onchange=async e=>{const t=song,f=[...e.target.files].filter(x=>x.type.startsWith("image/"));e.target.value="";if(!t||!f.length)return;try{const a=await kv("readonly",s=>s.get(t))||[];await kv("readwrite",s=>s.put(a.concat(f),t));sheet()}catch(x){$("jmYn").textContent="這台裝置存不了照片。"}};
$("jmYg").onclick=()=>{guide=!guide;const c=SONGS[song];if(!c||!c.c)return;const go=st!=="idle",b=play?cur.at[barAt(play.getBeat())]:at,o=bpm,h=tr;stop();cur=chart(song,c,cur.key,guide);bpm=o;tr=h;at=b;chips();ui();draw(true);sheet();if(go)start()};
function list(){const n=[0,0,0];const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e};
  $("jlL").replaceChildren(...LIST.flatMap(([h,a])=>{const g=el("div","grp");a.forEach(([t,by,k,f,bl])=>{const r=el("div","jl"),d=el("div"),v=ls[t]|0;n[v]++;d.append(el("b","",t),el("small","",by),el("small","",(k==="?"?"調待查":k)+"・"+f));
    const s=el("button","s"+v,LS[v]);s.type="button";s.setAttribute("aria-label",t+"："+LS[v]+"，按一下換狀態");s.onclick=()=>{ls[t]=(v+1)%3;try{localStorage.setItem(LK,JSON.stringify(ls))}catch(e){}list()};r.append(d,s);
    const has=!!(SONGS[t]&&SONGS[t].c),p=el("button","jp",has?"看譜・跟著練":"放我的譜");p.type="button";p.onclick=()=>open(t,k);r.append(p);
    g.append(r)});return [el("p","jlh",h),g]}));
  $("jlN").textContent=(n[0]+n[1]+n[2])+" 首・練習中 "+n[1]+"・會了 "+n[2]}
list();chips();grid();ui();draw(true);stage();
})();
