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
async function init(){
 if(started||!$('zi-v58-form')||!window.ziataContext)return;
 started=true;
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
  try{
   const r=await api({action:'send',scope:mode,user_ids:[...selectedUsers],
    company_ids:[...selectedCompanies],title:$('zi-v58-title').value,body:$('zi-v58-body').value});
   $('zi-v58-result').textContent='هاتە تۆمارکرن بۆ '+r.recipients+' ئەکاونتان · Push: '+r.sent+' · سەرنەکەفتی: '+r.failed;
   form.reset();selectedUsers.clear();selectedCompanies.clear();
   drawUsers();drawCompanies();displayPicker();
  }catch(e){$('zi-v58-result').textContent='خەلەتی: '+e.message;}
  finally{btn.disabled=false;}
 });
}
window.addEventListener('ziata-ready',init);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();