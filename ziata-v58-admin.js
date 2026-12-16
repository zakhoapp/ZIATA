(()=>{'use strict';
const $=id=>document.getElementById(id);
let users=[],companies=[],started=false;
const selectedUsers=new Set(),selectedCompanies=new Set();
async function api(payload){
 const ctx=await window.ziataContext();
 const token=ctx.session?.access_token;
 if(!token)throw Error('Login required');
 const r=await fetch(window.ZIATA_SUPABASE.url+'/functions/v1/ziata-announcements',{
  method:'POST',
  headers:{'content-type':'application/json','authorization':'Bearer '+token,'apikey':window.ZIATA_SUPABASE.key},
  body:JSON.stringify(payload)
 });
 const j=await r.json().catch(()=>({}));
 if(!r.ok)throw Error(j.error||'Server error');
 return j;
}
function drawUsers(){
 const q=$('zi-v58-search').value.trim().toLocaleLowerCase();
 const root=$('zi-v58-users');root.replaceChildren();
 for(const u of users.filter(x=>(x.full_name||'').toLocaleLowerCase().includes(q))){
  const label=document.createElement('label'),input=document.createElement('input');
  input.type='checkbox';input.checked=selectedUsers.has(u.id);
  input.addEventListener('change',()=>{
   input.checked?selectedUsers.add(u.id):selectedUsers.delete(u.id);
   $('zi-v58-selected-count').textContent=selectedUsers.size+' هەلبژارتی';
  });
  label.append(input,document.createTextNode(' '+(u.full_name||u.id)));
  root.append(label);
 }
 $('zi-v58-selected-count').textContent=selectedUsers.size+' هەلبژارتی';
}
function drawCompanies(){
 const q=$('zi-v58-company-search').value.trim().toLocaleLowerCase();
 const root=$('zi-v58-companies');root.replaceChildren();
 for(const c of companies.filter(x=>x.name.toLocaleLowerCase().includes(q))){
  const label=document.createElement('label'),input=document.createElement('input');
  input.type='checkbox';input.checked=selectedCompanies.has(c.id);
  input.addEventListener('change',()=>{
   input.checked?selectedCompanies.add(c.id):selectedCompanies.delete(c.id);
   $('zi-v58-companies-selected-count').textContent=selectedCompanies.size+' کومپانی هەلبژارتی';
  });
  label.append(input,document.createTextNode(' '+c.name+' ('+c.accounts+' ئەکاونت)'));
  root.append(label);
 }
 $('zi-v58-companies-selected-count').textContent=selectedCompanies.size+' کومپانی هەلبژارتی';
}
function displayPicker(){
 const mode=$('zi-v58-scope').value;
 $('zi-v58-picker').hidden=mode!=='selected';
 $('zi-v58-company-picker').hidden=mode!=='contractors_selected';
}
const IMAGE_BUCKET='ziata-announcement-images';
const IMAGE_MAX=5*1024*1024;
const IMAGE_TYPES={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
let previewUrl=null;
function clearImage(){
 const input=$('zi-v58-image'),preview=$('zi-v58-image-preview'),wrap=$('zi-v58-image-preview-wrap');
 if(input)input.value='';
 if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null;}
 if(preview)preview.removeAttribute('src');
 if(wrap)wrap.hidden=true;
}
function previewImage(){
 const file=$('zi-v58-image')?.files?.[0];
 clearImagePreviewOnly();
 if(!file)return;
 if(!IMAGE_TYPES[file.type]||file.size>IMAGE_MAX||file.size===0){
  $('zi-v58-result').textContent='وێنە JPEG/PNG/WebP بیت و ژ 5MB مەزنتر نەبیت.';
  $('zi-v58-image').value='';
  return;
 }
 previewUrl=URL.createObjectURL(file);
 $('zi-v58-image-preview').src=previewUrl;
 $('zi-v58-image-preview-wrap').hidden=false;
 $('zi-v58-result').textContent='';
}
function clearImagePreviewOnly(){
 if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl=null;}
 $('zi-v58-image-preview').removeAttribute('src');
 $('zi-v58-image-preview-wrap').hidden=true;
}
async function uploadAnnouncementImage(){
 const file=$('zi-v58-image')?.files?.[0];
 if(!file)return null;
 if(!IMAGE_TYPES[file.type]||!file.size||file.size>IMAGE_MAX)throw Error('Invalid image: JPEG/PNG/WebP, maximum 5MB');
 const ctx=await window.ziataContext();
 if(!ctx.session?.user?.id)throw Error('Login required');
 const path=ctx.session.user.id+'/'+crypto.randomUUID()+'.'+IMAGE_TYPES[file.type];
 const {error}=await window.ziataSB.storage.from(IMAGE_BUCKET).upload(path,file,{contentType:file.type,cacheControl:'3600',upsert:false});
 if(error)throw Error('نەشیا وێنەی بار بکەت: '+error.message);
 return path;
}
async function init(){
 if(started||!$('zi-v58-form')||!window.ziataContext)return;
 started=true;
 $('zi-v58-image')?.addEventListener('change',previewImage);
 $('zi-v58-image-clear')?.addEventListener('click',clearImage);
 $('zi-v58-scope').addEventListener('change',displayPicker);
 $('zi-v58-search').addEventListener('input',drawUsers);
 $('zi-v58-company-search').addEventListener('input',drawCompanies);
 displayPicker();
 try{
  const r=await api({action:'users'});
  users=r.users||[];companies=r.companies||[];
  drawUsers();drawCompanies();
 }catch(e){$('zi-v58-result').textContent=e.message;}
 $('zi-v58-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const form=event.currentTarget,btn=form.querySelector('button[type=submit]'),mode=$('zi-v58-scope').value;
  if(mode==='selected'&&!selectedUsers.size){$('zi-v58-result').textContent='فەرمانبەرەک هەلبژێرە';return;}
  if(mode==='contractors_selected'&&!selectedCompanies.size){$('zi-v58-result').textContent='کومپانیەکێ هەلبژێرە';return;}
  if(!confirm('ئاگەهداری بۆ وەرگرێن دەستنیشانکری بفرێکەی؟'))return;
  btn.disabled=true;$('zi-v58-result').textContent='دفرێکیت…';
  let uploadedPath=null;
  try{
   uploadedPath=await uploadAnnouncementImage();
   const r=await api({action:'send',scope:mode,user_ids:[...selectedUsers],
    company_ids:[...selectedCompanies],title:$('zi-v58-title').value,body:$('zi-v58-body').value,
    ...(uploadedPath?{image_path:uploadedPath}:{})});
   $('zi-v58-result').textContent='هاتە تۆمارکرن بۆ '+r.recipients+' ئەکاونتان · Push: '+r.sent+' · سەرنەکەفتی: '+r.failed;
   form.reset();clearImage();selectedUsers.clear();selectedCompanies.clear();
   drawUsers();drawCompanies();displayPicker();
  }catch(e){
   if(uploadedPath){try{await window.ziataSB.storage.from(IMAGE_BUCKET).remove([uploadedPath]);}catch(_){/* retain primary error */}}
   $('zi-v58-result').textContent='خەلەتی: '+e.message;
  }
  finally{btn.disabled=false;}
 });
}
window.addEventListener('ziata-ready',init);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();