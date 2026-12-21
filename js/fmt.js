/* Geldfelder: Das Feld selbst zeigt den Betrag mit Tausenderpunkten (43.700.000), während man tippt. Gelesen wird weiterhin die reine Zahl. */
(()=>{
const D=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
const fm=s=>{const d=String(s==null?'':s).replace(/\D/g,'').replace(/^0+(?=\d)/,'');return d?(+d).toLocaleString('de-DE'):''};
function wire(i){if(i.dataset.mf)return;i.dataset.mf='1';const raw=D.get.call(i);
  i.type='text';i.setAttribute('inputmode','numeric');
  Object.defineProperty(i,'value',{configurable:true,get(){return D.get.call(i).replace(/\D/g,'')},set(v){D.set.call(i,fm(v))}});
  i.addEventListener('input',()=>{const s=D.get.call(i),p=i.selectionStart==null?s.length:i.selectionStart,n=s.slice(0,p).replace(/\D/g,'').length,f=fm(s);D.set.call(i,f);
    let c=0,k=0;while(k<f.length&&c<n){if(/\d/.test(f[k]))c++;k++}try{i.setSelectionRange(k,k)}catch(e){}});
  D.set.call(i,fm(raw))}
let q=0;const run=()=>{q=0;document.querySelectorAll('input[type="number"][inputmode="numeric"]').forEach(wire)};
new MutationObserver(()=>{if(!q)q=requestAnimationFrame(run)}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('DOMContentLoaded',run);
})();
