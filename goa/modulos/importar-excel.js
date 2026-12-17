/* GOA · Importar Excel mejorado · v1
   Arregla tres problemas del importador de productos (Inventario → Existencias → Importar Excel):
   1. Presentaciones: al cambiar el precio base, la presentación de factor 1 (Unidad) toma el precio nuevo
      y las demás (Caja, Bulto…) suben o bajan en la misma proporción. Igual el precio al mayor y oferta.
   2. Nombres casi iguales: "445 g" y "445g", mayúsculas, acentos y puntos ya no crean un producto repetido.
   3. Columnas: si hay varias columnas de precio o de costo, usa la de precio de venta en $ (Precio Máximo,
      Precio, PVP) y no la de Bs, mayor u oferta. Y lee bien números como 1,250.50.
   Muestra en la vista previa qué columnas usó y qué productos encontró por nombre parecido. */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function norm(t){return String(t==null?'':t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
/* nombre compacto: sin espacios ni signos; "grs"/"gr" = "g", "lts"/"lt" = "l", "kgs" = "kg", "und"/"unds" = "u" */
function compacto(t){return norm(t).replace(/(\d)\s*(grs?|gramos?)\b/g,'$1g').replace(/(\d)\s*(lts?|litros?)\b/g,'$1l').replace(/(\d)\s*(kgs?|kilos?)\b/g,'$1kg').replace(/(\d)\s*(ml|cc)\b/g,'$1ml').replace(/[^a-z0-9]/g,'');}
function r2(x){return Math.round((+x||0)*100)/100;}
var info=null;   /* lo que se muestra en la vista previa */

/* ---- 3a. números: "1,250.50" (formato inglés) se lee como 1250,50 ---- */
if(typeof numVE==='function'){var nv0=numVE;numVE=function(x){var s=String(x==null?'':x).trim().replace(/[^0-9.,-]/g,'');
 if(s.indexOf('.')>=0&&s.indexOf(',')>=0&&s.lastIndexOf('.')>s.lastIndexOf(','))return parseFloat(s.replace(/,/g,''));
 return nv0.apply(this,arguments);};}

/* ---- 3b. elegir la columna correcta de precio y de costo ---- */
function puntajePrecio(h){if(/bs|bolivar|mayor|oferta|minimo|iva|promedio|anterior|compra|costo/.test(h))return 0;if(/maximo|venta|pvp|detal/.test(h))return 3;if(h==='precio')return 2;return 1;}
function puntajeCosto(h){if(/bs|bolivar|anterior/.test(h))return 0;if(/calculado|actual|reposicion/.test(h))return 3;if(h==='costo')return 2;if(/promedio/.test(h))return 1;return 1;}
function prepararColumnas(filas){info={precio:'',costo:'',existencia:'',porNombre:[],presentaciones:0};
 for(var i=0;i<Math.min(filas.length,40);i++){var f=(filas[i]||[]).map(norm);
  if(f.indexOf('nombre')<0||!f.some(function(x){return x.indexOf('codigo')===0;}))continue;
  var pre=[],cos=[];f.forEach(function(h,c){if(h.indexOf('precio')===0)pre.push(c);else if(h.indexOf('costo')===0)cos.push(c);else if(h.indexOf('existencia')===0)info.existencia=filas[i][c];});
  var copia=filas.slice();copia[i]=filas[i].slice();
  if(pre.length){var mp=pre.slice().sort(function(a,b){return puntajePrecio(f[b])-puntajePrecio(f[a])||a-b;})[0];
   pre.forEach(function(c){if(c!==mp)copia[i][c]='x '+copia[i][c];});info.precio=filas[i][mp];}
  if(cos.length){var mc=cos.slice().sort(function(a,b){return puntajeCosto(f[b])-puntajeCosto(f[a])||a-b;})[0];
   cos.forEach(function(c){if(c!==mc)copia[i][c]='x '+copia[i][c];});info.costo=filas[i][mc];}
  return copia;}
 return filas;}

/* ---- 2. encontrar por nombre parecido lo que el importador no encontró ---- */
function completarPorNombre(){if(!impRows)return;var usados={};impRows.forEach(function(r){if(r.existeId)usados[r.existeId]=1;});
 var idx={};productos.forEach(function(p){if(p.combo||usados[p.id])return;var k=compacto(p.nombre);if(!k)return;(idx[k]=idx[k]||[]).push(p);});
 impRows.forEach(function(r){if(r.existeId)return;var k=compacto(r.nombre),c=idx[k];if(!c||c.length!==1)return;var p=c[0];if(usados[p.id])return;
  usados[p.id]=1;r.existeId=p.id;r.stockAntes=+p.stock||0;r.cambio=true;delete r.cat;info.porNombre.push({excel:r.nombre,goa:p.nombre});});
 if(impFaltan)impFaltan=impFaltan.filter(function(p){return !usados[p.id];});}

if(typeof impProcesar==='function'){var ip0=impProcesar;impProcesar=function(filas){var r=ip0.call(this,prepararColumnas(filas||[]));
 try{completarPorNombre();if(impRows){info.presentaciones=impRows.filter(function(x){var p=x.existeId&&productos.find(function(q){return q.id===x.existeId;});return p&&(p.presentaciones||[]).length;}).length;}invRenderImportar();}catch(e){console.error(e);}return r;};}

/* ---- vista previa: qué columnas usó y qué encontró por nombre ---- */
if(typeof invRenderImportar==='function'){var ir0=invRenderImportar;invRenderImportar=function(){var r=ir0.apply(this,arguments);try{
 if(!impRows||!info)return r;var bt=document.querySelector('button[onclick="impConfirmar()"]');if(!bt||$('impInfo'))return r;
 var d=document.createElement('div');d.id='impInfo';d.style.cssText='border:1px solid var(--border);border-radius:10px;padding:8px 10px;margin:8px 0;font-size:13px;background:var(--bg)';
 d.innerHTML='<b>Columnas que voy a usar:</b> precio = <b>'+esc(info.precio||'(no encontré)')+'</b> · costo = <b>'+esc(info.costo||'(no encontré)')+'</b> · existencia = <b>'+esc(info.existencia)+'</b>'+
  (info.presentaciones?'<div style="margin-top:4px">📦 <b>'+info.presentaciones+'</b> producto(s) tienen presentaciones (Unidad, Caja…): la Unidad toma el precio nuevo y las demás suben o bajan en la misma proporción, igual que el precio al mayor.</div>':'')+
  (info.porNombre.length?'<details style="margin-top:4px"><summary>🔎 <b>'+info.porNombre.length+'</b> producto(s) encontrados por nombre parecido (no se duplican)</summary><div style="max-height:160px;overflow:auto;font-size:12px;margin-top:4px">'+info.porNombre.map(function(x){return esc(x.excel)+' → '+esc(x.goa);}).join('<br>')+'</div></details>':'');
 bt.parentNode.insertBefore(d,bt);}catch(e){console.error(e);}return r;};}

/* ---- 1. al confirmar: presentaciones y precio al mayor en la misma proporción ---- */
if(typeof impConfirmar==='function'){var ic0=impConfirmar;impConfirmar=async function(){
 var filas=impRows?impRows.slice():null,antes={};
 if(filas)filas.forEach(function(x){if(!x.existeId)return;var p=productos.find(function(q){return q.id===x.existeId;});if(p)antes[p.id]={precio:+p.precio||0,costo:+p.costo||0};});
 var r=await ic0.apply(this,arguments);
 try{if(filas&&impRows===null){var ajust=0;
  filas.forEach(function(x){if(!x.existeId)return;var p=productos.find(function(q){return q.id===x.existeId;});var a=antes[x.existeId];if(!p||!a)return;
   var nuevo=+p.precio||0,f=a.precio>0&&nuevo>0?nuevo/a.precio:1,cf=a.costo>0&&(+p.costo||0)>0?(+p.costo)/a.costo:1,toco=false;
   (p.presentaciones||[]).forEach(function(pr){var fac=+pr.factor||1;
    if(fac===1){if(nuevo>0&&Math.abs((+pr.precio||0)-nuevo)>0.004){pr.precio=r2(nuevo);toco=true;}}
    else if(Math.abs(f-1)>0.0001&&+pr.precio>0){pr.precio=r2(pr.precio*f);toco=true;}
    if(Math.abs(cf-1)>0.0001&&+pr.costo>0){pr.costo=r2(pr.costo*cf);toco=true;}});
   if(Math.abs(f-1)>0.0001){['precioMayor','precioOferta'].forEach(function(k){if(+p[k]>0){p[k]=r2(p[k]*f);toco=true;}});}
   if(toco)ajust++;});
  if(ajust){try{guardarLS();}catch(e){}try{renderProductos();}catch(e){}try{toast('📦 '+ajust+' producto(s): presentaciones y precio al mayor ajustados al precio nuevo.');}catch(e){}}}}catch(e){console.error(e);}
 info=null;return r;};}

window.GOAImportar={compacto:compacto};
})();
