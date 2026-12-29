/* GOA · "Ver factura" al tocar una venta · v1
   En la ventana que se abre al tocar una factura (Reportes / SENIAT, listados…), además de lo de
   siempre aparece "🧾 Ver factura": abre la factura en pantalla (con Imprimir, WhatsApp, Correo). */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function boton(){var c=$('pmControl');if(!c)return null;var b=$('goaPmVer');
 if(!b){b=document.createElement('button');b.type='button';b.id='goaPmVer';b.className=c.className||'btn-outline';b.textContent='🧾 Ver factura';
  b.addEventListener('click',function(){var id=null;try{id=compartirObj&&compartirObj.tipo==='venta'?compartirObj.id:null;}catch(e){}if(!id)return;
   var m=$('postModal');if(m)m.classList.remove('show');try{visualizarFactura(id);}catch(e){console.error(e);}});
  c.parentNode.insertBefore(b,c);}
 return b;}
if(typeof window.mostrarPostVenta==='function'){var mp0=window.mostrarPostVenta;
 window.mostrarPostVenta=function(){var r=mp0.apply(this,arguments);try{var b=boton();if(b)b.style.display='';}catch(e){}return r;};}
if(typeof window.mostrarCompartirCot==='function'){var mc0=window.mostrarCompartirCot;
 window.mostrarCompartirCot=function(){var r=mc0.apply(this,arguments);try{var b=$('goaPmVer');if(b)b.style.display='none';}catch(e){}return r;};}
})();
