// Designsysteem: thema's (P7.11).
// De lichte stijl is de bestaande huisstijl. De donkere stijl wordt automatisch afgeleid uit
// dezelfde CSS: iedere kleurdeclaratie krijgt een donkere tegenhanger met dezelfde tint, zodat
// nieuwe schermen vanzelf meegaan en er geen tweede, handmatig bij te houden stylesheet ontstaat.
// Keuze per apparaat (Licht, Donker, Systeem) in localStorage 'pb_theme'; standaard Systeem.

export const THEME_KEY='pb_theme';

// Vroeg in <head>: voorkomt een witte flits bij donkere modus.
export const THEME_HEAD_SCRIPT=`<script>(function(){var p='system';try{p=localStorage.getItem('${THEME_KEY}')||'system';}catch(e){}var m=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)');var apply=function(){var d=p==='dark'||(p==='system'&&m&&m.matches);document.documentElement.dataset.theme=d?'dark':'light';document.documentElement.dataset.themePref=p;var c=document.querySelector('meta[name=theme-color]');if(c)c.content=d?'#0b1415':'#143d40';};apply();if(m&&m.addEventListener)m.addEventListener('change',function(){if(p==='system')apply();});window.pbSetTheme=function(v){p=['light','dark','system'].indexOf(v)<0?'system':v;try{localStorage.setItem('${THEME_KEY}',p);}catch(e){}apply();document.dispatchEvent(new CustomEvent('pb-theme',{detail:p}));};})();</script>`;

// --- kleurrekenwerk ---
const NAMED={white:'#ffffff',black:'#000000',transparent:null};
function parseColor(c){
 c=c.trim().toLowerCase();if(Object.hasOwn(NAMED,c))return NAMED[c]?parseColor(NAMED[c]):null;
 let m=/^#([0-9a-f]{3,8})$/.exec(c);
 if(m){let h=m[1];if(h.length===3||h.length===4)h=[...h].map(x=>x+x).join('');const a=h.length===8?parseInt(h.slice(6),16)/255:1;return {r:parseInt(h.slice(0,2),16),g:parseInt(h.slice(2,4),16),b:parseInt(h.slice(4,6),16),a,hexAlpha:h.length===8};}
 m=/^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)(?:[ ,/]+([\d.]+%?))?\s*\)$/.exec(c);
 if(m)return {r:+m[1],g:+m[2],b:+m[3],a:m[4]==null?1:m[4].endsWith('%')?parseFloat(m[4])/100:+m[4]};
 return null;
}
function toHsl({r,g,b}){r/=255;g/=255;b/=255;const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2;let h=0,s=0;if(max!==min){const d=max-min;s=l>.5?d/(2-max-min):d/(max+min);h=max===r?(g-b)/d+(g<b?6:0):max===g?(b-r)/d+2:(r-g)/d+4;h/=6;}return {h,s,l};}
function fromHsl({h,s,l}){const f=(p,q,t)=>{if(t<0)t+=1;if(t>1)t-=1;if(t<1/6)return p+(q-p)*6*t;if(t<1/2)return q;if(t<2/3)return p+(q-p)*(2/3-t)*6;return p;};let r,g,b;if(s===0)r=g=b=l;else{const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;r=f(p,q,h+1/3);g=f(p,q,h);b=f(p,q,h-1/3);}return [r,g,b].map(x=>Math.round(Math.min(1,Math.max(0,x))*255));}
const out=(rgb,a)=>a<1?`rgba(${rgb.join(',')},${+a.toFixed(3)})`:'#'+rgb.map(x=>x.toString(16).padStart(2,'0')).join('');

// role: 'bg' achtergrond, 'fg' tekst/iconen, 'border' randen.
export function darkColor(value,role){
 const c=parseColor(value);if(!c)return null;const hsl=toHsl(c);let {h,s,l}=hsl;
 if(role==='fg'){
  if(l>=0.62)return null;                       // al licht genoeg (tekst op donkere knoppen)
  l=s>0.35&&l>0.22?Math.min(0.78,0.5+l*0.6):0.9-l*0.45; s=Math.min(s,0.55);
 }else if(role==='border'){
  if(l<0.35)return null;
  l=0.17+(1-l)*0.35; s=Math.min(s,0.25);
 }else{
  if(l<0.55&&s>0.25)return null;                // verzadigde accenten (knoppen, labels) blijven
  if(l<0.3){l=Math.max(0.06,l*0.55);}           // donkere navigatievlakken nog iets dieper
  else{l=0.085+(1-l)*0.42;s=Math.min(s*0.7,0.32);if(s<0.08){h=187/360;s=0.23;}} // neutraal wit → merkoppervlak in plaats van grijs
 }
 return out(fromHsl({h,s,l}),c.a);
}

const COLOR_PROPS={'background':'bg','background-color':'bg','color':'fg','fill':'fg','stroke':'fg','border':'border','border-color':'border','border-top':'border','border-bottom':'border','border-left':'border','border-right':'border','border-top-color':'border','border-bottom-color':'border','border-left-color':'border','border-right-color':'border','outline':'border','outline-color':'border','box-shadow':'shadow','caret-color':'fg','accent-color':null,'text-decoration-color':'fg'};
const VAR_FG={'var(--teal)':'#4fc2ad','var(--lime)':'#b3d69a','var(--teal,#28615f)':'#4fc2ad'};
const COLOR_RE=/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\bwhite\b|\bblack\b/g;

function convertDecl(prop,value){
 const role=COLOR_PROPS[prop];if(role===undefined||role===null)return null;
 if(role==='shadow')return /none/.test(value)?null:value.replace(COLOR_RE,()=> 'rgba(0,0,0,.45)');
 // Merkkleuren als tekstkleur: --teal en --lime zijn in donker vlakkleuren; als tekst een lichtere variant.
 if(role==='fg'&&VAR_FG[value.replace(/\s+/g,'')])return VAR_FG[value.replace(/\s+/g,'')];
 if(/url\(|var\(/.test(value))return null;
 let changed=false;const v=value.replace(COLOR_RE,m=>{const d=darkColor(m,role);if(d&&d!==m){changed=true;return d;}return m;});
 return changed?v:null;
}

// Eenvoudige CSS-lezer: regels, @media-blokken en declaraties. Commentaar wordt genegeerd.
function walk(css,emit,wrap=''){
 css=css.replace(/\/\*[\s\S]*?\*\//g,'');let i=0;
 while(i<css.length){
  const open=css.indexOf('{',i);if(open<0)break;
  const head=css.slice(i,open).trim();
  let depth=1,j=open+1;while(j<css.length&&depth){if(css[j]==='{')depth++;else if(css[j]==='}')depth--;j++;}
  const body=css.slice(open+1,j-1);
  if(head.startsWith('@media')||head.startsWith('@supports'))walk(body,emit,head);
  else if(!head.startsWith('@'))emit(wrap,head,body);
  i=j;
 }
}
export function darkThemeCss(css){
 const groups=new Map();
 walk(css,(wrap,selector,body)=>{
  const decls=[];
  for(const part of body.split(';')){const k=part.indexOf(':');if(k<0)continue;const prop=part.slice(0,k).trim().toLowerCase();let value=part.slice(k+1).trim();const imp=/!important$/i.test(value);value=value.replace(/!important$/i,'').trim();const v=convertDecl(prop,value);if(v)decls.push(prop+':'+v+(imp?'!important':''));}
  if(!decls.length)return;
  // Selectors met resten van JavaScript (aanhalingstekens, ${…}) zouden in de browser alle volgende regels laten wegvallen.
  if(/['"`$]|\\/.test(selector.replace(/\[[^\]]*\]/g,'')))return;
  const sel=selector.split(',').map(s=>s.trim()).filter(Boolean).map(s=>/^(html|:root)\b/.test(s)?s.replace(/^(html|:root)/,'html[data-theme=dark]'):s.startsWith('body')?'html[data-theme=dark] '+s:/^::?backdrop|^\*/.test(s)?'html[data-theme=dark] '+s:'html[data-theme=dark] '+s).join(',');
  const key=wrap;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(sel+'{'+decls.join(';')+'}');
 });
 return [...groups].map(([wrap,rules])=>wrap?wrap+'{'+rules.join('')+'}':rules.join('')).join('\n');
}

// WCAG-contrast voor de lichte stijl: tekstkleuren die op een licht oppervlak onder 4,5:1 uitkomen, worden met
// behoud van tint precies zo ver verdonkerd dat ze 4,6:1 halen tegen het donkerste gangbare getinte oppervlak (#e6ede8).
const lum=({r,g,b})=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b);};
export function contrastRatio(a,b){const x=lum(parseColor(a)),y=lum(parseColor(b));return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);}
export function lightTextColor(value){
 const c=parseColor(value);if(!c||(c.a!==undefined&&c.a<1))return null;let {h,s,l}=toHsl(c);
 if(l>=0.62||l<0.2)return null;                       // lichte tekst hoort op donkere vlakken; zeer donker is al goed
 if(contrastRatio(value,'#143d40')>=3)return null;     // bedoeld voor donkere merkvlakken (navigatie, kop)
 const surface='#e6ede8';if(contrastRatio(value,surface)>=4.5)return null;
 while(l>0.05&&contrastRatio(out(fromHsl({h,s,l})),surface)<4.6)l-=0.01;
 return out(fromHsl({h,s,l}));
}
export function lightContrastCss(css){
 const rules=[];
 walk(css,(wrap,selector,body)=>{
  if(wrap&&!/^@media\s*\((max|min)-width/.test(wrap))return;
  if(/['"`$]|\\/.test(selector.replace(/\[[^\]]*\]/g,'')))return;
  for(const part of body.split(';')){const k=part.indexOf(':');if(k<0)continue;if(part.slice(0,k).trim().toLowerCase()!=='color')continue;
   let value=part.slice(k+1).trim();const imp=/!important$/i.test(value);value=value.replace(/!important$/i,'').trim();
   if(!/^#[0-9a-fA-F]{3,6}$/.test(value))continue;const v=lightTextColor(value);if(!v)continue;
   const sel=selector.split(',').map(x=>x.trim()).filter(Boolean).filter(x=>!/^(html|:root|body)\b/.test(x)).map(x=>'html:not([data-theme=dark]) '+x).join(',');
   if(sel)rules.push((wrap?wrap+'{':'')+sel+'{color:'+v+(imp?'!important':'')+'}'+(wrap?'}':''));}
 });
 return rules.join('\n');
}

// Basislaag: ontwerptokens en onderdelen die met inline-stijl of zonder klasse zijn opgebouwd.
export const THEME_BASE_CSS=`
:root{--pb-radius-s:8px;--pb-radius-m:12px;--pb-radius-l:17px;--pb-space-1:4px;--pb-space-2:8px;--pb-space-3:12px;--pb-space-4:16px;--pb-space-5:24px;--pb-focus:#16756b;--pb-surface:#ffffff;--pb-surface-2:#f4f7f6;--pb-text:#183b3e;--pb-text-muted:#566966;--pb-border:#e1e9e5;--pb-accent:#16756b;--pb-danger:#9c4943;--pb-warning:#92601b;--pb-success:#235d39;color-scheme:light}
html[data-theme=dark]{--ink:#dce9e6;--teal:#1d7a6e;--nav:#0a1415;--bg:#0e1718;--line:#253638;--muted:#9db3ae;--white:#152224;--soft:#1b2d2b;--lime:#3c5a32;--pb-surface:#152224;--pb-surface-2:#1a2a2c;--card:#152224;--surface:#152224;--pb-field-bg:#101c1e;--pb-text:#dce9e6;--pb-text-muted:#9db3ae;--pb-border:#253638;--pb-accent:#4fc2ad;--pb-focus:#6fd6c2;color-scheme:dark}
html[data-theme=dark] body{background:#0e1718;color:#dce9e6}
html[data-theme=dark] [style*="background:white"],html[data-theme=dark] [style*="background: white"],html[data-theme=dark] [style*="background:#fff"],html[data-theme=dark] [style*="background:#ffffff"]{background:#152224!important}
html[data-theme=dark] [style*="color:#183b3e"],html[data-theme=dark] [style*="color: #183b3e"],html[data-theme=dark] [style*="color:#143d40"]{color:#dce9e6!important}
html[data-theme=dark] [style*="border:1px solid #d"],html[data-theme=dark] [style*="border:1px solid #e"]{border-color:#2a3c3e!important}
html[data-theme=dark] input,html[data-theme=dark] select,html[data-theme=dark] textarea{background:#101c1e;color:#e3eeec;border-color:#2d4244}
html[data-theme=dark] input::placeholder,html[data-theme=dark] textarea::placeholder{color:#7f9692}
html[data-theme=dark] a{color:inherit}
html[data-theme=dark] dialog{background:#152224;color:#dce9e6;border-color:#2a3c3e}
html[data-theme=dark] img:not([src$=".svg"]){filter:brightness(.92)}
html[data-theme=dark] :focus-visible{outline-color:#6fd6c2}
.pb-theme-switch{display:flex;gap:4px;padding:8px 12px 10px;border-bottom:1px solid #e1e9e5;margin-bottom:4px}.pb-theme-switch button{flex:1;padding:7px 4px;border-radius:8px;background:#f1f5f3;color:#2c4d4a;font-size:12px;font-weight:600;border:1px solid transparent}.pb-theme-switch button[aria-pressed=true]{background:#16756b;color:#fff}.pb-theme-label{font-size:12px;color:#6b7e7c;padding:8px 12px 0}
html[data-theme=dark] .pb-theme-switch{border-color:#253638}html[data-theme=dark] .pb-theme-switch button{background:#1c2e30;color:#cfe2de}html[data-theme=dark] .pb-theme-switch button[aria-pressed=true]{background:#2f9c8d;color:#fff}
/* Toegankelijkheid (WCAG 2.2 AA, contrast ≥ 4,5:1 voor gewone tekst) – alleen lichte stijl */
html:not([data-theme=dark]){--muted:#566966}
html:not([data-theme=dark]) .pagehead .eyebrow{color:#4f6c63}
html:not([data-theme=dark]) .pb-swipe-hint{color:#566966}
html:not([data-theme=dark]) .control-status.inactive{color:#55645e}
html:not([data-theme=dark]) footer{color:#5f6e67}
html:not([data-theme=dark]) th{color:#55645e}
html:not([data-theme=dark]) .monthfoot,html:not([data-theme=dark]) .weekday{color:#5b6860}
html:not([data-theme=dark]) .shiftletter.v{color:#55635d}html:not([data-theme=dark]) .shiftletter.m,html:not([data-theme=dark]) .day.m{color:#7f5419}html:not([data-theme=dark]) .day.n,html:not([data-theme=dark]) .shiftletter.n{color:#5f4d80}html:not([data-theme=dark]) .day.o,html:not([data-theme=dark]) .shiftletter.o{color:#2b5f48}
html:not([data-theme=dark]) .rowavatar{color:#45604e}
html:not([data-theme=dark]) .tag{color:#466350}html:not([data-theme=dark]) .tag.warn{color:#7a4f12}
html:not([data-theme=dark]) .help,html:not([data-theme=dark]) .muted{color:#566966}
html:not([data-theme=dark]) [style*="color:#b6c6ba"]{color:#768983!important}
html:not([data-theme=dark]) .hero p,html:not([data-theme=dark]) .pb-centre-hero>p{color:#c3d6cf}
html:not([data-theme=dark]) .print-subtitle,html:not([data-theme=dark]) .statprint-note,html:not([data-theme=dark]) .pq-level.unset{color:#566966}
:has(> .pb-date-part) > span{color:#6b7e7a}
html[data-theme=dark] :has(> .pb-date-part) > span{color:#9db3ae}
html[data-theme=dark] .aside-link,html[data-theme=dark] a.pb-set-cat:hover{color:#6fd6c2}
/* Donkere stijl: onderdelen waarvan voor- en achtergrond beide uit merk-kleuren komen */
html[data-theme=dark] .avatar,html[data-theme=dark] .account-avatar,html[data-theme=dark] .rowavatar,html[data-theme=dark] .pb-monogram{background:#2c5a50;color:#eaf6e3}
html[data-theme=dark] .btn:not(.secondary):not(.quiet){background:#1d7a6e;color:#fff}
html[data-theme=dark] #report-print{--report-ink:#dce9e6;--report-accent:#6fd6c2;--report-border:#2a3c3e}
html[data-theme=dark] .pb-date-sep,html[data-theme=dark] [class*=date] span{color:#9db3ae}
/* Aanraakdoelen ≥ 24×24 px (WCAG 2.2 AA 2.5.8) voor losstaande links, uitklapkoppen en keuzevakjes */
summary{min-height:24px}
/* iPhone liggend: inhoud en vaste balken niet onder de camera-uitsparing (veilige schermruimte links/rechts). Op andere toestellen is env() 0. */
@media (orientation:landscape){body{padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px)}.pb-bottom-nav{padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px)}}
/* Eén zichtbare focusindicator voor toetsenbordgebruikers (WCAG 2.4.7/2.4.11). */
:where(a,button,input,select,textarea,summary,[tabindex]):focus-visible{outline:3px solid #16756b;outline-offset:2px}
html[data-theme=dark] :where(a,button,input,select,textarea,summary,[tabindex]):focus-visible{outline-color:#7fd3c3}
dd>a:not(.btn),article>a[href]:not(.btn),li>a[href]:only-child:not(.btn){display:inline-block;min-height:24px;line-height:24px}
@media (pointer:coarse){input[type=checkbox],input[type=radio]{min-width:24px;min-height:24px}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
`;

// De donkere stijl wordt vooraf gegenereerd (scripts/build-theme.mjs → theme-dark.generated.js),
// zodat er per verzoek geen CSS hoeft te worden doorgerekend (CPU-budget van de Worker).
// Een test controleert dat het gegenereerde bestand actueel is.
export function collectCss(sources){
 const out=[];
 for(const src of sources){for(const m of String(src).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi))out.push(m[1].replace(/\$\{[^}]*\}/g,'').replace(/['"]\s*\+\s*['"]/g,'').replace(/\\n/g,'\n'));}
 return out.join('\n');
}
export function buildThemeBlock(css){
 return THEME_BASE_CSS+darkThemeCss(css)+'\n'+lightContrastCss(css);
}
export function injectTheme(html,darkCss){
 const s=String(html);if(s.includes('id="pb-theme"')||!/<\/head>/i.test(s))return s;
 return s.replace(/<\/head>/i,()=>THEME_HEAD_SCRIPT+'<style id="pb-theme">'+darkCss+'</style></head>');
}
