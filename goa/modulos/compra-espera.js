/* GOA · Compras en espera · v1
   En Factura de compra y Nota de compra:
   F5 (o el botón ⏸) guarda la compra a medias (proveedor, nº, fechas, moneda y mercancía)
   y deja la pantalla limpia. F6 (o ▶) la vuelve a cargar; si hay varias, se elige cuál.
   Se guardan en esta computadora (localStorage 'goa_cf_espera'). */
(function(){
'use strict';
var K='goa_cf_espera',cargadaHist=null,cargadaPor='',CAMPOS=['cfProv','cfFactura','cfControl','cfRecepcion','cfDias','cfVenceF','cfMoneda','cfDescPP','cfDescPPDias','cfDescFechaF'];
function $(id){return document.getElementById(id);}
function aviso(t){try{toast(t);}catch(e){}}
function lista(){try{return JSON.parse(localStorage.getItem(K)||'[]')||[];}catch(e){return [];}}
function guardarLista(l){try{localStorage.setItem(K,JSON.stringify(l));}catch(e){aviso('No se pudo guardar la espera.');}}
function panelCompra(){var a=document.querySelector('.panel.active');if(!a)return null;return a.id==='panel-factcompra'?'factura':a.id==='panel-notacompra'?'nota':null;}
function tipoActual(){try{return compraTipo==='nota'?'nota':'factura';}catch(e){return panelCompra()||'factura';}}
function hayAlgo(){try{if(compraItems.length)return true;}catch(e){}return !!(($('cfProv')||{}).value||'').trim();}
function quien(){var u=window.usuarioActual;if(u&&u.nombre)return u.nombre;try{return esperaQuien();}catch(e){return 'Equipo';}}
function fh(iso){try{return new Date(iso).toLocaleString('es-VE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});}catch(e){return '';}}
function etiqueta(d){var n=(d.items||[]).length,tot=(d.items||[]).reduce(function(a,x){return a+(+x.costo||0)*(+x.cantidad||0);},0);
 return (d.tipo==='nota'?'Nota':'Factura')+' · '+(d.campos.cfProv||'sin proveedor')+(d.campos.cfFactura?' Nº '+d.campos.cfFactura:'')+' · '+n+' producto(s) · '+(d.campos.cfMoneda==='Bs'?'Bs ':'$')+(function(){try{return fmt(tot);}catch(e){return tot.toFixed(2);}})()+' · '+' · puesta por '+(d.puestaPor||'—')+' '+fh(d.puestaEn||d.fecha)+(function(){var ab=(d.hist||[]).filter(function(h){return h.accion==='Abierta';}).pop();return ab?' · abierta por '+ab.quien+' '+fh(ab.fecha):'';})();}

function ponerEnEspera(silencio){if(!panelCompra())return false;
 if(!hayAlgo()){if(!silencio)aviso('No hay nada que poner en espera.');return false;}
 var d={id:'ce'+Date.now(),fecha:new Date().toISOString(),tipo:tipoActual(),campos:{},rec:!!($('goaCfRec')&&$('goaCfRec').checked),items:JSON.parse(JSON.stringify(compraItems||[]))};
 CAMPOS.forEach(function(c){var e=$(c);if(e)d.campos[c]=e.value;});
 var ahora=new Date().toISOString();d.hist=(cargadaHist||[]).concat([{accion:cargadaHist?'Vuelta a poner en espera':'Puesta en espera',quien:quien(),fecha:ahora}]);d.puestaPor=cargadaPor||quien();d.puestaEn=cargadaHist&&cargadaHist[0]?cargadaHist[0].fecha:ahora;cargadaHist=null;cargadaPor='';
 var l=lista();l.push(d);guardarLista(l);
 compraItems=[];try{renderCompra(d.tipo);}catch(e){}
 pintar();aviso('⏸ Compra en espera: '+(d.campos.cfProv||'sin proveedor')+'. Para retomarla: F6.');return true;}

async function cargar(){var tipo=panelCompra();if(!tipo)return;var l=lista();
 if(!l.length){aviso('No hay compras en espera.');return;}
 var d;if(l.length===1)d=l[0];else{var ops=l.map(etiqueta);var r=await dialogo('¿Qué compra en espera quieres cargar?',{select:ops});if(r===null||r===false||r===undefined)return;d=l[Math.max(0,ops.indexOf(r))];}
 if(hayAlgo()){var ok=await dialogo('Tienes una compra abierta. ¿La pongo en espera para cargar la otra?');if(!ok)return;ponerEnEspera(true);l=lista();}
 l=l.filter(function(x){return x.id!==d.id;});guardarLista(l);
 if(d.tipo!==tipo){var t=document.querySelector('[data-tab="'+(d.tipo==='nota'?'notacompra':'factcompra')+'"]');if(t)t.click();}
 d.hist=(d.hist||[]).concat([{accion:'Abierta',quien:quien(),fecha:new Date().toISOString()}]);cargadaHist=d.hist;cargadaPor=d.puestaPor||'';
 compraItems=d.items||[];try{renderCompra(d.tipo);}catch(e){}
 CAMPOS.forEach(function(c){var e=$(c);if(e&&d.campos[c]!=null)e.value=d.campos[c];});
 var rc=$('goaCfRec');if(rc)rc.checked=!!d.rec;
 try{cfMonedaChg();}catch(e){try{cfRenderItems();}catch(x){}}
 pintar();aviso('▶ Compra cargada: '+(d.campos.cfProv||'sin proveedor')+' · '+(d.items||[]).length+' producto(s).');
 var b=$('cfBuscar');if(b)b.focus();}

function pintar(){['factCompraBody','notaCompraBody'].forEach(function(id){var body=$(id);if(!body||!body.firstChild)return;var bar=body.querySelector('.goa-cfesp');
 if(!$('cfProv')||!body.contains($('cfProv'))){if(bar)bar.remove();return;}
 if(!bar){bar=document.createElement('div');bar.className='goa-cfesp';bar.style.cssText='display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px';
  bar.innerHTML='<button type="button" class="btn-outline btn-sm" data-a="e">⏸ Poner en espera (F5)</button><button type="button" class="btn-outline btn-sm" data-a="c">▶ Cargar en espera (F6) <b class="n"></b></button>';
  bar.addEventListener('click',function(e){var b=e.target.closest('button[data-a]');if(!b)return;if(b.dataset.a==='e')ponerEnEspera();else cargar();});
  body.insertBefore(bar,body.firstChild);}
 var n=lista().length,nb=bar.querySelector('.n'),tx=n?'('+n+')':'';if(nb&&nb.textContent!==tx)nb.textContent=tx;});}

window.addEventListener('keydown',function(e){if(e.altKey||e.ctrlKey||e.metaKey)return;if(e.key!=='F5'&&e.key!=='F6')return;if(!panelCompra())return;
 var m=$('modal');if(m&&getComputedStyle(m).display!=='none'&&m.offsetParent!==null)return;
 e.preventDefault();e.stopImmediatePropagation();if(e.key==='F5')ponerEnEspera();else cargar();},true);
var pend=false;new MutationObserver(function(){if(pend)return;pend=true;Promise.resolve().then(function(){pend=false;try{pintar();}catch(e){}});})
 .observe(document.documentElement,{childList:true,subtree:true});
if(typeof window.cfDarEntrada==='function'){var cde0=window.cfDarEntrada;window.cfDarEntrada=async function(){var r=await cde0.apply(this,arguments);try{if(!compraItems.length){cargadaHist=null;cargadaPor='';}}catch(e){}return r;};}
window.GOACompraEspera={poner:ponerEnEspera,cargar:cargar,lista:lista};
})();
