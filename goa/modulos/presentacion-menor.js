/* GOA · Presentaciones más pequeñas que la unidad base · v1
   Ej.: la base es PAQUETE (trae 100 bolsas) y también se vende la bolsa suelta.
   En la ficha de la presentación se elige:
     - "Más grande": el factor es cuántas bases trae (Caja ×24).
     - "Más pequeña": la base se divide en N (100 UNIDAD = 1 PAQUETE) → factor = 1/N.
   El Sistema ya maneja factor < 1 (modo 'menor'); esto solo da la forma de escribirlo.
   Además: en campos con lista de sugerencias (datalist) ↑ ↓ recorren la lista en vez de
   saltar al campo de abajo. */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function pres(){try{return presEdit[presSel]||null;}catch(e){return null;}}
function baseNom(){var u=$('prodUnidad');var t=u&&(u.value||'');return (t||'unidad base').toLowerCase();}
function r4(x){return +(+x).toFixed(4);}
function num(v){return parseFloat(String(v||'').replace(',','.'));}

var css=document.createElement('style');
css.textContent='.goa-ppm{display:flex;gap:6px;margin:4px 0 6px;flex-wrap:wrap}.goa-ppm button{border:1px solid #c7d2fe;background:#fff;color:#1e3a8a;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700;cursor:pointer}.goa-ppm button.on{background:#2563eb;color:#fff;border-color:#2563eb}';
document.head.appendChild(css);

function esMenor(inp){return inp.dataset.goaModo==='menor';}
function texto(){var inp=$('ppFactor'),t=$('ppFacTxt'),p=pres();if(!inp||!t||!p)return;
 var f=+p.factor||0;if(!(f>0))return;var nom=p.nombre||'presentación',b=baseNom(),s;
 if(f<1){var n=r4(1/f);s=fmtN(n)+' '+nom+' = 1 '+b;}else s='1 '+nom+' = '+fmtN(f)+' '+b;
 if(t.textContent!==s)t.textContent=s;}
function fmtN(n){try{return fmtCant(n);}catch(e){return String(n);}}
function pintarBtns(box,menor){box.querySelectorAll('button').forEach(function(b){b.classList.toggle('on',(b.dataset.m==='menor')===menor);});
 var l=document.querySelector('label[for="ppFactor"]');if(l)l.textContent=menor?'¿En cuántas se divide 1 '+baseNom()+'?':'Factor (unidades que trae)';}
function aplicar(n,menor){if(!(n>0))return;try{presPanelCampo('ppFactor',String(menor?1/n:n));}catch(e){}texto();}

function montar(){var inp=$('ppFactor');if(!inp||inp.dataset.goaPpm)return;inp.dataset.goaPpm='1';
 var p=pres(),f=p?+p.factor||0:0,menor=f>0&&f<1;
 inp.dataset.goaModo=menor?'menor':'mayor';if(menor)inp.value=r4(1/f);
 var box=document.createElement('div');box.className='goa-ppm';
 box.innerHTML='<button type="button" data-m="mayor" title="Ej: Caja que trae 24">Más grande que la base</button><button type="button" data-m="menor" title="Ej: bolsa suelta de un paquete de 100">Más pequeña (se divide)</button>';
 inp.parentNode.insertBefore(box,inp);pintarBtns(box,menor);
 box.addEventListener('click',function(e){var b=e.target.closest('button[data-m]');if(!b)return;var m=b.dataset.m==='menor';
  if(m===esMenor(inp))return;inp.dataset.goaModo=m?'menor':'mayor';pintarBtns(box,m);aplicar(num(inp.value),m);inp.focus();});
 texto();}

/* en modo "más pequeña" el número escrito es N y se guarda 1/N */
window.addEventListener('input',function(e){var t=e.target;if(!t||t.id!=='ppFactor'||!esMenor(t))return;
 e.stopImmediatePropagation();aplicar(num(t.value),true);},true);

/* flechas en campos con lista de sugerencias */
window.addEventListener('keydown',function(e){var t=e.target;
 if((e.key==='ArrowDown'||e.key==='ArrowUp')&&t&&t.tagName==='INPUT'&&t.getAttribute('list')&&!e.altKey&&!e.ctrlKey){
  var dl=$(t.getAttribute('list'));if(dl&&dl.options&&dl.options.length&&t.value)e.stopImmediatePropagation();}},true);

var pend=false;
new MutationObserver(function(){if(pend)return;pend=true;Promise.resolve().then(function(){pend=false;try{montar();var i=$('ppFactor');if(i&&esMenor(i))texto();}catch(e){}});})
 .observe(document.documentElement,{childList:true,subtree:true,characterData:true});
})();
