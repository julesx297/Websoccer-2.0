/* Symbole statt Emojis: wenige Zeichen werden durch eigene Vektor-Icons ersetzt, der Rest wird einfarbig und leise dargestellt. */
(()=>{
const S=(p,x='')=>`<svg class="ei" viewBox="0 0 16 16" aria-hidden="true" ${x}>${p}</svg>`,ST='fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"';
const doc=S(`<path ${ST} d="M4 1.8h5.4l3.1 3.1v9.3H4zM6 8h4.5M6 10.6h4.5"/>`),coin=S(`<circle cx="8" cy="8" r="6.3" ${ST}/><path ${ST} d="M9.9 5.9A2.6 2.6 0 0 0 6 7.2v1.6a2.6 2.6 0 0 0 3.9 1.3M5 7.6h4.4M5 9h4.4"/>`),bell=S(`<path ${ST} d="M4 11V7.2a4 4 0 0 1 8 0V11l1.2 1.4H2.8zM6.6 14h2.8"/>`);
const M={'⚽':S(`<circle cx="8" cy="8" r="6.4" ${ST}/><path d="M8 4.7l2.4 1.8-.9 2.8H6.5l-.9-2.8z" fill="currentColor"/>`),
'🏆':S(`<path ${ST} d="M5 2.5h6v3.6a3 3 0 0 1-6 0zM5 3.6H3v1.4a2 2 0 0 0 2 2M11 3.6h2v1.4a2 2 0 0 1-2 2M8 9.2v2.3M5.6 13.6h4.8"/>`),
'🟥':'<span class="kc" style="background:#e5484d"></span>','🟨':'<span class="kc" style="background:#ffc233"></span>',
'🔴':'<span class="dt" style="background:#e5484d"></span>','🟢':'<span class="dt" style="background:#3ddc84"></span>','🟡':'<span class="dt" style="background:#ffc233"></span>',
'🤕':S('<path d="M6 2h4v4h4v4h-4v4H6v-4H2V6h4z" fill="#ff6b6b"/>'),
'⚠':S(`<path d="M8 2.2l6.3 11.2H1.7zM8 6.6v3.1M8 11.7v.1" fill="none" stroke="var(--amb)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`),
'✅':S(`<circle cx="8" cy="8" r="6.4" fill="#3ddc84"/><path d="M5 8.2l2 2 4-4.3" fill="none" stroke="#06100a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`),
'🔒':S(`<rect x="3.2" y="7" width="9.6" height="6.8" rx="1.4" ${ST}/><path ${ST} d="M5.4 7V5.2a2.6 2.6 0 0 1 5.2 0V7"/>`),
'⭐':S('<path d="M8 1.8l1.9 4 4.3.5-3.2 3 .9 4.3L8 11.4 4.1 13.6 5 9.3l-3.2-3 4.3-.5z" fill="var(--amb)"/>'),
'⚡':S('<path d="M9 1.5L3.5 9h4l-1 5.5L12.5 7h-4z" fill="var(--amb)"/>'),
'🔔':bell,'📢':bell,'📣':bell,'💰':coin,'💶':coin,'💸':coin,'🏦':coin,'📄':doc,'📝':doc,'🗒':doc,'🧾':doc,'📒':doc,'📰':doc,'⬆':'↑','⬇':'↓'};
const PX='(?![\\u2605\\u2606\\u25B6\\u25C0\\u00A9\\u00AE\\u2122])\\p{Extended_Pictographic}\\uFE0F?',RX=new RegExp(PX,'gu'),TEST=new RegExp(PX,'u');
const SKIP=/^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION|SELECT|SVG|TITLE)$/;
function fix(t){const s=t.nodeValue;if(!TEST.test(s))return;const p=t.parentNode;if(!p||SKIP.test(p.tagName.toUpperCase())||(p.classList&&(p.classList.contains('em')||p.isContentEditable)))return;
  const btn=p.tagName==='BUTTON'&&/[A-Za-zÄÖÜäöüß]/.test(s),h=[];let last=0,m;RX.lastIndex=0;
  while((m=RX.exec(s))){h.push(esc0(s.slice(last,m.index)));const k=m[0].replace('\uFE0F','');
    if(M[k]!==undefined){h.push(M[k])}else if(!btn){h.push(`<span class="em">${m[0]}</span>`)}
    last=m.index+m[0].length;if(btn&&s[last]===' ')last++}
  h.push(esc0(s.slice(last)));const sp=document.createElement('span');sp.className='ew';sp.innerHTML=h.join('');
  const f=document.createDocumentFragment();while(sp.firstChild)f.appendChild(sp.firstChild);p.replaceChild(f,t)}
const esc0=x=>x.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
let q=0;const run=()=>{q=0;const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),L=[];let n;while((n=w.nextNode()))if(TEST.test(n.nodeValue))L.push(n);L.forEach(fix)};
new MutationObserver(()=>{if(!q)q=requestAnimationFrame(run)}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
document.addEventListener('DOMContentLoaded',run);
})();
