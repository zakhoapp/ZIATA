(()=>{'use strict';
const $=id=>document.getElementById(id),cfg=window.ZIATA_SUPABASE;
if(!cfg||!window.supabase)return;
const sb=window.supabase.createClient(cfg.url,cfg.key);
const dec=key=>{const pad='='.repeat((4-key.length%4)%4);const raw=atob((key+pad).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(raw,c=>c.charCodeAt(0))};
const pushSupported=()=>('serviceWorker'in navigator)&&('PushManager'in window)&&('Notification'in window);
let loading=false;
function make(tag,value,cls){
 const e=document.createElement(tag);
 if(value!==null&&value!==undefined)e.textContent=String(value);
 if(cls)e.className=cls;
 return e;
}
async function contractor(){
 const r=await sb.auth.getUser();
 if(r.error||!r.data.user)throw Error('Login required');
 const membership=await sb.from('ziata_contractor_memberships').select('company_id,enabled').eq('user_id',r.data.user.id).maybeSingle();
 if(membership.error)throw membership.error;
 if(!membership.data?.enabled)throw Error('ئەکاونتێ کومپانیێ یێ پەسەندکری پێدڤیە.');
 const company=await sb.from('ziata_contractor_companies').select('id').eq('id',membership.data.company_id).eq('active',true).maybeSingle();
 if(company.error)throw company.error;
 if(!company.data)throw Error('کومپانیا تە یا چالاک نینە.');
 return r.data.user.id;
}
async function subscribe(){
 const msg=$('contractor-push-status'),button=$('contractor-push-enable');
 button.disabled=true;msg.textContent='چالاککرن دهێتە ئەنجامدان…';
 try{
  const uid=await contractor();
  if(!pushSupported())throw Error('ڤی براوسەری پشتگیرییا Push Notifications ناکەت.');
  const key=window.ZIATA_PUSH_PUBLIC_KEY;
  if(!key)throw Error('VAPID key نەهاتیە ڕێکخستن');
  const permission=await Notification.requestPermission();
  if(permission!=='granted')throw Error('رێپێدانا ئاگەهداریان ژ لایێ براوسەری نەهاتە دان.');
  const reg=await navigator.serviceWorker.register('/ZIATA/sw.js',{scope:'/ZIATA/'});
  await navigator.serviceWorker.ready;
  let subscription=await reg.pushManager.getSubscription();
  if(subscription){
   const oldKey=subscription.options?.applicationServerKey;
   if(oldKey){
    const bytes=new Uint8Array(oldKey);
    const existing=btoa(String.fromCharCode(...bytes)).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
    if(existing!==key){await subscription.unsubscribe();subscription=null;}
   }
  }
  if(!subscription)subscription=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:dec(key)});
  const payload=subscription.toJSON();
  const {error}=await sb.from('ziata_push_subscriptions').upsert({
   user_id:uid,endpoint:payload.endpoint,subscription:payload,updated_at:new Date().toISOString()
  },{onConflict:'endpoint'});
  if(error)throw error;
  msg.textContent='ئاگەهداریێن کومپانیێ هاتنە چالاککرن ✓';
 }catch(e){msg.textContent=e.message||'خەلەتیەک چێبوو';}
 finally{button.disabled=false;}
}
async function load(){
 if(loading)return;
 loading=true;
 const root=$('contractor-notifications-list');
 try{
  await contractor();
  const r=await sb.rpc('ziata_contractor_notices');
  if(r.error)throw r.error;
  const notices=r.data||[];root.replaceChildren();
  $('contractor-notification-count').textContent=notices.filter(n=>!n.archived&&!n.is_read).length+' ئاگەهداری نەخوێندی';
  for(const n of notices.filter(n=>!n.archived)){
   const article=make('article',null,'c-notification'+(n.is_read?'':' unread'));
   const title=make('strong',n.title||'ئاگەهداری');
   const time=make('small',new Date(n.created_at).toLocaleString());
   const body=make('p',n.body||'');
   const controls=make('div',null,'c-notification-actions');
   if(!n.is_read){
    const read=make('button','✓ خوێندی','c-button secondary');read.type='button';
    read.onclick=async()=>{read.disabled=true;const u=await sb.from('ziata_announcement_recipients').update({is_read:true,read_at:new Date().toISOString()}).eq('announcement_id',n.announcement_id);if(u.error){read.disabled=false;alert(u.error.message);return;}load();};
    controls.append(read);
   }
   const archive=make('button','ئەرشیف','c-button secondary');archive.type='button';
   archive.onclick=async()=>{archive.disabled=true;const u=await sb.from('ziata_announcement_recipients').update({archived_at:new Date().toISOString()}).eq('announcement_id',n.announcement_id);if(u.error){archive.disabled=false;alert(u.error.message);return;}load();};
   controls.append(archive);article.append(title,time,body,controls);root.append(article);
  }
  if(!root.children.length)root.append(make('p','هیچ ئاگەهداریەکا نوی نینە.','c-muted'));
 }catch(e){root.replaceChildren(make('p',e.message||'خەلەتیەک د بارکرنێ دا چێبوو','c-error'));}
 finally{loading=false;}
}
function init(){
 const button=$('contractor-push-enable');if(!button)return;
 if(!pushSupported()){button.disabled=true;$('contractor-push-status').textContent='Push ل ڤی براوسەری ناهێتە پشتگیریکرن.';}
 else button.addEventListener('click',subscribe);
 $('contractor-notifications-refresh').addEventListener('click',load);
 load();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
 setInterval(()=>{if(document.visibilityState==='visible')load()},60000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();