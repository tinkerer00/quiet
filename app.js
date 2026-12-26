/* Quiet: ES5 only, so iOS 10 Safari can run it. No libraries, no tracking. It sends nothing anywhere. */
(function(){
'use strict';
var KEY='quiet.v1';
var S={tasks:[],notes:[],recipes:[],meals:{},shop:[],pos:{},set:{h24:false,from:22,to:6,dim:35,size:21,look:'amber',mins:25},timer:null};
var storageOK=true;
function merge(d){var k;for(k in S)if(d[k]!==undefined&&k!=='set')S[k]=d[k];for(k in S.set)if(d.set&&d.set[k]!==undefined)S.set[k]=d.set[k]}
try{var raw=localStorage.getItem(KEY);if(raw)merge(JSON.parse(raw))}catch(e){storageOK=false}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Could not save. Storage is full or switched off.')}}
function $(i){return document.getElementById(i)}
function uid(){return Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36)}
function h(tag,a,kids){var e=document.createElement(tag),k,i;a=a||{};
 for(k in a){if(k==='on')e.addEventListener('click',a[k]);else if(k==='text')e.textContent=a[k];else if(k==='cls')e.className=a[k];else if(k==='value')e.value=a[k];else if(a[k]!==false&&a[k]!=null)e.setAttribute(k,a[k])}
 kids=kids||[];if(!(kids instanceof Array))kids=[kids];
 for(i=0;i<kids.length;i++)if(kids[i])e.appendChild(typeof kids[i]==='string'?document.createTextNode(kids[i]):kids[i]);
 return e}
function by(list,id){for(var i=0;i<list.length;i++)if(list[i].id===id)return list[i];return null}
function drop(list,o){var i=list.indexOf(o);if(i>=0)list.splice(i,1)}
function p2(n){return(n<10?'0':'')+n}
function iso(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
function plus(n){var d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return d}
var WD=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],MO=['January','February','March','April','May','June','July','August','September','October','November','December'];
var toastT;function toast(t){var e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(toastT);toastT=setTimeout(function(){e.hidden=true},3200)}

/* 5x7 dot-matrix lettering, each glyph is seven rows of five bits */
var F={A:'0E11111F111111',B:'1E11111E11111E',C:'0E11101010110E',D:'1E11111111111E',E:'1F10101E10101F',F:'1F10101E101010',G:'0E11101711110F',H:'1111111F111111',I:'0E04040404040E',J:'0702020202120C',K:'11121418141211',L:'1010101010101F',M:'111B1515111111',N:'11111915131111',O:'0E11111111110E',P:'1E11111E101010',Q:'0E11111115120D',R:'1E11111E141211',S:'0F10100E01011E',T:'1F040404040404',U:'1111111111110E',V:'11111111110A04',W:'1111111515150A',X:'11110A040A1111',Y:'1111110A040404',Z:'1F01020408101F',
'0':'0E11131519110E','1':'040C040404040E','2':'0E11010204081F','3':'1F02040201110E','4':'02060A121F0202','5':'1F101E0101110E','6':'0608101E11110E','7':'1F010204080808','8':'0E11110E11110E','9':'0E11110F01020C',':':'000C0C000C0C00',' ':'00000000000000'};
function css(n){return getComputedStyle(document.body).getPropertyValue(n).trim()}
function dots(text,pitch,ghost){
 var s=String(text).toUpperCase(),r=2,W=0,i,x,y,gl,w,c=h('canvas',{role:'img','aria-label':text}),g;
 function wide(ch){return ch===':'?3:5}
 for(i=0;i<s.length;i++)W+=wide(s.charAt(i))+1;W-=1;
 c.width=W*pitch*r;c.height=7*pitch*r;c.style.width=W*pitch+'px';c.style.height=7*pitch+'px';
 g=c.getContext('2d');g.scale(r,r);var ink=css('--ink'),off=css('--line'),ox=0;
 for(i=0;i<s.length;i++){gl=F[s.charAt(i)]||F[' '];w=wide(s.charAt(i));
  for(y=0;y<7;y++){var bits=parseInt(gl.substr(y*2,2),16);for(x=0;x<w;x++){
   var lit=(bits>>((w===3?3:4)-x))&1;if(!lit&&!ghost)continue;
   g.fillStyle=lit?ink:off;g.beginPath();g.arc((ox+x+.5)*pitch,(y+.5)*pitch,pitch*(lit?.42:.16),0,7);g.fill()}}
  ox+=w+1}
 return c}

/* navigation */
var tab='home',sub={plan:iso(new Date()),note:null,kitchen:'week',recipe:null};
var TABS=[['home','Home'],['plan','Plan'],['notes','Notes'],['kitchen','Kitchen'],['read','Read'],['settings','Settings']];
function go(t){flushNote();tab=t;if(t==='kitchen')sub.recipe=null;render();$('main').scrollTop=0}
function render(){
 var n=$('nav'),m=$('main');n.innerHTML='';
 TABS.forEach(function(t){n.appendChild(h('button',{text:t[1],cls:t[0]===tab?'on':'','aria-current':t[0]===tab?'page':null,on:function(){go(t[0])}}))});
 m.innerHTML='';VIEW[tab](m)}
function head(title,kids){return h('div',{cls:'head'},[dots(title,4),h('div',{},kids||[])])}
function empty(t){return h('p',{cls:'dimt',text:t})}

/* tasks */
function dayTasks(day){var today=iso(new Date());
 return S.tasks.filter(function(t){return t.day===day||(day===today&&t.day<today&&!t.done)}).sort(function(a,b){return(a.done?1:0)-(b.done?1:0)})}
function taskRow(t,del){var late=t.day<iso(new Date())&&!t.done,d=new Date(t.day+'T12:00:00');
 return h('div',{cls:'item'+(t.done?' done':'')},[
  h('button',{cls:'tick','aria-label':(t.done?'Mark not done: ':'Mark done: ')+t.t,on:function(){t.done=!t.done;if(t.done)t.day=t.day<iso(new Date())?iso(new Date()):t.day;save();render()}}),
  h('div',{cls:'t'},[t.t,late?h('div',{cls:'dimt sm',text:'From '+WD[d.getDay()]+' '+d.getDate()}):null]),
  del?h('button',{cls:'x',text:'\u00d7','aria-label':'Delete '+t.t,on:function(){drop(S.tasks,t);save();render()}}):null])}
function adder(ph,fn){var i=h('input',{placeholder:ph,'aria-label':ph,autocomplete:'off'});
 function ok(){var v=i.value.trim();if(!v)return;fn(v);save();render();var n=document.querySelector('.add input');if(n)n.focus()}
 i.addEventListener('keydown',function(e){if(e.keyCode===13){e.preventDefault();ok()}});
 return h('div',{cls:'add'},[i,h('button',{cls:'pill',text:'Add',on:ok})])}

/* meals */
var SLOT=[['b','Breakfast'],['l','Lunch'],['d','Dinner']];
function meal(day,s){var m=S.meals[day]&&S.meals[day][s];if(!m)return'';if(m.r){var r=by(S.recipes,m.r);return r?r.name:''}return m.t||''}

/* focus timer */
var actx;
function chime(){try{var A=window.AudioContext||window.webkitAudioContext;if(!actx)actx=new A();[0,.5,1].forEach(function(o){var s=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime+o;s.frequency.value=660;g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+.45);s.connect(g);g.connect(actx.destination);s.start(t);s.stop(t+.46)})}catch(e){}}
function unlock(){try{var A=window.AudioContext||window.webkitAudioContext;if(!actx)actx=new A();if(actx.resume)actx.resume();var s=actx.createOscillator(),g=actx.createGain();g.gain.value=0;s.connect(g);g.connect(actx.destination);s.start(0);s.stop(actx.currentTime+.05)}catch(e){}}
function left(){return S.timer?Math.max(0,Math.ceil((S.timer.end-Date.now())/1000)):S.set.mins*60}
function drawFocus(){var f=$('focus');if(!f)return;var l=left(),tot=(S.timer?S.timer.mins:S.set.mins)*60,c=f.querySelector('.ring'),g=c.getContext('2d'),i,a,gone=S.timer?Math.round((1-l/tot)*60):0;
 g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,310,310);
 for(i=0;i<60;i++){a=i/60*Math.PI*2-Math.PI/2;g.beginPath();g.arc(155+Math.cos(a)*133,155+Math.sin(a)*133,4,0,7);g.fillStyle=i<gone?css('--red'):(S.timer?css('--dim'):css('--line'));g.fill()}
 var m=f.querySelector('.mid');m.innerHTML='';m.appendChild(dots(p2(Math.floor(l/60))+':'+p2(l%60),5));m.appendChild(h('div',{cls:'dimt',text:S.timer?'Tap to stop':'Tap to focus'}))}

function shapeClock(){var d=new Date(),H=d.getHours();if(!S.set.h24)H=H%12||12;return(S.set.h24?p2(H):String(H))+':'+p2(d.getMinutes())}
function drawClock(){var c=$('clock');if(!c)return;var d=new Date(),t=shapeClock(),cols=t.length*6-3,p=Math.max(5,Math.min(18,Math.floor((c.clientWidth-64)/cols)));p=Math.min(p,Math.floor((c.clientHeight-120)/7));
 c.innerHTML='';c.appendChild(dots(t,p,true));
 c.appendChild(h('div',{cls:'date',text:WD[d.getDay()]+', '+d.getDate()+' '+MO[d.getMonth()]}))}

var VIEW={};
VIEW.home=function(m){
 var day=iso(new Date()),ts=dayTasks(day),open=ts.filter(function(t){return!t.done});
 var tl=h('div',{cls:'tile half first'},[h('h2',{text:'Today'})]);
 open.slice(0,4).forEach(function(t){tl.appendChild(taskRow(t))});
 if(!open.length)tl.appendChild(empty(ts.length?'All done.':'Nothing planned yet.'));
 tl.appendChild(h('button',{cls:'more',text:open.length>4?(open.length-4)+' more in Plan':'Open Plan',on:function(){go('plan')}}));
 var ml=h('div',{cls:'tile half'},[h('h2',{text:'Meals'})]),any=false;
 SLOT.forEach(function(s){var v=meal(day,s[0]);if(v)any=true;var mm=S.meals[day]&&S.meals[day][s[0]];
  ml.appendChild(h('button',{cls:'item',style:'width:100%',on:function(){if(mm&&mm.r&&v){tab='kitchen';sub.recipe=mm.r;render()}else pickMeal(day,s)}},[h('div',{cls:'t'},[h('div',{cls:'dimt sm',text:s[1]}),h('div',{text:v||'Choose'})])]))});
 ml.appendChild(h('button',{cls:'more',text:'Open Kitchen',on:function(){go('kitchen')}}));
 var rd=h('div',{cls:'tile half'},[h('h2',{text:'Reading'})]);
 var last=null,k;for(k in S.pos)if(!last||S.pos[k].ts>S.pos[last].ts)last=k;
 if(last){rd.appendChild(h('p',{text:S.pos[last].title,style:'font-size:22px;line-height:1.3'}));rd.appendChild(h('p',{cls:'dimt',text:(S.pos[last].pct||0)+'% read'}));
  rd.appendChild(h('div',{},h('button',{cls:'pill go',text:'Continue',on:function(){openBook(last)}})))}
 else rd.appendChild(empty('Add a book to start reading.'));
 rd.appendChild(h('button',{cls:'more',text:'Open Library',on:function(){go('read')}}));
 var ring=h('canvas',{cls:'ring'});ring.width=620;ring.height=620;ring.style.width='310px';ring.style.height='310px';
 var fo=h('button',{id:'focus',cls:'tile','aria-label':'Focus timer',on:function(){unlock();if(S.timer)S.timer=null;else S.timer={end:Date.now()+S.set.mins*60000,mins:S.set.mins};save();drawFocus()}},[ring,h('div',{cls:'mid'})]);
 m.appendChild(h('div',{id:'home'},[h('div',{id:'clock',cls:'tile'}),fo,tl,ml,rd]));drawClock();drawFocus()};

VIEW.plan=function(m){
 var today=iso(new Date());if(sub.plan<today)sub.plan=today;m.appendChild(head('Plan'));
 var bar=h('div',{cls:'days'}),i;
 for(i=0;i<7;i++)(function(d,n){var k=iso(d),has=dayTasks(k).some(function(t){return!t.done});
  bar.appendChild(h('button',{cls:k===sub.plan?'on':'','aria-label':WD[d.getDay()]+' '+d.getDate(),on:function(){sub.plan=k;render()}},[n?WD[d.getDay()].slice(0,3):'Today',h('b',{text:d.getDate()}),h('i',{cls:has?'has':''})]))})(plus(i),i);
 m.appendChild(bar);
 m.appendChild(adder(sub.plan===today?'Add something for today':'Add something for this day',function(v){S.tasks.push({id:uid(),t:v,day:sub.plan,done:false})}));
 var l=dayTasks(sub.plan);l.forEach(function(t){m.appendChild(taskRow(t,true))});if(!l.length)m.appendChild(empty('Nothing planned. Unfinished tasks move to today on their own.'))};

/* notes */
var noteT;
function flushNote(){if(noteT){clearTimeout(noteT);noteT=null;save()}}
VIEW.notes=function(m){
 S.notes.sort(function(a,b){return b.ts-a.ts});
 if(!by(S.notes,sub.note))sub.note=S.notes[0]?S.notes[0].id:null;
 var cur=by(S.notes,sub.note);
 m.appendChild(head('Notes',[cur?h('button',{cls:'pill',text:'Delete',on:function(){ask('Delete this note?','Delete',function(){drop(S.notes,cur);sub.note=null;save();render()})}}):null,
  h('button',{cls:'pill go',text:'New note',on:function(){flushNote();var n={id:uid(),body:'',ts:Date.now()};S.notes.push(n);sub.note=n.id;save();render();$('note').focus()}})]));
 if(!cur){m.appendChild(empty('No notes yet.'));return}
 var l=h('div',{cls:'l'});
 S.notes.forEach(function(n){var ls=n.body.split('\n'),d=new Date(n.ts);l.appendChild(h('button',{cls:'nl'+(n===cur?' on':''),on:function(){flushNote();sub.note=n.id;render()}},[h('span',{text:ls[0]||'New note'}),h('span',{cls:'dimt sm',text:d.getDate()+' '+MO[d.getMonth()].slice(0,3)})]))});
 var ta=h('textarea',{id:'note','aria-label':'Note',placeholder:'Start writing. The first line becomes the title.',value:cur.body});
 ta.addEventListener('input',function(){cur.body=ta.value;cur.ts=Date.now();l.querySelector('.on span').textContent=ta.value.split('\n')[0]||'New note';clearTimeout(noteT);noteT=setTimeout(function(){noteT=null;save()},400)});
 m.appendChild(h('div',{cls:'split'},[l,h('div',{cls:'r'},ta)]))};

/* kitchen */
function lines(s){return s.split('\n').map(function(x){return x.trim()}).filter(Boolean)}
VIEW.kitchen=function(m){
 var r=by(S.recipes,sub.recipe);if(r)return recipeView(m,r);
 var tabs=[['week','Week'],['recipes','Recipes'],['shop','Shopping']];
 m.appendChild(head('Kitchen',tabs.map(function(t){return h('button',{cls:'pill'+(sub.kitchen===t[0]?' on':''),text:t[1],on:function(){sub.kitchen=t[0];render()}})})));
 if(sub.kitchen==='week'){
  var g=h('div',{cls:'week'},[h('div',{cls:'hd'})]),i;SLOT.forEach(function(s){g.appendChild(h('div',{cls:'hd',text:s[1]}))});
  for(i=0;i<7;i++)(function(d,n){var k=iso(d);g.appendChild(h('div',{cls:n?'':'now',text:n?WD[d.getDay()].slice(0,3)+' '+d.getDate():'Today'}));
   SLOT.forEach(function(s){var v=meal(k,s[0]);g.appendChild(h('button',{cls:v?'':'dimt','aria-label':WD[d.getDay()]+' '+s[1]+': '+(v||'empty'),text:v||'+',on:function(){pickMeal(k,s)}}))})})(plus(i),i);
  m.appendChild(g);m.appendChild(h('div',{style:'margin-top:20px'},h('button',{cls:'pill',text:'Add this week\u2019s ingredients to shopping',on:weekShop})))}
 else if(sub.kitchen==='recipes'){
  m.appendChild(h('div',{style:'margin-bottom:12px'},h('button',{cls:'pill go',text:'New recipe',on:function(){editRecipe(null)}})));
  S.recipes.slice().sort(function(a,b){return a.name.toLowerCase()<b.name.toLowerCase()?-1:1}).forEach(function(x){
   m.appendChild(h('button',{cls:'rec',on:function(){sub.recipe=x.id;render()}},h('div',{cls:'in'},[h('span',{text:x.name}),h('span',{cls:'dimt sm',text:cooked(x)})])))});
  if(!S.recipes.length)m.appendChild(empty('No recipes yet. Add one, then place it in your week.'))}
 else{
  m.appendChild(adder('Add an item',function(v){S.shop.push({id:uid(),t:v,done:false})}));
  S.shop.slice().sort(function(a,b){return(a.done?1:0)-(b.done?1:0)}).forEach(function(x){m.appendChild(h('div',{cls:'item'+(x.done?' done':'')},[h('button',{cls:'tick','aria-label':'Tick '+x.t,on:function(){x.done=!x.done;save();render()}}),h('div',{cls:'t',text:x.t}),h('button',{cls:'x',text:'\u00d7','aria-label':'Delete '+x.t,on:function(){drop(S.shop,x);save();render()}})]))});
  if(S.shop.some(function(x){return x.done}))m.appendChild(h('div',{style:'margin-top:20px'},h('button',{cls:'pill',text:'Clear ticked items',on:function(){S.shop=S.shop.filter(function(x){return!x.done});save();render()}})));
  if(!S.shop.length)m.appendChild(empty('Your list is empty.'))}};
function cooked(r){var c=r.cooked||[];if(!c.length)return'Not cooked yet';var d=new Date(c[c.length-1]);return'Cooked '+c.length+(c.length===1?' time':' times')+', last '+d.getDate()+' '+MO[d.getMonth()].slice(0,3)}
function recipeView(m,r){
 m.appendChild(h('div',{cls:'head'},[h('button',{cls:'pill',text:'Back',on:function(){sub.recipe=null;render()}}),h('div',{},[h('button',{cls:'pill',text:'Edit',on:function(){editRecipe(r)}}),h('button',{cls:'pill go',text:'I cooked this',on:function(){(r.cooked=r.cooked||[]).push(Date.now());save();render();toast('Logged for today')}})])]));
 m.appendChild(h('div',{text:r.name,style:'font-size:34px;line-height:1.2;margin-bottom:6px'}));
 m.appendChild(h('p',{cls:'dimt',text:(r.info?r.info+'. ':'')+cooked(r),style:'margin-bottom:24px'}));
 function list(t,a,num){var b=h('div',{},h('h2',{text:t}));a.forEach(function(x,i){var row=h('div',{cls:'item'});row.appendChild(h('button',{cls:'tick','aria-label':'Tick '+x,on:function(){row.className=/done/.test(row.className)?'item':'item done'}}));row.appendChild(h('div',{cls:'t',text:(num?(i+1)+'. ':'')+x}));b.appendChild(row)});return b}
 m.appendChild(h('div',{cls:'cook'},[list('Ingredients',r.ing),list('Method',r.steps,true)]))}
function editRecipe(r){var n=h('input',{value:r?r.name:''}),i=h('input',{placeholder:'Serves 2, 30 min',value:r?r.info||'':''}),g=h('textarea',{rows:7,placeholder:'One per line',value:r?r.ing.join('\n'):''}),s=h('textarea',{rows:7,placeholder:'One step per line',value:r?r.steps.join('\n'):''});
 sheet(r?'Edit recipe':'New recipe',[h('label',{},['Name',n]),h('label',{},['Servings and time',i]),h('label',{},['Ingredients',g]),h('label',{},['Method',s])],'Save recipe',function(){
  var v=n.value.trim();if(!v){toast('Give the recipe a name first.');return false}
  if(!r){r={id:uid(),cooked:[]};S.recipes.push(r)}r.name=v;r.info=i.value.trim();r.ing=lines(g.value);r.steps=lines(s.value);sub.recipe=r.id;sub.kitchen='recipes';save();render()},
  r?['Delete',function(){ask('Delete '+r.name+'?','Delete',function(){drop(S.recipes,r);sub.recipe=null;save();render()})}]:null)}
function pickMeal(day,s){var d=new Date(day+'T12:00:00'),cur=S.meals[day]&&S.meals[day][s[0]],i=h('input',{placeholder:'Leftovers, eating out\u2026',value:cur&&cur.t||''});
 function put(o){if(!S.meals[day])S.meals[day]={};if(o)S.meals[day][s[0]]=o;else delete S.meals[day][s[0]];save();closeSheet();render()}
 var kids=[];if(S.recipes.length)kids.push(h('div',{cls:'row',style:'margin-bottom:10px'},S.recipes.map(function(r){return h('button',{cls:'pill'+(cur&&cur.r===r.id?' on':''),text:r.name,on:function(){put({r:r.id})}})})));
 kids.push(h('label',{},[S.recipes.length?'Or type a meal':'Type a meal',i]));
 sheet(s[1]+', '+WD[d.getDay()],kids,'Save',function(){var v=i.value.trim();if(v)put({t:v});else if(!(cur&&cur.r))put(null)},cur?['Clear',function(){put(null)}]:null)}
function weekShop(){var count={},order=[],i;for(i=0;i<7;i++){var day=S.meals[iso(plus(i))]||{};SLOT.forEach(function(s){var m=day[s[0]],r=m&&m.r&&by(S.recipes,m.r);if(r)r.ing.forEach(function(x){if(!count[x]){count[x]=0;order.push(x)}count[x]++})})}
 var n=0;order.forEach(function(x){var t=x+(count[x]>1?' (\u00d7'+count[x]+')':'');if(!S.shop.some(function(y){return y.t===t&&!y.done})){S.shop.push({id:uid(),t:t,done:false});n++}});
 save();if(!order.length)return toast('No recipes in this week yet.');sub.kitchen='shop';render();toast(n?n+' items added':'Already on your list')}

/* sheets */
function sheet(title,kids,ok,fn,extra){var b=h('div',{cls:'box',role:'dialog','aria-label':title},[h('h2',{text:title,style:'margin-bottom:18px'})].concat(kids));
 b.appendChild(h('div',{cls:'end'},[extra?h('button',{cls:'pill',text:extra[0],style:'margin-right:auto',on:function(){closeSheet();extra[1]()}}):null,h('button',{cls:'pill',text:'Cancel',on:closeSheet}),ok?h('button',{cls:'pill go',text:ok,on:function(){if(fn()!==false)closeSheet()}}):null]));
 var s=$('sheet');s.innerHTML='';s.appendChild(b);s.hidden=false;s.scrollTop=0}
function closeSheet(){$('sheet').hidden=true;$('sheet').innerHTML='';window.scrollTo(0,0)}
function ask(q,ok,fn){sheet(q,[],ok,function(){setTimeout(fn,0)})}

/* books live in IndexedDB as plain text blocks */
function db(cb){var r;try{r=indexedDB.open('quiet-books',1)}catch(e){return cb(null)}r.onupgradeneeded=function(){r.result.createObjectStore('b',{keyPath:'id'});r.result.createObjectStore('m',{keyPath:'id'})};r.onsuccess=function(){cb(r.result)};r.onerror=function(){cb(null)}}
function getOne(st,id,cb){db(function(d){if(!d)return cb(null);var q=d.transaction(st).objectStore(st).get(id);q.onsuccess=function(){cb(q.result);d.close()};q.onerror=function(){cb(null);d.close()}})}
function shelf(cb){db(function(d){if(!d)return cb(null);var o=[],q=d.transaction('m').objectStore('m').openCursor();q.onsuccess=function(){var c=q.result;if(c){o.push(c.value);c['continue']()}else{cb(o);d.close()}};q.onerror=function(){cb([]);d.close()}})}
function putBook(bk,cb){db(function(d){if(!d)return cb(false);var t=d.transaction(['b','m'],'readwrite');t.objectStore('b').put(bk);t.objectStore('m').put({id:bk.id,title:bk.title,by:bk.by||''});t.oncomplete=function(){cb(true);d.close()};t.onerror=t.onabort=function(){cb(false);d.close()}})}
function delBook(id,cb){db(function(d){if(!d)return cb();var t=d.transaction(['b','m'],'readwrite');t.objectStore('b')['delete'](id);t.objectStore('m')['delete'](id);t.oncomplete=function(){d.close();cb()}})}

/* inflate (RFC 1951), needed to open EPUB files */
function inflate(src,size){var out=new Uint8Array(size),op=0,ip=0,bb=0,bc=0;
 function bits(n){while(bc<n){if(ip>=src.length)throw new Error('Damaged file');bb|=src[ip++]<<bc;bc+=8}var v=bb&((1<<n)-1);bb>>>=n;bc-=n;return v}
 function tree(L){var c=new Uint16Array(16),o=new Uint16Array(16),s=new Uint16Array(L.length),i;for(i=0;i<L.length;i++)c[L[i]]++;c[0]=0;for(i=1;i<16;i++)o[i]=o[i-1]+c[i-1];for(i=0;i<L.length;i++)if(L[i])s[o[L[i]]++]=i;return{c:c,s:s}}
 function sym(t){var code=0,first=0,idx=0,l;for(l=1;l<16;l++){code|=bits(1);var n=t.c[l];if(code-n<first)return t.s[idx+(code-first)];idx+=n;first=(first+n)<<1;code<<=1}throw new Error('Damaged file')}
 var LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LX=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DX=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],OR=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],last,i;
 do{last=bits(1);var ty=bits(2),lt,dt,L;
  if(ty===0){bb=0;bc=0;var n=src[ip]|src[ip+1]<<8;ip+=4;if(op+n>size)throw new Error('Damaged file');out.set(src.subarray(ip,ip+n),op);op+=n;ip+=n;continue}
  if(ty===3)throw new Error('Damaged file');
  if(ty===1){L=[];for(i=0;i<288;i++)L.push(i<144?8:i<256?9:i<280?7:8);lt=tree(L);L=[];for(i=0;i<30;i++)L.push(5);dt=tree(L)}
  else{var nl=bits(5)+257,nd=bits(5)+1,nc=bits(4)+4,C=[];for(i=0;i<19;i++)C[i]=0;for(i=0;i<nc;i++)C[OR[i]]=bits(3);var ct=tree(C);L=[];
   while(L.length<nl+nd){var s=sym(ct),pv,rp;if(s<16){L.push(s);continue}if(s===16){pv=L[L.length-1];rp=3+bits(2)}else{pv=0;rp=s===17?3+bits(3):11+bits(7)}while(rp--)L.push(pv)}
   lt=tree(L.slice(0,nl));dt=tree(L.slice(nl,nl+nd))}
  for(;;){var y=sym(lt);if(y<256){if(op>=size)throw new Error('Damaged file');out[op++]=y}else if(y===256)break;else{y-=257;var len=LB[y]+bits(LX[y]),ds=sym(dt),dist=DB[ds]+bits(DX[ds]);if(dist>op||op+len>size)throw new Error('Damaged file');while(len--){out[op]=out[op-dist];op++}}}
 }while(!last);return out}
function utf8(u){if(window.TextDecoder)return new TextDecoder('utf-8').decode(u);var s='',i;for(i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return decodeURIComponent(escape(s))}
function unzip(buf){var u=new Uint8Array(buf),v=new DataView(buf),e=u.length-22,files={},i;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw new Error('This is not a valid EPUB file.');
 var n=v.getUint16(e+10,true),p=v.getUint32(e+16,true);
 for(i=0;i<n;i++){var nl=v.getUint16(p+28,true);files[utf8(u.subarray(p+46,p+46+nl))]={m:v.getUint16(p+10,true),c:v.getUint32(p+20,true),z:v.getUint32(p+24,true),o:v.getUint32(p+42,true)};p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true)}
 return{has:function(k){return!!files[k]},text:function(k){var f=files[k];if(!f)throw new Error('This EPUB is missing a file.');if(f.z>2e7)throw new Error('A chapter in this book is too large.');var s=f.o+30+v.getUint16(f.o+26,true)+v.getUint16(f.o+28,true),d=u.subarray(s,s+f.c);return utf8(f.m===8?inflate(d,f.z):d)}}}
function xml(t,ty){var d=new DOMParser().parseFromString(t,ty);return d.getElementsByTagName('parsererror').length?null:d}
var BLOCK=/^(p|div|h[1-6]|li|blockquote|section|article|ul|ol|table|tr|pre|dd|dt|dl|figure|figcaption|header|footer|main|aside|center)$/;
function blocks(root){var o=[],buf='';
 function flush(tag){var t=buf.replace(/[ \t\r\n]+/g,' ').trim();buf='';if(t)o.push(/^h[1-6]$/.test(tag||'')?['h',t]:['p',t])}
 (function walk(n,tag){for(var c=n.firstChild;c;c=c.nextSibling){if(c.nodeType===3||c.nodeType===4)buf+=c.nodeValue;else if(c.nodeType===1){var g=(c.localName||'').toLowerCase();if(/^(script|style|head|svg|img|audio|video)$/.test(g))continue;if(g==='br'){buf+=' ';continue}if(BLOCK.test(g)){flush(tag);walk(c,g);flush(/^h/.test(tag||'')?tag:g)}else walk(c,tag)}}})(root,'');flush();return o}
function norm(p){var o=[];p.split('/').forEach(function(x){if(x==='..')o.pop();else if(x&&x!=='.')o.push(x)});return o.join('/')}
function tags(d,n){return[].slice.call(d.getElementsByTagNameNS('*',n))}
function epub(buf,name){var z=unzip(buf);if(z.has('META-INF/rights.xml')||z.has('META-INF/sinf.xml'))throw new Error('This book is copy-protected, so it only opens in the store\u2019s own app.');
 var c=xml(z.text('META-INF/container.xml'),'application/xml'),path=c&&tags(c,'rootfile')[0].getAttribute('full-path'),opf=path&&xml(z.text(path),'application/xml');if(!opf)throw new Error('This EPUB could not be read.');
 var base=path.indexOf('/')>0?path.replace(/[^\/]+$/,''):'',man={},ch=[];tags(opf,'item').forEach(function(x){man[x.getAttribute('id')]=x.getAttribute('href')});
 tags(opf,'itemref').forEach(function(r){var hr=man[r.getAttribute('idref')];if(!hr)return;var f=norm(base+decodeURIComponent(hr.split('#')[0]));if(!z.has(f))return;var t=z.text(f),d=xml(t,'application/xhtml+xml')||new DOMParser().parseFromString(t.replace(/<(title|script|style|a|p|div|span|i|b|em)(\s[^>]*)?\/>/gi,'<$1$2></$1>'),'text/html'),b=tags(d,'body')[0];if(b){b=blocks(b);if(b.length)ch.push(b)}});
 if(!ch.length)throw new Error('No readable text found. It may be copy-protected or made of images.');
 var ti=tags(opf,'title')[0],au=tags(opf,'creator')[0];return{title:ti&&ti.textContent.trim()||name,by:au?au.textContent.trim():'',ch:ch}}
function plain(buf,name){var t=utf8(new Uint8Array(buf)).replace(/^\ufeff/,'').replace(/\r\n?/g,'\n'),ps=/\n\s*\n/.test(t)?t.split(/\n\s*\n/):t.split('\n'),ch=[],cur=[];
 ps.forEach(function(p){p=p.replace(/\s+/g,' ').trim();if(!p)return;var hd=p.length<80&&/^(chapter|part|book|prologue|epilogue)\b/i.test(p);if((hd&&cur.length>3)||cur.length>=300){ch.push(cur);cur=[]}cur.push([hd?'h':'p',p])});
 if(cur.length)ch.push(cur);if(!ch.length)throw new Error('This file is empty.');return{title:name,by:'',ch:ch}}
function addBook(buf,file,done){var name=file.replace(/\.[^.]+$/,''),b;
 try{if(/\.epub$/i.test(file))b=epub(buf,name);else if(/\.txt$/i.test(file))b=plain(buf,name);else throw new Error('Only EPUB and TXT files work here. Open PDFs in iBooks.')}catch(e){toast(e.message||'That file could not be opened.');return done&&done(false)}
 b.id='b'+uid();b.len=b.ch.map(function(c){return c.reduce(function(a,x){return a+x[1].length},0)});
 putBook(b,function(ok){toast(ok?'Added '+b.title:'Not enough space for this book.');if(done)done(ok)})}

VIEW.read=function(m){
 var f=h('input',{type:'file','aria-hidden':'true',tabindex:'-1',style:'position:absolute;left:-9999px;width:1px'});f.addEventListener('change',function(){var x=f.files[0];if(!x)return;toast('Adding book\u2026');var r=new FileReader();r.onload=function(){addBook(r.result,x.name,function(){if(tab==='read')render()})};r.onerror=function(){toast('That file could not be opened.')};r.readAsArrayBuffer(x)});
 m.appendChild(head('Library',[h('button',{cls:'pill go',text:'Add book',on:function(){f.click()}})]));m.appendChild(f);
 var box=h('div');m.appendChild(box);
 shelf(function(l){if(!l){box.appendChild(empty('Book storage is not available in this browser.'));return}
  l.sort(function(a,b){return((S.pos[b.id]||{}).ts||0)-((S.pos[a.id]||{}).ts||0)});
  l.forEach(function(b){var p=S.pos[b.id];box.appendChild(h('div',{cls:'item'},[h('button',{cls:'t',on:function(){openBook(b.id)}},[h('div',{text:b.title,style:'font-size:20px'}),h('div',{cls:'dimt sm',text:(b.by?b.by+', ':'')+(p?p.pct+'% read':'not started')})]),h('button',{cls:'x',text:'\u00d7','aria-label':'Remove '+b.title,on:function(){ask('Remove '+b.title+' from this iPad?','Remove',function(){delBook(b.id,function(){delete S.pos[b.id];save();render()})})}})]))});
  if(!l.length)box.appendChild(empty('No books yet. Tap Add book and choose an EPUB or TXT file from iCloud Drive. Books stay on the iPad after you add them.'))})};

/* reader */
var R=null;
function openBook(id){getOne('b',id,function(b){if(!b)return toast('That book is no longer on this iPad.');var p=S.pos[id]||{c:0,i:0};R={b:b,c:Math.min(p.c,b.ch.length-1),bars:false};$('reader').hidden=false;drawReader(p.i)})}
function where(){var pg=$('page'),k=pg.querySelector('.txt').children,t=pg.scrollTop+60,i;for(i=0;i<k.length;i++)if(k[i].offsetTop+k[i].offsetHeight>t)return i;return 0}
function mark(){if(!R)return;var i=where(),ch=R.b.ch[R.c],done=0,all=0,j,pg=$('page');for(j=0;j<R.b.len.length;j++){all+=R.b.len[j];if(j<R.c)done+=R.b.len[j]}for(j=0;j<i&&j<ch.length;j++)done+=ch[j][1].length;
 var pct=Math.floor(done/all*100);if(R.c===R.b.ch.length-1&&pg.scrollTop+pg.clientHeight>=pg.scrollHeight-20)pct=100;S.pos[R.b.id]={c:R.c,i:i,pct:pct,title:R.b.title,ts:Date.now()};save();$('pct').textContent=pct+'%'}
function chap(n){if(n<0||n>=R.b.ch.length)return;R.c=n;drawReader(0)}
var scT;
function drawReader(at){
 var r=$('reader'),tx=h('div',{cls:'txt',style:'font-size:'+S.set.size+'px'}),pg=h('div',{id:'page',tabindex:'0'},tx);r.className=S.set.look;r.innerHTML='';
 R.b.ch[R.c].forEach(function(b){tx.appendChild(h(b[0]==='h'?'h2':'p',{text:b[1]}))});
 if(R.c<R.b.ch.length-1)tx.appendChild(h('button',{cls:'pill',text:'Next chapter',style:'border-color:currentColor;margin-top:20px;font-family:-apple-system,Helvetica,sans-serif;font-size:17px',on:function(e){e.stopPropagation();chap(R.c+1)}}));
 pg.addEventListener('scroll',function(){clearTimeout(scT);scT=setTimeout(mark,250)});
 pg.addEventListener('click',function(e){var w=pg.clientWidth,st=pg.clientHeight-90;if(e.clientX>w*.7){if(pg.scrollTop+pg.clientHeight>=pg.scrollHeight-4)chap(R.c+1);else pg.scrollTop+=st}else if(e.clientX<w*.3){if(pg.scrollTop<=0&&R.c>0){chap(R.c-1);$('page').scrollTop=1e7}else pg.scrollTop-=st}else{R.bars=!R.bars;bars()}});
 r.appendChild(pg);r.appendChild(h('div',{id:'pct'}));r.appendChild(h('div',{id:'rtop',cls:'bar'}));r.appendChild(h('div',{id:'rbot',cls:'bar'}));
 var el=tx.children[at||0];pg.scrollTop=at&&el?el.offsetTop-56:0;bars();mark()}
function bars(){var a=$('rtop'),b=$('rbot');a.hidden=b.hidden=!R.bars;if(!R.bars)return;a.innerHTML='';b.innerHTML='';
 a.appendChild(h('button',{cls:'pill',text:'Close',on:function(){mark();R=null;$('reader').hidden=true;$('reader').innerHTML='';shade();render()}}));
 a.appendChild(h('div',{cls:'ti',text:R.b.title}));
 a.appendChild(h('div',{},[h('button',{cls:'pill',text:'Previous',on:function(){chap(R.c-1)}}),h('button',{cls:'pill',text:'Next',on:function(){chap(R.c+1)}})]));
 function size(d){S.set.size=Math.max(15,Math.min(36,S.set.size+d));save();drawReader(where())}
 b.appendChild(h('div',{},[h('button',{cls:'pill',text:'A\u2212','aria-label':'Smaller text',on:function(){size(-2)}}),h('button',{cls:'pill',text:'A+','aria-label':'Larger text',on:function(){size(2)}})]));
 b.appendChild(h('div',{},[['amber','Amber'],['grey','Dark'],['paper','Paper']].map(function(l){return h('button',{cls:'pill'+(S.set.look===l[0]?' on':''),text:l[1],on:function(){S.set.look=l[0];save();drawReader(where())}})})));
 b.appendChild(h('label',{cls:'row sm'},['Dim\u00a0',dimmer()]))}
function dimmer(){var i=h('input',{type:'range',min:0,max:80,value:S.set.dim,'aria-label':'Night dimming'});i.addEventListener('input',function(){S.set.dim=+i.value;$('shade').style.opacity=S.set.dim/100});i.addEventListener('change',function(){save();setTimeout(shade,1200)});return i}

/* night hours */
function isNight(){var H=new Date().getHours(),a=+S.set.from,b=+S.set.to;return a===b?false:a<b?H>=a&&H<b:H>=a||H<b}
function shade(){var n=isNight(),was=/night/.test(document.body.className);document.body.classList[n?'add':'remove']('night');$('shade').style.opacity=n?S.set.dim/100:0;return n!==was}

VIEW.settings=function(m){m.appendChild(head('Settings'));
 function group(t,note,kids){m.appendChild(h('div',{style:'max-width:680px;margin-bottom:32px'},[h('h2',{text:t}),note?h('p',{cls:'dimt',text:note}):null].concat(kids)))}
 function opt(k,vals){return h('div',{cls:'row'},vals.map(function(v){return h('button',{cls:'pill'+(S.set[k]===v[0]?' on':''),text:v[1],on:function(){S.set[k]=v[0];save();shade();render()}})}))}
 function hr(n){return(n%12||12)+(n<12?' am':' pm')}
 group('Clock','',[opt('h24',[[false,'12 hour'],[true,'24 hour']])]);
 group('Focus timer','',[opt('mins',[[15,'15 min'],[25,'25 min'],[45,'45 min'],[60,'60 min']])]);
 group('Night mode','The screen turns amber and dims during these hours.',[h('p',{text:'Starts'}),opt('from',[20,21,22,23,0].map(function(n){return[n,hr(n)]})),h('p',{text:'Ends'}),opt('to',[5,6,7,8].map(function(n){return[n,hr(n)]})),h('div',{cls:'row'},['Dimming\u00a0\u00a0',dimmer()])]);
 group('Backup','Everything lives only on this iPad. Copy the backup text somewhere safe now and then. Books are not included.',[h('div',{cls:'row'},[
  h('button',{cls:'pill go',text:'Copy or paste backup',on:function(){flushNote();var t=h('textarea',{rows:9,value:pack(),autocorrect:'off',autocapitalize:'off'});sheet('Backup text',[h('label',{},['Copy this somewhere safe, or paste an old backup here and restore it',t])],'Restore this text',function(){var v=t.value;setTimeout(function(){restore(v)},0)})}})])]);
 var ac=window.applicationCache,ready=ac&&ac.status!==0;
 group('Offline','',[h('p',{cls:'dimt',text:!storageOK?'Storage is blocked. Turn off Private Browsing in Safari.':ready?'Saved on this iPad. It opens without Wi-Fi.':'Not saved for offline use yet. Stay on Wi-Fi, close the app and open it again.'}),ac&&ac.status===4?h('button',{cls:'pill go',text:'Install update',on:function(){try{ac.swapCache()}catch(e){}location.reload()}}):null])};
function pack(){return JSON.stringify(S)}
function good(d){function arr(a,f){return a instanceof Array&&a.every(function(x){return x&&typeof x==='object'&&typeof x.id==='string'&&f(x)})}function str(x){return typeof x==='string'}
 return d&&arr(d.tasks,function(x){return str(x.t)&&str(x.day)})&&arr(d.notes,function(x){return str(x.body)})&&arr(d.recipes,function(x){return str(x.name)&&x.ing instanceof Array&&x.ing.every(str)&&x.steps instanceof Array&&x.steps.every(str)})&&arr(d.shop,function(x){return str(x.t)})&&d.meals&&typeof d.meals==='object'&&d.set&&typeof d.set==='object'}
function restore(t){var d;try{d=JSON.parse(t)}catch(e){}if(!good(d))return toast('That is not a Quiet backup.');ask('Replace everything on this iPad with the backup?','Replace',function(){var p=S.pos;merge(d);S.pos=p;S.timer=null;save();shade();render();toast('Backup restored')})}

/* clockwork */
var lastMin='',lastDay=iso(new Date());
setInterval(function(){var t=shapeClock(),day=iso(new Date());
 if(S.timer&&S.timer.end<=Date.now()){S.timer=null;save();chime();toast('Focus time is up');drawFocus()}
 if(S.timer)drawFocus();
 if(t!==lastMin){lastMin=t;var busy=document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName),flip=shade();if((flip||day!==lastDay)&&!R&&!busy&&$('sheet').hidden){lastDay=day;render()}else drawClock()}
},1000);
document.addEventListener('focusout',function(){setTimeout(function(){if(!/INPUT|TEXTAREA/.test((document.activeElement||{}).tagName||''))window.scrollTo(0,0)},60)});
document.addEventListener('keydown',function(e){document.body.classList.add('kb');if(e.keyCode===27&&!$('sheet').hidden)closeSheet()});
document.addEventListener('touchstart',function(){document.body.classList.remove('kb')});
window.addEventListener('resize',function(){drawClock()});
window.addEventListener('pagehide',flushNote);
if(window.applicationCache)['cached','updateready','noupdate'].forEach(function(n){applicationCache.addEventListener(n,function(){if(tab==='settings')render()})});
shade();render();if(!storageOK)toast('Storage is blocked. Turn off Private Browsing.');
})();
