/* GOA · Ayudas de uso diario · v1
   1. Resultados de búsqueda de productos (caja, cotizaciones, comandas…): además del precio en $, el precio en Bs.
   2. Flechas del teclado en todos los buscadores: ↑ ↓ recorren la lista de resultados, Enter elige.
      ← → pasan de un botón al siguiente cuando el foco está en una fila de botones (pestañas, chips).
   3. Costo del producto: al cambiar la moneda entre $ y Bs, el número se convierte a la tasa del día. */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function tasa(){try{return +ajustes.tasa||0;}catch(e){return 0;}}
function numTxt(t){t=String(t||'').replace(/[^0-9.,]/g,'');if(t.indexOf(',')>=0)t=t.replace(/\./g,'').replace(',','.');return parseFloat(t);}
function bsTxt(usd){var t=tasa();if(!t||!(usd>0))return'';try{return 'Bs '+fmtBs(redBs(usd*t));}catch(e){return 'Bs '+Math.round(usd*t).toLocaleString('es-VE');}}
function visible(e){return !!(e&&e.offsetParent);}

/* ---------- 1. Bs en los resultados de búsqueda ---------- */
function ponerBs(raiz){(raiz||document).querySelectorAll('.search-results .sr small').forEach(function(s){
 if(s.dataset.goaBs)return;var m=/^\s*\$\s*([\d.,]+)\s*$/.exec(s.textContent);if(!m)return;var b=bsTxt(numTxt(m[1]));if(!b)return;
 s.dataset.goaBs='1';var e=document.createElement('span');e.className='goa-bs';e.textContent=' · '+b;s.appendChild(e);});}
new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var t=ms[i].target;if(t&&t.closest&&t.closest('.search-results')){ponerBs();return;}if(ms[i].addedNodes.length){ponerBs();return;}}}).observe(document.documentElement,{childList:true,subtree:true});

/* ---------- 2. Flechas en los buscadores ---------- */
var PARES={cxcBuscar:'cxcLista',clBuscar:'clLista',cotBuscar:'cotBuscarLista',cmBuscar:'cmBuscarLista',compBuscar:'compLista',bfBuscar:'bfResultados'};
function listaDe(inp){var id=PARES[inp.id],l=id&&$(id);if(visible(l))return l;
 var caja=inp.closest('.card,.panel,.pm-box')||document.body;var cands=caja.querySelectorAll('.search-results,[id$="Lista"],[id$="Res"],[id$="Resultados"]');
 for(var i=0;i<cands.length;i++)if(visible(cands[i])&&cands[i]!==inp)return cands[i];return null;}
function itemsDe(l){var it=[].slice.call(l.querySelectorAll('.sr,[data-id],tr[onclick],.item[onclick],:scope > [onclick],:scope > .item'));
 return it.filter(function(e,i,a){return visible(e)&&a.indexOf(e)===i&&!e.querySelector('[data-id],tr[onclick]');});}
document.addEventListener('keydown',function(ev){
 if(ev.defaultPrevented||ev.altKey||ev.ctrlKey||ev.metaKey)return;var t=ev.target;if(!t)return;
 /* ← → entre botones de una misma fila */
 if((ev.key==='ArrowLeft'||ev.key==='ArrowRight')&&t.tagName==='BUTTON'){var hs=[].slice.call(t.parentNode.children).filter(function(e){return e.tagName==='BUTTON'&&visible(e)&&!e.disabled;});
  if(hs.length>1){var k=hs.indexOf(t)+(ev.key==='ArrowRight'?1:-1);if(k>=0&&k<hs.length){ev.preventDefault();hs[k].focus();}}return;}
 if(t.tagName!=='INPUT'||!/^(text|search)$/.test(t.type||'text')||t.getAttribute('list')||t.dataset.goaList)return;
 if(ev.key!=='ArrowDown'&&ev.key!=='ArrowUp'&&ev.key!=='Enter')return;
 var l=listaDe(t);if(!l)return;var it=itemsDe(l);if(!it.length)return;
 var i=it.findIndex(function(e){return e.classList.contains('goa-kb');});
 if(ev.key==='Enter'){if(i<0)return;ev.preventDefault();var b=it[i];(b.matches('[onclick]')?b:(b.querySelector('[onclick],button,a')||b)).click();return;}
 /* si la lista ya tiene su propio resaltado (como la caja), no se toca */
 if(l.querySelector('.hl'))return;
 ev.preventDefault();if(i>=0)it[i].classList.remove('goa-kb');
 i=ev.key==='ArrowDown'?Math.min(it.length-1,i+1):Math.max(0,i-1);it[i].classList.add('goa-kb');try{it[i].scrollIntoView({block:'nearest'});}catch(e){}
});
document.addEventListener('input',function(ev){var t=ev.target;if(t&&t.tagName==='INPUT'){var l=listaDe(t);if(l)l.querySelectorAll('.goa-kb').forEach(function(e){e.classList.remove('goa-kb');});}},true);
var st=document.createElement('style');
st.textContent='.goa-kb,.goa-kb td{background:var(--primary)!important;color:#fff!important}.goa-kb small,.goa-kb .goa-bs{color:#e0e7ff!important}.search-results .sr.hl .goa-bs{color:#e0e7ff}';
document.head.appendChild(st);

/* ---------- 3. Costo: convertir al cambiar $ ↔ Bs ---------- */
function marcar(e){var s=e.target;if(s&&s.id==='prodCostoMon')s.dataset.prev=s.value;}
['focus','pointerdown','keydown'].forEach(function(n){document.addEventListener(n,marcar,true);});
if(typeof prodCostoMonCambio==='function'){var pc0=prodCostoMonCambio;prodCostoMonCambio=function(){
 try{var s=$('prodCostoMon'),inp=$('prodCostoIn'),nueva=s.value,prev=s.dataset.prev||(nueva==='Bs'?'$':'Bs'),t=tasa(),v=parseFloat(String(inp.value||'').replace(',','.'));
  if(prev!==nueva&&t>0&&v>0){inp.value=nueva==='Bs'?String(Math.round(v*t*100)/100):String(Math.round(v/t*10000)/10000);}
  s.dataset.prev=nueva;}catch(e){console.error(e);}
 return pc0.apply(this,arguments);};}
})();
