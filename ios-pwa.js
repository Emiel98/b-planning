// iOS PWA enhancements. Shared by login and authenticated HTML pages.
export const IOS_CSS = String.raw`
@supports (-webkit-touch-callout:none) {
 @media (max-width: 800px) {
  html { -webkit-text-size-adjust:100%; text-size-adjust:100%; }
  body { min-width:0; }
  .shell { padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px); }
  .topbar,.pb-secondary-header { height:auto;min-height:65px;padding-top:env(safe-area-inset-top,0px); }
  .sidebar { padding-top:max(24px,env(safe-area-inset-top,0px));padding-left:max(14px,env(safe-area-inset-left,0px)); }
  .pb-bottom-nav,.pb-secondary-nav { padding-left:max(3px,env(safe-area-inset-left,0px));padding-right:max(3px,env(safe-area-inset-right,0px)); }
  .pb-secondary-nav a,.pb-bottom-nav button { white-space:normal;overflow-wrap:anywhere; }
  input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea { font-size:16px!important; }
  input,select,textarea { min-width:0;max-width:100%; }
  .btn,.menu,.pb-picker-option,.pb-picker-head button { min-height:44px; }
  .tablewrap { max-width:100%;overflow-x:auto; }
  .pb-picker,.pb-compose-dialog { max-height:calc(100dvh - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px) - 24px);max-width:calc(100vw - 24px);overscroll-behavior:contain; }
  .pb-picker-list { min-height:0;overflow-y:auto; }
  body.pb-ios-login { padding-top:max(12px,env(safe-area-inset-top,0px));padding-bottom:max(12px,env(safe-area-inset-bottom,0px));padding-left:max(12px,env(safe-area-inset-left,0px));padding-right:max(12px,env(safe-area-inset-right,0px));height:auto;min-height:100dvh;max-height:none;overflow-y:auto; }
  html.pb-ios-login { height:auto;overflow:auto; }
  body.pb-ios-login .card { max-height:none;overflow:visible;margin:auto; }
  body.pb-secondary-app { padding-top:0; }
  body.pb-ios-keyboard .pb-bottom-nav,body.pb-ios-keyboard .pb-secondary-nav { visibility:hidden;pointer-events:none; }
  body.pb-ios-keyboard .savebar { position:static; }
 }
}
.pb-ios-install { margin-top:12px;padding:12px;border:1px solid #d6e5dc;border-radius:12px;background:#f0f6f1;color:#183b3e;font-size:13px;text-align:left; }
.pb-ios-install summary { min-height:44px;display:flex;align-items:center;font-weight:700;cursor:pointer; }
.pb-ios-install ol { margin:6px 0 8px;padding-left:22px;line-height:1.55; }
.pb-unread-label { font-size:12px;color:#16756b;font-weight:700; }
.pb-ios-install p { margin:6px 0;font-size:13px; }
@media print { .pb-ios-install { display:none!important; } }
`;
export function iosClient(browserNavigator){
 const ios=/iPhone|iPad|iPod/.test(browserNavigator.userAgent)||(browserNavigator.platform==='MacIntel'&&browserNavigator.maxTouchPoints>1);
 const installed=matchMedia('(display-mode: standalone)').matches||browserNavigator.standalone===true;

 const login=document.getElementById('pinform');
 if(ios&&login){
  document.documentElement.classList.add('pb-ios-login');document.body.classList.add('pb-ios-login');
  if(!installed&&!document.querySelector('.pb-ios-install')){
   const guide=document.createElement('details');guide.className='pb-ios-install';
   guide.innerHTML='<summary>Installeer Ploeg B op je iPhone of iPad</summary><ol><li>Open deze pagina in Safari.</li><li>Tik op de deelknop (vierkant met pijl omhoog).</li><li>Kies Zet op beginscherm.</li><li>Schakel Open als webapp in als die optie verschijnt en tik op Voeg toe.</li></ol><p>Open daarna Ploeg B via het nieuwe icoon. Pushmeldingen werken vanaf iOS/iPadOS 16.4 in de geïnstalleerde webapp.</p>';
   login.after(guide);
  }
 }
 // Refresh the badge from the authenticated account, never from local storage.
 const applyBadge=async count=>{try{if(count>0&&typeof browserNavigator.setAppBadge==='function')await browserNavigator.setAppBadge(count);else if(typeof browserNavigator.clearAppBadge==='function')await browserNavigator.clearAppBadge();}catch{}};
 const refreshBadge=async()=>{if(!installed||!('setAppBadge' in browserNavigator))return;try{const r=await fetch('/api/notifications/unread',{credentials:'same-origin',cache:'no-store'});if(r.status===401||r.status===403||r.redirected){await applyBadge(0);return;}if(!r.ok)return;const data=await r.json();if(Number.isSafeInteger(data.count)&&data.count>=0)await applyBadge(data.count);}catch{}};
 document.addEventListener('click',async event=>{const b=event.target.closest?.('[data-pb-mark-read]');if(!b||b.disabled)return;b.disabled=true;const original=b.textContent;try{const r=await fetch('/api/notifications/read',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({through:Number(b.dataset.pbMarkRead)})});if(!r.ok)throw Error('Niet opgeslagen');const d=await r.json();await applyBadge(d.count);b.textContent='Gelezen';b.closest('.push-history')?.querySelectorAll('[data-pb-unread]').forEach(n=>{n.removeAttribute('data-pb-unread');const label=n.querySelector('.pb-unread-label');if(label)label.remove();});}catch{b.textContent=original+' (opnieuw proberen)';b.disabled=false;}});
 if(!ios||!installed)return;
 refreshBadge();window.addEventListener('pageshow',refreshBadge);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshBadge();});
 document.documentElement.classList.add('pb-ios-standalone');
 if('serviceWorker' in browserNavigator){
  browserNavigator.serviceWorker.register('/sw.js',{scope:'/'}).then(reg=>{if(typeof reg.update==='function')return reg.update();}).catch(()=>{});
 }
 const viewport=window.visualViewport;
 if(viewport){
  const check=()=>{const focused=document.activeElement;const editing=focused&&focused.matches('input:not([readonly]),textarea,[contenteditable=true]');document.body.classList.toggle('pb-ios-keyboard',!!editing&&viewport.height<window.innerHeight-120);};
  viewport.addEventListener('resize',check);document.addEventListener('focusin',check);document.addEventListener('focusout',()=>requestAnimationFrame(check));
 }
}
export function addIosSupport(html){
 if(!/<html\b/i.test(html)||!/<\/head>/i.test(html)||!/<\/body>/i.test(html))return html;
 // Do not change report-only documents.
 if(/<body\b[^>]*\bclass=["'][^"']*\bprinting-report\b/i.test(html.slice(0,html.toLowerCase().indexOf('</head>')+500)))return html;
 const tags=[
  [/rel=["']manifest["']/i,'<link rel="manifest" href="/manifest.webmanifest">'],
  [/rel=["']apple-touch-icon["']/i,'<link rel="apple-touch-icon" href="/app-icon-192.png">'],
  [/name=["']apple-mobile-web-app-capable["']/i,'<meta name="apple-mobile-web-app-capable" content="yes">'],
  [/name=["']apple-mobile-web-app-title["']/i,'<meta name="apple-mobile-web-app-title" content="Ploeg B">'],
  [/name=["']apple-mobile-web-app-status-bar-style["']/i,'<meta name="apple-mobile-web-app-status-bar-style" content="default">']
 ];
 const headEnd=html.toLowerCase().indexOf('</head>');
 const head=html.slice(0,headEnd);
 const missing=tags.filter(([pattern])=>!pattern.test(head)).map(([,tag])=>tag).join('');
 if(!head.includes('id="pb-ios-style"'))html=html.slice(0,headEnd)+missing+'<style id="pb-ios-style">'+IOS_CSS+'</style>'+html.slice(headEnd);
 // Bundlers preserve function names using __name. The serialized client needs
 // its own helper, including on login pages without the main application script.
 if(!html.includes('id="pb-ios-client"')){const end=html.toLowerCase().lastIndexOf('</body>');html=html.slice(0,end)+'<script id="pb-ios-client">(()=>{const __name=(fn,name)=>Object.defineProperty(fn,"name",{value:name,configurable:true});('+iosClient.toString()+')(window.navigator);})();</script>'+html.slice(end);}
 return html;
}
