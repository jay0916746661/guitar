/* 練習 › 合奏：三重奏伴奏、和弦、指板、Claude 編曲。引擎在 trio-lib.js（window.Trio）。 */
(function(){
const T=window.Trio,$=i=>document.getElementById(i),KEY="jam-v1";
const N=["C","D♭","D","E♭","E","F","F♯","G","A♭","A","B♭","B"],SH={C:0,"C#":1,Db:1,D:2,"D#":3,Eb:3,E:4,F:5,"F#":6,Gb:6,G:7,"G#":8,Ab:8,A:9,"A#":10,Bb:10,B:11};
// 和弦種類：顯示名稱、組成音（半音）
const Q={maj9:["maj9",[0,4,7,11,2]],maj7:["maj7",[0,4,7,11]],"6":["6",[0,4,7,9]],"69":["6/9",[0,4,7,9,2]],"7":["7",[0,4,7,10]],"9":["9",[0,4,7,10,2]],"13":["13",[0,4,7,10,9]],"7b9":["7♭9",[0,4,7,10]],"7alt":["7♭9♭13",[0,4,10,1,8]],m7:["m7",[0,3,7,10]],m9:["m9",[0,3,7,10,2]],m6:["m6",[0,3,7,9]],maj:["",[0,4,7]],m:["m",[0,3,7]],"9sus":["9sus4",[0,5,7,10,2]],"7#11":["7♯11",[0,4,7,10,6]],"maj7#11":["maj7♯11",[0,4,7,11,6]],"7#9":["7♯9",[0,4,7,10,3]],"7#5":["7♯5",[0,4,8,10]],m7b5:["m7♭5",[0,3,6,10]],dim7:["dim7",[0,3,6,9]]};
// 3 音與 7 音（6 和弦用 6 音，三和弦用 5 音；變化屬和弦的第 4 個音是 ♭9，不能當 7 音）
const T3=t=>t[1],T7=t=>[10,11,9].find(z=>t.includes(z))??t[2];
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
    if(guide){const o=[T3(t),T7(t)].map(z=>near((x.r+z)%12,lead,65,79));lead=Math.abs(o[0]-lead)<=Math.abs(o[1]-lead)?o[0]:o[1];add(0,lead,s,d*.92,84)}});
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

let song=null,guide=false,cur=BASE[0],bpm=cur.bpm,tr=0,on={piano:true,bass:true,drums:true},sel="piano",eng,pit,play,scene,st="idle",at=0,ver=0,shown="",loop=true,visible=false,rng=null,passes=[],count=true,ramp=false,mode="tone",win=0;
BASE.forEach(lay);mine.forEach(lay);
const all=()=>BASE.concat(cur.song?[cur]:[],mine);
const nice=s=>s.replace(/b(?!\d)/g,"♭").replace(/#(?!\d)/g,"♯");
const label=(c,h)=>{const x=C(c);if(x&&!h){const m=/^([A-G][#b]?)([^/]*)(\/.*)?$/.exec(c);return nice(m[1])+Q[x.q][0]+nice(m[3]||"")}return x?N[(x.r+h+12)%12]+Q[x.q][0]+(x.s?"/"+N[(x.b+h+12)%12]:""):c};
const barAt=b=>{let i=0;while(i<cur.at.length-1&&cur.at[i+1]<=b+1e-6)i++;return i};
const chordAt=b=>{const i=barAt(b),a=cur.chords[i];let j=0,q=cur.at[i];while(j<a.length-1&&b+1e-6>=q+cur.seg[i][j]){q+=cur.seg[i][j];j++}return [i,j,a]};
function nextOf(i,j){const a=cur.chords[i];return j<a.length-1?a[j+1]:cur.chords[(i+1)%cur.chords.length][0]}
const keyName=()=>{const m=/^([A-G][#b♭♯]?)(.*)$/.exec(cur.key),k=m&&m[1].replace("♭","b").replace("♯","#");return m&&k in SH?N[(SH[k]+tr+12)%12]+(/^\s*m(?!aj)/.test(m[2])?"m":""):cur.key};

function chips(){$("jmS").replaceChildren(...all().map(t=>{const b=document.createElement("button");b.type="button";b.textContent=t.name;b.className=t===cur?"on":"";b.onclick=()=>pick(t);return b}));$("jmD").hidden=!mine.includes(cur)}
const fam=c=>{const x=C(c);if(!x)return "M";const t=Q[x.q][1];return isD(x)?"D":t[1]===3?(t.includes(6)?"o":"m"):"M"};
const bg=a=>a.length>1?"linear-gradient(90deg,var(--c"+fam(a[0])+") 50%,var(--c"+fam(a[a.length-1])+") 50%)":"var(--c"+fam(a[0])+")";
const SH2={};function shape(t){if(SH2[t])return SH2[t];const o=[];((SONGS[t]||{}).c||"").replace(/\[[^\]]*\]/g," ").split(/\s+/).forEach(k=>{if(!k||k[0]==="@")return;o.push(k==="%"?[o[o.length-1].slice(-1)[0]]:k.split("_").map(x=>x.split(":")[0]))});return SH2[t]=o}
function grid(){$("jmB").replaceChildren(...cur.chords.flatMap((a,i)=>{const b=document.createElement("button");b.type="button";b.textContent=a.map(c=>label(c,tr)).join(" ");b.style.setProperty("--cf",bg(a));b.setAttribute("aria-label","從第 "+(i+1)+" 小節開始，"+b.textContent);if(rng&&(i<rng[0]||i>rng[1]))b.classList.add("off");b.onclick=()=>{if(rng&&(i<rng[0]||i>rng[1])){rng=null;ranges();grid()}at=cur.at[i];st==="idle"?draw(true):start()};if(cur.sec&&cur.sec[i]){const h=document.createElement("p");h.className="jsec";h.textContent=cur.sec[i];return [h,b]}return [b]}))}
// 拼音名：照和弦根音的字母往上數，不會把 E♭ 寫成 D♯
const LT="CDEFGAB",LP=[0,2,4,5,7,9,11],DG=[0,1,1,2,2,3,4,4,5,5,6,6];
const rootOf=c=>/^([A-G][♭♯]?)/.exec(label(c,tr))[1];
function sp(root,iv,dg){const l=LT.indexOf(root[0]),r=LP[l]+(root[1]==="♭"?-1:root[1]==="♯"?1:0),d=dg===undefined?DG[iv]:dg,i=(l+d)%7;let a=((r+iv-LP[i])%12+18)%12-6;return Math.abs(a)>1?N[(r+iv+24)%12]:LT[i]+(a<0?"♭":a?"♯":"")}
const SC={ion:["Ionian（大調）",[0,2,4,5,7,9,11]],lyd:["Lydian",[0,2,4,6,7,9,11]],mix:["Mixolydian",[0,2,4,5,7,9,10]],lyb:["Lydian ♭7",[0,2,4,6,7,9,10]],alt:["Altered",[0,1,3,4,6,8,10]],phd:["Phrygian Dominant（和聲小調第 5 級）",[0,1,4,5,7,8,10]],dor:["Dorian",[0,2,3,5,7,9,10]],mel:["旋律小調",[0,2,3,5,7,9,11]],loc:["Locrian",[0,1,3,5,6,8,10]],dim:["全半減音階",[0,2,3,5,6,8,9,11]]};
const isD=x=>/^(7|9|13)/.test(x.q),isM=x=>/^(m7|m9|m6|m)$/.test(x.q)||x.q==="m7b5";
function scale(x,nx){const q=x.q;if(q==="maj7#11")return "lyd";if(/^maj|^6/.test(q))return "ion";if(q==="m6")return "mel";if(q==="m7b5")return "loc";if(q==="dim7")return "dim";if(isM(x))return "dor";if(q==="7#11")return "lyb";if(/alt|#9|#5/.test(q))return "alt";if(q==="7b9"||(q!=="9sus"&&nx&&isM(nx)&&(x.r+5)%12===nx.r))return "phd";return "mix"}
const BL={"Cold Duck Time":"F","The Chicken":"B♭","Watermelon Man":"F","Mercy, Mercy, Mercy":"B♭","Straight, No Chaser":"B♭","Billie's Bounce":"F","Footprints":"C","Au Privave":"F","Little Wing":"E","Mr. P.C.":"C","12 小節藍調":"G"};
// 把位：0 全部，其他是起始格
const WIN=[["全部",0,12],["0–4 格",0,4],["4–8 格",4,8],["8–12 格",8,12]];
function neck(c){const x=C(c),o=[64,59,55,50,45,40],nx=C(nextOf(...chordAt(now()).slice(0,2))),w=WIN[win];let h="";
  $("jmF").parentNode.hidden=mode==="grip";$("jmGr").hidden=mode!=="grip";$("jmW2").hidden=mode==="grip";
  if(!x)return;const rn=rootOf(c),r=(x.r+tr+12)%12,t=Q[x.q][1],k=scale(x,nx),sc=SC[k][1];
  if(mode==="grip")$("jmGr").innerHTML=grips(x,r);
  else{for(let f=0;f<=12;f++)h+=`<line x1="${34+f*48}" x2="${34+f*48}" y1="18" y2="158" stroke="var(--i3)" stroke-width="${f?1.5:5}"/>`+(f?`<text x="${10+f*48}" y="184" text-anchor="middle" font-size="13" fill="var(--i2)">${f}</text>`:"");
    o.forEach((p,s)=>{const y=18+s*28;h+=`<line x1="34" x2="610" y1="${y}" y2="${y}" stroke="var(--i2)" stroke-width="${1+s*.3}"/>`});
    const set=mode==="scale"?[...new Set(sc.concat(t))]:mode==="root"?[0]:mode==="g37"?[0,T3(t),T7(t)]:t,gt=[T3(t),t.length>3?T7(t):-1];
    o.forEach((p,s)=>{for(let f=0;f<=12;f++){const d=(p+f-r+144)%12;if(!set.includes(d))continue;const cx=f?10+f*48:16,y=18+s*28,g=gt.includes(d),ct=t.includes(d),off=f<w[1]||f>w[2];h+=`<g opacity="${off?.13:1}"><circle cx="${cx}" cy="${y}" r="${ct?12.5:10}" fill="${d?g?"var(--check)":ct?"var(--i2)":"var(--card)":"var(--red)"}" ${ct?"":'stroke="var(--i2)" stroke-width="1.5"'}/><text x="${cx}" y="${y+4.5}" text-anchor="middle" font-size="12" fill="${ct?"var(--card)":"var(--ink)"}">${sp(rn,d,sc.includes(d)&&sc.length===7?sc.indexOf(d):undefined)}</text></g>`}});$("jmF").innerHTML=h}
  // 文字提示：音階、導音怎麼走、ii–V
  const li=[["和弦音",t.map(z=>sp(rn,z,x.q==="dim7"&&z===9?6:x.q==="7#9"&&z===3?1:/#11/.test(x.q)&&z===6?3:x.q==="7#5"&&z===8?4:undefined)+"（"+(x.q==="7#9"&&z===3?"♯9":/#11/.test(x.q)&&z===6?"♯11":x.q==="7#5"&&z===8?"♯5":x.q==="dim7"&&z===9?"♭♭7":z===9&&/^(6|69|m6)$/.test(x.q)?"6":IV[z])+"）").join(" ")],["先用這個音階",rn+" "+SC[k][0]+"："+sc.map((z,i)=>k==="dim"?N[(r+z)%12]:sp(rn,z,sc.length===7&&k!=="alt"?i:undefined)).join(" ")]];
  const bl=BL[song||cur.name];if(bl){const b=N.indexOf(bl==="F"?"F":bl),z=(b+tr+12)%12,m=N[z];li.push(["整首通用",m+" 藍調音階："+[[0,0],[3,2],[5,3],[6,4],[7,4],[10,6]].map(a=>sp(m,a[0],a[1])).join(" ")])}
  if(nx&&!(nx.r===x.r&&nx.q===x.q)){const nt=Q[nx.q][1],nn=rootOf(nextOf(...chordAt(now()).slice(0,2))),nr=(nx.r+tr+12)%12,G=[T3(nt),T7(nt)];
    li.push(["換和弦怎麼接",[T3(t),T7(t)].map(z=>{let b=null;G.forEach(y=>{const d=((nr+y-r-z)%12+18)%12-6;if(!b||Math.abs(d)<Math.abs(b.d))b={d,y}});return sp(rn,z,x.q==="dim7"&&z===9?6:undefined)+(b.d===0?" 不動":Math.abs(b.d)>2?" 跳到 "+sp(nn,b.y):(b.d>0?" 往上":" 往下")+(Math.abs(b.d)===1?"半音":"全音")+"到 "+sp(nn,b.y))}).join("；")]);
    if(isM(x)&&isD(nx)&&(x.r+5)%12===nx.r)li.push(["這是","ii–V，接下來要往 "+N[(nr+5)%12]+" 走"]);else if(isD(x)&&(x.r+5)%12===nx.r)li.push(["這是","V 和弦，下一個就解決到 "+nn])}
  $("jmTx").replaceChildren(...li.map(([a,b])=>{const p=document.createElement("p"),s=document.createElement("b");s.textContent=a;p.append(s,b);return p}))}
// 爵士吉他常用按法：根音在第 6 弦、第 5 弦各一個（從低音弦到高音弦，null＝不彈）
function grips(x,r){const q=x.q,f=(r-4+12)%12,g=(r-9+12)%12,t=Q[q][1],m=t[1]===3,sus=q==="9sus",tri=t.length===3;
  const s7=q==="maj7"||q==="maj9"||q==="maj7#11"?1:q==="6"||q==="69"||q==="m6"||q==="dim7"?-1:0,b5=q==="m7b5"||q==="dim7"||/#11/.test(q)?-1:q==="7#5"||q==="7alt"?1:q==="13"?2:0;
  const A=tri?[f,f+2,f+2,f+(m?0:1),f,f]:[f,null,f+s7,f+(sus?2:m?0:1),f+b5,null];
  const nine=q==="7b9"||q==="7alt"?-1:q==="7#9"?1:/9/.test(q)?0:null;
  const B=tri?[null,g,g+2,g+2,g+(m?1:2),null]:q==="m7b5"?[null,g,g+1,g,g+1,null]:q==="dim7"?[null,g,g+1,g-1,g+1,null]:nine!==null?[null,g,sus?g:g+(m?-2:-1),g+s7,g+nine,null]:[null,g,g+2+(b5&&b5<2?b5:0),g+s7,g+(m?1:2),null];
  return [["根音在第 6 弦",A],["根音在第 5 弦",B]].map(([n,a])=>{if(a.some(v=>v!==null&&v<0))a=a.map(v=>v===null?v:v+12);const v=a.filter(z=>z!==null),lo2=Math.min(...v),hi2=Math.max(...v),b=hi2<=4?1:Math.max(1,lo2);let h="";
    for(let i=0;i<6;i++)h+=`<line x1="${30+i*20}" x2="${30+i*20}" y1="26" y2="126" stroke="var(--i2)"/>`;for(let i=0;i<=4;i++)h+=`<line x1="30" x2="130" y1="${26+i*25}" y2="${26+i*25}" stroke="var(--i2)" stroke-width="${i===0&&b===1?4:1}"/>`;
    if(b>1)h+=`<text x="17" y="43" font-size="13" text-anchor="end" fill="var(--ink)">${b}</text>`;const op=[4,9,2,7,11,4];
    a.forEach((z,i)=>{const X=30+i*20;if(z===null){h+=`<text x="${X}" y="18" font-size="13" text-anchor="middle" fill="var(--i2)">×</text>`;return}const iv=(op[i]+z-r+24)%12,col=iv===0?"var(--red)":iv===T3(t)||t.length>3&&iv===T7(t)?"var(--check)":"var(--i2)";if(z===0)h+=`<circle cx="${X}" cy="13" r="6" fill="none" stroke="${col}" stroke-width="2"/>`;else h+=`<circle cx="${X}" cy="${13.5+(z-b+1)*25}" r="9.5" fill="${col}"/><text x="${X}" y="${17.5+(z-b+1)*25}" font-size="10.5" text-anchor="middle" fill="var(--card)">${iv?IV[iv]:"R"}</text>`});
    return `<figure><svg viewBox="0 0 145 134" role="img" aria-label="${n}，由低到高 ${a.map(z=>z===null?"不彈":z).join("、")}">${h}</svg><figcaption>${n}</figcaption></figure>`}).join("")}
function keys(c){const box=$("jmK");let list;
  if(sel==="drums")list=T.pads.map(p=>[{kick:"大鼓",snare:"小鼓",tom:"中鼓",closedHat:"閉鈸",openHat:"開鈸",pedal:"踩鈸",ride:"節奏鈸"}[p.id],()=>hit(p.id)]);
  else{const x=C(c),r=(x.r+tr+12)%12,t=Q[x.q][1];list=[];for(let p=sel==="piano"?60:33;list.length<8;p++)if(t.includes((p-r+144)%12)){const q=p;list.push([N[p%12]+(Math.floor(p/12)-1),()=>note(q)])}}
  box.replaceChildren(...list.map(([n,f])=>{const b=document.createElement("button");b.type="button";b.textContent=n;b.onpointerdown=e=>{e.preventDefault();f()};b.onclick=e=>{if(!e.detail)f()};return b}));
  $("jmT").textContent={piano:"鋼琴：按這個和弦裡的音",bass:"低音提琴：按這個和弦裡的音",drums:"鼓：點一下就打"}[sel]}
// 正在看譜時，把現在這小節留在畫面裡
function follow(e){const g=$("jmB").getBoundingClientRect(),t=$("jmTop").getBoundingClientRect().bottom,r=e.getBoundingClientRect(),H=innerHeight;if(g.bottom<t+40||g.top>H*.7)return;if(r.top<t||r.bottom>H-90)scrollBy({top:r.top-t-60,behavior:"smooth"})}
function draw(force){const b=now(),[i,j,a]=chordAt(b),c=a[j],k=[cur.id,i,j,tr,play&&play.getBeat()<passes[0].g?Math.floor(play.getBeat()):"",mode,win].join();if(!force&&k===shown)return;shown=k;
  $("jmC").textContent=label(c,tr);const cn=play&&count&&play.getBeat()<passes[0].g;$("jmN").textContent=cn?"預備 "+(1+Math.floor(play.getBeat())):"下一個 "+label(nextOf(i,j),tr);$("jmI").textContent=(i+1)+"／"+cur.chords.length+" 小節・"+keyName();
  [...$("jmB").querySelectorAll("button")].forEach((e,n)=>{e.classList.toggle("on",n===i);if(n===i&&play)follow(e)});neck(c);keys(c)}
function ui(){$("jmG").textContent=st==="idle"?"開始伴奏":st==="load"?"載入樂器…":"停止";$("jmG").classList.toggle("on",st==="play");$("jmL").classList.toggle("on",loop);$("jmL").setAttribute("aria-pressed",loop);
  $("jmCn").classList.toggle("on",count);$("jmCn").setAttribute("aria-pressed",count);$("jmRp").classList.toggle("on",ramp);$("jmRp").setAttribute("aria-pressed",ramp);$("jmV").value=bpm;$("jmVo").textContent=bpm;$("jmR").value=tr;$("jmRo").textContent=keyName();
  document.querySelectorAll("#jmP button").forEach(b=>{b.classList.toggle("on",on[b.dataset.k]);b.setAttribute("aria-pressed",on[b.dataset.k])})}
const say=t=>{$("jmM").textContent=t||"";$("jmM").hidden=!t};

function audio(){eng=eng||new T.DrumAudio();pit=pit||new T.PitchedAudio(eng.context);return eng.ready()}
function stop(){ver++;flush();if(play)play.stop();play=null;st="idle";ui()}
const lo=()=>rng?cur.at[rng[0]]:0,hi=()=>rng?cur.at[rng[1]]+cur.len[rng[1]]:cur.beats;
// 目前拍子（譜上的位置）；預備拍時回傳起點
function now(){if(!play)return at;const g=play.getBeat();let p=passes[0];for(const q of passes)if(g+1e-6>=q.g)p=q;return g<p.g?p.from:Math.min(hi()-.001,p.from+(g-p.g)/p.k)}
const nowBpm=()=>{if(!play)return bpm;const g=play.getBeat();let p=passes[0];for(const q of passes)if(g+1e-6>=q.g)p=q;return p.bpm};
function take(from){const src=cur.notes,out=[],s=lo(),e=hi(),n0=cur.len[barAt(from)];let g=0;passes=[];
  if(count){for(let i=0;i<n0;i++)out.push(on.drums?{id:"c"+i,channel:9,pitch:42,startBeat:i,durationBeats:.1,velocity:i?92:120}:{id:"c"+i,channel:0,pitch:i?79:84,startBeat:i,durationBeats:.15,velocity:80});g=n0}
  const reps=loop?clamp(Math.ceil(8*bpm/(e-s)),2,60):1,goal=bpm<cur.bpm?cur.bpm:bpm+20;
  for(let r=0;r<reps;r++){const f=r?s:from,v=ramp?Math.min(goal,bpm+4*Math.floor(r/2)):bpm,k=bpm/v;passes.push({g,from:f,k,bpm:v});
    src.forEach(n=>{if(n.startBeat<f-.001||n.startBeat>=e-.001)return;
      // 移調後超出取樣範圍的低音往上搬八度
      const p=n.channel===9?n.pitch:n.channel===1&&n.pitch+tr<28?n.pitch+tr+12:n.pitch+tr;
      out.push({...n,id:n.id+"r"+r,pitch:p,startBeat:g+(n.startBeat-f)*k,durationBeats:n.durationBeats*k})});g+=(e-f)*k}
  return {...cur,notes:out.sort((a,b)=>a.startBeat-b.startBeat),beats:g,bpm}}
async function start(){let from=at;stop();if(from<lo()||from>=hi())from=lo();at=from;const v=ver;st="load";ui();say("");
  try{await audio();await Promise.all([pit.prepare("piano"),pit.prepare("bass"),eng.prepare()]);if(v!==ver)return;
    const track=take(from);
    play=T.startTrioPlayback(eng,pit,on,{hit:(...a)=>scene&&scene.hit(...a),note:(...a)=>scene&&scene.note(...a)},()=>{const again=loop;if(ramp)bpm=passes[passes.length-1].bpm;play=null;st="idle";at=lo();if(again)return start();ui();draw(true)},{track,loop:false,startBeat:0});
    st="play";if(song&&!(ls[song]|0)){ls[song]=1;keep();list()}ui()}
  catch(e){if(v===ver){st="idle";ui();say("聲音沒有載入，再按一次開始。")}}}
function restart(){if(st==="idle")return draw(true);if(play){at=now();if(ramp)bpm=nowBpm()}start()}
function pick(t){const go=st!=="idle";stop();cur=t;rng=null;if(!t.song)song=null;sheet();bpm=t.bpm;tr=0;at=0;chips();ranges();grid();steps();ui();draw(true);if(go)start()}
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

$("jmG").onclick=()=>{if(st==="idle")start();else{if(play)at=cur.at[barAt(now())];stop();draw(true)}};
$("jmL").onclick=()=>{loop=!loop;ui();restart()};
$("jmV").oninput=e=>{bpm=+e.target.value;$("jmVo").textContent=bpm};$("jmV").onchange=restart;
$("jmR").oninput=e=>{tr=+e.target.value;$("jmRo").textContent=keyName()};$("jmR").onchange=()=>{grid();restart()};
$("jmP").onclick=e=>{const k=e.target.dataset.k;if(!k)return;on={...on,[k]:!on[k]};if(scene)scene.setEnabled(k,on[k]);if(play)play.setEnabled(k,on[k]);ui()};
$("jmW").onclick=e=>{if(e.target.dataset.k)choose(e.target.dataset.k)};
$("jmA").onclick=compose;$("jmQ").onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing)compose()};
$("jmD").onclick=()=>{const i=mine.indexOf(cur);if(i<0)return;raw=raw.filter(m=>m.id!==cur.id);mine.splice(i,1);save();pick(BASE[0])};
setInterval(()=>{if(play){draw();if(ramp)$("jmVo").textContent=nowBpm()}},50);
$("jmCn").onclick=()=>{count=!count;ui()};$("jmRp").onclick=()=>{ramp=!ramp;ui();if(play)restart()};
$("jmMo").onclick=e=>{const k=e.target.dataset.m;if(k){mode=k;modes();draw(true)}};
$("jmW2").onclick=e=>{if(e.target.dataset.w){win=+e.target.dataset.w;modes();draw(true)}};
$("jmSt").onclick=()=>{const h=$("jmH");h.hidden=!h.hidden;$("jmSt").textContent=h.hidden?"看 3D 舞台":"收起舞台";if(!h.hidden&&!scene)stage()};
// 離開合奏就停：分頁或分段切走時舞台不再佔用效能
new MutationObserver(()=>{if(!$("p-jam").offsetParent&&st!=="idle"){if(play)at=cur.at[barAt(now())];stop()}}).observe($("t-prac"),{attributes:true,subtree:true,attributeFilter:["hidden"]});
if(!AudioParam.prototype.cancelAndHoldAtTime)AudioParam.prototype.cancelAndHoldAtTime=function(t){this.cancelScheduledValues(t);return this.setValueAtTime(this.value,t)};
const modes=()=>{document.querySelectorAll("#jmMo button").forEach(b=>b.classList.toggle("on",b.dataset.m===mode));document.querySelectorAll("#jmW2 button").forEach(b=>b.classList.toggle("on",+b.dataset.w===win))};
// ---- 練哪一段 ----
function ranges(){const n=cur.chords.length,o=[["整首",null]],s=Object.keys(cur.sec||{}).map(Number),c={};
  if(s.length>1)s.forEach((a,i)=>{const t=cur.sec[a];c[t]=(c[t]||0)+1;o.push([t+(s.filter(z=>cur.sec[z]===t).length>1?" "+c[t]:""),[a,(s[i+1]||n)-1]])});
  if(n>4)o.push(["這 4 小節",0]);if(n>2)o.push(["這 2 小節",1]);
  $("jmRg").replaceChildren(...o.map(([t,v])=>{const b=document.createElement("button");b.type="button";b.textContent=t;const mine2=v===0?4:v===1?2:0;
    b.className=(mine2?rng&&rng[2]===mine2:v===null?!rng:rng&&!rng[2]&&rng[0]===v[0])?"on":"";
    b.onclick=()=>{const go=st!=="idle",i=barAt(now());stop();rng=mine2?[Math.min(i,n-1),Math.min(i+mine2-1,n-1),mine2]:v;at=lo();ranges();grid();ui();draw(true);if(go)start()};return b}))}
// ---- 練習紀錄（只存在這台裝置）：每首練了多久、最快速度、六步過了哪些 ----
const LG="impro-log-v1";let lg={d:{},s:{}};try{lg=Object.assign(lg,JSON.parse(localStorage.getItem(LG)||"{}"))}catch(e){}
const day=(n=0)=>{const d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const rec=t=>lg.s[t]=lg.s[t]||{ok:[],sec:0,max:0,last:""};
const keep=()=>{try{localStorage.setItem(LK,JSON.stringify(ls));localStorage.setItem(LG,JSON.stringify(lg))}catch(e){}};
let tick=0;function flush(){if(tick<1)return;const d=day();lg.d[d]=(lg.d[d]||0)+tick;if(song){const r=rec(song);r.sec+=tick;if(r.last!==d){r.last=d;r.day=0}r.day=(r.day||0)+tick}tick=0;Object.keys(lg.d).sort().slice(0,-90).forEach(k=>delete lg.d[k]);keep();today()}
setInterval(()=>{if(play&&++tick>=15)flush()},1000);addEventListener("pagehide",flush);
const STEP=[
["只彈根音","每小節第一拍彈根音，心裡數段落。不看譜跑完一輪就過。",{mode:"root",pct:.7}],
["只彈 3 音和 7 音","一個和弦彈一個綠色的音，換和弦走最近的那個。先跟著鋼琴的導音線，再關掉自己找。",{mode:"g37",pct:.7,guide:true}],
["用按法伴奏","鋼琴關掉，換你彈和弦。先彈第 2、4 拍，再加切分。",{mode:"grip",pct:.7,off:"piano"}],
["和弦音連起來","八分音符上行、下行，換和弦時接最近的和弦音，不要跳回根音。",{mode:"tone",pct:.7}],
["音階加目標音","用音階走，換和弦的第一拍要落在綠色的 3 音或 7 音。",{mode:"scale",pct:.8}],
["即興","第一輪只用 3 個音，第二輪留一半空白，第三輪放開彈。每 2 輪會自動加快。",{mode:"scale",pct:.8,ramp:true}]];
const has=t=>!!(SONGS[t]&&SONGS[t].c),nextStep=t=>{const o=(lg.s[t]||{}).ok||[];for(let i=0;i<6;i++)if(!o[i])return i;return 5};
function goStep(t,i){if(song!==t||!cur.song)open(t,(ALL.find(a=>a[0]===t)||[])[2]||"C");const o=STEP[i][2];stop();if(guide!==!!o.guide){guide=!!o.guide;const r=rng,h=tr;cur=chart(song,SONGS[song],cur.key,guide);rng=r;tr=h;chips();sheet()}
  mode=o.mode;ramp=!!o.ramp;loop=true;count=true;bpm=clamp(Math.round(cur.bpm*o.pct),40,200);on={piano:o.off!=="piano",bass:true,drums:true};modes();ui();steps();draw(true);$("jmRg").scrollIntoView({behavior:"smooth",block:"start"});start()}
function steps(){const b=$("jmStp");b.hidden=!song||!has(song);if(b.hidden)return;const r=lg.s[song]||{ok:[]},t=song,nx=nextStep(t);
  $("jmStL").replaceChildren(...STEP.map(([n,h],i)=>{const d=document.createElement("div"),x=document.createElement("div"),B=document.createElement("b"),p=document.createElement("small"),g=document.createElement("button"),k=document.createElement("button");d.className="jl"+(i===nx&&!r.ok[i]?" cur":"");B.textContent=(i+1)+". "+n;p.textContent=h+(r.ok[i]?"　過關速度 "+r.ok[i]:"");x.append(B,p);
    k.type=g.type="button";k.className=r.ok[i]?"s2":"";k.textContent=r.ok[i]?"✓ 過了":"過了";k.setAttribute("aria-pressed",!!r.ok[i]);k.onclick=()=>{flush();const q=rec(t);if(q.ok[i])q.ok[i]=0;else{q.ok[i]=nowBpm();q.max=Math.max(q.max||0,nowBpm())}if(STEP.every((_,z)=>q.ok[z]))ls[t]=2;keep();steps();today();list()};
    g.className="jp";g.textContent="練";g.onclick=()=>goStep(t,i);d.append(x,k,g);return d}));
  $("jmStN").textContent=r.sec?"這首練了 "+(r.sec<60?"不到 1":Math.round(r.sec/60))+" 分鐘"+(r.max?"，最快過關 "+r.max+" BPM":""):"還沒有紀錄"}
// ---- 今天練什麼：先挑「練習中」裡最久沒碰的，今天練滿 15 分鐘就換下一首 ----
function todayPick(){const c=ALL.map(a=>a[0]).filter(t=>has(t)&&(ls[t]|0)!==2),d=day(),full=t=>{const r=lg.s[t];return r&&r.last===d&&r.day>=900},a=c.filter(t=>(ls[t]|0)===1&&!full(t));
  a.sort((x,y)=>{const p=lg.s[x]||{last:""},q=lg.s[y]||{last:""},P=p.last===d?0:1,Q2=q.last===d?0:1;return P-Q2||p.last.localeCompare(q.last)});return a[0]||c.find(t=>!full(t))||null}
function today(){const t=todayPick(),m=lg.d[day()]?Math.round(lg.d[day()]/60)||"不到 1":0;$("jmTd").hidden=!t;if(!t)return;const i=nextStep(t),r=lg.s[t];$("jmTdT").textContent=t;$("jmTdS").textContent="第 "+(i+1)+" 步："+STEP[i][0]+(r&&r.last?"　上次 "+r.last.slice(5).replace("-","/"):"");$("jmTdB").onclick=()=>goStep(t,i);{const g=window.SEG&&window.SEG.info(t);if(g){$("jmTdS").textContent=g+(r&&r.last?"　上次 "+r.last.slice(5).replace("-","/"):"");$("jmTdB").onclick=()=>window.SEG.start(t)}}
  $("jmTdD").innerHTML='<div class="wk" role="img" aria-label="最近 7 天練習分鐘">'+[6,5,4,3,2,1,0].map(n=>{const s=lg.d[day(n)]||0,d=new Date();d.setDate(d.getDate()-n);return '<i'+(n?"":' class="wt"')+'><u'+(s>=900?' class="wf"':"")+' style="height:'+(s?Math.max(5,Math.min(44,Math.round(s*.0244))):0)+'px"></u><em>'+"日一二三四五六"[d.getDay()]+"</em></i>"}).join("")+"</div><span>今天 "+m+" 分鐘，虛線是 15 分鐘</span>"}
// ---- 即興練習清單：曲名、作者或代表版本、調、形式。「?」＝調還沒查到可靠來源 ----
const LIST=[["先練：和弦少、好上手",[
["So What","Miles Davis","D Dorian → E♭ Dorian","AABA 32 小節"],["Cold Duck Time","Eddie Harris","F","放克律動"],["The Chicken","Pee Wee Ellis，Jaco Pastorius 版最有名","B♭","16 分放克"],["Watermelon Man","Herbie Hancock","F","16 小節藍調"],["Mercy, Mercy, Mercy","Joe Zawinul","B♭","靈魂爵士"],["Straight, No Chaser","Thelonious Monk","原曲 B♭，也常用 F","12 小節藍調"],["Billie's Bounce","Charlie Parker","F","12 小節藍調"],["Footprints","Wayne Shorter","Cm","小調藍調，三拍子"],["Little Wing","Jimi Hendrix","Em","慢板"],["Strasbourg / St. Denis","Roy Hargrove","B♭m 起","兩小節循環"]]],
["再來：會一直換和弦",[
["Au Privave","Charlie Parker","F","12 小節藍調"],["The Days of Wine and Roses","Henry Mancini","F","32 小節"],["There Is No Greater Love","Isham Jones","B♭","AABA 32 小節"],["How Insensitive","Antônio Carlos Jobim","Dm","Bossa"],["Wave","Antônio Carlos Jobim","D","Bossa"],["All the Things You Are","Jerome Kern","A♭","36 小節，中間換好幾個調"],["Cause We've Ended as Lovers","Stevie Wonder，Jeff Beck 版最有名","Cm","慢板"],["Make Me a Memory (Sad Samba)","Grover Washington Jr.","Gm","Samba"],["Night Rhythms","Lee Ritenour","?","融合爵士"],["Travels","Pat Metheny、Lyle Mays","G","慢板"],["James","Pat Metheny、Lyle Mays","D","輕快八分音符"]]],
["之後：快，或和弦密",[
["Stella by Starlight","Victor Young","B♭","32 小節"],["Joy Spring","Clifford Brown","F","每段升半音"],["500 Miles High","Chick Corea","Em","拉丁"],["Bright Size Life","Pat Metheny","D","大跳音程"],["Room 335","Larry Carlton","A","融合爵士"],["Tune 88","Jeff Lorber","?","融合爵士"],["Spain","Chick Corea","Bm","快速拉丁"]]],
["Jam 常點 12 首：先難度低的",[
["Blue Bossa", "Kenny Dorham", "Cm", "Bossa，16 小節"],["Mr. P.C.", "John Coltrane", "Cm", "12 小節小調藍調"],["Doxy", "Sonny Rollins", "B♭", "16 小節"],["Softly, as in a Morning Sunrise", "Sigmund Romberg", "Cm", "AABA 32 小節"],["All of Me", "Gerald Marks、Seymour Simons", "C", "32 小節，和弦換得慢"],["Black Orpheus", "Luiz Bonfá", "Am", "Bossa，32 小節"],["Solar", "Miles Davis", "Cm", "12 小節"],["Recorda Me", "Joe Henderson", "Am", "Bossa，16 小節"],["There Will Never Be Another You", "Harry Warren", "E♭", "32 小節"],["Just Friends", "John Klenner", "G", "32 小節"],["On Green Dolphin Street", "Bronisław Kaper", "E♭", "32 小節，也常用 C"],["Four", "Miles Davis", "E♭", "32 小節"]]],
["跟影片練 7 首",[["Autumn Leaves", "Joseph Kosma", "Gm", "32 小節"],["Fly Me to the Moon", "Bart Howard", "C", "32 小節"],["Summertime", "George Gershwin", "Am", "16 小節，慢"],["Take the A Train", "Billy Strayhorn", "C", "AABA 32 小節"],["The Girl from Ipanema", "Antônio Carlos Jobim", "F", "Bossa，40 小節"],["Misty", "Erroll Garner", "E♭", "AABA 32 小節，慢板"],["Giant Steps", "John Coltrane", "B、G、E♭ 三個調", "16 小節，很快"]]]];
const ALL=LIST.flatMap(a=>a[1]);const LK="impro-v1",LS=["想練","練習中","會了"];let ls={};try{ls=JSON.parse(localStorage.getItem(LK)||"{}")||{}}catch(e){}
const SONGS=window.JAM_SONGS||{};
function open(t,key){const go=st!=="idle";stop();song=t;const c=SONGS[t]||{};if(c.c){pick(chart(t,c,(/[A-G][♭♯]?m?(?![a-z])/.exec(key)||["C"])[0],guide));if(go)start()}else sheet();if(window.FLOW)window.FLOW.opened(!!c.c);else $(c.c?"jmRg":"jmY").scrollIntoView({behavior:"smooth",block:"start"})}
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
$("jmYg").onclick=()=>{guide=!guide;const c=SONGS[song];if(!c||!c.c)return;const go=st!=="idle",b=play?cur.at[barAt(now())]:at,o=bpm,h=tr;stop();{const r=rng;cur=chart(song,c,cur.key,guide);rng=r}bpm=o;tr=h;at=b;chips();ui();draw(true);sheet();if(go)start()};
const opn=new Set();function list(){const n=[0,0,0];const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e};
  const q=(($("jlQ")||{}).value||"").trim().toLowerCase(),nz=s=>s.toLowerCase().replace(/♭/g,"b").replace(/[’']/g,"");ALL.forEach(a=>n[ls[a[0]]|0]++);const doing=ALL.filter(a=>(ls[a[0]]|0)===1);
  const G=q?[["找到的歌",ALL.filter(a=>nz(a.join(" ")).includes(nz(q)))]]:LIST.map(([h,a])=>[h,a.filter(x=>!doing.includes(x))]).filter(x=>x[1].length);if(!q&&doing.length)G.unshift(["練習中",doing]);
  $("jlL").replaceChildren(...G.map(([h,a])=>{const D=el("details","jld"),g=el("div","grp"),sm=el("summary","",h);sm.append(el("small","",a.length+" 首"));D.open=!!q||h==="練習中"||opn.has(h);D.ontoggle=()=>{D.open?opn.add(h):opn.delete(h)};a.forEach(([t,by,k,f,bl])=>{const r=el("div","jl"),d=el("div"),v=ls[t]|0;d.append(el("b","",t),el("small","",by),el("small","",(k==="?"?"調待查":k)+"・"+f));if(has(t)){const z=el("div","jsh");z.setAttribute("aria-hidden","true");shape(t).forEach(b=>{const i=el("i");i.style.background=bg(b);z.append(i)});d.append(z)}
    const s=el("button","s"+v,LS[v]);s.type="button";s.setAttribute("aria-label",t+"："+LS[v]+"，按一下換狀態");s.onclick=()=>{ls[t]=(v+1)%3;keep();list();today()};r.append(d,s);
    const p=el("button","jp",has(t)?"練":"放譜");p.type="button";p.setAttribute("aria-label",t+(has(t)?"：看譜跟著練":"：放我的譜"));p.onclick=()=>open(t,k);r.append(p);
    g.append(r)});D.append(sm,g);return D}));
  $("jlN").textContent=(n[0]+n[1]+n[2])+" 首・練習中 "+n[1]+"・會了 "+n[2]}
// ---- 給「分段練」用：目前這首的和弦、只循環某幾小節 ----
window.JAM_SEG={tap(p){const o=sel;sel="piano";note(p);sel=o},snd(){const b=now();return cur.notes.filter(n=>n.channel===0&&n.startBeat<=b&&b<n.startBeat+Math.max(.4,n.durationBeats)).map(n=>n.pitch+tr)},
  nx(i,j){const n=cur.chords[i].length;return j<n-1?this.ch(i,j+1):this.ch((i+1)%cur.chords.length,0)},grip(i,j){const a=cur.chords[i],x=C(a[Math.min(j,a.length-1)]);return grips(x,(x.r+tr+12)%12)},tr:()=>tr,bg:i=>bg(cur.chords[i]),cnt:()=>play&&count&&play.getBeat()<passes[0].g?1+Math.floor(play.getBeat()):0,
  now(){const b=now(),[i,j]=chordAt(b);let s=cur.at[i];for(let k=0;k<j;k++)s+=cur.seg[i][k];return {i,j,p:(b-cur.at[i])/cur.len[i],q:b-s,d:cur.seg[i][j]}},
  of(t){const c=chart(t,SONGS[t],"C",false);return {c:c.chords.map(a=>a.map(x=>label(x,0)).join(" ")),sec:c.sec||{}}},band(o){const old={...on};on={...on,...o};if(play)Object.keys(o).forEach(k=>play.setEnabled(k,on[k]));ui();return old},
  ch(i,j){const a=cur.chords[i],c=a[Math.min(j,a.length-1)],x=C(c),t=Q[x.q][1],rn=rootOf(c);return {n:label(c,tr),k:a.length,r:(x.r+tr+12)%12,t,g:[T3(t),...(t.length>3?[T7(t)]:[])],s:z=>sp(rn,z,x.q==="dim7"&&z===9?6:x.q==="7#9"&&z===3?1:/#11/.test(x.q)&&z===6?3:x.q==="7#5"&&z===8?4:undefined)}},list,today,on:()=>st!=="idle",pos:()=>play?barAt(now()):-1,open:t=>open(t,(ALL.find(a=>a[0]===t)||[])[2]||"C"),mark(t){if(!ls[t]){ls[t]=1;keep();list()}today()},info:()=>({song,c:cur.chords.map(a=>a.map(c=>label(c,0)).join(" ")),sec:cur.sec||{}}),stop(){if(st!=="idle")stop();draw(true)},
  play(a,b,pct){stop();rng=a===0&&b===cur.chords.length-1?null:[a,b];at=lo();loop=true;count=true;ramp=false;bpm=clamp(Math.round(cur.bpm*pct),40,200);ranges();grid();ui();draw(true);if(window.FLOW)window.FLOW.top(1);else $("jmRg").scrollIntoView({behavior:"smooth",block:"start"});start()}};
list();chips();ranges();grid();modes();steps();today();ui();draw(true);
})();
