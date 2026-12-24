const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),nav=$('nav')
const pages={home:'首页',journal:'日记',photos:'影集',calendar:'日历',places:'足迹',dreams:'愿望',settings:'设置'}
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const pad=n=>String(n).padStart(2,'0'),today=()=>new Date().toLocaleDateString('sv-SE')
const sample=['星空之下','山巅之上','湖边小屋','午夜街头'].map((title,i)=>({id:'demo'+i,title,date:['2026-07-19','2026-10-04','2026-08-15','2026-06-01'][i],place:['山谷','山脊','湖畔','城市'][i],body:['关掉手电，等了十分钟，银河慢慢浮了出来。','天亮前出发，最后一段路一直在雾里。站上山脊，风把云吹开了，才看见脚下走过的路。','湖上的第一班船还没开。木屋旁边的水面静得像一块玻璃。','最后一班地铁开走了。沿着霓虹灯走回家，路过一家还亮着灯的小店。'][i],photo:i+'.jpg',mood:'示例'}))
let db,state,entries,slide=0,month=today().slice(0,7)
const req=indexedDB.open('orbit-life-v1',1)
req.onupgradeneeded=()=>req.result.createObjectStore('data')
req.onerror=()=>main.innerHTML='<section>请开启浏览器的本地存储。</section>'
req.onsuccess=()=>{db=req.result;let r=db.transaction('data').objectStore('data').get('life');r.onsuccess=()=>{state=r.result||{items:[],wishes:[],demo:true};render()}}
function save(s,to){let t=db.transaction('data','readwrite');t.objectStore('data').put(s,'life');t.onabort=()=>alert('保存失败，请检查存储空间');t.oncomplete=()=>{state=s;modal.close();slide=0;if(to&&location.hash!=='#'+to)location.hash=to;else render()}}
function cards(list){return list.length?'<div class="grid">'+list.map(e=>'<a class="card" href="#read/'+e.id+'"><img loading="lazy" src="'+(e.photo||'0.jpg')+'" alt=""><small>'+esc(e.date)+' · '+esc(e.mood)+'</small><h2>'+esc(e.title)+'</h2>'+esc(e.place)+'</a>').join('')+'</div>':'<p>这里还没有记录。</p><button onclick="edit()">＋ 写一篇日记</button>'}
function hero(n=0){let l=entries.filter(e=>e.photo);if(!l.length)l=[{title:'生活轨迹',photo:'1.jpg'}]
slide=(slide+n+l.length)%l.length;let e=l[slide]
$('.hero').innerHTML=`<img alt="" src="${e.photo}"><div class="caption"><span class="label">${e.mood==='示例'?'FIELD NOTES　 /　 示例手记': 'LIFE JOURNAL　 /　 '+esc(e.date||'今日')}</span><h1>${esc(e.title)}</h1><button onclick="${e.id?"location.hash='read/"+e.id+"'":"edit()"}">${e.id?'阅读手记':'开始记录'}　　→</button></div><div class="base"><div class="controls"><button aria-label="上一张" onclick="hero(-1)">←</button><button aria-label="下一张" onclick="hero(1)">→</button> <small>${pad(slide+1)}</small><div class="bar"><i style="width:${100*(slide+1)/l.length}%"></i></div><small>${pad(l.length)}</small></div><a class="down" aria-label="最近记录" onclick="document.getElementById('recent').scrollIntoView({behavior:'smooth'})">⌄</a><span class="label">${esc(e.place||'ORBIT')}　 ${esc(e.date||'')}</span></div>`}
function render(){
 if(!state)return
 modal.close();nav.classList.remove('open');scrollTo(0,0)
 entries=[...state.items].sort((a,b)=>b.date.localeCompare(a.date)).concat(state.demo?[sample[1],sample[2],sample[0],sample[3]]:[])
 let [p,id]=location.hash.slice(1).split('/');if(!Object.hasOwn(pages,p)&&p!=='read')p='home'
 nav.innerHTML=Object.entries(pages).map(([k,v])=>'<a class="'+(p===k?'on':'')+'" href="#'+k+'">'+v+'</a>').join('')
 document.title='ORBIT · '+(pages[p]||'手记')
 if(p==='home'){main.innerHTML='<div class="hero"></div><section id="recent"><small>RECENT STORIES</small><h1>最近记录</h1>'+cards(entries.slice(0,6))+'</section>';hero();return}
 main.innerHTML='<section><small>ORBIT　 /　 '+p.toUpperCase()+'</small><h1>'+ (pages[p]||'')+'</h1><div id="view"></div></section>'
 let v=$('#view')
 if(p==='read'){
 let e=entries.find(x=>x.id===id);if(!e){v.innerHTML='<a href="#journal">返回日记</a>';return}
 v.innerHTML=`<article><a href="#journal">← 日记</a><h1>${esc(e.title)}</h1><p>${esc([e.date,e.place,e.mood].filter(Boolean).join('　·　'))}</p>${e.photo?'<img src="'+e.photo+'" alt="">':''}<p>${esc(e.body)}</p>${sample.includes(e)?'<button onclick="edit()">写自己的故事</button>':'<div class="row"><button id="mod">编辑</button><button id="fav">'+(e.star?'取消收藏':'收藏')+'</button><button id="del">删除</button></div>'}</article>`
 if(!sample.includes(e)){$('#mod').onclick=()=>edit(e);$('#fav').onclick=()=>save({...state,items:state.items.map(x=>x===e?{...x,star:!x.star}:x)});$('#del').onclick=()=>confirm('删除这条记录和照片？')&&save({...state,items:state.items.filter(x=>x!==e)},'journal')}
 }
 if(p==='journal'||p==='photos'){
 v.innerHTML='<div class="row"><input id="q" placeholder="搜索标题、正文、地点、心情"><button id="stars">★ 收藏</button><button id="order">最新在前</button></div><div id="results"></div>'
 let star=false,rev=false;function filter(){let l=entries.filter(e=>(p==='journal'||e.photo)&&(!star||e.star)&&[e.title,e.body,e.mood,e.place].join(' ').toLowerCase().includes($('#q').value.toLowerCase()));$('#results').innerHTML=cards(rev?l.reverse():l)}
 $('#q').oninput=filter;$('#stars').onclick=function(){star=!star;this.classList.toggle('active',star);filter()};$('#order').onclick=function(){rev=!rev;this.textContent=rev?'最早在前':'最新在前';filter()};filter()}
 if(p==='places'){let places=[...new Set(entries.map(e=>e.place).filter(Boolean))];v.innerHTML='<p>去过 '+places.length+' 个地点'+(state.demo?'（含示例）':'')+'</p><div class="row"></div><div id="results"></div>';for(let a of ['全部',...places]){let b=document.createElement('button');b.textContent=a;b.onclick=()=>{v.querySelectorAll('button').forEach(x=>x.classList.remove('active'));b.classList.add('active');$('#results').innerHTML=cards(entries.filter(e=>b===v.querySelector('button')||a===e.place))};$('.row').append(b)}v.querySelector('button').click()}
 if(p==='calendar')calendar()
 if(p==='dreams'){v.innerHTML='<form class="row"><input required maxlength="150" placeholder="下一件想做的事"><button class="primary">添加愿望</button></form><p>已完成 '+state.wishes.filter(w=>w.done).length+' / '+state.wishes.length+'</p>'+state.wishes.map((w,i)=>`<div class="line"><button aria-label="切换完成" onclick="wish(${i})">${w.done?'✓':'○'}</button><span style="text-decoration:${w.done?'line-through':'none'}">${esc(w.name)}</span><button onclick="wish(${i},true)">删除</button></div>`).join('');$('form').onsubmit=e=>{e.preventDefault();let name=$('form input').value.trim();if(name)save({...state,wishes:[...state.wishes,{name,done:false}]})}}
 if(p==='settings')settings(v)
}
function wish(i,del){let wishes=state.wishes.slice();if(del){if(!confirm('删除愿望？'))return;wishes.splice(i,1)}else wishes[i]={...wishes[i],done:!wishes[i].done};save({...state,wishes})}
function calendar(){let [y,m]=month.split('-').map(Number),l=entries.filter(e=>e.date.startsWith(month)),v=$('#view')
 v.innerHTML='<div class="row"><button id="prev">←</button><input type="month" value="'+month+'"><button id="next">→</button><button id="now">本月</button></div><div class="calendar">'+[...'一二三四五六日'].map(x=>'<span>'+x+'</span>').join('')+'</div><div id="results">'+cards(l)+'</div>'
 function jump(d){let a=new Date(y,m-1+d,1);month=a.getFullYear()+'-'+pad(a.getMonth()+1);calendar()}
 $('#prev').onclick=()=>jump(-1);$('#next').onclick=()=>jump(1);$('#now').onclick=()=>{month=today().slice(0,7);calendar()};$('input').onchange=e=>{if(e.target.value){month=e.target.value;calendar()}}
 for(let i=1;i<=new Date(y,m,0).getDate();i++){let b=document.createElement('button'),d=month+'-'+pad(i),list=l.filter(e=>e.date===d);b.textContent=i;if(i===1)b.style.gridColumn=new Date(y,m-1,1).getDay()||7;if(list.length)b.className='marked';b.onclick=()=>{$('.calendar .active')?.classList.remove('active');b.classList.add('active');$('#results').innerHTML=list.length?cards(list):'<button id="newday">记录 '+d+'</button>';if(!list.length)$('#newday').onclick=()=>edit({date:d})};$('.calendar').append(b)}}
window.onhashchange=render
function edit(e={}){
 if(!state)return
 modal.innerHTML=`<form><div class="row"><strong>${e.id?'编辑日记':'写记录'}</strong><button type="button" onclick="modal.close()">关闭</button></div>
 <input required maxlength="90" name="title" placeholder="给今天起个标题"><label>日期<input type="date" name="date" required></label><div class="row"><input name="place" placeholder="地点"><input name="mood" placeholder="心情"></div><textarea name="body" placeholder="发生了什么？"></textarea><label>照片（可选，自动压缩）<input type="file" accept="image/*" name="image"></label>${e.photo?'<button type="button" id="remove">移除原照片</button>':''}<p>仅保存在当前浏览器，请定期在设置里备份。</p><button class="primary">保存记录</button></form>`
 let f=modal.querySelector('form'),photo=e.photo||''
 for(let k of ['title','body','date','mood','place'])f.elements[k].value=e[k]||(k==='date'?today():'')
 if(photo)$('#remove').onclick=function(){photo='';this.remove()}
 f.onsubmit=async event=>{event.preventDefault();let data=new FormData(f),file=data.get('image');data.delete('image')
 if(!data.get('title').trim())return alert('请填写标题')
 if(file.size)try{let img=await createImageBitmap(file),c=document.createElement('canvas'),s=Math.min(1,2000/Math.max(img.width,img.height));c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);photo=c.toDataURL('image/jpeg',.87);img.close()}catch{return alert('无法读取照片，请换用 JPG 或 PNG')}
 let item={...e,...Object.fromEntries(data),photo,id:e.id||crypto.randomUUID()}
 save({...state,items:[item,...state.items.filter(x=>x!==e)]},'read/'+item.id)}
 modal.showModal()
}
function settings(v){
 v.innerHTML=`<h2>本机档案</h2><p>${state.items.length} 篇日记　·　${state.items.filter(e=>e.photo).length} 张照片　·　${state.wishes.length} 个愿望</p><p>本站公开访问。个人记录仅存于本浏览器的 IndexedDB，没有登录或云同步。清除网站数据、使用隐私窗口或更换设备可能使记录不可用。同一浏览器用户可以查看。请妥善保管未加密的备份。</p><div class="row"><button id="demo">${state.demo?'隐藏':'显示'}示例手记</button><button id="backup">导出完整备份</button></div><label>从 JSON 备份恢复（覆盖本机记录）<input type="file" accept=".json" id="restore"></label><p>示例影像来自 Unsplash。日记和愿望为个人独立空间。</p>`
 $('#demo').onclick=()=>save({...state,demo:!state.demo})
 $('#backup').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}));a.download='orbit-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
 $('#restore').onchange=async ev=>{try{let s=JSON.parse(await ev.target.files[0].text())
 if(typeof s.demo!=='boolean'||!Array.isArray(s.items)||!Array.isArray(s.wishes)||!s.wishes.every(w=>typeof w.name==='string'&&typeof w.done==='boolean')||!s.items.every(e=>typeof e.id==='string'&&/^[a-f0-9-]{36}$/.test(e.id)&&['date','title','body','place','mood','photo'].every(k=>typeof e[k]==='string')&&/^\d{4}-\d\d-\d\d$/.test(e.date)&&(!e.photo||/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(e.photo)))||new Set(s.items.map(x=>x.id)).size!==s.items.length)throw Error()
 if(confirm('恢复 '+s.items.length+' 篇日记、'+s.wishes.length+' 个愿望并覆盖当前记录？'))save(s)
 }catch{alert('备份格式不正确')}}
}
