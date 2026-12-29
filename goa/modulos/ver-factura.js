/* GOA · "Ver factura" al tocar una venta · v2 (muestra el N° de factura fiscal)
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
/* ---- N° de factura fiscal dentro de la vista de la factura ---- */
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function ventaVista(){var id=null;try{id=fvId;}catch(e){}if(!id)return null;try{return ventas.find(function(x){return x.id===id;})||null;}catch(e){return null;}}
function cajaFiscal(){var body=$('fvBody');if(!body)return;var v=ventaVista();var vieja=$('goaFvFiscal');
 if(!v||(!v.fiscal&&!v.numeroControlFiscal&&!v.fiscalDudosa)){if(vieja)vieja.remove();return;}
 var f=v.fiscal||{};var tipo=f.tipo==='NC'?'NOTA DE CRÉDITO FISCAL':'FACTURA FISCAL';var lin=[];
 if(f.numero)lin.push('<div style="font-size:15px;font-weight:800">'+tipo+' N° '+esc(f.numero)+'</div>');
 else lin.push('<div style="font-size:14px;font-weight:800">'+tipo+': '+(f.sinNumero?'la impresora no informó el número':(v.fiscalDudosa?'⚠️ dudosa (revisar en la impresora)':'sin número'))+'</div>');
 var ex=[];if(f.serial)ex.push('Serial: '+esc(f.serial));if(v.numeroControlFiscal)ex.push('N° control: '+esc(v.numeroControlFiscal));
 if(f.fecha){try{ex.push(new Date(f.fecha).toLocaleString('es-VE'));}catch(e){}}
 if(ex.length)lin.push('<div style="font-size:12px">'+ex.join(' · ')+'</div>');
 var html=lin.join('');
 if(vieja&&vieja.parentNode===body&&body.firstChild===vieja){if(vieja.innerHTML!==html)vieja.innerHTML=html;return;}
 if(vieja)vieja.remove();var d=document.createElement('div');d.id='goaFvFiscal';
 d.style.cssText='border:2px solid #111;border-radius:6px;padding:6px 8px;margin:0 0 8px;text-align:center;color:#111;background:#fff';
 d.innerHTML=html;body.insertBefore(d,body.firstChild);}
if(typeof window.visualizarFactura==='function'){var vf0=window.visualizarFactura;
 window.visualizarFactura=function(){var r=vf0.apply(this,arguments);try{cajaFiscal();}catch(e){}return r;};}
function vigilar(){var b=$('fvBody');if(!b||b._goaFis)return;b._goaFis=1;
 new MutationObserver(function(){if(!$('goaFvFiscal')||b.firstChild!==$('goaFvFiscal'))try{cajaFiscal();}catch(e){}}).observe(b,{childList:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',vigilar);else vigilar();
})();
