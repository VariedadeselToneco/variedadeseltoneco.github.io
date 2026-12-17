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
 if(!p||p.servicio)return true;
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
function bsSelInfo(){var s=$('selInfo');if(!s)return;if(document.body.classList.contains('goa-sin-stock')&&/·\s*Disp:/.test(s.textContent))s.textContent=s.textContent.replace(/\s*·\s*Disp:\s*[\d.,]+/,'');if(/Bs\s/.test(s.textContent))return;
 if(document.body.classList.contains('goa-sin-stock')&&/·\s*Disp:/.test(s.textContent))s.textContent=s.textContent.replace(/\s*·\s*Disp:\s*[\d.,]+/,'');
 var m=/— \$([\d.,]+)/.exec(s.textContent);if(!m)return;var b=bsTxt(numTxt(m[1]));if(!b)return;
 s.textContent=s.textContent.replace(m[0],m[0]+' · '+b);}
function bsSelPres(){var s=$('selPres');if(!s)return;Array.prototype.forEach.call(s.options,function(o){
 if(/Bs\s/.test(o.textContent))return;var m=/\$([\d.,]+)\s*$/.exec(o.textContent);if(!m)return;var b=bsTxt(numTxt(m[1]));if(b)o.textContent+=' · '+b;});}
function bsGrid(){document.querySelectorAll('#ventaGrid .ptile .pp').forEach(function(pp){
 if(pp.dataset.goaBs)return;var m=/\$\s*([\d.,]+)/.exec(pp.textContent);if(!m)return;var b=bsTxt(numTxt(m[1]));if(!b)return;
 pp.dataset.goaBs='1';var e=document.createElement('div');e.className='pbs';e.textContent=b;pp.parentNode.insertBefore(e,pp.nextSibling);});}
var css=document.createElement('style');css.textContent='#ventaGrid .ptile .pbs{font-size:12px;font-weight:600;color:var(--muted,#667);margin-top:-2px}'+
 '#ventaCats{display:none!important}'+
 'body.goa-sin-stock #ventaGrid .ptile .pst,body.goa-sin-stock #resultadosBusqueda .badge{display:none!important}'+
 '#carritoTabla .item.sel{outline:3px solid #2563eb;outline-offset:1px;border-radius:10px}#carritoTabla.goa-cm{box-shadow:0 0 0 2px #93c5fd;border-radius:12px}';document.head.appendChild(css);

var pend=false;
function todo(){pend=false;try{bsSelInfo();bsSelPres();bsGrid();avisoAgotados();}catch(e){}}
new MutationObserver(function(){if(!pend){pend=true;Promise.resolve().then(todo);}}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',todo);else todo();
/* sin barra de categorías: siempre "Todas" */
try{if(typeof ventaCatSel!=='undefined'&&ventaCatSel&&ventaCatSel!=='Todas'){ventaCatSel='Todas';try{renderVentaGrid();}catch(e){}}}catch(e){}

/* ---------- 3. F1: moverse en el carrito ----------
   F1 (en la caja, sin producto a medio elegir) entra al carrito. ↑ ↓ eligen el artículo,
   F4 o Supr lo borran, un número o Enter cambian la cantidad (el total se recalcula),
   Esc vuelve al buscador. Si hay un producto elegido arriba, F1 sigue abriendo la presentación. */
var cm=false;
function enCaja(){var a=document.querySelector('.panel.active');return !!(a&&a.id==='panel-facturar');}
function hayModal(){return !!document.querySelector('#pagoModal.show,#modal.show,.pm-ov.show')||(function(){var m=$('modal');return m&&getComputedStyle(m).display!=='none'&&m.offsetParent!==null;})();}
function marcar(){var t=$('carritoTabla');if(t)t.classList.toggle('goa-cm',cm);var e=t&&t.querySelector('.item.sel');if(e)try{e.scrollIntoView({block:'nearest'});}catch(x){}}
function entrar(){if(!carrito.length){aviso('El carrito está vacío.');return;}cm=true;if(!(carritoSel>=0&&carritoSel<carrito.length))carritoSel=carrito.length-1;
 try{document.activeElement&&document.activeElement.blur();}catch(e){}renderCarrito();marcar();aviso('Carrito: ↑ ↓ elegir · número o Enter = cantidad · F4 borrar · Esc salir');}
function salir(foco){cm=false;marcar();if(foco){var b=$('buscarProducto');if(b)b.focus();}}
function aviso(t){try{toast(t);}catch(e){}}
function mover(d){if(!carrito.length)return salir(true);carritoSel=Math.max(0,Math.min(carrito.length-1,(carritoSel<0?carrito.length-1:carritoSel)+d));renderCarrito();marcar();}
async function cantidad(dig){var i=carritoSel;if(!(i>=0&&i<carrito.length))return;var p=qtyEditar(i);
 if(dig!=null)setTimeout(function(){var mi=$('mInput');if(mi){mi.value=dig;try{mi.setSelectionRange(1,1);}catch(e){}}},30);
 try{await p;}catch(e){}if(cm){carritoSel=Math.min(i,carrito.length-1);renderCarrito();marcar();}}
function borrar(){var i=carritoSel;if(!(i>=0&&i<carrito.length))return;try{quitarDelCarrito(i);}catch(e){carrito.splice(i,1);renderCarrito();}
 if(!carrito.length)return salir(true);carritoSel=Math.min(i,carrito.length-1);renderCarrito();marcar();}
window.addEventListener('keydown',function(e){
 if(!enCaja()||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='F1'&&!hayModal()){var sc=$('selCant');if(sc&&sc.style.display!=='none'&&$('productoSeleccionadoId').value)return; /* F1 de presentación */
  e.preventDefault();e.stopImmediatePropagation();if(cm)salir(true);else entrar();return;}
 if(!cm||hayModal())return;
 var k=e.key;
 if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();e.stopImmediatePropagation();mover(k==='ArrowDown'?1:-1);return;}
 if(k==='F4'||k==='Delete'){e.preventDefault();e.stopImmediatePropagation();borrar();return;}
 if(k==='Enter'){e.preventDefault();e.stopImmediatePropagation();cantidad(null);return;}
 if(/^[0-9]$/.test(k)){e.preventDefault();e.stopImmediatePropagation();cantidad(k);return;}
 if(k==='Escape'){e.preventDefault();e.stopImmediatePropagation();salir(true);return;}
 if(k.length===1){salir(false);var b=$('buscarProducto');if(b)b.focus();} /* empieza a escribir: vuelve al buscador */
},true);
document.addEventListener('mousedown',function(e){if(cm&&!e.target.closest('#carritoTabla')&&!e.target.closest('#modal'))salir(false);},true);
window.GOACarrito={entrar:entrar,salir:salir};
})();
