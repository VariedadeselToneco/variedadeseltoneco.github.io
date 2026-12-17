/* GOA · Modo cajero y PIN del encargado · v2
   - v2: cambiar el nivel de precio en el carrito (Mayor/Oferta) pide PIN a quien no tiene permiso;
         cada venta, anulación y devolución guarda qué usuario la hizo (para el Radar de fugas).
   - Controles por usuario (se guardan en el usuario, viajan a la nube con él):
       permisos.verCostos  (false = no ve costos ni ganancias)
       permisos.verCierre  (false = el cierre de caja pide el PIN del encargado)
       descMax             (% de descuento que puede dar sin PIN; vacío = sin límite)
     Si un campo no existe (usuarios viejos), no se restringe nada.
   - Botones "Perfil Cajero" y "Perfil Encargado" en el formulario de usuario.
   - PIN del encargado = el PIN del negocio (Ajustes). El dueño nunca lo necesita.
   - Bitácora local de autorizaciones (goa_bitacora), visible en Listados. */
(function(){
'use strict';
var BK='goa_bitacora';
function $(id){return document.getElementById(id);}
function U(){return window.usuarioActual||null;}
function esDueno(){var u=U();try{if(!usuarios.length)return true;}catch(e){}return !!(u&&u.admin);}
function nombreU(){var u=U();return u&&u.nombre||'';}
function bitacora(){try{return JSON.parse(localStorage.getItem(BK)||'[]')||[];}catch(e){return[];}}
function anotar(accion,detalle,ok){var b=bitacora();b.push({fecha:new Date().toISOString(),usuario:nombreU(),accion:accion,detalle:detalle||'',ok:ok!==false});if(b.length>3000)b=b.slice(-3000);try{localStorage.setItem(BK,JSON.stringify(b));}catch(e){}}
var S={
 puede:function(que){if(esDueno())return true;var u=U();if(!u)return true;var p=u.permisos||{};
  if(que==='costos')return p.verCostos!==false;
  if(que==='cierre')return p.verCierre!==false;
  if(que==='nivel')return p.cambiarNivel!==false;
  if(que==='stock')return p.verStock!=null?p.verStock!==false:p.verCostos!==false;
  return true;},
 descMax:function(){if(esDueno())return null;var u=U();if(!u||u.descMax==null||u.descMax==='')return null;var n=+u.descMax;return isNaN(n)?null:n;},
 /* Pide el PIN del encargado. motivo: texto que se muestra y se anota. */
 pin:async function(motivo,detalle){if(esDueno())return true;
  try{if(typeof isAdminUnlocked!=='undefined'&&isAdminUnlocked)return true;}catch(e){}
  if(!ajustes.pin){toast('🔒 '+motivo+': hace falta el PIN del encargado, pero no está configurado. Pídele al dueño que lo ponga en Ajustes.');anotar(motivo,(detalle||'')+' · sin PIN configurado',false);return false;}
  var r=await dialogo('🔒 '+motivo+'\n'+(detalle?detalle+'\n':'')+'Pide al encargado que escriba el PIN:',{input:true,tipo:'password'});
  if(r===null||r===false){anotar(motivo,(detalle||'')+' · cancelado',false);return false;}
  if(String(r)===String(ajustes.pin)){anotar(motivo,detalle,true);return true;}
  toast('PIN incorrecto.');anotar(motivo,(detalle||'')+' · PIN incorrecto',false);return false;},
 bitacora:bitacora,anotar:anotar
};
window.GOASeg=S;

/* ---------- Descuento en caja ---------- */
if(typeof finalizarVenta==='function'){var fv0=finalizarVenta;finalizarVenta=async function(){
 try{var max=S.descMax();if(max!=null){var t=calcularTotales();var pct=t.subtotal>0?t.descuento/t.subtotal*100:0;
  if(pct>max+0.01){var ok=await S.pin('Descuento mayor al permitido','Descuento de '+pct.toFixed(1).replace('.',',')+'% ($'+fmt(t.descuento)+'); este usuario puede dar hasta '+String(max).replace('.',',')+'%.');
   if(!ok){toast('Venta no cobrada: quita el descuento o pide el PIN del encargado.');return;}}}}catch(e){console.error(e);}
 return fv0.apply(this,arguments);};}

/* ---------- Quién hizo cada venta / anulación / devolución ---------- */
function sellar(v,campo){if(v&&!v[campo]&&nombreU()){v[campo]=nombreU();try{guardarLS();}catch(e){}try{nubePushVenta(v);}catch(e){}}}
if(typeof finalizarVenta==='function'){var fvS=finalizarVenta;finalizarVenta=async function(){var n=ventas.length;var r=await fvS.apply(this,arguments);try{if(ventas.length>n)sellar(ventas[ventas.length-1],'usuario');}catch(e){}return r;};}
if(typeof anularVenta==='function'){var avS=anularVenta;anularVenta=async function(){var vivas=ventas.filter(function(v){return !v.anulada;});var r=await avS.apply(this,arguments);try{vivas.forEach(function(v){if(v.anulada)sellar(v,'anuladaPor');});}catch(e){}return r;};}
if(typeof ncConfirmar==='function'){var ncS=ncConfirmar;ncConfirmar=async function(){var n=ventas.length;var r=await ncS.apply(this,arguments);try{if(ventas.length>n)sellar(ventas[ventas.length-1],'usuario');}catch(e){}return r;};}

/* ---------- Nivel de precio en el carrito ---------- */
if(typeof cambiarNivelPrecio==='function'){var cn0=cambiarNivelPrecio;cambiarNivelPrecio=async function(i){var args=arguments,self=this;
 try{if(!S.puede('nivel')){var it=carrito[i];if(it&&it.productoId){var nv=nivelesLinea(it),k=0;for(var j=0;j<nv.length;j++)if(nv[j].nivel===(it.nivel||'max'))k=j;var sig=nv[(k+1)%nv.length];var maxP=(nv.find(function(x){return x.nivel==='max';})||nv[0]).precio;
  if(sig&&sig.nivel!=='max'&&+sig.precio<+maxP-0.0001){var ok=await S.pin('Cambiar a precio '+sig.etq,it.nombre+': de $'+fmt(it.precio)+' a $'+fmt(sig.precio));if(!ok)return;}}}}catch(e){console.error(e);}
 return cn0.apply(self,args);};}

/* ---------- Cierre de caja ---------- */
var pinCajaTemp=false;
try{var permAnt=permiso;permiso=function(t){if(pinCajaTemp&&t==='caja')return true;return permAnt.apply(this,arguments);};}catch(e){}
if(typeof cierreAbrir==='function'){var ca0=cierreAbrir;cierreAbrir=async function(){var args=arguments,self=this;
 var modal=$('cierreModal');if(modal&&modal.classList.contains('show'))return ca0.apply(self,args);
 var bloqueado=!esDueno()&&(!S.puede('cierre')||(typeof permAnt==='function'&&!permAnt('caja')));
 if(bloqueado){var ok=await S.pin('Ver el cierre de caja');if(!ok)return;pinCajaTemp=true;try{return ca0.apply(self,args);}finally{pinCajaTemp=false;}}
 return ca0.apply(self,args);};}

/* ---------- Ocultar costos y ganancias ---------- */
function aplicarCostos(){var no=!S.puede('costos');document.body.classList.toggle('goa-sin-costos',no);document.body.classList.toggle('goa-sin-stock',!S.puede('stock'));
 var m=$('cierreModal');if(m)m.querySelectorAll('.dk').forEach(function(d){var lb=d.querySelector('.dk-lb');if(lb&&/ganancia|utilidad/i.test(lb.textContent))d.style.display=no?'none':'';});}
if(typeof cierrePintar==='function'){var cp0=cierrePintar;cierrePintar=function(){var r=cp0.apply(this,arguments);try{aplicarCostos();}catch(e){}return r;};}
var st=document.createElement('style');
st.textContent='body.goa-sin-costos #hpEdCosto,body.goa-sin-costos #hpEdCostoBs,body.goa-sin-costos label[for="hpEdCosto"]{display:none!important}'+
 '.us-ctrl{border:1px dashed var(--border);border-radius:10px;padding:8px 10px;margin:8px 0;background:var(--card,#fff)}.us-ctrl label{display:flex;align-items:center;gap:8px;padding:3px 0;font-weight:500}.us-ctrl input[type=checkbox]{width:auto;min-height:0}.us-perfiles{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}';
document.head.appendChild(st);

/* ---------- Formulario de usuario: perfiles y controles ---------- */
var TABS_CAJERO=['facturar'];
var TABS_ENCARGADO=['facturar','credito','cxcobrar','comandas','cotizar','productos','inventario','habladores','caja'];
function perfil(tipo){var tabs=tipo==='cajero'?TABS_CAJERO:TABS_ENCARGADO;var adm=$('usAdmin');if(adm&&adm.checked){adm.checked=false;var pb=$('permBox');if(pb)pb.style.display='block';}
 document.querySelectorAll('.permchk').forEach(function(c){c.checked=tabs.indexOf(c.getAttribute('data-perm'))>=0;});
 $('usVerCostos').checked=tipo!=='cajero';if($('usVerStock'))$('usVerStock').checked=tipo!=='cajero';$('usVerCierre').checked=tipo!=='cajero';$('usCambiarNivel').checked=tipo!=='cajero';$('usDescMax').value=tipo==='cajero'?'0':'';
 toast(tipo==='cajero'?'Perfil Cajero aplicado: solo vender, sin costos ni existencias, cierre con PIN, descuentos con PIN.':'Perfil Encargado aplicado.');}
S.perfil=perfil;
function montarForm(){var f=$('usuarioForm');if(!f||!$('permBox')||$('usCtrl'))return;
 var id=(typeof usuarioEdit!=='undefined')?usuarioEdit:null,u=null;try{u=id?usuarios.find(function(x){return x.id===id;}):null;}catch(e){}
 var p=(u&&u.permisos)||{};
 var box=document.createElement('div');box.id='usCtrl';
 box.innerHTML='<div class="us-perfiles"><button type="button" class="btn-outline btn-sm" onclick="GOASeg.perfil(\'cajero\')">🧾 Perfil Cajero</button><button type="button" class="btn-outline btn-sm" onclick="GOASeg.perfil(\'encargado\')">🧑‍💼 Perfil Encargado</button></div>'+
  '<div class="us-ctrl"><div style="font-size:12px;color:var(--muted);margin-bottom:2px">Controles (si no tiene permiso, se pide el PIN del encargado)</div>'+
  '<label><input type="checkbox" id="usVerCostos"'+(p.verCostos===false?'':' checked')+'> Ver costos y ganancias</label>'+
  '<label><input type="checkbox" id="usVerStock"'+((p.verStock!=null?p.verStock===false:p.verCostos===false)?'':' checked')+'> Ver existencias (stock) en la caja</label>'+
  '<label><input type="checkbox" id="usVerCierre"'+(p.verCierre===false?'':' checked')+'> Ver el cierre de caja sin PIN</label>'+
  '<label><input type="checkbox" id="usCambiarNivel"'+(p.cambiarNivel===false?'':' checked')+'> Cambiar a precio al mayor u oferta en la caja sin PIN</label>'+
  '<label>Descuento máximo sin PIN <input type="number" id="usDescMax" min="0" max="100" step="0.5" style="width:80px" placeholder="sin límite" value="'+(u&&u.descMax!=null&&u.descMax!==''?u.descMax:'')+'"> %</label></div>';
 var pb=$('permBox');pb.parentNode.insertBefore(box,pb);
 var pc=box.querySelector('.us-ctrl');pb.appendChild(pc);}
if(typeof usuarioGuardar==='function'){var ug0=usuarioGuardar;usuarioGuardar=function(){
 var vc=$('usVerCostos'),vr=$('usVerCierre'),vn=$('usCambiarNivel'),dm=$('usDescMax'),nom=(($('usNom')||{}).value||'').trim(),edit=(typeof usuarioEdit!=='undefined')?usuarioEdit:null;
 var vs=$('usVerStock');var datos=vc?{verStock:vs?vs.checked:vc.checked,verCostos:vc.checked,verCierre:vr.checked,cambiarNivel:vn?vn.checked:true,descMax:dm.value===''?null:Math.max(0,Math.min(100,+dm.value||0))}:null;
 var antes=null;try{antes=usuarios.map(function(x){return x.id;});}catch(e){}
 var r=ug0.apply(this,arguments);
 try{if(datos){var u=edit?usuarios.find(function(x){return x.id===edit;}):usuarios.find(function(x){return antes.indexOf(x.id)<0;})||usuarios.filter(function(x){return x.nombre===nom;}).pop();
  if(u){u.permisos=u.permisos||{};u.permisos.verCostos=datos.verCostos;u.permisos.verStock=datos.verStock;u.permisos.verCierre=datos.verCierre;u.permisos.cambiarNivel=datos.cambiarNivel;if(datos.descMax==null)delete u.descMax;else u.descMax=datos.descMax;usuariosSave();renderUsuarios();
   if(window.usuarioActual&&window.usuarioActual.id===u.id)window.usuarioActual=u;aplicarCostos();}}}catch(e){console.error(e);}
 return r;};}
/* Resumen de controles en la lista de usuarios */
if(typeof renderUsuarios==='function'){var ru0=renderUsuarios;renderUsuarios=function(){var r=ru0.apply(this,arguments);try{var l=$('usuariosLista');if(l){var orden=usuarios.slice().sort(function(a,b){return nomDe(a).localeCompare(nomDe(b));});
 l.querySelectorAll('.item').forEach(function(it,i){var u=orden[i];if(!u||u.admin)return;var p=u.permisos||{},t=[];if(p.verCostos===false)t.push('sin costos');if(p.verStock!=null?p.verStock===false:p.verCostos===false)t.push('sin existencias');if(p.verCierre===false)t.push('cierre con PIN');if(p.cambiarNivel===false)t.push('precio mayor/oferta con PIN');if(u.descMax!=null)t.push('descuento hasta '+u.descMax+'%');
  if(t.length&&!it.querySelector('.us-res')){var d=document.createElement('div');d.className='m us-res';d.style.color='#b45309';d.textContent='🔒 '+t.join(' · ');var a=it.querySelector('.actions');it.insertBefore(d,a);}});}}catch(e){}return r;};}

/* Anotar también los PIN que ya pedía el Sistema (anular, devolver, límite de crédito) */
var ctx='';
if(typeof pedirPin==='function'){var pp0=pedirPin;pedirPin=async function(){var r=await pp0.apply(this,arguments);try{if(ajustes.pin&&!esDueno())anotar(ctx||'Acción con PIN','',!!r);}catch(e){}return r;};}
['anularVenta','ncConfirmar','clLimiteOk'].forEach(function(fn){try{var f0=window[fn]||eval(fn);if(typeof f0!=='function')return;var nombres={anularVenta:'Anular venta',ncConfirmar:'Devolución (nota de crédito)',clLimiteOk:'Pasar límite de crédito'};
 var w=async function(){ctx=nombres[fn];try{return await f0.apply(this,arguments);}finally{ctx='';}};eval(fn+'=w');}catch(e){}});

function iniciar(){montarForm();aplicarCostos();}
setInterval(iniciar,700);iniciar();
})();
