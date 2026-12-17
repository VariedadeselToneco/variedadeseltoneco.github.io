/* GOA · Caja: datos opcionales del pago, ventanita de venta sin correo/WhatsApp y "Máquina fiscal" como modelo único */
(function(){
/* 1) Ventanita de venta terminada: sin 3 (correo) ni 4 (WhatsApp) */
var st=document.createElement('style');
st.textContent='#pvModal button[onclick="pvAccion(3)"],#pvModal button[onclick="pvAccion(4)"]{display:none!important}'+
 '#pgExtra{display:none;gap:8px;flex-wrap:wrap;margin:6px 0 2px}#pgExtra.on{display:flex}#pgExtra>div{flex:1;min-width:140px}#pgExtra label{font-size:12px}#pgExtra input{width:100%}';
document.head.appendChild(st);
if(typeof pvAccion==='function'){var pv0=pvAccion;pvAccion=function(n){if(n===3||n===4)return;return pv0.apply(this,arguments)}}
window.addEventListener('keydown',function(e){var m=document.getElementById('pvModal');if(m&&m.classList.contains('show')&&(e.key==='3'||e.key==='4')){e.preventDefault();e.stopImmediatePropagation()}},true);
/* 2) Datos opcionales del pago */
var GRUPOS={'Tarjeta de Débito':'punto','Tarjeta de Crédito':'punto','Pago móvil':'banco','Transferencia Bs':'banco','Transferencia Zelle $':'zelle'};
var CAMPOS={punto:[['ref','N° de transacción del punto (opcional)','numeric']],banco:[['cedula','Cédula de quien pagó (opcional)','text'],['telefono','Teléfono de quien pagó (opcional)','tel']],zelle:[['titular','Nombre del titular (opcional)','text'],['ref','Referencia (opcional)','text']]};
function grupo(){var s=document.getElementById('metodoPago');return s?GRUPOS[s.value]||'':''}
function pintarExtra(){var s=document.getElementById('metodoPago');if(!s)return;var box=document.getElementById('pgExtra');
 if(!box){box=document.createElement('div');box.id='pgExtra';var fila=s.closest('.row')||s.parentNode;fila.parentNode.insertBefore(box,fila.nextSibling)}
 var g=grupo();if(box.dataset.g===g)return;box.dataset.g=g;
 box.innerHTML=(CAMPOS[g]||[]).map(function(c){return '<div><label>'+c[1]+'</label><input id="pgx_'+c[0]+'" inputmode="'+(c[2]==='numeric'?'numeric':c[2]==='tel'?'tel':'text')+'" autocomplete="off" maxlength="40"></div>'}).join('');
 box.className=g?'on':'';
 box.querySelectorAll('input').forEach(function(i){i.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();var m=document.getElementById('montoRecibido');if(m)m.focus()}})})}
function leerExtra(){var g=grupo(),o={};(CAMPOS[g]||[]).forEach(function(c){var i=document.getElementById('pgx_'+c[0]);var v=i?String(i.value||'').trim():'';if(v)o[c[0]]=v});return o}
function limpiarExtra(){document.querySelectorAll('#pgExtra input').forEach(function(i){i.value=''})}
if(typeof agregarPago==='function'){var ap0=agregarPago;agregarPago=function(){var extra=leerExtra(),n=(typeof pagos!=='undefined'&&pagos)?pagos.length:0;var r=ap0.apply(this,arguments);try{if(r&&pagos.length>n){Object.assign(pagos[pagos.length-1],extra);limpiarExtra()}}catch(e){}return r}}
function detalle(p){var a=[];if(p.ref)a.push('Ref. '+p.ref);if(p.cedula)a.push('C.I. '+p.cedula);if(p.telefono)a.push(p.telefono);if(p.titular)a.push(p.titular);return a.length?' · '+a.join(' · '):''}
if(typeof pagosTexto==='function'){var pt0=pagosTexto;pagosTexto=function(v){var t=pt0.apply(this,arguments);try{var ps=pagosDe(v);if(ps.length&&ps.some(function(p){return p.ref||p.cedula||p.telefono||p.titular})){var partes=t.split(' + ');if(partes.length===ps.length)t=partes.map(function(x,i){return x+detalle(ps[i])}).join(' + ')}}catch(e){}return t}}
document.addEventListener('change',function(e){if(e.target&&e.target.id==='metodoPago')pintarExtra()},true);
/* 3) Con impresora fiscal activa: "Máquina fiscal" como modelo único (talonario solo de contingencia) */
function fiscalActiva(){try{return !!(JSON.parse(localStorage.getItem('goa_fiscal_cfg')||'{}')||{}).activa}catch(e){return false}}
function medio(){var s=document.getElementById('ventaMedio');if(!s)return;var o=s.querySelector('option[value="DIGITAL"]');if(!o)return;var txt=fiscalActiva()?'Máquina fiscal':'Digital';if(o.textContent!==txt)o.textContent=txt}
function todo(){try{pintarExtra()}catch(e){}try{medio()}catch(e){}}
todo();setInterval(todo,700);
})();
