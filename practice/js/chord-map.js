/* 吉他：選曲簿／和弦地圖的切換，以及歌曲與和弦進行搜尋 */
(function(){var f=document.getElementById("gframe"),cur="songs";
function show(k){f.hidden=false;cur=k;f.src="guitar/"+k+".html";document.querySelectorAll("#gbtn button").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-g")===k);});}
document.getElementById("gbtn").addEventListener("click",function(e){var k=e.target.getAttribute("data-g");if(k)show(k);});
})();
(function(){var X=window.CHORD_DATA,box=document.getElementById("uni"),KN=Object.keys(X.K),key="C",st={done:{}};
try{st=Object.assign(st,JSON.parse(localStorage.getItem("chordmap-v1")||"{}"))}catch(e){}
function chords(p,k){return p.it.map(function(x){var s=X.K[k];return s[x[0]-1]+x[1]+(x[2]?"/"+s[x[2]-1]:"")})}
function norm(c){return c.split("/")[0]}
var link={},used=X.P.map(function(){return{}});
Object.keys(X.D).forEach(function(t){link[t]={};X.D[t].sec.forEach(function(s){var seq=" "+s[1].split(" ").filter(function(c){return c&&c!=="|"}).map(norm).join(" ")+" ";X.P.forEach(function(p,i){KN.forEach(function(k){if(seq.indexOf(" "+chords(p,k).map(norm).join(" ")+" ")>-1){link[t][i]=k;used[i][t]=k}})})})});
var ac;function play(list){ac=ac||new AudioContext();ac.resume();var N={C:0,"C#":1,Db:1,D:2,"D#":3,Eb:3,E:4,F:5,"F#":6,Gb:6,G:7,"G#":8,Ab:8,A:9,"A#":10,Bb:10,B:11};list.forEach(function(c,i){var m=norm(c).match(/^([A-G][#b]?)(.*)$/);if(!m)return;var q=m[2],iv=/^m(?!aj)/.test(q)?[0,3,7]:[0,4,7];if(/maj7/.test(q))iv.push(11);else if(/7/.test(q))iv.push(10);[-12].concat(iv).forEach(function(v,j){var o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*1.1+j*.03;o.type="triangle";o.frequency.value=261.63*Math.pow(2,(N[m[1]]+v)/12);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+1);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+1.05)})})}
function el(h){return '<div class="box">'+h+'</div>'}
function draw(){var q=document.getElementById("uq").value.trim().toLowerCase(),h="",n=0,tot=X.P.length*KN.length;for(var d in st.done)if(st.done[d])n++;
h+='<p>進度 '+n+' / '+tot+' 格。歌和進行的對應由和弦表自動比對。</p><div class="mood">'+KN.map(function(k){return '<button data-key="'+k+'" class="'+(k===key?"on":"")+'">'+k+' 調</button>'}).join("")+'</div>';
if(q){var hit=X.S.filter(function(r){return (r[0]+r[1]).toLowerCase().indexOf(q)>-1});h+=hit.slice(0,20).map(function(r){var d=X.D[r[0]],s='<b>'+r[0]+'</b> · '+r[1]+'<br>原調 '+r[4]+'，'+r[5];if(!d)return el(s+'<p>這首還沒有和弦表。</p>');d.sec.forEach(function(c,i){s+='<p>'+c[0]+'：'+c[1]+' <button data-song="'+r[0]+'" data-sec="'+i+'">▶ 聽</button></p>'});var ids=Object.keys(link[r[0]]);s+=ids.length?'<p>用到的進行：'+ids.map(function(i){return X.P[i].n+'（'+link[r[0]][i]+' 調）'}).join("、")+'</p>':'<p>沒有對到地圖裡的進行。</p>';return el(s)}).join("")||"<p>找不到這首歌</p>"}
else X.ST.forEach(function(S,si){h+='<h3>'+S.n+'　'+S.t+'</h3>';X.P.forEach(function(p,i){if(p.s!==si)return;var songs=Object.keys(used[i]),id=i+"|"+key;h+=el('<b>'+p.n+'</b><br>'+chords(p,key).join(" → ")+'<p>'+p.tip+'</p><button data-p="'+i+'">▶ 聽</button> <button data-done="'+id+'" class="'+(st.done[id]?"on":"")+'">'+(st.done[id]?"✓ 練會了":"練會了")+'</button>'+(songs.length?'<p>用這條練歌：'+songs.map(function(t){return '<button data-go="'+t.replace(/"/g,"&quot;")+'">'+t+'</button>'}).join(" ")+'</p>':''))})});
box.innerHTML=h}
box.addEventListener("click",function(e){var d=e.target.dataset;if(d.key)key=d.key;else if(d.done){st.done[d.done]=!st.done[d.done];try{localStorage.setItem("chordmap-v1",JSON.stringify(st))}catch(x){}}else if(d.go){document.getElementById("uq").value=d.go}else if(d.p){play(chords(X.P[d.p],key));return}else if(d.song){play(X.D[d.song].sec[d.sec][1].split(" ").filter(function(c){return c&&c!=="|"}));return}else return;draw()});
document.getElementById("uq").addEventListener("input",draw);draw();
var used_n=used.filter(function(u){return Object.keys(u).length}).length;return used_n})();
