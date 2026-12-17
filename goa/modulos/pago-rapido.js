/* GOA · Cobro rápido con teclado · v1
   - "Productos" muestra F2 (buscar).
   - Se quitan los botones Contado / Crédito (fiado) del carrito: el fiado ahora es un
     método más en "Forma de pago".
   - Forma de pago: cada método lleva un número. F2 abre la lista, el número (o clic) elige,
     F1 = Agregar este pago, F9 = Facturar. Con "Crédito (fiado)" la venta queda a crédito
     (pide el nombre del cliente y usa los días de crédito). */
(function(){
'use strict';
var CRED='__credito';
function $(id){return document.getElementById(id);}
function aviso(t){try{toast(t);}catch(e){}}
function modalAbierto(){var m=$('pagoModal');return !!(m&&m.classList.contains('show'));}
function sel(){return $('metodoPago');}
function esCredito(){var s=sel();return !!(s&&s.value===CRED);}

/* ---------- estilos ---------- */
var css=document.createElement('style');
css.textContent='#cardCarrito .modo-seg{display:none!important}'+
 '.goa-k{display:inline-block;font:700 11px/1 ui-monospace,Consolas,monospace;padding:3px 6px;border-radius:6px;background:#eef2ff;color:#1e3a8a;border:1px solid #c7d2fe;vertical-align:middle;margin-left:8px}'+
 '#goaMetLista{position:fixed;z-index:3000;background:var(--card,#fff);color:var(--text,#111);border:1px solid #c7d2fe;border-radius:12px;box-shadow:0 12px 30px rgba(0,0,0,.25);padding:6px;min-width:260px;max-height:70vh;overflow:auto}'+
 '#goaMetLista button{display:flex;gap:10px;align-items:center;width:100%;text-align:left;background:none;border:none;border-radius:8px;padding:9px 10px;font-size:15px;color:inherit;cursor:pointer}'+
 '#goaMetLista button:hover,#goaMetLista button.on{background:#2563eb;color:#fff}'+
 '#goaMetLista b{display:inline-block;min-width:22px;text-align:center;border-radius:6px;background:#eef2ff;color:#1e3a8a;padding:2px 0}'+
 '#goaMetLista .tit{font-size:12px;opacity:.7;padding:4px 10px 6px}'+
 '#goaPagoKeys{font-size:12px;color:var(--muted,#667);margin:-2px 0 8px}';
document.head.appendChild(css);

/* ---------- métodos numerados + crédito ---------- */
function prepararSelect(){var s=sel();if(!s||s.dataset.goaNum)return;s.dataset.goaNum='1';
 if(!s.querySelector('option[value="'+CRED+'"]')){var o=document.createElement('option');o.value=CRED;o.textContent='Crédito (fiado)';s.appendChild(o);}
 Array.prototype.forEach.call(s.options,function(o,i){o.dataset.base=o.dataset.base||o.textContent;o.textContent=(i+1)+' · '+o.dataset.base;});
 /* ayuda de teclas debajo del método */
 var card=$('cardPago');if(card&&!$('goaPagoKeys')){var p=document.createElement('div');p.id='goaPagoKeys';
  p.innerHTML='<span class="goa-k" style="margin:0">F2</span> elegir método (luego el número) · <span class="goa-k">F1</span> agregar pago · <span class="goa-k">F9</span> facturar';
  var eq=$('equivalentePago');if(eq)eq.parentNode.insertBefore(p,eq);}
 /* botones con su tecla */
 if(card){card.querySelectorAll('button').forEach(function(b){var oc=b.getAttribute('onclick')||'';
  if(/agregarPago\(\)/.test(oc)&&!/F1/.test(b.textContent))b.textContent='+ Agregar este pago (F1)';
  if(/finalizarVenta\(\)/.test(oc)&&!/F9/.test(b.textContent))b.textContent='✅ Facturar (F9)';});}
 s.addEventListener('change',alCambiarMetodo);}

function alCambiarMetodo(){var c=esCredito(),m=$('montoRecibido');
 if(c){if(m)m.value='';var eq=$('equivalentePago');if(eq)eq.textContent='Crédito (fiado): el saldo queda en Cuentas por cobrar. Dale F9 o Facturar.';}
 else if(typeof ventaModo!=='undefined'&&ventaModo==='credito'){try{modoCredito(false);}catch(e){}}}

function elegir(i){var s=sel();if(!s||i<0||i>=s.options.length)return false;s.selectedIndex=i;
 try{s.dispatchEvent(new Event('change',{bubbles:true}));}catch(e){}
 cerrarLista();
 if(!esCredito()){var m=$('montoRecibido');if(m){m.focus();try{m.select();}catch(e){}}}else{var f=document.querySelector('#cardPago .btn-success');if(f)f.focus();}
 return true;}

/* ---------- lista de métodos (F2) ---------- */
function cerrarLista(){var l=$('goaMetLista');if(l)l.remove();}
function abrirLista(){var s=sel();if(!s)return;cerrarLista();
 var l=document.createElement('div');l.id='goaMetLista';l.setAttribute('role','listbox');
 var h='<div class="tit">Elige con el número o con clic (Esc cierra)</div>';
 Array.prototype.forEach.call(s.options,function(o,i){h+='<button type="button" data-i="'+i+'"'+(i===s.selectedIndex?' class="on"':'')+'><b>'+(i+1)+'</b>'+(o.dataset.base||o.textContent)+'</button>';});
 l.innerHTML=h;document.body.appendChild(l);
 var r=s.getBoundingClientRect();l.style.left=Math.max(8,Math.min(r.left,innerWidth-l.offsetWidth-8))+'px';
 var top=r.bottom+4;if(top+l.offsetHeight>innerHeight-8)top=Math.max(8,innerHeight-l.offsetHeight-8);l.style.top=top+'px';
 l.addEventListener('click',function(e){var b=e.target.closest('button[data-i]');if(b)elegir(+b.dataset.i);});
 var on=l.querySelector('button.on');if(on)on.focus();}
function listaAbierta(){return !!$('goaMetLista');}
document.addEventListener('mousedown',function(e){if(listaAbierta()&&!e.target.closest('#goaMetLista'))cerrarLista();},true);

/* ---------- crédito como método ---------- */
function prepararCredito(){
 if(typeof modoCredito!=='function')return false;
 var n=($('clienteNombre')||{}).value||'';
 if(!n.trim()){cerrarPago2();aviso('Para fiar, escribe el nombre del cliente y vuelve a cobrar (F9).');var c=$('clienteNombre');if(c)setTimeout(function(){c.focus();},120);return false;}
 if(typeof pagos!=='undefined'&&typeof restanteUSD==='function'&&restanteUSD()<0.005){aviso('La venta ya está cubierta con los pagos: no queda nada para fiar.');return false;}
 modoCredito(true);
 if(typeof ventaModo!=='undefined'&&ventaModo!=='credito')return false; /* sin permiso */
 var cc=$('creditoCampos');if(cc)cc.style.display='block';
 return true;}
function cerrarPago2(){try{cerrarPago();}catch(e){}}

if(typeof window.finalizarVenta==='function'){var fvOrig=window.finalizarVenta;
 window.finalizarVenta=function(){
  if(esCredito()&&modalAbierto()){if(!prepararCredito())return;}
  var r=fvOrig.apply(this,arguments);
  /* después de vender, dejar todo listo para la próxima venta de contado */
  Promise.resolve(r).then(function(){setTimeout(function(){if(!modalAbierto()){var s=sel();if(s&&s.value===CRED){s.selectedIndex=0;try{setMonedaPorMetodo();}catch(e){}}
   if(typeof ventaModo!=='undefined'&&ventaModo==='credito'&&!(typeof carrito!=='undefined'&&carrito.length)){try{modoCredito(false);}catch(e){}}}},300);});
  return r;};}
if(typeof window.agregarPago==='function'){var apOrig=window.agregarPago;
 window.agregarPago=function(){if(esCredito())return finalizarVenta();return apOrig.apply(this,arguments);};}

/* ---------- teclas dentro de Forma de pago ---------- */
window.addEventListener('keydown',function(e){
 if(!modalAbierto()){if(listaAbierta())cerrarLista();return;}
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 var k=e.key;
 if(listaAbierta()){
  if(/^[1-9]$/.test(k)){e.preventDefault();e.stopImmediatePropagation();elegir(+k-1);return;}
  if(k==='Escape'){e.preventDefault();e.stopImmediatePropagation();cerrarLista();var s=sel();if(s)s.focus();return;}
  if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();e.stopImmediatePropagation();var bs=[].slice.call(document.querySelectorAll('#goaMetLista button')),i=bs.indexOf(document.activeElement);i=k==='ArrowDown'?Math.min(bs.length-1,i+1):Math.max(0,i-1);bs.forEach(function(b){b.classList.remove('on');});bs[i].classList.add('on');bs[i].focus();return;}
  if(k==='Enter'){var a=document.activeElement;if(a&&a.dataset&&a.dataset.i!=null){e.preventDefault();e.stopImmediatePropagation();elegir(+a.dataset.i);}return;}
 }
 if(k==='F2'){e.preventDefault();e.stopImmediatePropagation();abrirLista();return;}
 if(k==='F1'){e.preventDefault();e.stopImmediatePropagation();agregarPago();return;}
 if(k==='F9'){e.preventDefault();e.stopImmediatePropagation();finalizarVenta();return;}
 /* número directo cuando el foco está en el selector de método */
 if(document.activeElement===sel()&&/^[1-9]$/.test(k)){e.preventDefault();e.stopImmediatePropagation();elegir(+k-1);}
},true);

/* ---------- F2 junto a "Productos" ---------- */
function marcarProductos(){var h=document.querySelector('#cardProd h2');if(h&&!h.querySelector('.goa-k')){var k=document.createElement('span');k.className='goa-k';k.textContent='F2';k.title='F2: buscar producto';h.appendChild(k);}}

function montar(){prepararSelect();marcarProductos();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',montar);else montar();
window.GOAPagoRapido={abrirLista:abrirLista,elegir:elegir};
})();
