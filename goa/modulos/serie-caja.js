/* GOA · Serie por caja · v1
   Cada computadora puede ser "Caja 1", "Caja 2"… (se guarda en el equipo: goa_caja).
   Con serie activa, las facturas y notas de crédito de esa computadora llevan su propio contador
   (N° C1-00352, NC C2-00004) y el campo v.caja, así dos cajas nunca repiten número aunque vendan sin internet.
   Las ventas de antes no cambian. La serie arranca desde el último número del negocio. */
(function(){
'use strict';
var K='goa_caja';
function $(id){return document.getElementById(id);}
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function n2(x){x=+x||0;return x.toLocaleString('es-VE',{minimumFractionDigits:2,maximumFractionDigits:2});}
function leer(){try{return JSON.parse(localStorage.getItem(K)||'null');}catch(e){return null;}}
function guardar(c){try{if(c)localStorage.setItem(K,JSON.stringify(c));else localStorage.removeItem(K);}catch(e){}}
var C=leer();               /* {id:'C1',nombre:'Caja 1',nFac:351,nNC:4,desde:iso} */
var enDoc=0;                /* >0 mientras se crea una factura o nota de crédito */
var real={nFac:null,nNC:null};

/* ---- contador propio: ajustes.nFac / ajustes.nNC devuelven el de la caja solo mientras se crea el documento ---- */
function enganchar(){if(!C||typeof ajustes==='undefined'||!ajustes)return;
 ['nFac','nNC'].forEach(function(k){var d=Object.getOwnPropertyDescriptor(ajustes,k);if(d&&d.get&&d.get._goaCaja)return;
  real[k]=d&&'value' in d?d.value:(real[k]||0);
  var g=function(){return enDoc?(+C[k]||0):real[k];};g._goaCaja=1;
  Object.defineProperty(ajustes,k,{configurable:true,enumerable:true,get:g,set:function(v){v=+v||0;if(enDoc&&v===(+C[k]||0)+1){C[k]=v;guardar(C);}else real[k]=v;}});});}
setInterval(enganchar,1000);enganchar();

/* ---- marcar la caja en el documento justo cuando entra a la lista de ventas ---- */
function engancharPush(){if(!C)return;try{if(ventas.push._goaCaja)return;var p0=Array.prototype.push;var p=function(){if(enDoc&&C){for(var i=0;i<arguments.length;i++){var v=arguments[i];if(v&&v.tipoDocumento&&!v.caja&&+v.numero===(v.tipoDocumento==='NOTA_CREDITO'?+C.nNC:+C.nFac)){v.caja=C.id;v.cajaNombre=C.nombre;}}}return p0.apply(this,arguments);};p._goaCaja=1;Object.defineProperty(ventas,'push',{value:p,configurable:true,writable:true,enumerable:false});}catch(e){}}
setInterval(engancharPush,1000);engancharPush();
function envolver(nombre){try{var f0=eval(nombre);if(typeof f0!=='function')return;var w=async function(){enganchar();engancharPush();enDoc++;try{return await f0.apply(this,arguments);}finally{enDoc--;}};eval(nombre+'=w');}catch(e){}}
envolver('finalizarVenta');envolver('ncConfirmar');

/* ---- cómo se muestra el número ---- */
if(typeof ventaNum==='function'){var vn0=ventaNum;ventaNum=function(v){if(v&&v.caja&&v.numero){var n=v.caja+'-'+String(v.numero).padStart(5,'0');return (v.tipoDocumento==='NOTA_CREDITO'?'NC ':'N° ')+n;}return vn0.apply(this,arguments);};}
/* ---- aviso de duplicados: solo dentro de la misma caja ---- */
if(typeof nbAvisarDuplicado==='function'){var ad0=nbAvisarDuplicado;nbAvisarDuplicado=function(v){if(!v)return;
 var otro=ventas.find(function(x){return x.id!==v.id&&x.numero===v.numero&&(x.tipoDocumento||'FACTURA')===(v.tipoDocumento||'FACTURA')&&!x.anulada&&(x.caja||'')===(v.caja||'');});
 if(!otro)return;return ad0.apply(this,arguments);};}

/* ---- copia fiscal: solo desde la máquina que la imprimió ---- */
setTimeout(function(){if(window.GOAFiscal&&GOAFiscal.copiaDe&&!GOAFiscal.copiaDe._goaCaja){var cd0=GOAFiscal.copiaDe;GOAFiscal.copiaDe=function(v){
 if(v&&v.fiscal&&v.fiscal.serial&&GOAFiscal.serial&&v.fiscal.serial!==GOAFiscal.serial){toast('Esta factura la imprimió otra máquina fiscal (serial '+v.fiscal.serial+(v.cajaNombre?', '+v.cajaNombre:'')+'). Pide la copia desde esa computadora.');return;}
 return cd0.apply(this,arguments);};GOAFiscal.copiaDe._goaCaja=1;}},1500);

/* ---- Ajustes: "Esta computadora es…" ---- */
function maxGlobal(k){var tipo=k==='nNC'?'NOTA_CREDITO':'FACTURA',m=+real[k]||+(Object.getOwnPropertyDescriptor(ajustes,k)||{}).value||0;try{ventas.forEach(function(v){if((v.tipoDocumento||'FACTURA')===tipo&&+v.numero>m)m=+v.numero;});}catch(e){}return m;}
async function activar(){var sel=$('cjSel').value;var esDueno=!window.usuarioActual||usuarioActual.admin||!usuarios.length;
 if(!esDueno&&window.GOASeg){if(!await GOASeg.pin('Cambiar la caja de esta computadora'))return;}
 if(!sel){if(C&&!await dialogo('¿Quitar la serie de esta computadora? Las facturas nuevas volverán a la numeración general.'))return;C=null;guardar(null);toast('Serie quitada.');pintarAj();return;}
 var nom='Caja '+sel.slice(1);
 if(C&&C.id===sel){toast('Esta computadora ya es '+nom+'.');return;}
 var otras={};try{ventas.forEach(function(v){if(v.caja)otras[v.caja]=1;});}catch(e){}
 var aviso=otras[sel]?'\n⚠️ Ya hay ventas de '+nom+' en la nube. Usa ese número solo si esta computadora reemplaza a la anterior.':'';
 if(!await dialogo('¿Esta computadora será la '+nom+'?\nSus facturas saldrán como N° '+sel+'-00001… continuando desde el último número del negocio.'+aviso))return;
 var nf=maxGlobal('nFac'),nn=maxGlobal('nNC');
 if(otras[sel]){ventas.forEach(function(v){if(v.caja===sel){if((v.tipoDocumento||'FACTURA')==='FACTURA'&&+v.numero>nf)nf=+v.numero;if(v.tipoDocumento==='NOTA_CREDITO'&&+v.numero>nn)nn=+v.numero;}});}
 C={id:sel,nombre:nom,nFac:nf,nNC:nn,desde:new Date().toISOString()};guardar(C);enganchar();engancharPush();toast('✅ Esta computadora ahora es la '+nom+'.');pintarAj();}
function pintarAj(){var b=$('cjBox');if(!b)return;var fs=window.GOAFiscal&&GOAFiscal.serial;
 $('cjEstado').innerHTML=C?'✅ Esta computadora es la <b>'+esc(C.nombre)+'</b> · próxima factura: <b>N° '+C.id+'-'+String((+C.nFac||0)+1).padStart(5,'0')+'</b> · próxima nota de crédito: NC '+C.id+'-'+String((+C.nNC||0)+1).padStart(5,'0')+(fs?' · máquina fiscal serial <b>'+esc(fs)+'</b>':''):'Sin serie: usa la numeración general del negocio.';
 $('cjSel').value=C?C.id:'';}
function montarAj(){var pa=$('panel-ajustes');if(!pa||$('cjBox'))return;var d=document.createElement('div');d.className='card';d.id='cjBox';d.setAttribute('data-ajtab','2');
 d.innerHTML='<h2>🖥️ Esta computadora es…</h2><div class="hint">Si tienes varias cajas, dale a cada computadora su número. Así las facturas nunca se repiten, aunque vendan sin internet, y cada caja cuadra con su máquina fiscal. Se hace una sola vez en cada computadora.</div>'+
  '<div style="display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap;margin-top:8px"><label style="margin:0">Caja<select id="cjSel" style="min-width:160px"><option value="">Sin serie (una sola caja)</option><option value="C1">Caja 1</option><option value="C2">Caja 2</option><option value="C3">Caja 3</option><option value="C4">Caja 4</option><option value="C5">Caja 5</option></select></label><button type="button" class="btn-primary btn-sm" id="cjBtn">Guardar</button></div>'+
  '<div id="cjEstado" style="margin-top:8px;font-size:13px"></div>';
 var ref=$('atjCfgBox');if(ref&&ref.parentNode)ref.parentNode.insertBefore(d,ref);else pa.appendChild(d);
 $('cjBtn').onclick=activar;pintarAj();try{ajFiltrar();}catch(e){}}
setInterval(function(){montarAj();if($('cjBox'))pintarAj();},2000);

/* ---- Cierre de caja: resumen por caja ---- */
function porCaja(){var hoy=new Date(),g={};try{ventas.forEach(function(v){var d=new Date(v.fecha);if(d.getFullYear()!==hoy.getFullYear()||d.getMonth()!==hoy.getMonth()||d.getDate()!==hoy.getDate()||v.anulada)return;
 var k=v.cajaNombre||(v.caja?'Caja '+v.caja.slice(1):'Sin serie');var r=g[k]=g[k]||{n:0,t:0,nc:0,fis:0};if(v.tipoDocumento==='NOTA_CREDITO'){r.nc+=Math.abs(+v.total||0);}else{r.n++;r.t+=+v.total||0;}if(v.fiscal&&v.fiscal.numero)r.fis++;});}catch(e){}return g;}
if(typeof cierrePintar==='function'){var cp0=cierrePintar;cierrePintar=function(){var r=cp0.apply(this,arguments);try{var m=$('cierreModal'),acc=m&&m.querySelector('.ci-acc');var b=$('ciCajas');var g=porCaja(),ks=Object.keys(g);
 if(!acc||ks.length<2&&!C){if(b)b.remove();return r;}
 if(!b){b=document.createElement('div');b.id='ciCajas';b.style.cssText='border:1px solid var(--border);border-radius:10px;padding:8px 10px;margin:8px 0;font-size:13px';}
 var ref=$('ciRadar')||$('ciFiscal')||acc;if(b.nextSibling!==ref)ref.parentNode.insertBefore(b,ref);
 b.innerHTML='<b>🖥️ Por caja (hoy)</b>'+(C?' · estás en la <b>'+esc(C.nombre)+'</b>':'')+'<table style="width:100%;border-collapse:collapse;margin-top:4px"><tr style="color:var(--muted);font-size:12px"><td>Caja</td><td style="text-align:right">Ventas</td><td style="text-align:right">Vendido $</td><td style="text-align:right">Devuelto $</td><td style="text-align:right">Fiscales</td></tr>'+
  ks.sort().map(function(k){var x=g[k];var mia=C&&k===C.nombre;return '<tr'+(mia?' style="font-weight:700"':'')+'><td>'+esc(k)+'</td><td style="text-align:right">'+x.n+'</td><td style="text-align:right">'+n2(x.t)+'</td><td style="text-align:right">'+n2(x.nc)+'</td><td style="text-align:right">'+x.fis+'</td></tr>';}).join('')+'</table><div style="font-size:11.5px;color:var(--muted);margin-top:3px">Cada máquina fiscal saca su propio Reporte Z: compáralo con la fila de su caja.</div>';}catch(e){console.error(e);}return r;};}

window.GOACaja={actual:function(){return C;},porCaja:porCaja};
})();
