/* 合奏 › 鋼琴鍵盤：F3–E5 兩個八度。和弦排成從根音往上，紅＝根音、綠＝3 音和 7 音、灰＝其他和弦音；
   虛線圈＝下一個和弦的 3 音、7 音要移到哪；藍邊＝伴奏的鋼琴現在按的鍵。點琴鍵會出聲。seg.js 和「這個和弦怎麼彈」共用。 */
(function(){
const J=window.JAM_SEG;if(!J||window.KEYB)return;
const LOW=53,HI=76,WP=[0,2,4,5,7,9,11],W=[];for(let p=LOW;p<=HI;p++)if(WP.includes(p%12))W.push(p);
const kx=p=>WP.includes(p%12)?W.indexOf(p)*24:W.indexOf(p-1)*24+16.5;
// 和弦音放在哪幾個鍵：從最低的根音往上排
const spot=c=>{const b=LOW+((c.r-LOW)%12+12)%12;return c.t.map(z=>[b+z,z])};
// 下一個和弦的 3、7 音：挑離現在 3、7 音最近的鍵
const goal=(c,x)=>{const from=spot(c).filter(a=>c.g.includes(a[1])).map(a=>a[0]);return x.g.map(z=>{let best=null,bd=99;for(let p=LOW;p<=HI;p++)if((p-x.r-z+144)%12===0){const d=Math.min(...from.map(f=>Math.abs(f-p)));if(d<bd){bd=d;best=p}}return [best,z]})};
function svg(c,x,o){o=o||{};const on={},to={};spot(c).forEach(([p,z])=>on[p]=z);if(x&&x.n!==c.n)goal(c,x).forEach(([p,z])=>to[p]=z);
  const hi=o.mini?LOW+Math.max(...spot(c).map(a=>a[0]))-LOW:HI,H=o.mini?74:104,BH=H*.62;
  const key=p=>{const w=WP.includes(p%12),X=kx(p),z=on[p],q=to[p],d=z!==undefined,cx=X+(w?12:7.5),cy=w?H-14:BH-11,col=z===0?"var(--red)":c.g.includes(z)?"var(--check)":"#77777c";
    let h='<g data-p="'+p+'"><rect class="k" x="'+(X+.5)+'" y=".5" width="'+(w?23:15)+'" height="'+(w?H-1:BH)+'" rx="3" fill="'+(w?"#fff":"#1b1b1e")+'" stroke="#8a8a90"/>';
    if(d)h+=z===0?'<rect x="'+(cx-(w?10:7.5))+'" y="'+(cy-10)+'" width="'+(w?20:15)+'" height="20" rx="5" fill="'+col+'"/>':'<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+(w?10:7.5)+'" ry="10" fill="'+col+'"/>';
    if(q!==undefined&&!o.mini)h+='<ellipse cx="'+cx+'" cy="'+(d?cy-23:cy)+'" rx="'+(w?9.5:7)+'" ry="9.5" fill="'+(w?"#fff":"#1b1b1e")+'" stroke="'+(w?"#1b7f3f":"#4cd675")+'" stroke-width="2" stroke-dasharray="3 2.5"/>'+'<text x="'+cx+'" y="'+((d?cy-23:cy)+3.5)+'" font-size="'+(w?10:8.5)+'" font-weight="600" text-anchor="middle" fill="'+(w?"#111":"#fff")+'">'+x.s(q)+"</text>";
    if(d)h+='<text x="'+cx+'" y="'+(cy+4)+'" font-size="'+(w?11:9)+'" font-weight="700" text-anchor="middle" fill="#fff">'+c.s(z)+"</text>";return h+"</g>"};
  const P=[];for(let p=LOW;p<=HI;p++)P.push(p);
  return '<svg class="kb" viewBox="0 0 336 '+H+'" role="img" aria-label="鋼琴 '+c.n+"："+spot(c).map(a=>c.s(a[1])).join("、")+'">'+P.filter(p=>WP.includes(p%12)).map(key).join("")+P.filter(p=>!WP.includes(p%12)).map(key).join("")+"</svg>"}
const st=document.createElement("style");st.textContent=".kb{display:block;width:100%;height:auto;touch-action:manipulation;cursor:pointer}.kb .dn .k{stroke:#0071e3;stroke-width:3.5;fill:#cfe5ff}.kb .dn .k[fill='#1b1b1e']{fill:#0b4c96}.kbt{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:13px;color:var(--i2);margin:10px 0 6px}#kbM{margin:14px 0 4px}";document.head.append(st);
function light(e){if(!e)return;const s=J.on()?J.snd():[];e.querySelectorAll("g[data-p]").forEach(g=>g.classList.toggle("dn",s.includes(+g.dataset.p)))}
document.addEventListener("click",e=>{const g=e.target.closest&&e.target.closest(".kb g[data-p],.sgn g[data-p]");if(g)J.tap(+g.dataset.p)});
window.KEYB={svg,light};
// 「這個和弦怎麼彈」也放一個鍵盤，任何伴奏都能看
const F=document.getElementById("jmF");if(F){const m=document.createElement("div");m.id="kbM";(document.getElementById("jmGr")||F.parentNode).after(m);let last="";setInterval(()=>{if(!m.offsetParent)return;const w=J.now(),c=J.ch(w.i,w.j),x=J.nx(w.i,w.j),k=[c.n,x.n].join();if(k!==last){last=k;m.innerHTML=svg(c,x)}light(m)},60)}
})();
