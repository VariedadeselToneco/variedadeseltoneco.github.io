/* GOA · Historial de las cuentas en espera · v1
   Cada cuenta en espera de la caja guarda quién hizo qué y cuándo (cuenta.hist):
   - "Puesta en espera" (quién la puso; la primera vez) y "Vuelta a poner en espera".
   - "Abierta" cada vez que alguien la carga, con usuario, caja/equipo, fecha y hora.
   - Al cobrarla, el historial pasa a la venta (venta.esperaHist). Al borrarla, queda en la bitácora.
   En la lista "En espera" se ve "Puesta por …" y un botón "Historial". Se sincroniza con la nube
   igual que la cuenta en espera. */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function quien(){try{return esperaQuien();}catch(e){var u=window.usuarioActual;return u&&u.nombre||'Equipo';}}
function equipo(){var c='';try{var g=JSON.parse(localStorage.getItem('goa_caja')||'null');if(g)c=g.nombre||g.serie||(g.n?'Caja '+g.n:'')||'';}catch(e){}
 if(!c)try{c=ajustes.equipoNombre||'';}catch(e){}if(!c)try{c='Equipo '+nbDev().slice(0,4);}catch(e){}return c;}
function fh(iso){try{return new Date(iso).toLocaleString('es-VE',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'});}catch(e){return iso;}}
function anota(c,accion){if(!c)return;c.hist=c.hist||[];c.hist.push({accion:accion,quien:quien(),equipo:equipo(),fecha:new Date().toISOString()});}
function guardar(){try{esperaGuardar();}catch(e){}}
function bit(accion,det){try{GOASeg.anotar(accion,det,true);}catch(e){}}
function lista(){try{return enEspera||[];}catch(e){return [];}}

/* poner en espera */
if(typeof window.esperaPoner==='function'){var ep0=window.esperaPoner;
 window.esperaPoner=async function(){var act=null,antes='',ids=lista().map(function(c){return c.id;});try{act=esperaActiva;var c0=act&&lista().find(function(x){return x.id===act;});antes=c0?c0.actualizada||'':'';}catch(e){}
  var r=await ep0.apply(this,arguments);
  try{var l=lista(),c=null,nuevo=false;
   if(act){c=l.find(function(x){return x.id===act;});}
   if(!c){c=l.find(function(x){return ids.indexOf(x.id)<0;});nuevo=!!c;}
   if(c&&(nuevo||(act&&c.actualizada!==antes))){
    anota(c,nuevo||!(c.hist&&c.hist.length)?'Puesta en espera':'Vuelta a poner en espera');
    if(nuevo){c.puestaPor=quien();c.puestaEn=new Date().toISOString();}
    guardar();bit('Cuenta en espera',(nuevo?'Puesta: ':'Vuelta a poner: ')+(c.ref||''));}}catch(e){console.error(e);}
  return r;};}
/* abrir (cargar) */
if(typeof window.esperaCargar==='function'){var ec0=window.esperaCargar;
 window.esperaCargar=async function(id){var r=await ec0.apply(this,arguments);
  try{if(esperaActiva===id){var c=lista().find(function(x){return x.id===id;});if(c){anota(c,'Abierta');guardar();bit('Cuenta en espera','Abierta: '+(c.ref||''));}}}catch(e){console.error(e);}
  return r;};}
/* borrar */
if(typeof window.esperaBorrar==='function'){var eb0=window.esperaBorrar;
 window.esperaBorrar=async function(id){var c=lista().find(function(x){return x.id===id;}),copia=c?JSON.parse(JSON.stringify(c)):null;
  var r=await eb0.apply(this,arguments);
  try{if(copia&&!lista().some(function(x){return x.id===id;})){bit('Cuenta en espera borrada',(copia.ref||'')+' · puesta por '+(copia.puestaPor||copia.por||'')+' · '+(copia.hist||[]).map(function(h){return h.accion+' '+h.quien+' '+fh(h.fecha);}).join(' | '));}}catch(e){}
  return r;};}
/* al cobrar: el historial pasa a la venta */
if(typeof window.finalizarVenta==='function'){var fv0=window.finalizarVenta;
 window.finalizarVenta=function(){var act=null,hist=null,n0=0;try{act=esperaActiva;n0=ventas.length;}catch(e){}
  if(act){var c=lista().find(function(x){return x.id===act;});if(c)hist={ref:c.ref,puestaPor:c.puestaPor||c.por||'',hist:JSON.parse(JSON.stringify(c.hist||[]))};}
  var r=fv0.apply(this,arguments);
  if(hist)Promise.resolve(r).then(function(){try{if(ventas.length>n0){var v=ventas[ventas.length-1];hist.hist.push({accion:'Cobrada',quien:quien(),equipo:equipo(),fecha:new Date().toISOString()});v.esperaHist=hist;try{guardarLS();}catch(e){}}}catch(e){}});
  return r;};}

/* ---------- lista "En espera": quién la puso + historial ---------- */
var css=document.createElement('style');
css.textContent='.goa-esq{display:block;font-size:12px;color:#1e3a8a;font-weight:700;margin-top:2px}.goa-esh{background:none;border:none;color:#2563eb;text-decoration:underline;cursor:pointer;font-size:12px;padding:0;margin-left:6px}'+
 '.goa-eshl{margin:4px 0 0;padding:6px 8px;border-radius:8px;background:var(--bg,#f5f7fb);font-size:12px;line-height:1.5}.goa-eshl div b{font-weight:700}';
document.head.appendChild(css);
function pintarLista(){var b=$('esBody');if(!b)return;b.querySelectorAll('.es-it').forEach(function(it){if(it.querySelector('.goa-esq'))return;
 var bt=it.querySelector('[onclick^="esperaCargar("]');if(!bt)return;var m=/esperaCargar\('([^']+)'\)/.exec(bt.getAttribute('onclick'));if(!m)return;
 var c=lista().find(function(x){return x.id===m[1];});if(!c)return;var info=it.querySelector('.es-i');if(!info)return;
 var h=c.hist||[],q=document.createElement('small');q.className='goa-esq';
 q.innerHTML='👤 Puesta por <b>'+esc(c.puestaPor||c.por||'—')+'</b> · '+esc(fh(c.puestaEn||c.creada))+(h.length?' <button type="button" class="goa-esh">Historial ('+h.length+')</button>':'');
 info.appendChild(q);
 var btn=q.querySelector('.goa-esh');if(btn)btn.addEventListener('click',function(e){e.stopPropagation();var l=info.querySelector('.goa-eshl');if(l){l.remove();return;}
  l=document.createElement('div');l.className='goa-eshl';
  l.innerHTML=h.slice().reverse().map(function(x){return '<div>'+esc(fh(x.fecha))+' · <b>'+esc(x.accion)+'</b> · '+esc(x.quien)+(x.equipo?' <span style="color:var(--muted)">('+esc(x.equipo)+')</span>':'')+'</div>';}).join('');
  info.appendChild(l);});});}
if(typeof window.esperaLista==='function'){var el0=window.esperaLista;window.esperaLista=function(){var r=el0.apply(this,arguments);try{pintarLista();}catch(e){}return r;};}
window.GOAEsperaHist={fh:fh};
})();
