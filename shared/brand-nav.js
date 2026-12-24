/* Single opt-in brand header. Preserve pre-existing CMS-managed nodes and labels. */
(() => {
 "use strict";
 const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Taipei',hour:'2-digit',hourCycle:'h23'});
 let mode='auto';
 try {const saved=sessionStorage.getItem('wei-brand-theme');if(['auto','day','night'].includes(saved))mode=saved;} catch {}
 function refresh(){const hour=Number(clock.format(new Date()));document.documentElement.dataset.brandTheme=mode==='auto'?(hour>=6&&hour<18?'day':'night'):mode;}
 refresh();setInterval(refresh,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 const entries=[
  ['home','首頁','HOME','https://www.weiweipaigu.com/'],
  ['explore','找活動','EXPLORE','https://explore.weiweipaigu.com/'],
  ['calendar','找日子','CALENDAR','https://calendar.weiweipaigu.com/'],
  ['shopping','撒野好物','SHOPPING','https://shopping.weiweipaigu.com/'],
  ['about','瑋瑋老師','ABOUT','https://about.weiweipaigu.com/']
 ];
 document.addEventListener('DOMContentLoaded',()=>{
  for(const nav of document.querySelectorAll('.brand-nav[data-brand-page]')){
   const page=nav.dataset.brandPage,menu=nav.querySelector('.menu');
   if(menu){
    for(const [key,label,en,href] of entries){
     let a=menu.querySelector('[data-brand-key="'+key+'"]');
     if(page==='home'&&key==='shopping'){if(a)a.hidden=true;continue}
     if(!a){a=document.createElement('a');a.dataset.brandKey=key;a.href=href;const span=document.createElement('span'),small=document.createElement('small');span.textContent=label;small.textContent=en;a.append(span,small);}
     if(key===page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
     menu.append(a);
    }
   }
   const select=nav.querySelector('.theme-control select');
   if(select){select.value=mode;select.addEventListener('change',()=>{if(!['auto','day','night'].includes(select.value))return;mode=select.value;try{sessionStorage.setItem('wei-brand-theme',mode)}catch{}refresh()})}
  }
 });
})();
