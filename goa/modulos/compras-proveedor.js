/* GOA · Compras: datos del proveedor y registro de cambios del producto · v1 (solo sistema del negocio)
   1. Factura/Nota de compra: RIF, dirección y teléfono del proveedor, nombre y teléfono del vendedor.
      Si el proveedor ya existe se llenan solos. Al guardar la compra (F9) quedan en Proveedores.
   2. Proveedores: botón 👁️ que abre la ficha con todos los datos, sus últimas compras y lo que se le debe.
   3. Lo que se cambie de un producto desde Compras (costo, PVP, IVA/Exento, código, presentaciones)
      queda anotado en la ficha del producto (p.histCambios) con fecha, compra, proveedor y usuario. */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function v(id){var e=$(id);return e?String(e.value||'').trim():'';}
function f2(x){try{return fmt(x);}catch(e){return (+x||0).toFixed(2);}}
function fh(iso){try{return new Date(iso).toLocaleString('es-VE',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'});}catch(e){return '';}}
function fd(iso){try{return new Date(iso).toLocaleDateString('es-VE');}catch(e){return '';}}
function provs(){try{return proveedores||[];}catch(e){return [];}}
function provPorNombre(n){n=String(n||'').trim().toLowerCase();if(!n)return null;return provs().find(function(p){return String(p.nombre||'').trim().toLowerCase()===n;})||null;}
function usuario(){var u=window.usuarioActual;return u&&u.nombre||'';}

/* ---------- 1. Campos del proveedor en la compra ---------- */
var CAMPOS=[['goaPvRif','rif','RIF del proveedor','J-00000000-0'],['goaPvDir','direccion','Dirección de la empresa','Dirección'],['goaPvTel','tel','Teléfono del proveedor','0212…'],['goaPvVend','vendedorNombre','Nombre del vendedor','Ej: José'],['goaPvVendTel','vendedorTel','Teléfono del vendedor','0414…']];
var ultimoNom=null,llenadoDe=null;
function montarCampos(){var pv=$('cfProv');if(!pv||$('goaPvBox'))return;var row=pv.closest('.row');if(!row)return;
 var b=document.createElement('div');b.id='goaPvBox';
 b.innerHTML='<div class="row">'+CAMPOS.slice(0,3).map(function(c){return '<div'+(c[1]==='direccion'?' style="flex:2"':'')+'><label>'+c[2]+'</label><input id="'+c[0]+'" placeholder="'+c[3]+'" autocomplete="off"></div>';}).join('')+'</div>'+
  '<div class="row">'+CAMPOS.slice(3).map(function(c){return '<div><label>'+c[2]+'</label><input id="'+c[0]+'" placeholder="'+c[3]+'" autocomplete="off"></div>';}).join('')+'</div>'+
  '<div class="hint" id="goaPvHint" style="margin:-4px 0 8px"></div>';
 row.parentNode.insertBefore(b,row.nextSibling);ultimoNom=null;revisarProv();}
function revisarProv(){var pv=$('cfProv');if(!pv||!$('goaPvBox'))return;var n=pv.value.trim();if(n===ultimoNom)return;ultimoNom=n;
 var p=provPorNombre(n),h=$('goaPvHint');
 if(p){CAMPOS.forEach(function(c){var e=$(c[0]);if(e)e.value=p[c[1]]||'';});llenadoDe=p.id;if(h)h.textContent='✔ Proveedor registrado: datos llenados. Si cambias algo, se actualiza al guardar la compra.';}
 else{if(llenadoDe){CAMPOS.forEach(function(c){var e=$(c[0]);if(e)e.value='';});}llenadoDe=null;if(h)h.textContent=n?'Proveedor nuevo: sus datos se guardan en Proveedores al guardar la compra.':'';}}
document.addEventListener('input',function(e){if(e.target&&e.target.id==='cfProv')revisarProv();},true);
document.addEventListener('change',function(e){if(e.target&&e.target.id==='cfProv')revisarProv();},true);

/* ---------- 3. Fotos del producto antes de los cambios ---------- */
var snap={};
function estado(p){var pr={};(p.presentaciones||[]).forEach(function(q){pr[q.nombre||'']={precio:+q.precio||0,factor:+q.factor||0};});
 return {costo:+p.costo||0,precio:+p.precio||0,iva:!!p.iva,imp:+p.impuesto||0,codigo:p.codigo||'',pres:pr};}
function foto(p){if(p&&p.id&&!snap[p.id])snap[p.id]=estado(p);}
function prodPorNombre(n){n=String(n||'').trim().toLowerCase();try{return productos.find(function(p){return String(p.nombre||'').trim().toLowerCase()===n;})||null;}catch(e){return null;}}
function fotoDeModal(idModal,idNom){var m=$(idModal);if(!m||!m.classList.contains('show'))return;var n=$(idNom);if(n)foto(prodPorNombre(n.textContent));}
function diferencias(a,b){var c=[],ivaTxt=function(x){return x.iva?'IVA '+(x.imp||16)+'%':'Exento';};
 if(Math.abs(a.costo-b.costo)>=0.0005)c.push('Costo $'+f2(a.costo)+' → $'+f2(b.costo));
 if(Math.abs(a.precio-b.precio)>=0.005)c.push('PVP $'+f2(a.precio)+' → $'+f2(b.precio));
 if(a.iva!==b.iva||(a.iva&&a.imp!==b.imp))c.push(ivaTxt(a)+' → '+ivaTxt(b));
 if(a.codigo!==b.codigo)c.push('Código '+(a.codigo||'(sin código)')+' → '+(b.codigo||'(sin código)'));
 Object.keys(b.pres).forEach(function(k){var x=a.pres[k],y=b.pres[k];if(!x)c.push('Presentación nueva: '+k+' (trae '+y.factor+') $'+f2(y.precio));
  else{if(Math.abs(x.precio-y.precio)>=0.005)c.push(k+': $'+f2(x.precio)+' → $'+f2(y.precio));if(Math.abs(x.factor-y.factor)>=0.0001)c.push(k+': trae '+x.factor+' → '+y.factor);}});
 Object.keys(a.pres).forEach(function(k){if(!b.pres[k])c.push('Presentación quitada: '+k);});
 return c;}

/* ---------- al guardar la compra ---------- */
if(typeof window.cfDarEntrada==='function'){var de0=window.cfDarEntrada;
 window.cfDarEntrada=async function(){
  var datos={};CAMPOS.forEach(function(c){datos[c[1]]=v(c[0]);});var nom=v('cfProv'),n0=0;try{n0=compras.length;}catch(e){}
  try{(compraItems||[]).forEach(function(it){foto(productos.find(function(p){return p.id===it.productoId;}));});}catch(e){}
  var r=await de0.apply(this,arguments);
  try{if(compras.length>n0){var c=compras[compras.length-1],p=provs().find(function(x){return x.id===c.proveedorId;})||provPorNombre(nom);
   if(p){Object.keys(datos).forEach(function(k){if(datos[k])p[k]=datos[k];});c.provDatos={rif:p.rif||'',direccion:p.direccion||'',tel:p.tel||'',vendedorNombre:p.vendedorNombre||'',vendedorTel:p.vendedorTel||''};}
   var origen=(c.tipo==='nota'?'Nota de compra':'Factura de compra')+(c.numDoc?' '+c.numDoc:''),n=0;
   Object.keys(snap).forEach(function(id){var pr=productos.find(function(x){return x.id===id;});if(!pr)return;var dif=diferencias(snap[id],estado(pr));
    if(dif.length){pr.histCambios=pr.histCambios||[];pr.histCambios.push({fecha:new Date().toISOString(),origen:origen,proveedor:c.proveedorNombre||nom,usuario:usuario(),cambios:dif});if(pr.histCambios.length>200)pr.histCambios=pr.histCambios.slice(-200);n++;}});
   snap={};try{fzSave();}catch(e){}try{localStorage.setItem('pos_compras',JSON.stringify(compras));}catch(e){}try{guardarLS();}catch(e){}
   if(n)console.log('GOA: cambios anotados en '+n+' producto(s)');}}catch(e){console.error(e);}
  return r;};}

/* ---------- 3b. Historial de cambios en la ficha del producto ---------- */
if(typeof window.renderHistorialProducto==='function'){var rh0=window.renderHistorialProducto;
 window.renderHistorialProducto=function(p){var r=rh0.apply(this,arguments);
  try{var d=$('prodHistorial');if(d&&p&&p.histCambios&&p.histCambios.length){var b=document.createElement('div');b.className='goa-hc';b.style.cssText='margin-top:10px';
   b.innerHTML='<div style="font-weight:800;margin-bottom:4px">📝 Cambios hechos desde Compras</div>'+p.histCambios.slice().reverse().slice(0,30).map(function(h){
    return '<div style="font-size:12px;border-top:1px solid var(--border,#e2e8f0);padding:5px 0"><b>'+esc(fh(h.fecha))+'</b> · '+esc(h.origen)+(h.proveedor?' · '+esc(h.proveedor):'')+(h.usuario?' · por '+esc(h.usuario):'')+'<br>'+h.cambios.map(esc).join(' · ')+'</div>';}).join('');
   d.appendChild(b);d.style.display='';}}catch(e){}
  return r;};}

/* ---------- 2. Proveedores: ojito con la ficha ---------- */
function saldo(c){var ab=(c.abonos||[]).reduce(function(a,x){return a+(+x.monto||0);},0);return (+c.monto||0)-ab;}
function verProv(id){var p=provs().find(function(x){return x.id===id;});if(!p)return;
 var cs=[];try{cs=(compras||[]).filter(function(c){return c.proveedorId===id||(!c.proveedorId&&c.proveedorNombre===p.nombre);});}catch(e){}
 cs=cs.slice().sort(function(a,b){return a.fecha<b.fecha?1:-1;});
 var deuda=[];try{deuda=(cxp||[]).filter(function(c){return c.proveedorId===id&&!c.pagado&&saldo(c)>0.009;});}catch(e){}
 var fila=function(l,x){return x?'<div style="display:flex;gap:8px;padding:4px 0;border-bottom:1px solid var(--border,#e2e8f0)"><span style="min-width:150px;color:var(--muted)">'+l+'</span><b>'+esc(x)+'</b></div>':'';};
 var m=$('goaProvModal');if(!m){m=document.createElement('div');m.id='goaProvModal';m.className='pm-ov';document.body.appendChild(m);
  m.addEventListener('mousedown',function(e){if(e.target===m||e.target.closest('[data-x]'))m.classList.remove('show');});
  m.addEventListener('keydown',function(e){if(e.key==='Escape')m.classList.remove('show');});}
 m.innerHTML='<div class="pm-box" style="width:560px;max-width:96vw"><div class="pm-head"><span>🏢 '+esc(p.nombre)+'</span><button class="pm-x" type="button" data-x>✕</button></div><div style="padding:12px 14px;max-height:78vh;overflow:auto">'+
  fila('RIF',p.rif)+fila('Dirección',p.direccion)+fila('Teléfono',p.tel)+fila('Vendedor',p.vendedorNombre)+fila('Teléfono del vendedor',p.vendedorTel)+fila('Días de crédito',String(p.diasCredito||0))+fila('Nota',p.nota)+
  (deuda.length?'<div style="margin:10px 0;padding:8px 10px;border-radius:10px;background:#fff7ed;color:#9a3412"><b>Le debes:</b> '+deuda.map(function(c){return (c.moneda==='Bs'?'Bs ':'$')+f2(saldo(c))+' ('+esc(c.descripcion||'')+', vence '+fd(c.vence)+')';}).join(' · ')+'</div>':'')+
  '<h3 style="margin:12px 0 4px;font-size:15px">Últimas compras</h3>'+(cs.length?'<div class="tbl-wrap"><table class="tbl"><thead><tr><th class="tl">Fecha</th><th class="tl">Documento</th><th>Productos</th><th>Total</th></tr></thead><tbody>'+
   cs.slice(0,15).map(function(c){return '<tr><td class="tl">'+esc(fd(c.fecha))+'</td><td class="tl">'+(c.tipo==='nota'?'Nota':'Factura')+' '+esc(c.numDoc||'')+'</td><td>'+((c.items||[]).length)+'</td><td>'+(c.moneda==='Bs'?'Bs ':'$')+f2(c.total)+'</td></tr>';}).join('')+'</tbody></table></div>':'<div class="hint">Todavía no hay compras registradas a este proveedor.</div>')+
  '</div></div>';
 m.classList.add('show');}
function ojitos(){var b=$('fzBody');if(!b)return;b.querySelectorAll('.item .actions').forEach(function(a){if(a.querySelector('.goa-pv-ver'))return;
 var ed=a.querySelector('[onclick*="fzEditProv=\'"]');if(!ed)return;var m=/fzEditProv='([^']+)'/.exec(ed.getAttribute('onclick'));if(!m)return;
 var bt=document.createElement('button');bt.type='button';bt.className='btn-outline btn-sm goa-pv-ver';bt.textContent='👁️ Ver';bt.title='Ver la ficha del proveedor';
 bt.addEventListener('click',function(){verProv(m[1]);});a.insertBefore(bt,a.firstChild);});}
if(typeof window.fzRenderProv==='function'){var fr0=window.fzRenderProv;window.fzRenderProv=function(){var r=fr0.apply(this,arguments);try{ojitos();}catch(e){}return r;};}

/* ---------- arranque ---------- */
var pend=false;new MutationObserver(function(){if(pend)return;pend=true;Promise.resolve().then(function(){pend=false;try{montarCampos();revisarProv();ojitos();fotoDeModal('goaIngModal','giNom');fotoDeModal('ajustePvpModal','apNombre');}catch(e){}});})
 .observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
window.GOAComprasProv={verProv:verProv,snap:function(){return snap;}};
})();
