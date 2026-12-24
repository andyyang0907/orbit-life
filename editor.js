let flushDraft=()=>{}
window.addEventListener('pagehide',()=>flushDraft())
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushDraft()})
function edit(e={}){
 location.hash='write/'+(e.id||e.date||'new')
}
function compose(id){
 const old=state.items.find(x=>x.id===id)
 const day=/^\d{4}-\d\d-\d\d$/.test(id)?id:today()
 const key='draft:'+(old?.id||'new')
 const route=location.hash
 document.body.classList.add('writing')
 document.title='写记录 · ORBIT'
 main.innerHTML=''
 const r=db.transaction('data').objectStore('data').get(key)
 r.onsuccess=()=>{
 if(location.hash!==route)return
 const draft=r.result
 const initial=draft||old||{date:day,photo:'1.jpg'}
 if(draft&&!old&&id!=='new'&&day!==draft.date&&confirm('已有一份未完成的草稿。将草稿日期改为 '+day+' 吗？'))initial.date=day
 const album=[...(initial.album||[])]
 let photo=initial.photo||'',timer,dirty=false,busy=false,version=0
 main.innerHTML=`
 <div class="desk">
 <div class="tools"><a href="#${old?'read/'+old.id:'journal'}">←　返回</a><span class="status" role="status">${draft?'已恢复本机草稿':'仅保存在当前浏览器'}</span><button id="look">预览</button><button class="primary" id="commit">保存日记　↗</button></div>
 <div class="panorama"><img id="land" alt=""><div class="titles">
 <div class="eyebrow">FIELD JOURNAL　 /　 <span id="stamp"></span></div>
 <textarea id="heading" aria-label="标题" rows="1" maxlength="90" placeholder="给今天起个标题"></textarea>
 <div class="picker"><button id="upload">＋　上传封面</button><input type="file" accept="image/*" hidden id="file">
 ${[1,2,0,3].map((i,j)=>'<button class="pic" data-src="'+i+'.jpg" aria-label="'+['山巅','湖畔','星空','夜街'][j]+'"><img src="'+i+'.jpg" alt=""></button>').join('')}
 <button id="clearPic" title="移除封面" aria-label="移除封面">×</button></div></div></div>
 <div class="paper"><div class="words"><div class="sub"><span>正文　 /　 STORY</span><span id="counter"></span></div>
 <textarea id="story" aria-label="正文" placeholder="今天，有哪个瞬间让你想停下来？"></textarea><div class="album"><div class="sub">随记照片　 /　 CONTACT SHEET</div><div id="film"></div><button id="addPhotos"></button><input type="file" multiple hidden accept="image/*" id="photos"></div></div>
 <aside><div class="sub">记录信息　 /　 DETAILS</div>
 <label>日期<input id="when" type="date"></label>
 <label>地点<input id="where" maxlength="90" placeholder="添加地点" list="known"></label><datalist id="known">${[...new Set(state.items.map(x=>x.place).filter(Boolean))].map(x=>'<option value="'+esc(x)+'">').join('')}</datalist>
 <label>心情<input id="feeling" maxlength="30" placeholder="选择或写下心情"></label>
 <div class="moods">${['平静','开心','期待','疲惫','低落'].map(x=>'<button>'+x+'</button>').join('')}</div>
 <button id="discard">清除草稿</button></aside></div></div>`
 const heading=$('#heading'),story=$('#story'),date=$('#when'),place=$('#where'),mood=$('#feeling'),status=$('.status')
 heading.value=initial.title||'';story.value=initial.body||'';date.value=initial.date
 place.value=initial.place||'';mood.value=initial.mood||''
 function data(){return {title:heading.value,body:story.value,date:date.value,place:place.value,mood:mood.value,photo,album}}
 function size(el){el.style.height='auto';el.style.height=el.scrollHeight+'px'}
 function update(){
 size(heading);size(story)
 $('#stamp').textContent=date.value.replaceAll('-',' . ')
 $('#counter').textContent=Array.from(story.value.trim()).length+' 字'
 document.querySelectorAll('.moods button').forEach(b=>b.classList.toggle('chosen',mood.value===b.textContent))
 }
 function picture(){
 const land=$('#land');land.hidden=!photo;if(photo)land.src=photo
 document.querySelectorAll('.pic').forEach(b=>b.classList.toggle('chosen',b.dataset.src===photo))
 $('#clearPic').hidden=!photo
 }
 function flush(){
 clearTimeout(timer)
 if(!dirty)return
 dirty=false
 const t=db.transaction('data','readwrite')
 t.objectStore('data').put(data(),key)
 t.oncomplete=()=>{if(!dirty)status.textContent='✓ 草稿已存本机'}
 t.onabort=()=>{status.textContent='草稿保存失败';dirty=true}
 }
 flushDraft=flush
 function change(){
 dirty=true;status.textContent='正在保存草稿…';update();clearTimeout(timer);timer=setTimeout(flush,450)
 }
 $('.desk').oninput=e=>{if(e.target.id!=='file'&&heading.isConnected)change()}
 document.querySelectorAll('.moods button').forEach(b=>b.onclick=()=>{mood.value=b.textContent;change()})
 function setPic(src){version++;busy=false;photo=src;picture();change()}
 document.querySelectorAll('.pic').forEach(b=>b.onclick=()=>setPic(b.dataset.src))
 $('#clearPic').onclick=()=>setPic('')
 $('#upload').onclick=()=>$('#file').click()
 $('#file').onchange=async function(){
 const file=this.files[0];if(!file)return
 this.value='';let token=++version;busy=true
 try{
 const img=await createImageBitmap(file)
 if(token!==version||!heading.isConnected){img.close();return}
 const c=document.createElement('canvas'),s=Math.min(1,2200/Math.max(img.width,img.height))
 c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height)
 img.close();setPic(c.toDataURL('image/jpeg',.89))
 }catch{busy=false;alert('请使用可读取的 JPG 或 PNG 照片')}
 }
 $('#discard').onclick=()=>{
 if(!confirm('清除本次草稿？已保存的日记会保留。'))return
 clearTimeout(timer);dirty=false
 const t=db.transaction('data','readwrite');t.objectStore('data').delete(key);t.oncomplete=()=>render()
 }
 $('#look').onclick=()=>{
 modal.className='proof'
 modal.innerHTML='<button onclick="modal.close()">← 继续编辑</button>'+storyHTML(data())
 modal.showModal();modal.scrollTop=0
 }
 photoTools(album,change)
 function commit(){
 if(busy||$('#addPhotos').disabled)return alert('照片处理中，请稍等')
 if(!heading.value.trim()){heading.focus();return alert('请填写标题')}
 if(!date.value){date.focus();return alert('请选择日期')}
 const item={...old,...data(),id:old?.id||crypto.randomUUID()}
 flush();save({...state,items:[item,...state.items.filter(x=>x!==old)]},'read/'+item.id,key)
 }
 $('#commit').onclick=commit
 $('.desk').onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();commit()}}
 picture();update()
 if(draft&&id!=='new'&&!old)change()
 }
}
