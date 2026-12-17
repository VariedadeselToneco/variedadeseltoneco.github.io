/* GOA · Listados (reportes imprimibles y Excel) + barra de atajos plegable · v6 */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function n2(x){x=+x||0;return x.toLocaleString('es-VE',{minimumFractionDigits:2,maximumFractionDigits:2});}
function nq(x){x=+x||0;return x.toLocaleString('es-VE',{maximumFractionDigits:3});}
function tasa(){try{return +ajustes.tasa||0;}catch(e){return 0;}}
function bs(x){try{return fmtBs(x);}catch(e){return n2(x);}}
function norm(t){return String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');}
function dia(iso){if(!iso)return'';var d=new Date(iso);if(isNaN(d))return String(iso).slice(0,10);return d.toLocaleDateString('es-VE');}
function diaHora(iso){if(!iso)return'';var d=new Date(iso);if(isNaN(d))return'';return d.toLocaleDateString('es-VE')+' '+d.toLocaleTimeString('es-VE',{hour:'2-digit',minute:'2-digit'});}
function hoyISO(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function L(n){try{var v=eval(n);return Array.isArray(v)?v:[];}catch(e){return[];}}
function aviso(t){try{toast(t);}catch(e){alert(t);}}
function enRango(iso,desde,hasta){if(!iso)return!desde&&!hasta;var d=new Date(iso).getTime();if(desde&&d<new Date(desde+'T00:00:00').getTime())return false;if(hasta&&d>new Date(hasta+'T23:59:59.999').getTime())return false;return true;}
function numV(v){try{return ventaNum(v)||('N° '+(v.numero||''));}catch(e){return'N° '+(v.numero||'');}}
function esNC(v){return v&&v.tipoDocumento==='NOTA_CREDITO';}
function signo(v){return 1;} /* las notas de crédito ya se guardan en negativo */
function estadoV(v){if(v.anulada)return'Anulada'+(v.anuladaFecha?' el '+dia(v.anuladaFecha):'');if(esNC(v))return'Nota de crédito'+(v.facturaAfectada?' (fact. N° '+String(v.facturaAfectada).padStart(5,'0')+')':'');var t=(+v.saldo||0)>0.005?'Debe $'+n2(v.saldo):'Pagada';if((+v.descuento||0)>0.005)t+=' · desc. $'+n2(v.descuento);var d=devueltoDe(v);if(d)t+=' · devuelto $'+n2(d);return t;}
function devueltoDe(v){var t=0;L('ventas').forEach(function(x){if(esNC(x)&&!x.anulada&&(x.facturaAfectadaId===v.id))t+=Math.abs(+x.total||0);});return t;}
function listaItems(v){return (v.items||[]).map(function(it){return (it.nombre||'')+' ×'+nq(Math.abs(+it.cantidad||0));}).join(', ');}
function botones(v){return '<button class="btn-outline btn-sm" onclick="GOAListados.ver(\''+v.id+'\')">👁️ Ver</button> <button class="btn-outline btn-sm" onclick="GOAListados.imprimirVenta(\''+v.id+'\')">🖨️ Imprimir</button>'+(v.fiscal&&v.fiscal.numero&&window.GOAFiscal&&GOAFiscal.copiaDe?' <button class="btn-outline btn-sm" title="Copia desde la impresora fiscal" onclick="GOAListados.copiaFiscal(\''+v.id+'\')">🧾 Copia fiscal</button>':'');}
function pasaCaja(v){var c=vf('lsCaja');if(!c)return true;return c==='-'?!v.caja:v.caja===c;}
function ventasValidas(desde,hasta){return L('ventas').filter(function(v){return v&&!v.anulada&&enRango(v.fecha,desde,hasta)&&pasaCaja(v);});}
function prodPorId(id){var p=L('productos');for(var i=0;i<p.length;i++)if(p[i].id===id)return p[i];return null;}
function provNombres(p){var ps=L('proveedores'),r=[];(p.proveedores||[]).forEach(function(x){var id=typeof x==='object'?(x.id||x.proveedorId):x;var f=ps.find(function(q){return q.id===id;});if(f)r.push(f.nombre);else if(x&&x.nombre)r.push(x.nombre);});if(p.proveedorId){var f=ps.find(function(q){return q.id===p.proveedorId;});if(f&&r.indexOf(f.nombre)<0)r.push(f.nombre);}return r;}
function costoDe(p){return +(p.costoProm||p.costo)||0;}

/* ---------- Definición de cada listado ---------- */
var R={};
var actual='ventas';
var ultimo=null; /* {titulo, sub, cols, filas, tot} lo último pintado, para imprimir y Excel */

function f_fechas(def){return '<label>Desde<input type="date" id="lsDesde" value="'+(def&&def.desde||'')+'"></label><label>Hasta<input type="date" id="lsHasta" value="'+(def&&def.hasta||'')+'"></label>';}
function vf(id){var e=$(id);return e?e.value:'';}

R.ventas={t:'🧾 Ventas realizadas (ver y reimprimir)',
 f:function(){return '<label style="flex:2">Buscar<input type="search" id="lsQ" placeholder="N° de factura, cliente o cédula"></label><label>Mostrar<select id="lsTipo"><option value="">Todo</option><option value="fac">Solo facturas</option><option value="nc">Notas de crédito (devoluciones)</option><option value="anu">Anuladas</option><option value="desc">Con descuento</option></select></label>'+f_fechas();},
 run:function(){var q=norm(vf('lsQ')),de=vf('lsDesde'),ha=vf('lsHasta'),ti=vf('lsTipo');
  var vs=L('ventas').filter(function(v){if(!v||!enRango(v.fecha,de,ha)||!pasaCaja(v))return false;if(ti==='fac'&&(esNC(v)||v.anulada))return false;if(ti==='nc'&&!esNC(v))return false;if(ti==='anu'&&!v.anulada)return false;if(ti==='desc'&&!((+v.descuento||0)>0.005&&!esNC(v)))return false;if(!q)return true;var c=v.cliente||{};return norm([v.numero,numV(v),c.nombre,c.documento,c.telefono].join(' ')).indexOf(q)>=0;}).slice().sort(function(a,b){return String(b.fecha).localeCompare(String(a.fecha));});
  var filas=vs.map(function(v){var c=v.cliente||{};return [numV(v),diaHora(v.fecha),c.nombre||'',c.documento||'',n2(v.total),bs(v.totalBs||((v.total||0)*(v.tasaUsada||0))),estadoV(v)];});
  var acc=vs.map(botones);
  var tot=vs.filter(function(v){return!v.anulada;}).reduce(function(s,v){return s+signo(v)*(+v.total||0);},0);
  return {cols:['N°','Fecha','Cliente','Cédula/RIF','Total $','Total Bs','Estado'],filas:filas,acc:acc,num:[4,5],tot:['','','','Neto ('+vs.length+')',n2(tot),'',''],limite:300,nota:'El total neto ya resta las notas de crédito y no cuenta las anuladas.'};}};

R.ventasprod={t:'📦 Ventas por producto',
 f:function(){return '<label>Ordenar por<select id="lsOrden"><option value="vol">Volumen (cantidad vendida)</option><option value="monto">Monto vendido</option><option value="util">Utilidad</option><option value="nom">Nombre</option></select></label>'+f_fechas({desde:hoyISO().slice(0,8)+'01',hasta:hoyISO()})+'<label>Producto<input type="search" id="lsQ" placeholder="Filtrar por nombre"></label>';},
 run:function(){var de=vf('lsDesde'),ha=vf('lsHasta'),o=vf('lsOrden'),q=norm(vf('lsQ')),m={};
  ventasValidas(de,ha).forEach(function(v){var s=signo(v),fac=v.subtotal?((v.subtotal||0)-(v.descuento||0))/v.subtotal:1;(v.items||[]).forEach(function(it){var k=it.productoId||it.nombre;var r=m[k]=m[k]||{nombre:it.nombre||'',cant:0,dev:0,venta:0,costo:0,sinCosto:false};var c=(+it.cantidad||0)*(+it.factor||1);var mon=(+it.precio||0)*(+it.cantidad||0)*fac;r.cant+=c;if(c<0)r.dev+=-c;r.venta+=mon;var co=+it.costo||0;if(!co){var p=prodPorId(it.productoId);co=p?(+p.costo||0):0;if(!co)r.sinCosto=true;}r.costo+=co*c;});});
  var a=Object.keys(m).map(function(k){var r=m[k];r.util=r.venta-r.costo;return r;}).filter(function(r){return!q||norm(r.nombre).indexOf(q)>=0;});
  a.sort(o==='nom'?function(x,y){return x.nombre.localeCompare(y.nombre);}:o==='monto'?function(x,y){return y.venta-x.venta;}:o==='util'?function(x,y){return y.util-x.util;}:function(x,y){return y.cant-x.cant;});
  var t={c:0,d:0,v:0,co:0,u:0};a.forEach(function(r){t.c+=r.cant;t.d+=r.dev;t.v+=r.venta;t.co+=r.costo;t.u+=r.util;});
  return {cols:['Producto','Cantidad neta','Devuelto','Vendido $','Vendido Bs','Costo $','Utilidad $','Margen'],num:[1,2,3,4,5,6,7],
   filas:a.map(function(r){return [r.nombre+(r.sinCosto?' *':''),nq(r.cant),r.dev?nq(r.dev):'',n2(r.venta),bs(r.venta*tasa()),n2(r.costo),n2(r.util),r.venta?n2(r.util/r.venta*100)+'%':'—'];}),
   tot:['Total ('+a.length+' productos)',nq(t.c),t.d?nq(t.d):'',n2(t.v),bs(t.v*tasa()),n2(t.co),n2(t.u),t.v?n2(t.u/t.v*100)+'%':'—'],
   nota:'Montos netos: ya con descuentos, restando devoluciones (notas de crédito) y sin las ventas anuladas. Bs a la tasa de hoy. * = producto sin costo cargado (la utilidad sale más alta).'};}};

R.proveedores={t:'🚚 Proveedores',
 f:function(){return '<label style="flex:2">Buscar<input type="search" id="lsQ" placeholder="Nombre, RIF o teléfono"></label>';},
 run:function(){var q=norm(vf('lsQ'));var a=L('proveedores').filter(function(p){return!q||norm([p.nombre,p.rif,p.tel,p.vendedorNombre].join(' ')).indexOf(q)>=0;}).slice().sort(function(x,y){return String(x.nombre).localeCompare(String(y.nombre));});
  var cx=L('cxp');
  return {cols:['Proveedor','RIF','Teléfono','Vendedor','Tel. vendedor','Días crédito','Debe $','Nota'],num:[5,6],
   filas:a.map(function(p){var d=cx.filter(function(c){return c.proveedorId===p.id;}).reduce(function(s,c){try{return s+cxpEqUSD(c);}catch(e){return s;}},0);return [p.nombre||'',p.rif||'',p.tel||'',p.vendedorNombre||'',p.vendedorTel||'',p.diasCredito||0,n2(d),p.nota||''];}),
   tot:['Total: '+a.length+' proveedores','','','','','','','']};}};

R.cxp={t:'📤 Cuentas por pagar',
 f:function(){return '<label>Mostrar<select id="lsEst"><option value="pend">Solo pendientes</option><option value="todas">Todas</option></select></label><label style="flex:2">Proveedor<input type="search" id="lsQ" placeholder="Nombre del proveedor"></label>';},
 run:function(){var q=norm(vf('lsQ')),e=vf('lsEst');var a=L('cxp').filter(function(c){var sal=0;try{sal=saldoCxp(c);}catch(x){}if(e==='pend'&&sal<=0.005)return false;return!q||norm(c.proveedorNombre).indexOf(q)>=0;}).slice().sort(function(x,y){return String(x.vence).localeCompare(String(y.vence));});
  var t=0,hoy=Date.now();
  var filas=a.map(function(c){var sal=0,eq=0;try{sal=saldoCxp(c);eq=cxpEqUSD(c);}catch(x){}t+=eq;var venc=c.vence?new Date(c.vence).getTime():0;var est=sal<=0.005?'Pagada':(venc&&venc<hoy?'Vencida':'Por vencer');return [c.proveedorNombre||'',c.descripcion||'',dia(c.fecha),dia(c.vence),c.moneda||'$',n2(c.monto),n2(sal),n2(eq),est];});
  return {cols:['Proveedor','Detalle','Fecha','Vence','Moneda','Monto','Saldo','Saldo en $','Estado'],num:[5,6,7],filas:filas,tot:['Total ('+a.length+')','','','','','','',n2(t),'']};}};

R.cxc={t:'📥 Cuentas por cobrar',
 f:function(){return '<label style="flex:2">Cliente<input type="search" id="lsQ" placeholder="Nombre o cédula"></label>';},
 run:function(){var q=norm(vf('lsQ'));var a=L('ventas').filter(function(v){return v&&!v.anulada&&(+v.saldo||0)>0.005&&(!q||norm([(v.cliente||{}).nombre,(v.cliente||{}).documento].join(' ')).indexOf(q)>=0);}).slice().sort(function(x,y){return String(x.fecha).localeCompare(String(y.fecha));});
  var t=0,hoy=Date.now();
  var filas=a.map(function(v){var c=v.cliente||{};t+=+v.saldo||0;var ve=v.venceCredito?new Date(v.venceCredito).getTime():0;return [c.nombre||'',c.documento||'',c.telefono||'',numV(v),dia(v.fecha),dia(v.venceCredito),n2(v.total),n2(v.saldo),bs((+v.saldo||0)*tasa()),ve&&ve<hoy?'Vencida':'Al día'];});
  return {cols:['Cliente','Cédula/RIF','Teléfono','Factura','Fecha','Vence','Total $','Debe $','Debe Bs','Estado'],num:[6,7,8],filas:filas,tot:['Total ('+a.length+' facturas)','','','','','','',n2(t),bs(t*tasa()),'']};}};

R.mov={t:'🔄 Movimiento de productos',
 f:function(){var us={};L('movInv').forEach(function(m){if(m.usuario)us[m.usuario]=1;});L('usuarios').forEach(function(u){if(u.nombre)us[u.nombre]=1;});
  return '<label>Buscar por<select id="lsPor" onchange="GOAListados.porCambio()"><option value="prod">Producto</option><option value="cli">Cliente</option><option value="usu">Usuario</option><option value="todo">Todos los movimientos</option></select></label>'+
  '<label id="lsQw" style="flex:2">Texto<input type="search" id="lsQ" placeholder="Nombre o código del producto"></label>'+
  '<label id="lsUw" style="display:none">Usuario<select id="lsU"><option value="">(todos)</option>'+Object.keys(us).sort().map(function(u){return '<option>'+esc(u)+'</option>';}).join('')+'</select></label>'+f_fechas({desde:hoyISO().slice(0,8)+'01',hasta:hoyISO()});},
 run:function(){var por=vf('lsPor'),q=norm(vf('lsQ')),u=vf('lsU'),de=vf('lsDesde'),ha=vf('lsHasta');
  if(por==='cli'){var filas=[];ventasValidas(de,ha).forEach(function(v){var c=v.cliente||{};if(q&&norm([c.nombre,c.documento].join(' ')).indexOf(q)<0)return;(v.items||[]).forEach(function(it){filas.push({f:v.fecha,r:[diaHora(v.fecha),c.nombre||'',numV(v),it.nombre||'',nq(-(+it.cantidad||0)*(+it.factor||1))+(esNC(v)?' (devolución)':''),n2((+it.precio||0)*(+it.cantidad||0)),v.usuario||'']});});});
   filas.sort(function(a,b){return String(b.f).localeCompare(String(a.f));});
   return {cols:['Fecha','Cliente','Factura','Producto','Cantidad','Monto $','Usuario'],num:[4,5],filas:filas.map(function(x){return x.r;}),tot:['Total: '+filas.length+' líneas','','','','','',''],limite:1000};}
  var a=L('movInv').filter(function(m){if(!enRango(m.fecha,de,ha))return false;if(por==='prod'&&q){var p=prodPorId(m.productoId);if(norm([m.nombre,p&&p.codigo].join(' ')).indexOf(q)<0)return false;}if(por==='usu'&&u&&m.usuario!==u)return false;return true;}).slice().sort(function(x,y){return String(y.fecha).localeCompare(String(x.fecha));});
  var ent=0,sal=0;a.forEach(function(m){var d=+m.delta||0;if(d>0)ent+=d;else sal+=d;});
  return {cols:['Fecha','Tipo','Producto','Entra/Sale','Quedó','Costo $','Motivo','Usuario'],num:[3,4,5],
   filas:a.map(function(m){return [diaHora(m.fecha),m.tipo||'',m.nombre||'',(m.delta>0?'+':'')+nq(m.delta),nq(m.stock),n2(m.costo),m.motivo||'',m.usuario||''];}),
   tot:['Total: '+a.length+' movimientos','','','Entró '+nq(ent)+' · Salió '+nq(-sal),'','','',''],limite:1000};}};

function filtroCatProv(){var cats={},provs=L('proveedores');L('productos').forEach(function(p){if(p.categoria)cats[p.categoria]=1;});
 return '<label>Categoría<select id="lsCat"><option value="">(todas)</option>'+Object.keys(cats).sort().map(function(c){return '<option>'+esc(c)+'</option>';}).join('')+'</select></label>'+
 '<label>Proveedor<select id="lsProv"><option value="">(todos)</option>'+provs.slice().sort(function(a,b){return String(a.nombre).localeCompare(String(b.nombre));}).map(function(p){return '<option value="'+esc(p.id)+'">'+esc(p.nombre)+'</option>';}).join('')+'</select></label>';}
function pasaCatProv(p){var c=vf('lsCat'),pr=vf('lsProv');if(c&&p.categoria!==c)return false;if(pr){var ids=(p.proveedores||[]).map(function(x){return typeof x==='object'?(x.id||x.proveedorId):x;});if(p.proveedorId)ids.push(p.proveedorId);if(ids.indexOf(pr)<0)return false;}return true;}

R.productos={t:'📋 Listado de productos',
 f:function(){return '<label>Mostrar<select id="lsEst"><option value="pos">Solo con existencia (positivos)</option><option value="todos">Todos los productos</option></select></label>'+filtroCatProv()+'<label>Buscar<input type="search" id="lsQ" placeholder="Nombre o código"></label>';},
 run:function(){var e=vf('lsEst'),q=norm(vf('lsQ')),T=tasa();
  var a=L('productos').filter(function(p){if(e==='pos'&&!((+p.stock||0)>0))return false;if(!pasaCatProv(p))return false;return!q||norm([p.nombre,p.codigo].join(' ')).indexOf(q)>=0;}).slice().sort(function(x,y){return String(x.nombre).localeCompare(String(y.nombre));});
  var t={s:0,c:0,v:0};
  var filas=a.map(function(p){var s=+p.stock||0,c=costoDe(p),pv=+p.precio||0;if(s>0){t.s+=s;t.c+=s*c;t.v+=s*pv;}return [p.codigo||'',p.nombre||'',p.categoria||'',p.servicio?'Servicio':nq(s),n2(c),n2(pv),bs(pv*T),n2(s>0?s*c:0),n2(s>0?s*pv:0)];});
  return {cols:['Código','Producto','Categoría','Existencia','Costo $','Precio $','Precio Bs','Total costo $','Total venta $'],num:[3,4,5,6,7,8],filas:filas,
   tot:['',a.length+' productos','',nq(t.s),'','','',n2(t.c),n2(t.v)],nota:'Total costo en Bs: '+bs(t.c*T)+' · Total venta en Bs: '+bs(t.v*T)};}};

R.existencia={t:'📅 Existencia a una fecha',
 f:function(){return '<label>A la fecha<input type="date" id="lsFecha" value="'+hoyISO()+'"></label><label>Mostrar<select id="lsEst"><option value="pos">Solo existencia positiva</option><option value="todos">Todos</option></select></label>'+filtroCatProv();},
 run:function(){var fe=vf('lsFecha')||hoyISO(),e=vf('lsEst'),T=tasa();var lim=new Date(fe+'T23:59:59.999').getTime(),post={};
  L('movInv').forEach(function(m){if(m.fecha&&new Date(m.fecha).getTime()>lim)post[m.productoId]=(post[m.productoId]||0)+(+m.delta||0);});
  var a=[];L('productos').forEach(function(p){if(p.servicio)return;if(!pasaCatProv(p))return;var s=(+p.stock||0)-(post[p.id]||0);s=Math.round(s*1000)/1000;if(e==='pos'&&!(s>0))return;a.push({p:p,s:s});});
  a.sort(function(x,y){return String(x.p.nombre).localeCompare(String(y.p.nombre));});
  var t={s:0,c:0,v:0};
  var filas=a.map(function(o){var p=o.p,c=costoDe(p),pv=+p.precio||0,tc=o.s>0?o.s*c:0,tv=o.s>0?o.s*pv:0;if(o.s>0){t.s+=o.s;t.c+=tc;t.v+=tv;}return [p.codigo||'',p.nombre||'',p.categoria||'',nq(o.s),n2(c),n2(pv),n2(tc),bs(tc*T),n2(tv),bs(tv*T)];});
  return {sub:'Existencia al '+new Date(fe+'T12:00:00').toLocaleDateString('es-VE'),cols:['Código','Producto','Categoría','Cantidad','Costo $','Precio venta $','Total costo $','Total costo Bs','Total venta $','Total venta Bs'],num:[3,4,5,6,7,8,9],filas:filas,
   tot:['',a.length+' productos','',nq(t.s),'','',n2(t.c),bs(t.c*T),n2(t.v),bs(t.v*T)],nota:'La cantidad se calcula con los movimientos de inventario registrados. Costo y precio son los de hoy; Bs a la tasa de hoy.'};}};

R.clientes={t:'👥 Clientes',
 f:function(){return '<label style="flex:2">Buscar<input type="search" id="lsQ" placeholder="Nombre, cédula o teléfono"></label>'+f_fechas();},
 run:function(){var q=norm(vf('lsQ')),de=vf('lsDesde'),ha=vf('lsHasta'),m={};
  function key(c){var d=String(c&&c.documento||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(d&&!/^V0+$/.test(d))return'd'+d;var n=norm(c&&c.nombre).trim();return n?'n'+n:'';}
  function get(k,c){var r=m[k]=m[k]||{nombre:'',doc:'',tel:'',dir:'',n:0,total:0,saldo:0,ventas:[]};if(c){if(c.nombre&&(!r.nombre||/^cliente general$/i.test(r.nombre)))r.nombre=c.nombre;if(c.documento&&!r.doc)r.doc=c.documento;var t=c.telefono||c.tel;if(t)r.tel=t;if(c.direccion)r.dir=c.direccion;}return r;}
  L('clientes').forEach(function(c){var k=key(c);if(k)get(k,c);});
  ventasValidas(de,ha).forEach(function(v){var k=key(v.cliente);if(!k||/^ncliente general$/.test(k))return;var r=get(k,v.cliente);if(!esNC(v))r.n++;r.total+=(+v.total||0);r.saldo+=+v.saldo||0;r.ventas.push(v.id);});
  var a=Object.keys(m).map(function(k){m[k].k=k;return m[k];}).filter(function(r){return!q||norm([r.nombre,r.doc,r.tel].join(' ')).indexOf(q)>=0;}).sort(function(x,y){return y.total-x.total;});
  R.clientes._m=m;var t=0;a.forEach(function(r){t+=r.total;});
  return {cols:['Cliente','Cédula/RIF','Teléfono','Dirección','N° compras','Total comprado $','Debe $'],num:[4,5,6],
   filas:a.map(function(r){return [r.nombre||'(sin nombre)',r.doc,r.tel,r.dir,r.n,n2(r.total),n2(r.saldo)];}),
   link:a.map(function(r){return 'GOAListados.cliente(\''+esc(r.k).replace(/\\/g,'')+'\')';}),
   tot:[a.length+' clientes','','','','',n2(t),''],nota:'Toca el nombre de un cliente para ver qué compró.'};}};

R.compuestos={t:'🧩 Productos compuestos (combos)',
 f:function(){return '<label style="flex:2">Buscar<input type="search" id="lsQ" placeholder="Nombre del combo"></label>';},
 run:function(){var q=norm(vf('lsQ')),filas=[],n=0;
  L('productos').filter(function(p){return(p.combo||(p.componentes&&p.componentes.length))&&(!q||norm(p.nombre).indexOf(q)>=0);}).sort(function(x,y){return String(x.nombre).localeCompare(String(y.nombre));}).forEach(function(p){n++;
   var comps=p.componentes||[],cTot=0;
   var det=comps.map(function(c){var id=c.productoId||c.id,pp=prodPorId(id),cant=+(c.cantidad||c.cant||1);cTot+=cant*(pp?costoDe(pp):0);return (pp?pp.nombre:(c.nombre||'?'))+' ×'+nq(cant);}).join(', ');
   filas.push([p.codigo||'',p.nombre||'',det||'(sin componentes)',n2(cTot||costoDe(p)),n2(p.precio),bs((+p.precio||0)*tasa()),p.servicio?'—':nq(p.stock)]);});
  return {cols:['Código','Combo','Componentes','Costo $','Precio $','Precio Bs','Existencia'],num:[3,4,5,6],filas:filas,tot:['',n+' combos','','','','','']};}};

R.fallas={t:'⚠️ Fallas de productos (stock bajo o agotado)',
 f:function(){return '<label>Ver<select id="lsAgr"><option value="gen">General</option><option value="cat">Agrupado por categoría</option><option value="prov">Agrupado por proveedor</option></select></label>'+filtroCatProv()+'<label>Incluir<select id="lsEst"><option value="bajo">Agotados y stock bajo</option><option value="cero">Solo agotados (0 o menos)</option></select></label>';},
 run:function(){var g=vf('lsAgr'),e=vf('lsEst');
  var a=L('productos').filter(function(p){if(p.servicio)return false;if(!pasaCatProv(p))return false;var s=+p.stock||0;if(e==='cero')return s<=0;try{return esBajo(p);}catch(x){return s<=(p.stockMin!=null?p.stockMin:3);}});
  function fila(p){var s=+p.stock||0,mn=p.stockMin!=null?+p.stockMin:3;return [p.codigo||'',p.nombre||'',p.categoria||'',provNombres(p).join(', '),nq(s),nq(mn),nq(Math.max(0,mn-s)),s<=0?'AGOTADO':'Bajo'];}
  var cols=['Código','Producto','Categoría','Proveedor','Existencia','Mínimo','Faltan p/ mínimo','Estado'];
  if(g==='gen'){a.sort(function(x,y){return String(x.nombre).localeCompare(String(y.nombre));});return {cols:cols,num:[4,5,6],filas:a.map(fila),tot:['',a.length+' productos en falla','','','','','','']};}
  var grupos={};a.forEach(function(p){var ks=g==='cat'?[p.categoria||'(Sin categoría)']:(provNombres(p).length?provNombres(p):['(Sin proveedor)']);ks.forEach(function(k){(grupos[k]=grupos[k]||[]).push(p);});});
  var filas=[],grp=[];Object.keys(grupos).sort().forEach(function(k){grp.push(filas.length);filas.push([k+' ('+grupos[k].length+')','','','','','','','']);grupos[k].sort(function(x,y){return String(x.nombre).localeCompare(String(y.nombre));}).forEach(function(p){filas.push(fila(p));});});
  return {cols:cols,num:[4,5,6],filas:filas,grupos:grp,tot:['',a.length+' productos en falla','','','','','','']};}};

R.devol={t:'↩️ Devoluciones (notas de crédito)',
 f:function(){return '<label style="flex:2">Buscar<input type="search" id="lsQ" placeholder="Cliente, N° de nota o de factura, motivo"></label>'+f_fechas({desde:hoyISO().slice(0,8)+'01',hasta:hoyISO()});},
 run:function(){var q=norm(vf('lsQ')),de=vf('lsDesde'),ha=vf('lsHasta');
  var vs=L('ventas').filter(function(v){if(v&&!pasaCaja(v))return false;if(!esNC(v)||!enRango(v.fecha,de,ha))return false;var c=v.cliente||{};return!q||norm([numV(v),v.facturaAfectada,c.nombre,c.documento,v.motivo].join(' ')).indexOf(q)>=0;}).sort(function(a,b){return String(b.fecha).localeCompare(String(a.fecha));});
  var t=0;vs.forEach(function(v){if(!v.anulada)t+=Math.abs(+v.total||0);});
  return {cols:['Nota','Fecha','Factura afectada','Cliente','Productos devueltos','Motivo','Monto $','Monto Bs','Estado'],num:[6,7],
   filas:vs.map(function(v){var c=v.cliente||{};return [numV(v),diaHora(v.fecha),v.facturaAfectada?'N° '+String(v.facturaAfectada).padStart(5,'0'):'',c.nombre||'',listaItems(v),v.motivo||'',n2(Math.abs(+v.total||0)),bs(Math.abs(+v.totalBs||0)),v.anulada?'Anulada':'Activa'];}),
   acc:vs.map(botones),tot:['Total ('+vs.length+')','','','','','',n2(t),'',''],nota:'La mercancía de cada devolución volvió al inventario.'};}};

R.anuladas={t:'🚫 Ventas anuladas',
 f:function(){return '<label style="flex:2">Buscar<input type="search" id="lsQ" placeholder="Cliente o N° de factura"></label>'+f_fechas({desde:hoyISO().slice(0,8)+'01',hasta:hoyISO()})+'<label>Fecha según<select id="lsSeg"><option value="anu">Día que se anuló</option><option value="ven">Día de la venta</option></select></label>';},
 run:function(){var q=norm(vf('lsQ')),de=vf('lsDesde'),ha=vf('lsHasta'),sg=vf('lsSeg');
  var vs=L('ventas').filter(function(v){if(v&&!pasaCaja(v))return false;if(!v||!v.anulada)return false;if(!enRango(sg==='anu'?(v.anuladaFecha||v.fecha):v.fecha,de,ha))return false;var c=v.cliente||{};return!q||norm([numV(v),c.nombre,c.documento].join(' ')).indexOf(q)>=0;}).sort(function(a,b){return String(b.anuladaFecha||b.fecha).localeCompare(String(a.anuladaFecha||a.fecha));});
  var t=0;vs.forEach(function(v){t+=+v.total||0;});
  return {cols:['N°','Fecha de venta','Anulada el','Cliente','Productos','Total $','Total Bs'],num:[5,6],
   filas:vs.map(function(v){var c=v.cliente||{};return [numV(v),diaHora(v.fecha),diaHora(v.anuladaFecha),c.nombre||'',listaItems(v),n2(v.total),bs(v.totalBs)];}),
   acc:vs.map(botones),tot:['Total ('+vs.length+')','','','','',n2(t),''],nota:'Las ventas anuladas no cuentan en los totales de los demás listados.'};}};

R.descuentos={t:'🏷️ Descuentos dados',
 f:function(){return '<label style="flex:2">Buscar<input type="search" id="lsQ" placeholder="Cliente o N° de factura"></label>'+f_fechas({desde:hoyISO().slice(0,8)+'01',hasta:hoyISO()});},
 run:function(){var q=norm(vf('lsQ')),de=vf('lsDesde'),ha=vf('lsHasta');
  var vs=L('ventas').filter(function(v){if(v&&!pasaCaja(v))return false;if(!v||v.anulada||esNC(v)||!((+v.descuento||0)>0.005)||!enRango(v.fecha,de,ha))return false;var c=v.cliente||{};return!q||norm([numV(v),c.nombre,c.documento].join(' ')).indexOf(q)>=0;}).sort(function(a,b){return String(b.fecha).localeCompare(String(a.fecha));});
  var t={s:0,d:0,v:0};vs.forEach(function(v){t.s+=+v.subtotal||0;t.d+=+v.descuento||0;t.v+=+v.total||0;});
  return {cols:['N°','Fecha','Cliente','Subtotal $','Descuento $','% desc.','Total $','Descuento Bs'],num:[3,4,5,6,7],
   filas:vs.map(function(v){var c=v.cliente||{};return [numV(v),diaHora(v.fecha),c.nombre||'',n2(v.subtotal),n2(v.descuento),v.subtotal?n2(v.descuento/v.subtotal*100)+'%':'',n2(v.total),bs((+v.descuento||0)*(+v.tasaUsada||0))];}),
   acc:vs.map(botones),tot:['Total ('+vs.length+')','','',n2(t.s),n2(t.d),t.s?n2(t.d/t.s*100)+'%':'',n2(t.v),'']};}};

R.pin={t:'🔐 Autorizaciones con PIN',
 f:function(){return f_fechas({desde:hoyISO().slice(0,8)+'01',hasta:hoyISO()})+'<label>Mostrar<select id="lsEst"><option value="">Todas</option><option value="no">Solo rechazadas o canceladas</option></select></label>';},
 run:function(){var de=vf('lsDesde'),ha=vf('lsHasta'),e=vf('lsEst');var b=(window.GOASeg?GOASeg.bitacora():[]).filter(function(x){return enRango(x.fecha,de,ha)&&(!e||!x.ok);}).reverse();
  return {cols:['Fecha','Usuario','Acción','Detalle','Resultado'],filas:b.map(function(x){return [diaHora(x.fecha),x.usuario||'',x.accion||'',x.detalle||'',x.ok?'✅ Autorizado':'❌ No autorizado'];}),tot:['Total: '+b.length,'','','',''],nota:'Se guarda en cada computadora: revisa este listado en cada caja.'};}};

function compactoL(t){return window.GOAImportar?GOAImportar.compacto(t):norm(t).replace(/[^a-z0-9]/g,'');}
R.repetidos={t:'🧹 Productos repetidos',
 f:function(){return '<label style="flex:2">Buscar<input type="search" id="lsQ" placeholder="Nombre"></label>';},
 run:function(){var q=norm(vf('lsQ')),g={};L('productos').forEach(function(p){if(p.combo||p.servicio)return;var k=compactoL(p.nombre);if(!k)return;(g[k]=g[k]||[]).push(p);});
  var filas=[],grp=[],n=0;Object.keys(g).sort().forEach(function(k){var ps=g[k];if(ps.length<2)return;if(q&&!ps.some(function(p){return norm(p.nombre).indexOf(q)>=0;}))return;n++;
   grp.push(filas.length);filas.push([ps[0].nombre+' ('+ps.length+')','','','','','']);
   ps.forEach(function(p){filas.push([p.nombre,p.codigo||'',p.categoria||'',nq(p.stock),n2(p.costo),n2(p.precio)]);});});
  return {cols:['Producto','Código','Categoría','Existencia','Costo $','Precio $'],num:[3,4,5],filas:filas,grupos:grp,tot:[n+' grupo(s) de repetidos','','','','',''],
   nota:'Son productos con el mismo nombre escrito distinto (espacios, mayúsculas, acentos). Normalmente el bueno es el que tiene existencia; el otro se puede borrar desde Productos.'};}};
R.presrev={t:'📦 Presentaciones para revisar',
 f:function(){return '<label>Mostrar<select id="lsEst"><option value="todo">Todo lo raro</option><option value="perdida">Solo con pérdida</option></select></label>';},
 run:function(){var e=vf('lsEst'),filas=[];L('productos').forEach(function(p){(p.presentaciones||[]).forEach(function(pr){var fac=+pr.factor||1,pu=(+pr.precio||0)/fac,base=+p.precio||0,co=+p.costo||0;if(!(pr.precio>0))return;
   var perd=co>0&&pu<co-0.001,dif=base>0?(pu-base)/base*100:0,raro=fac===1?Math.abs(dif)>0.5:Math.abs(dif)>25;
   if(e==='perdida'?!perd:!(perd||raro))return;
   filas.push([p.nombre,pr.nombre||'',nq(fac),n2(pr.precio),n2(pu),n2(base),n2(co),perd?'Vende con pérdida':(fac===1?'Unidad distinta al precio base':'Lejos del precio base')]);});});
  return {cols:['Producto','Presentación','Factor','Precio pres. $','Precio por unidad $','Precio base $','Costo $','Motivo'],num:[2,3,4,5,6],filas:filas,tot:['Total: '+filas.length,'','','','','','',''],
   nota:'Para corregir: abre el producto en Productos y ajusta la presentación. Si vuelves a importar el Excel, la Unidad toma sola el precio base.'};}};

var ORDEN=['ventas','ventasprod','devol','anuladas','descuentos','proveedores','cxp','cxc','mov','productos','existencia','clientes','compuestos','fallas','repetidos','presrev','pin'];

/* ---------- Pintar ---------- */
function tablaHTML(r,paraImprimir){
 var num=r.num||[],lim=paraImprimir?Infinity:(r.limite||800),h='<table class="ls-t"><thead><tr>'+r.cols.map(function(c,i){return '<th'+(num.indexOf(i)>=0?' class="r"':'')+'>'+esc(c)+'</th>';}).join('')+(r.acc&&!paraImprimir?'<th></th>':'')+'</tr></thead><tbody>';
 var grupos=r.grupos||[];
 r.filas.slice(0,lim).forEach(function(f,i){var esG=grupos.indexOf(i)>=0;
  h+='<tr'+(esG?' class="g"':'')+'>'+f.map(function(c,j){var cont=esc(c);if(j===0&&r.link&&!paraImprimir)cont='<a href="#" onclick="'+r.link[i]+';return false">'+cont+'</a>';return '<td'+(num.indexOf(j)>=0&&!esG?' class="r"':'')+(esG&&j===0?' colspan="'+r.cols.length+'"':'')+'>'+cont+'</td>';}).filter(function(x,j){return!esG||j===0;}).join('')+(r.acc&&!paraImprimir?'<td class="ac">'+r.acc[i]+'</td>':'')+'</tr>';});
 h+='</tbody>';
 if(r.tot)h+='<tfoot><tr>'+r.tot.map(function(c,j){return '<td'+(num.indexOf(j)>=0?' class="r"':'')+'>'+esc(c)+'</td>';}).join('')+(r.acc&&!paraImprimir?'<td></td>':'')+'</tr></tfoot>';
 h+='</table>';
 if(!paraImprimir&&r.filas.length>lim)h='<div class="hint" style="margin:6px 0">Se muestran los primeros '+lim+' de '+r.filas.length+'. Usa los filtros, o Imprimir / Excel para tenerlos todos.</div>'+h;
 return h;}

function ejecutar(){var def=R[actual],r;try{r=def.run();}catch(e){console.error(e);$('lsBody').innerHTML='<div class="empty">No se pudo armar el listado: '+esc(e.message)+'</div>';return;}
 try{if(window.GOASeg&&!GOASeg.puede('costos'))quitarCostos(r);}catch(e){}
 var de=vf('lsDesde'),ha=vf('lsHasta');if(!r.sub&&(de||ha))r.sub=(de?'Desde '+new Date(de+'T12:00:00').toLocaleDateString('es-VE'):'')+(ha?(de?' hasta ':'Hasta ')+new Date(ha+'T12:00:00').toLocaleDateString('es-VE'):'');
 r.titulo=def.t.replace(/^[^\wÁÉÍÓÚÑáéíóúñ]+/,'').trim();ultimo=r;
 $('lsBody').innerHTML=(r.sub?'<div class="hint" style="margin-bottom:6px"><b>'+esc(r.sub)+'</b></div>':'')+(r.filas.length?tablaHTML(r,false):'<div class="empty">No hay datos con esos filtros.</div>')+(r.nota?'<div class="hint" style="margin-top:8px">'+esc(r.nota)+'</div>':'');}

function quitarCostos(r){var idx=[];r.cols.forEach(function(c,i){if(/costo|utilidad|margen/i.test(c))idx.push(i);});if(!idx.length)return;
 function f(a){return a?a.filter(function(x,i){return idx.indexOf(i)<0;}):a;}
 var num=(r.num||[]).filter(function(i){return idx.indexOf(i)<0;}).map(function(i){return i-idx.filter(function(j){return j<i;}).length;});
 r.cols=f(r.cols);r.filas=r.filas.map(f);r.tot=f(r.tot);r.num=num;if(r.nota)r.nota=r.nota.replace(/[^.]*costo[^.]*\./gi,'');}
var CON_CAJA=['ventas','ventasprod','devol','anuladas','descuentos','mov','clientes'];
function filtroCaja(){var cs={};L('ventas').forEach(function(v){if(v.caja)cs[v.caja]=v.cajaNombre||('Caja '+v.caja.slice(1));});var k=Object.keys(cs).sort();if(!k.length)return '';return '<label>Caja<select id="lsCaja"><option value="">Todas</option>'+k.map(function(c){return '<option value="'+c+'">'+esc(cs[c])+'</option>';}).join('')+'<option value="-">Ventas sin serie (antes)</option></select></label>';}
function pintarFiltros(){var def=R[actual];$('lsFiltros').innerHTML=(CON_CAJA.indexOf(actual)>=0?filtroCaja():'')+def.f();
 $('lsFiltros').querySelectorAll('input,select').forEach(function(el){el.addEventListener(el.type==='search'?'input':'change',function(){clearTimeout(pintarFiltros._t);pintarFiltros._t=setTimeout(ejecutar,el.type==='search'?250:0);});});
 ejecutar();}

function render(){var p=$('panel-listados');if(!p)return;
 if(!$('lsSel')){p.innerHTML='<div class="card"><h2>📋 Listados</h2><div class="hint" style="margin-bottom:8px">Elige el listado, ajusta los filtros y luego imprime o descarga en Excel.</div>'+
  '<div class="ls-chips" id="lsSel">'+ORDEN.map(function(k){return '<button type="button" data-k="'+k+'">'+R[k].t+'</button>';}).join('')+'</div>'+
  '<div class="ls-f" id="lsFiltros"></div>'+
  '<div class="ls-b"><button class="btn-outline btn-sm" onclick="GOAListados.imprimir()">🖨️ Imprimir</button><button class="btn-outline btn-sm" onclick="GOAListados.excel()">📊 Excel</button></div>'+
  '<div id="lsBody" class="ls-body"></div></div>';
  $('lsSel').addEventListener('click',function(e){var b=e.target.closest('button[data-k]');if(!b)return;actual=b.dataset.k;marcar();pintarFiltros();});}
 marcar();pintarFiltros();}
function marcar(){document.querySelectorAll('#lsSel button').forEach(function(b){b.classList.toggle('on',b.dataset.k===actual);});}

function negocio(){try{return{n:ajustes.negNombre||'',r:ajustes.negRif||''};}catch(e){return{n:'',r:''};}}
function imprimir(){if(!ultimo){aviso('Primero abre un listado.');return;}var r=ultimo,ng=negocio();
 var w=window.open('','_blank');if(!w){aviso('Permite las ventanas emergentes para imprimir.');return;}
 w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>'+esc(r.titulo)+'</title><style>body{font-family:Arial,sans-serif;font-size:11px;margin:14px;color:#111}h1{font-size:16px;margin:0}.s{color:#555;margin:2px 0 10px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:3px 5px;text-align:left;vertical-align:top}th{background:#eee}td.r,th.r{text-align:right;white-space:nowrap}tfoot td{font-weight:bold;background:#f5f5f5}tr.g td{background:#e8eefc;font-weight:bold}.n{color:#555;margin-top:8px}@page{size:auto;margin:10mm}</style></head><body>'+
  '<h1>'+esc(r.titulo)+'</h1><div class="s">'+esc(ng.n)+(ng.r?' · '+esc(ng.r):'')+(r.sub?' · '+esc(r.sub):'')+' · Impreso: '+esc(new Date().toLocaleString('es-VE'))+(tasa()?' · Tasa: '+esc(n2(tasa()))+' Bs/$':'')+'</div>'+tablaHTML(r,true)+(r.nota?'<div class="n">'+esc(r.nota)+'</div>':'')+
  '<script>window.onload=function(){setTimeout(function(){window.print();},200);};<\/script></body></html>');
 w.document.close();}
function excel(){if(!ultimo){aviso('Primero abre un listado.');return;}var r=ultimo,f=[[r.titulo+(r.sub?' · '+r.sub:'')],r.cols].concat(r.filas);if(r.tot)f.push(r.tot);
 var nom=r.titulo.replace(/[^\w\sÁÉÍÓÚÑáéíóúñ-]/g,'').trim().replace(/\s+/g,'_')+'_'+hoyISO();
 try{descargarXls(nom,f);}catch(e){aviso('No se pudo exportar.');}}

function verCliente(k){var m=R.clientes._m||{},r=m[k];if(!r)return;var vs=L('ventas').filter(function(v){return r.ventas.indexOf(v.id)>=0;}).sort(function(a,b){return String(b.fecha).localeCompare(String(a.fecha));});
 var prods={};vs.forEach(function(v){(v.items||[]).forEach(function(it){var x=prods[it.nombre]=prods[it.nombre]||{c:0,m:0};x.c+=(+it.cantidad||0)*(+it.factor||1);x.m+=(+it.precio||0)*(+it.cantidad||0);});});
 var h='<div class="pm-box" style="width:720px;max-width:96vw;max-height:90vh;display:flex;flex-direction:column"><div class="pm-head"><span>👤 '+esc(r.nombre||'(sin nombre)')+'</span><button class="pm-x" onclick="document.getElementById(\'lsCliModal\').remove()">✕</button></div><div style="padding:12px 14px;overflow:auto">'+
  '<div class="hint">'+esc([r.doc,r.tel,r.dir].filter(Boolean).join(' · '))+'</div><div style="margin:6px 0 10px"><b>'+r.n+'</b> compras · Total <b>$'+n2(r.total)+'</b>'+(r.saldo>0?' · Debe <b>$'+n2(r.saldo)+'</b>':'')+'</div>'+
  '<h3 style="font-size:14px;margin:6px 0">Lo que más compra</h3><table class="ls-t"><thead><tr><th>Producto</th><th class="r">Cantidad</th><th class="r">Monto $</th></tr></thead><tbody>'+
  Object.keys(prods).sort(function(a,b){return prods[b].m-prods[a].m;}).map(function(n){return '<tr><td>'+esc(n)+'</td><td class="r">'+nq(prods[n].c)+'</td><td class="r">'+n2(prods[n].m)+'</td></tr>';}).join('')+'</tbody></table>'+
  '<h3 style="font-size:14px;margin:12px 0 6px">Sus facturas</h3><table class="ls-t"><thead><tr><th>N°</th><th>Fecha</th><th>Productos</th><th class="r">Total $</th><th></th></tr></thead><tbody>'+
  vs.map(function(v){return '<tr><td>'+esc(numV(v))+(esNC(v)?'<br><small>devolución</small>':'')+'</td><td>'+esc(diaHora(v.fecha))+'</td><td>'+esc(listaItems(v))+'</td><td class="r">'+n2(v.total)+'</td><td class="ac"><button class="btn-outline btn-sm" onclick="GOAListados.ver(\''+v.id+'\')">👁️</button> <button class="btn-outline btn-sm" onclick="GOAListados.imprimirVenta(\''+v.id+'\')">🖨️</button></td></tr>';}).join('')+'</tbody></table></div></div>';
 var o=$('lsCliModal');if(o)o.remove();o=document.createElement('div');o.id='lsCliModal';o.className='pm-ov';o.style.display='flex';o.innerHTML=h;o.addEventListener('click',function(e){if(e.target===o)o.remove();});document.body.appendChild(o);}

function cerrarCli(){var o=$('lsCliModal');if(o)o.remove();}
window.GOAListados={render:render,imprimir:imprimir,excel:excel,cliente:verCliente,
 copiaFiscal:function(id){var v=L('ventas').find(function(x){return x.id===id;});if(v&&window.GOAFiscal)GOAFiscal.copiaDe(v);},
 ver:function(id){cerrarCli();try{visualizarFactura(id);}catch(e){aviso('No se pudo mostrar la factura.');}},
 imprimirVenta:function(id){cerrarCli();try{reimprimirFactura(id);}catch(e){aviso('No se pudo imprimir.');}},
 porCambio:function(){var p=vf('lsPor');$('lsQw').style.display=(p==='prod'||p==='cli')?'':'none';$('lsUw').style.display=p==='usu'?'':'none';var q=$('lsQ');if(q)q.placeholder=p==='cli'?'Nombre o cédula del cliente':'Nombre o código del producto';},
 abrir:function(k){if(k&&R[k])actual=k;var b=document.querySelector('.tab-btn[data-tab="listados"]');if(b)b.click();}};

/* La pestaña nueva usa el permiso de "Reportes" (caja) */
try{var _perm=permiso;permiso=function(t){return _perm(t==='listados'?'caja':t);};}catch(e){}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.tab-btn[data-tab="listados"]');if(b)setTimeout(function(){if(document.querySelector('#panel-listados.active'))render();},0);});

/* ---------- Barra de atajos plegable + elegir cuáles ver ---------- */
var KA='goa_atajos_cfg';
function cfgA(){try{return JSON.parse(localStorage.getItem(KA)||'{}')||{};}catch(e){return{};}}
function saveA(c){try{localStorage.setItem(KA,JSON.stringify(c));}catch(e){}}
function claveAg(ag){var b=ag.querySelector('b');return b?b.textContent.trim():ag.textContent.trim();}
function aplicarA(){var bar=$('atjBar');if(!bar)return;var c=cfgA(),ocultos=c.ocultos||[];
 bar.querySelectorAll('.ag').forEach(function(ag){ag.style.display=ocultos.indexOf(claveAg(ag))>=0?'none':'';});
 bar.classList.toggle('atj-cerrada',!!c.cerrada);
 var t=$('atjToggle');if(t){t.textContent=c.cerrada?'▼ Atajos':'▲';t.title=c.cerrada?'Mostrar atajos':'Ocultar atajos';}}
function montarA(){var bar=$('atjBar');if(!bar||$('atjToggle'))return;
 var t=document.createElement('button');t.type='button';t.id='atjToggle';t.addEventListener('click',function(){var c=cfgA();c.cerrada=!c.cerrada;saveA(c);aplicarA();});
 bar.insertBefore(t,bar.firstChild);aplicarA();}
function montarAjustes(){var pa=$('panel-ajustes');if(!pa||$('atjCfgBox'))return;var bar=$('atjBar');if(!bar)return;
 var box=document.createElement('div');box.className='card';box.id='atjCfgBox';box.setAttribute('data-ajtab','2');
 var ags=[].slice.call(bar.querySelectorAll('.ag'));
 box.innerHTML='<h2>⌨️ Barra de atajos (arriba)</h2><div class="hint">Marca los atajos que quieres ver en la barra de arriba. Los atajos de teclado siguen funcionando aunque no se vean. Esto se guarda en esta computadora.</div>'+
  '<label style="display:flex;gap:8px;align-items:center;margin:8px 0"><input type="checkbox" id="atjCfgCerrada" style="width:auto;min-height:0"> Tener la barra cerrada (se abre y se cierra con la flecha ▲ ▼)</label>'+
  '<div class="atj-cfg">'+ags.map(function(ag){var k=claveAg(ag),lab=ag.textContent.replace(k,'').trim();return '<label><input type="checkbox" data-k="'+esc(k)+'" style="width:auto;min-height:0"> <b>'+esc(k)+'</b> '+esc(lab)+'</label>';}).join('')+'</div>'+
  '<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn-outline btn-sm" id="atjTodos">Marcar todos</button><button type="button" class="btn-outline btn-sm" id="atjNinguno">Quitar todos</button></div>';
 var ref=$('fsBox');var tab2=pa.querySelectorAll('[data-ajtab="2"]');var ultimo2=tab2.length?tab2[tab2.length-1]:null;
 if(ultimo2&&ultimo2.parentNode)ultimo2.parentNode.insertBefore(box,ultimo2.nextSibling);else pa.appendChild(box);
 function pintar(){var c=cfgA(),oc=c.ocultos||[];box.querySelectorAll('input[data-k]').forEach(function(i){i.checked=oc.indexOf(i.dataset.k)<0;});$('atjCfgCerrada').checked=!!c.cerrada;}
 box.addEventListener('change',function(e){var c=cfgA();if(e.target.id==='atjCfgCerrada'){c.cerrada=e.target.checked;}else{c.ocultos=[].slice.call(box.querySelectorAll('input[data-k]')).filter(function(i){return!i.checked;}).map(function(i){return i.dataset.k;});}saveA(c);aplicarA();});
 $('atjTodos').onclick=function(){var c=cfgA();c.ocultos=[];saveA(c);pintar();aplicarA();};
 $('atjNinguno').onclick=function(){var c=cfgA();c.ocultos=[].slice.call(box.querySelectorAll('input[data-k]')).map(function(i){return i.dataset.k;});saveA(c);pintar();aplicarA();};
 pintar();
 try{ajFiltrar();}catch(e){}}

/* Atajo de teclado Alt+G para abrir Listados */
document.addEventListener('keydown',function(e){if(e.altKey&&!e.ctrlKey&&(e.key==='g'||e.key==='G')){e.preventDefault();try{atjIrTab('listados');}catch(x){}}});

var st=document.createElement('style');
st.textContent='#atjToggle{border:1px solid var(--border);background:var(--bg);color:var(--text);border-radius:6px;padding:0 8px;font-size:11px;cursor:pointer;min-height:0;line-height:18px;margin-right:4px}'+
'#atjBar.atj-cerrada{padding:0;justify-content:flex-end;background:transparent;border-color:transparent}#atjBar.atj-cerrada>*:not(#atjToggle){display:none!important}'+
'.atj-cfg{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:4px 12px;margin-top:6px}.atj-cfg label{display:flex;gap:6px;align-items:center;font-size:13px;margin:0}.atj-cfg b{font-family:monospace;font-size:11px;background:var(--bg);border:1px solid var(--border);border-radius:5px;padding:0 5px}'+
'.ls-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.ls-chips button{border:1px solid var(--border);background:var(--bg);color:var(--text);border-radius:99px;padding:5px 12px;font-size:13px;cursor:pointer;min-height:0}.ls-chips button.on{background:var(--primary);border-color:var(--primary);color:#fff}'+
'.ls-f{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:flex-end;margin-bottom:8px}.ls-f label{display:flex;flex-direction:column;font-size:12px;flex:1;min-width:150px;margin:0}.ls-f input,.ls-f select{margin-top:3px}'+
'.ls-b{display:flex;gap:8px;margin:6px 0 10px}.ls-body{overflow-x:auto}'+
'.ls-t{border-collapse:collapse;width:100%;font-size:13px}.ls-t th,.ls-t td{border-bottom:1px solid var(--border);padding:5px 6px;text-align:left;vertical-align:top}.ls-t th{background:var(--bg);position:sticky;top:0}.ls-t .r{text-align:right;white-space:nowrap}.ls-t tfoot td{font-weight:700;border-top:2px solid var(--border)}.ls-t tr.g td{background:var(--bg);font-weight:700}.ls-t td.ac{white-space:nowrap}.ls-t a{color:var(--primary);font-weight:600}'+
'@media print{#atjToggle{display:none}}';
document.head.appendChild(st);

function iniciar(){montarA();montarAjustes();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
setTimeout(iniciar,1500);
})();
