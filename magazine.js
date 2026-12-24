const pictures=e=>[e.photo,...(e.album||[])].filter(Boolean)
const dateText=e=>esc(e.date.replaceAll('-',' . '))
const byline=e=>[dateText(e),esc(e.place),esc(e.mood)].filter(Boolean).join('　 /　 ')
function feature(n=0){
 const list=entries.length?entries:[{title:'生活轨迹',date:today(),photo:'1.jpg'}]
 slide=(slide+n+list.length)%list.length
 const e=list[slide],root=$('.hero')
 root.innerHTML=`
 <img src="${e.photo||e.album?.[0]||'0.jpg'}" alt="">
 <div class="caption">
 <span class="issue">N° ${pad(slide+1)}　 /　 ${sample.includes(e)?'示例手记':'生活手记'}</span>
 <h1>${esc(e.title)}</h1>
 <div class="teaser">${esc(e.body?.split('\n').find(t=>t.trim())||'')}</div>
 <button id="openNote">${e.id?'阅读手记':'开始记录'}　　　　↗</button>
 </div>
 <div class="base"><div class="controls"><button aria-label="上一张" id="back">←</button><button aria-label="下一张" id="forward">→</button><small>${pad(slide+1)}　/　${pad(list.length)}</small></div>
 <a class="down" aria-label="往下浏览">↓</a>
 <div class="strip">${Array.from({length:Math.min(list.length,4)},(_,i)=>{
 const k=(Math.floor(slide/4)*4+i)%list.length
 return '<button data-index="'+k+'" class="'+(k===slide?'selected':'')+'" aria-label="'+esc(list[k].title)+'"><img src="'+(pictures(list[k])[0]||'0.jpg')+'" alt=""></button>'
 }).join('')}</div></div>`
 $('#openNote').onclick=()=>e.id?location.hash='read/'+e.id:edit()
 $('#back').onclick=()=>feature(-1)
 $('#forward').onclick=()=>feature(1)
 $('.down').onclick=()=>$('#recent').scrollIntoView({behavior:'smooth'})
 root.querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>feature(Number(b.dataset.index)-slide))
 swipe(root,feature)
}
function swipe(el,move){
 let x,y
 el.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY}
 el.ontouchend=e=>{const dx=x-e.changedTouches[0].clientX;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(y-e.changedTouches[0].clientY)*2)move(Math.sign(dx))}
}
function archive(){
 const list=entries.slice().sort((a,b)=>b.date.localeCompare(a.date))
 const groups=[...new Set(list.map(e=>e.date.slice(0,7)))]
 $('#recent').innerHTML='<small>THE ARCHIVE　 /　 生活年表</small><div class="archHead"><h1>时光索引</h1><a href="#journal">全部日记　↗</a></div>'+
 (groups.length?groups.map(g=>'<div class="era"><strong>'+g.replace('-',' · ')+'</strong><div>'+list.filter(e=>e.date.startsWith(g)).map(e=>`<a href="#read/${e.id}"><small>${e.date.slice(-2)} 日</small><img loading="lazy" src="${pictures(e)[0]||'0.jpg'}" alt=""><b>${esc(e.title)}</b><span>${esc(e.place)}</span>↗</a>`).join('')+'</div></div>').join(''):cards([]))
}
function storyHTML(e){
 return `<div class="spread" ${e.photo?'':'data-plain'}>
 ${e.photo?'<img src="'+e.photo+'" alt="">':''}
 <div><span class="issue">ORBIT　 /　 ${sample.includes(e)?'示例手记':'生活手记'}</span><h1>${esc(e.title||'未命名手记')}</h1><small>${byline(e)}</small></div></div>
 <div class="copy"><p>${esc(e.body)}</p></div>
 <div class="sequence">${(e.album||[]).map((src,i)=>'<button data-shot="'+i+'"><img loading="lazy" alt="照片 '+(i+1)+'" src="'+src+'"></button>').join('')}</div>`
}
function readEntry(e){
 const next=entries[(entries.indexOf(e)+1)%entries.length]
 main.innerHTML='<div class="reading">'+storyHTML(e)+'<div class="endnote"><div class="row"><a href="#journal">← 日记</a>'+(sample.includes(e)?'<button onclick="edit()">写自己的故事</button>':'<button id="mod">编辑</button><button id="fav">'+(e.star?'取消收藏':'收藏')+'</button><button id="del">删除</button>')+'</div>'+
 (next===e?'':'<a class="next" href="#read/'+next.id+'"><small>UP NEXT　 /　 下一篇</small><h2>'+esc(next.title)+'　→</h2></a>')+'</div></div>'
 main.querySelectorAll('[data-shot]').forEach(b=>b.onclick=()=>lightbox(e.album.map(src=>({src,e})),+b.dataset.shot))
}
function gallery(list){
 const frames=list.flatMap(e=>pictures(e).map(src=>({src,e})))
 const out=$('#results')
 out.innerHTML=frames.length?'<div class="wall">'+frames.map(({src,e},i)=>`<button data-shot="${i}"><img loading="lazy" src="${src}" alt="${esc(e.title)}"><span>${esc(e.title)}　 /　 ${dateText(e)}</span></button>`).join('')+'</div>':cards([])
 out.querySelectorAll('button[data-shot]').forEach(b=>b.onclick=()=>lightbox(frames,+b.dataset.shot))
}
function lightbox(frames,i){
 modal.className='full'
 function step(n){
 i=(i+n+frames.length)%frames.length
 const {src,e}=frames[i]
 modal.innerHTML=`<div class="viewer"><div><small>${pad(i+1)} / ${pad(frames.length)}</small><button id="closeView" aria-label="关闭">×</button></div><img src="${src}" alt=""><div><button id="before">←</button><a href="#read/${e.id}">${esc(e.title)} ↗</a><button id="after">→</button></div></div>`
 $('#before').onclick=()=>step(-1);$('#after').onclick=()=>step(1)
 $('.viewer a').onclick=()=>modal.close()
 $('#closeView').onclick=()=>modal.close()
 swipe($('.viewer'),step)
 }
 step(0);modal.showModal()
 modal.onkeydown=ev=>{if(ev.key==='ArrowLeft')step(-1);if(ev.key==='ArrowRight')step(1)}
 modal.onclose=()=>{modal.onkeydown=null;modal.innerHTML=''}
}
function photoTools(album,change){
 const holder=$('#film')
 function draw(){
 holder.innerHTML=album.map((src,i)=>`<div><img src="${src}" alt="照片 ${i+1}"><div><button type="button" aria-label="前移" ${i?'':'disabled'}>←</button><button type="button" aria-label="后移" ${i===album.length-1?'disabled':''}>→</button><button type="button" aria-label="删除照片">×</button></div></div>`).join('')
 Array.from(holder.children).forEach((el,i)=>{
 const [left,right,remove]=el.querySelectorAll('button')
 function move(n){album.splice(i+n,0,album.splice(i,1)[0]);draw();change()}
 left.onclick=()=>move(-1);right.onclick=()=>move(1)
 remove.onclick=()=>{album.splice(i,1);draw();change()}
 })
 $('#addPhotos').textContent='＋　添加照片　 '+album.length+' / 12'
 }
 draw()
 const input=$('#photos'),add=$('#addPhotos')
 add.onclick=()=>input.click()
 input.onchange=async()=>{
 const files=Array.from(input.files)
 input.value=''
 if(files.length+album.length>12)return alert('每篇手记最多附加 12 张照片')
 add.disabled=true
 try{
 for(const file of files){
 const img=await createImageBitmap(file)
 if(!holder.isConnected){img.close();break}
 const c=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(img.width,img.height))
 c.width=img.width*scale;c.height=img.height*scale
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
 album.push(c.toDataURL('image/jpeg',.86));draw();change()
 }
 }catch{alert('部分图片无法读取，请使用 JPG 或 PNG')}
 finally{add.disabled=false}
 }
}
