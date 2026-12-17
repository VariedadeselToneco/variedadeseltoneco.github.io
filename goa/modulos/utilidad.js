/* GOA · Utilidad sobre la venta o sobre el costo · v1
   Ajustes → 1. Negocio: el comerciante elige cómo se calcula el % de utilidad.
   - Sobre la venta (margen):  precio = costo / (1 − %)   → costo $1 y 20 % = $1,25
   - Sobre el costo (recargo): precio = costo × (1 + %)   → costo $1 y 20 % = $1,20
   Las fórmulas del Sistema usan goaPU / goaUP (definidas en el <head> de index.html),
   que leen ajustes.utilModo. Al cambiar el modo se convierten los % guardados en las
   presentaciones para que NINGÚN precio cambie (antes se guarda un respaldo). */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function modo(){try{return ajustes.utilModo==='costo'?'costo':'venta';}catch(e){return 'venta';}}
function r2(x){return Math.round(x*100)/100;}
/* % sobre venta → % sobre costo y al revés (mismo precio) */
function convertir(u,aCosto){u=+u;if(!isFinite(u))return u;
 if(aCosto)return u>=100?u:r2(u/(100-u)*100);
 return u<=-100?u:r2(u/(100+u)*100);}
function aviso(t){try{toast(t);}catch(e){alert(t);}}
function preguntar(t){try{return Promise.resolve(dialogo(t));}catch(e){return Promise.resolve(confirm(t));}}

function pintar(){var c=$('goaUtilCard');if(!c)return;var m=modo();
 c.querySelectorAll('input[name=goaUtilModo]').forEach(function(r){r.checked=r.value===m;});
 var b=$('goaUtilEstado');if(b)b.textContent=m==='costo'?'Ahora: sobre el COSTO (recargo)':'Ahora: sobre la VENTA (margen)';
 etiquetas();}
/* los campos de % aceptan más de 99 cuando es sobre el costo, y la etiqueta lo dice */
function etiquetas(){var m=modo();
 [['prodMargen','99'],['compUtil','99'],['pmPct','95']].forEach(function(x){var i=$(x[0]);if(!i)return;if(m==='costo')i.removeAttribute('max');else i.setAttribute('max',x[1]);});
 var l=document.querySelector('label[for="prodMargen"]');if(l)l.innerHTML='% Utilidad <small style="opacity:.7">'+(m==='costo'?'s/ costo':'s/ venta')+'</small>';}

function cambiar(nuevo){var viejo=modo();if(nuevo===viejo){pintar();return;}
 var aCosto=nuevo==='costo';
 preguntar('¿Calcular la utilidad sobre '+(aCosto?'el COSTO':'la VENTA')+'?\n\n'+
  'Tus precios NO cambian: el Sistema convierte los % que tienes guardados.\n'+
  (aCosto?'Ej: 20 % sobre la venta pasa a 25 % sobre el costo.':'Ej: 25 % sobre el costo pasa a 20 % sobre la venta.')+
  '\nAntes se guarda un respaldo de tus productos.').then(function(ok){
  if(!ok){pintar();return;}
  var n=0;
  try{localStorage.setItem('goa_respaldo_util_'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-'),JSON.stringify(productos));}catch(e){}
  try{productos.forEach(function(p){
   (p.presentaciones||[]).forEach(function(pr){if(pr&&pr.util!=null&&pr.util!==''){pr.util=convertir(pr.util,aCosto);n++;}});
   if(p.util!=null&&p.util!==''){p.util=convertir(p.util,aCosto);n++;}});}catch(e){}
  ajustes.utilModo=nuevo;
  try{guardarLS();}catch(e){}
  pintar();
  aviso('✅ Utilidad sobre '+(aCosto?'el costo':'la venta')+'. '+(n?n+' porcentaje(s) convertidos; ':'')+'los precios quedaron igual.');
 });}

function montar(){if($('goaUtilCard'))return;etiquetas();
 var cards=document.querySelectorAll('#panel-ajustes .card[data-ajtab="1"]');if(!cards.length)return;
 var d=document.createElement('div');d.className='card';d.id='goaUtilCard';d.setAttribute('data-ajtab','1');
 d.innerHTML='<h2>Cómo calcular la utilidad (%)</h2>'+
  '<p style="font-size:12px;color:var(--muted);margin-top:-6px">Elige cómo quieres que el Sistema saque el precio cuando escribes un % de utilidad (productos, presentaciones, compras, ajuste de precios y compuestos).</p>'+
  '<div class="checkbox-row"><input type="radio" name="goaUtilModo" id="goaUtilV" value="venta"><label for="goaUtilV"><b>Sobre la venta</b> (margen) · costo $1 + 20 % = <b>$1,25</b></label></div>'+
  '<div class="checkbox-row"><input type="radio" name="goaUtilModo" id="goaUtilC" value="costo"><label for="goaUtilC"><b>Sobre el costo</b> (recargo) · costo $1 + 20 % = <b>$1,20</b></label></div>'+
  '<div class="hint" id="goaUtilEstado" style="margin-top:6px"></div>'+
  '<div class="hint">Al cambiar, tus precios se quedan igual: solo se convierten los % guardados.</div>';
 var ult=cards[0];ult.parentNode.insertBefore(d,ult.nextSibling);
 d.querySelectorAll('input[name=goaUtilModo]').forEach(function(r){r.addEventListener('change',function(){if(r.checked)cambiar(r.value);});});
 pintar();}

/* refrescar cuando abren Ajustes (los ajustes pueden llegar de la nube) */
if(typeof window.ajTab==='function'){var o=window.ajTab;window.ajTab=function(){var r=o.apply(this,arguments);try{pintar();}catch(e){}return r;};}
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('[data-tab]'))setTimeout(pintar,50);},true);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',montar);else montar();
window.GOAUtil={modo:modo,convertir:convertir,cambiar:cambiar};
})();
