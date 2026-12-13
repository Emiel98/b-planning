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
.pb-ios-install p { margin:6px 0;font-size:13px; }
@media print { .pb-ios-install { display:none!important; } }
`;
export function iosClient(){
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 if(!ios)return;
 const login=document.getElementById('pinform');
 if(login){
  document.documentElement.classList.add('pb-ios-login');document.body.classList.add('pb-ios-login');
  if(!installed&&!document.querySelector('.pb-ios-install')){
   const guide=document.createElement('details');guide.className='pb-ios-install';
   guide.innerHTML='<summary>Installeer Ploeg B op je iPhone of iPad</summary><ol><li>Open deze pagina in Safari.</li><li>Tik op de deelknop (vierkant met pijl omhoog).</li><li>Kies Zet op beginscherm.</li><li>Schakel Open als webapp in als die optie verschijnt en tik op Voeg toe.</li></ol><p>Open daarna Ploeg B via het nieuwe icoon. Pushmeldingen werken vanaf iOS/iPadOS 16.4 in de geïnstalleerde webapp.</p>';
   login.after(guide);
  }
 }
 if(!installed)return;
 document.documentElement.classList.add('pb-ios-standalone');
 if('serviceWorker' in navigator){
  navigator.serviceWorker.register('/sw.js',{scope:'/'}).then(reg=>{if(typeof reg.update==='function')return reg.update();}).catch(()=>{});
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
 if(/class=["']printing-report/i.test(html))return html;
 const tags=[
  [/rel=["']manifest["']/i,'<link rel="manifest" href="/manifest.webmanifest">'],
  [/rel=["']apple-touch-icon["']/i,'<link rel="apple-touch-icon" href="/app-icon-192.png">'],
  [/name=["']apple-mobile-web-app-capable["']/i,'<meta name="apple-mobile-web-app-capable" content="yes">'],
  [/name=["']apple-mobile-web-app-title["']/i,'<meta name="apple-mobile-web-app-title" content="Ploeg B">'],
  [/name=["']apple-mobile-web-app-status-bar-style["']/i,'<meta name="apple-mobile-web-app-status-bar-style" content="default">']
 ];
 const head=html.slice(0,html.search(/<\/head>/i));
 const missing=tags.filter(([pattern])=>!pattern.test(head)).map(([,tag])=>tag).join('');
 if(!head.includes('id="pb-ios-style"'))html=html.replace(/<\/head>/i,()=>missing+'<style id="pb-ios-style">'+IOS_CSS+'</style></head>');
 if(!html.includes('id="pb-ios-client"'))html=html.replace(/<\/body>/i,()=>'<script id="pb-ios-client">('+iosClient.toString()+')();</script></body>');
 return html;
}
