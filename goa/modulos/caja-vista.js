/* GOA · Vista de la caja · v1
   1. Precio en $ y en Bs en: la línea del producto elegido, la lista de presentaciones
      y las tarjetas de productos de la caja.
   2. El buscador de la caja no muestra productos agotados (sí servicios y los que
      pueden venderse sin existencia). El filtro lo llama mostrarResultados() en index.html
      mediante goaVerEnBusqueda(p). */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function tasa(){try{return +ajustes.tasa||0;}catch(e){return 0;}}
function numTxt(t){t=String(t||'').replace(/[^0-9.,]/g,'');if(t.indexOf(',')>=0)t=t.replace(/\./g,'').replace(',','.');return parseFloat(t);}
function bsTxt(usd){var t=tasa();if(!t||!(usd>0))return'';try{return 'Bs '+fmtBs(redBs(usd*t));}catch(e){return 'Bs '+Math.round(usd*t).toLocaleString('es-VE');}}

/* ---------- 2. agotados fuera del buscador ---------- */
var ocultos=0;
window.goaVerEnBusqueda=function(p){try{
 if(!p||p.servicio||p.permiteNeg)return true;try{if(sinLimiteStock(p))return true;}catch(e){}
 var d=disponible(p);if(!p.combo){try{d+=usoEnCarrito(p.id);}catch(e){}}
 if(d>0)return true;ocultos++;return false;}catch(e){return true;}};
/* si todo lo que coincide está agotado, decirlo en vez de "Sin resultados" */
function avisoAgotados(){var r=$('resultadosBusqueda'),i=$('buscarProducto');if(!r||!i)return;
 var q=i.value.trim().toLowerCase();if(!q)return;
 if(!/^Sin resultados/.test((r.textContent||'').trim()))return;
 var ag=[];try{ag=productos.filter(function(p){return coincide(p,q);});}catch(e){}
 if(!ag.length)return;
 r.innerHTML='<div>Solo hay '+ag.length+' producto(s) <b>agotado(s)</b> con ese nombre: '+ag.slice(0,3).map(function(p){return escapeHtml(p.nombre);}).join(', ')+(ag.length>3?'…':'')+'. Carga la compra o el ajuste de inventario para venderlo.</div>';}

/* ---------- 1. Bs en la caja ---------- */
function bsSelInfo(){var s=$('selInfo');if(!s||/Bs\s/.test(s.textContent))return;
 var m=/— \$([\d.,]+)/.exec(s.textContent);if(!m)return;var b=bsTxt(numTxt(m[1]));if(!b)return;
 s.textContent=s.textContent.replace(m[0],m[0]+' · '+b);}
function bsSelPres(){var s=$('selPres');if(!s)return;Array.prototype.forEach.call(s.options,function(o){
 if(/Bs\s/.test(o.textContent))return;var m=/\$([\d.,]+)\s*$/.exec(o.textContent);if(!m)return;var b=bsTxt(numTxt(m[1]));if(b)o.textContent+=' · '+b;});}
function bsGrid(){document.querySelectorAll('#ventaGrid .ptile .pp').forEach(function(pp){
 if(pp.dataset.goaBs)return;var m=/\$\s*([\d.,]+)/.exec(pp.textContent);if(!m)return;var b=bsTxt(numTxt(m[1]));if(!b)return;
 pp.dataset.goaBs='1';var e=document.createElement('div');e.className='pbs';e.textContent=b;pp.parentNode.insertBefore(e,pp.nextSibling);});}
var css=document.createElement('style');css.textContent='#ventaGrid .ptile .pbs{font-size:12px;font-weight:600;color:var(--muted,#667);margin-top:-2px}';document.head.appendChild(css);

var pend=false;
function todo(){pend=false;try{bsSelInfo();bsSelPres();bsGrid();avisoAgotados();}catch(e){}}
new MutationObserver(function(){if(!pend){pend=true;Promise.resolve().then(todo);}}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',todo);else todo();
})();
