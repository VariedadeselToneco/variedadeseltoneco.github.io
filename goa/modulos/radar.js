/* GOA · Radar de fugas en el cierre de caja · v1
   Recuadro con semáforo dentro del cierre (Alt+X): anulaciones, devoluciones, descuentos,
   precios al mayor/oferta, PIN rechazados, ventas con pérdida o margen bajo, costos viejos
   y documentos fiscales pendientes. Solo lo ven quienes pueden ver costos (dueño/encargado). */
(function(){
'use strict';
var CK='goa_radar_cfg';
function $(id){return document.getElementById(id);}
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function n2(x){x=+x||0;return x.toLocaleString('es-VE',{minimumFractionDigits:2,maximumFractionDigits:2});}
function cfg(){var c={};try{c=JSON.parse(localStorage.getItem(CK)||'{}')||{};}catch(e){}return {margen:c.margen!=null?+c.margen:10,dias:c.dias!=null?+c.dias:60};}
function guardarCfg(c){try{localStorage.setItem(CK,JSON.stringify(c));}catch(e){}}
function mismoDia(iso,d){if(!iso)return false;var x=new Date(iso);return x.getFullYear()===d.getFullYear()&&x.getMonth()===d.getMonth()&&x.getDate()===d.getDate();}
function hora(iso){try{return new Date(iso).toLocaleTimeString('es-VE',{hour:'2-digit',minute:'2-digit'});}catch(e){return'';}}
function numV(v){try{return ventaNum(v);}catch(e){return 'N° '+v.numero;}}
function prod(id){try{return productos.find(function(p){return p.id===id;});}catch(e){return null;}}
function quien(n){return n?' · '+n:'';}

function analizar(dia){var c=cfg(),av=[];dia=dia||new Date();
 var vs=[];try{vs=ventas;}catch(e){}
 var hoy=vs.filter(function(v){return mismoDia(v.fecha,dia);});
 var facturas=hoy.filter(function(v){return v.tipoDocumento!=='NOTA_CREDITO'&&!v.anulada;});
 var totalVend=facturas.reduce(function(a,v){return a+(+v.total||0);},0);
 /* 1. Anulaciones */
 var anu=vs.filter(function(v){return v.anulada&&mismoDia(v.anuladaFecha||v.fecha,dia);});
 if(anu.length){var m=anu.reduce(function(a,v){return a+(+v.total||0);},0),porU={};anu.forEach(function(v){var k=v.anuladaPor||'(sin usuario)';porU[k]=(porU[k]||0)+1;});
  var grave=anu.length>=3||(totalVend>0&&m/totalVend>0.05);
  av.push({nivel:grave?2:1,t:anu.length+' venta(s) anulada(s) por $'+n2(m),sub:Object.keys(porU).map(function(k){return k+': '+porU[k];}).join(' · '),
   det:anu.map(function(v){return [numV(v),hora(v.anuladaFecha||v.fecha),(v.cliente&&v.cliente.nombre)||'','$'+n2(v.total),v.anuladaPor||''];}),cols:['Venta','Hora','Cliente','Monto','Anuló']});}
 /* 2. Devoluciones */
 var dev=hoy.filter(function(v){return v.tipoDocumento==='NOTA_CREDITO'&&!v.anulada;});
 if(dev.length){var md=dev.reduce(function(a,v){return a+Math.abs(+v.total||0);},0);
  av.push({nivel:1,t:dev.length+' devolución(es) por $'+n2(md),sub:'Motivos: '+dev.map(function(v){return v.motivo||'sin motivo';}).filter(function(x,i,a){return a.indexOf(x)===i;}).join(', '),
   det:dev.map(function(v){return [numV(v),hora(v.fecha),(v.cliente&&v.cliente.nombre)||'',v.motivo||'','$'+n2(Math.abs(v.total)),v.usuario||''];}),cols:['Nota','Hora','Cliente','Motivo','Monto','Usuario']});}
 /* 3. Descuentos */
 var des=facturas.filter(function(v){return (+v.descuento||0)>0.005;});
 if(des.length){var mds=des.reduce(function(a,v){return a+(+v.descuento||0);},0),pct=totalVend>0?mds/(totalVend+mds)*100:0;
  var bit=window.GOASeg?GOASeg.bitacora().filter(function(b){return mismoDia(b.fecha,dia)&&/Descuento/.test(b.accion);}):[];
  var conPin=bit.filter(function(b){return b.ok;}).length;
  av.push({nivel:pct>5?2:1,t:'Descuentos: $'+n2(mds)+' en '+des.length+' venta(s) ('+n2(pct)+'% de lo vendido)',sub:conPin?conPin+' pasaron el límite y se autorizaron con PIN':'',
   det:des.map(function(v){return [numV(v),hora(v.fecha),(v.cliente&&v.cliente.nombre)||'','$'+n2(v.subtotal),'$'+n2(v.descuento),v.subtotal?n2(v.descuento/v.subtotal*100)+'%':'',v.usuario||''];}),cols:['Venta','Hora','Cliente','Subtotal','Descuento','%','Usuario']});}
 /* 4. Precios al mayor / oferta en la caja */
 var niv=[];facturas.forEach(function(v){(v.items||[]).forEach(function(it){if(it.nivel&&it.nivel!=='max'){var p=prod(it.productoId),max=p?+p.precio*(+it.factor||1):0;var dif=max>0?(max-(+it.precio||0))*(+it.cantidad||0):0;niv.push({v:v,it:it,dif:dif,max:max});}});});
 if(niv.length){var sd=niv.reduce(function(a,x){return a+Math.max(0,x.dif);},0);
  av.push({nivel:1,t:niv.length+' renglón(es) cobrados a precio al mayor u oferta (dejó de entrar ≈ $'+n2(sd)+')',sub:'',
   det:niv.map(function(x){return [numV(x.v),hora(x.v.fecha),x.it.nombre,x.it.nivel,x.max?'$'+n2(x.max):'','$'+n2(x.it.precio),x.v.usuario||''];}),cols:['Venta','Hora','Producto','Nivel','Precio máximo','Cobrado','Usuario']});}
 /* 5. PIN rechazados */
 var rech=window.GOASeg?GOASeg.bitacora().filter(function(b){return mismoDia(b.fecha,dia)&&!b.ok;}):[];
 if(rech.length)av.push({nivel:rech.length>=2?2:1,t:rech.length+' intento(s) sin autorizar (PIN incorrecto o cancelado)',sub:'',
  det:rech.map(function(b){return [hora(b.fecha),b.usuario||'',b.accion,b.detalle||''];}),cols:['Hora','Usuario','Acción','Detalle']});
 /* 6. Ventas con pérdida o margen bajo */
 var perd={},bajo={},sinCosto={};facturas.forEach(function(v){var fac=v.subtotal?((v.subtotal||0)-(v.descuento||0))/v.subtotal:1;(v.items||[]).forEach(function(it){var q=(+it.cantidad||0),u=q*(+it.factor||1);if(!(q>0))return;
  var venta=(+it.precio||0)*q*fac,co=(+it.costo||0)*u;var k=it.productoId||it.nombre;
  if(!(+it.costo>0)){var p=prod(it.productoId);if(p&&!p.servicio){sinCosto[k]=sinCosto[k]||{n:it.nombre,q:0};sinCosto[k].q+=u;}return;}
  var mg=venta>0?(venta-co)/venta*100:-100;
  if(venta<co-0.005){var r=perd[k]=perd[k]||{n:it.nombre,q:0,v:0,c:0};r.q+=u;r.v+=venta;r.c+=co;}
  else if(mg<c.margen){var r2=bajo[k]=bajo[k]||{n:it.nombre,q:0,v:0,c:0};r2.q+=u;r2.v+=venta;r2.c+=co;}});});
 var pk=Object.keys(perd);if(pk.length){var tp=pk.reduce(function(a,k){return a+(perd[k].c-perd[k].v);},0);
  av.push({nivel:2,t:pk.length+' producto(s) vendidos por debajo del costo (pérdida $'+n2(tp)+')',sub:'Revisa el precio o el costo cargado',
   det:pk.map(function(k){var r=perd[k];return [r.n,r.q,'$'+n2(r.v),'$'+n2(r.c),'-$'+n2(r.c-r.v)];}),cols:['Producto','Cantidad','Vendido','Costo','Pérdida']});}
 var bk=Object.keys(bajo);if(bk.length)av.push({nivel:1,t:bk.length+' producto(s) con margen menor a '+c.margen+'%',sub:'',
  det:bk.map(function(k){var r=bajo[k];return [r.n,r.q,'$'+n2(r.v),'$'+n2(r.c),n2((r.v-r.c)/r.v*100)+'%'];}),cols:['Producto','Cantidad','Vendido','Costo','Margen']});
 var sk=Object.keys(sinCosto);if(sk.length)av.push({nivel:1,t:sk.length+' producto(s) vendidos sin costo cargado',sub:'No se puede saber si dejan ganancia',
  det:sk.map(function(k){return [sinCosto[k].n,sinCosto[k].q];}),cols:['Producto','Cantidad']});
 /* 7. Costos viejos (productos con existencia) */
 var lim=Date.now()-c.dias*864e5,ult={};try{movInv.forEach(function(m){if(/carga|compra/.test(m.tipo||'')){var t=new Date(m.fecha).getTime();if(!ult[m.productoId]||t>ult[m.productoId])ult[m.productoId]=t;}});}catch(e){}
 var viejos=[];try{productos.forEach(function(p){if(p.servicio||!((+p.stock||0)>0)||!(+p.costo>0))return;var t=ult[p.id]||0;if(t&&t<lim)viejos.push({p:p,t:t});});}catch(e){}
 if(viejos.length){viejos.sort(function(a,b){return a.t-b.t;});av.push({nivel:1,t:viejos.length+' producto(s) sin actualizar el costo hace más de '+c.dias+' días',sub:'Con la inflación, el costo viejo hace ver más ganancia de la real',
  det:viejos.slice(0,200).map(function(x){return [x.p.nombre,new Date(x.t).toLocaleDateString('es-VE'),'$'+n2(x.p.costo),'$'+n2(x.p.precio)];}),cols:['Producto','Último costo','Costo','Precio']});}
 /* 8. Fiscal pendiente */
 var fp=vs.filter(function(v){return v.fiscalPendiente&&!v.anulada;});
 if(fp.length)av.push({nivel:2,t:fp.length+' documento(s) sin imprimir en la impresora fiscal',sub:'Ajustes → Impresora fiscal → Reintentar pendientes',
  det:fp.map(function(v){return [numV(v),new Date(v.fecha).toLocaleString('es-VE'),'$'+n2(Math.abs(v.total)),v.fiscalError||''];}),cols:['Documento','Fecha','Monto','Error']});
 var nivel=av.reduce(function(a,x){return Math.max(a,x.nivel);},0);
 av.sort(function(a,b){return b.nivel-a.nivel;});
 return {nivel:nivel,avisos:av,dia:dia,ventas:facturas.length,total:totalVend};}

var ultimo=null;
function pintar(){var m=$('cierreModal');if(!m)return;var acc=m.querySelector('.ci-acc');var box=$('ciRadar');
 var ve=!window.GOASeg||GOASeg.puede('costos');if(!acc||!ve){if(box)box.remove();return;}
 if(!box){box=document.createElement('div');box.id='ciRadar';}
 var ref=$('ciFiscal')||acc;if(box.nextSibling!==ref)ref.parentNode.insertBefore(box,ref);
 var r=analizar();ultimo=r;var col=['#16a34a','#d97706','#dc2626'][r.nivel],bg=['#f0fdf4','#fffbeb','#fef2f2'][r.nivel],ic=['🟢','🟡','🔴'][r.nivel];
 var txt=r.nivel===0?'Todo normal hoy':r.nivel===1?'Hay '+r.avisos.length+' cosa(s) para revisar':'Atención: hay algo raro';
 box.style.cssText='border:1.5px solid '+col+';background:'+bg+';border-radius:10px;padding:8px 10px;margin:8px 0;color:#1e293b';
 var c=cfg();
 box.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b style="color:'+col+'">'+ic+' Radar de fugas · '+txt+'</b><span style="display:flex;gap:6px"><button type="button" class="btn-outline btn-sm" onclick="GOARadar.imprimir()">🖨️ Imprimir</button></span></div>'+
  (r.avisos.length?'<div style="margin-top:6px">'+r.avisos.map(function(a,i){var ci=['🟢','🟡','🔴'][a.nivel];
   return '<details style="border-top:1px solid rgba(0,0,0,.08);padding:4px 0"><summary style="cursor:pointer">'+ci+' '+esc(a.t)+(a.sub?' <small style="color:#64748b">· '+esc(a.sub)+'</small>':'')+'</summary>'+tabla(a)+'</details>';}).join('')+'</div>':'<div style="font-size:12px;color:#475569;margin-top:4px">Sin anulaciones, devoluciones, descuentos ni ventas con pérdida hoy.</div>')+
  '<details style="margin-top:4px;font-size:12px"><summary style="cursor:pointer;color:#64748b">⚙️ Ajustar el radar</summary><label style="display:inline-flex;gap:6px;align-items:center;margin:4px 10px 0 0">Margen mínimo <input type="number" id="rdMargen" value="'+c.margen+'" style="width:64px;min-height:0;padding:2px 6px"> %</label><label style="display:inline-flex;gap:6px;align-items:center">Costo viejo después de <input type="number" id="rdDias" value="'+c.dias+'" style="width:64px;min-height:0;padding:2px 6px"> días</label></details>';
 ['rdMargen','rdDias'].forEach(function(id){var e=$(id);if(e)e.onchange=function(){guardarCfg({margen:+$('rdMargen').value||0,dias:+$('rdDias').value||60});pintar();};});}
function tabla(a){return '<div style="overflow:auto;max-height:220px"><table style="border-collapse:collapse;width:100%;font-size:12px;margin:4px 0"><thead><tr>'+a.cols.map(function(c){return '<th style="text-align:left;border-bottom:1px solid #cbd5e1;padding:2px 4px">'+esc(c)+'</th>';}).join('')+'</tr></thead><tbody>'+
 a.det.map(function(f){return '<tr>'+f.map(function(x){return '<td style="border-bottom:1px solid #e2e8f0;padding:2px 4px">'+esc(x)+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div>';}
function imprimir(){var r=ultimo||analizar();var w=window.open('','_blank');if(!w){toast('Permite las ventanas emergentes para imprimir.');return;}
 var neg='';try{neg=ajustes.negNombre||'';}catch(e){}
 w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Radar de fugas</title><style>body{font-family:Arial,sans-serif;font-size:11px;margin:14px}h1{font-size:16px;margin:0}h2{font-size:12.5px;margin:12px 0 4px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:3px 5px;text-align:left}th{background:#eee}</style></head><body>'+
  '<h1>'+['🟢','🟡','🔴'][r.nivel]+' Radar de fugas</h1><div>'+esc(neg)+' · '+r.dia.toLocaleDateString('es-VE')+' · '+r.ventas+' ventas por $'+n2(r.total)+'</div>'+
  (r.avisos.length?r.avisos.map(function(a){return '<h2>'+['🟢','🟡','🔴'][a.nivel]+' '+esc(a.t)+'</h2>'+(a.sub?'<div>'+esc(a.sub)+'</div>':'')+'<table><tr>'+a.cols.map(function(c){return '<th>'+esc(c)+'</th>';}).join('')+'</tr>'+a.det.map(function(f){return '<tr>'+f.map(function(x){return '<td>'+esc(x)+'</td>';}).join('')+'</tr>';}).join('')+'</table>';}).join(''):'<p>Todo normal.</p>')+
  '<script>window.onload=function(){setTimeout(function(){window.print();},200);};<\/script></body></html>');w.document.close();}
window.GOARadar={analizar:analizar,pintar:pintar,imprimir:imprimir};
if(typeof cierrePintar==='function'){var cp0=cierrePintar;cierrePintar=function(){var r=cp0.apply(this,arguments);try{pintar();}catch(e){console.error(e);}return r;};}
})();
