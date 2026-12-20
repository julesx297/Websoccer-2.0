/* Geldfelder: unter jedem Betragsfeld steht der Betrag mit Tausenderpunkten, damit man 100.000 und 1.000.000 sofort unterscheidet. */
(()=>{
const fm=v=>{const n=Math.round(+v);return isFinite(n)&&n>0?n.toLocaleString('de-DE')+' €':''};
function wire(i){if(i.dataset.mf)return;i.dataset.mf='1';const d=document.createElement('div');d.className='mfmt';
  const upd=()=>{const t=fm(i.value);d.textContent=t;d.style.visibility=t?'visible':'hidden'};
  i.addEventListener('input',upd);d._u=upd;const at=i.parentElement&&i.parentElement.classList.contains('row')?i.parentElement:i;at.insertAdjacentElement('afterend',d);upd()}
let q=0;const run=()=>{q=0;document.querySelectorAll('input[type="number"][inputmode="numeric"]').forEach(wire)};
new MutationObserver(()=>{if(!q)q=requestAnimationFrame(run)}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',run);setInterval(()=>document.querySelectorAll('.mfmt').forEach(d=>d._u&&d._u()),500);
})();
