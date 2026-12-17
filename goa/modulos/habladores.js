/* GOA · Habladores pedidos: precio en $ y Bs + lápiz para editar (guarda en el producto) */
(function(){
if(typeof habPendPintar!=='function')return;
function tasa(){try{return +ajustes.tasa||0}catch(e){return 0}}
function bsTxt(p){var t=tasa();if(!t||!(p>0))return'';try{return'Bs '+fmtBs(redBs(p*t))}catch(e){return'Bs '+Math.round(p*t)}}
function prod(it){return productos.find(function(p){return p.id===it.productoId})}
/* Precios que aplican a un pedido: [{v, nombre, precio}] */
function precios(p,v){var L=[];if(!p)return L;
 var add=function(k){if(k==='base')L.push({v:'base',nombre:'Precio normal'+(p.unidad?' ('+p.unidad+')':''),precio:+p.precio||0});
  else if(k==='m')L.push({v:'m',nombre:'Al mayor',precio:+p.precioMayor||0});
  else if(/^p\d+$/.test(k)){var pr=(p.presentaciones||[])[+k.slice(1)];if(pr)L.push({v:k,nombre:pr.nombre,precio:+pr.precio||0})}};
 if(v==='all'){add('base');(p.presentaciones||[]).forEach(function(pr,i){if(pr&&pr.ventas!==false&&+pr.precio>0)add('p'+i)});if(+p.precioMayor>0)add('m')}
 else add(v||'base');
 return L}
function precioTxt(p,v){var L=precios(p,v);if(!L.length)return'';
 return L.map(function(x){var b=bsTxt(x.precio);return(L.length>1?x.nombre+': ':'')+'$'+fmt(x.precio)+(b?' · '+b:'')}).join(' / ')}
var pint0=habPendPintar;
habPendPintar=function(){var r=pint0.apply(this,arguments);try{decorar()}catch(e){}return r};
function decorar(){document.querySelectorAll('#habPendCard .hp-it').forEach(function(el){
 var x=el.querySelector('button.pm-x[onclick*="habPendQuitar"]');if(!x||el.querySelector('.hp-ed'))return;
 var m=/habPendQuitar\('([^']+)'\)/.exec(x.getAttribute('onclick')||'');if(!m)return;var id=m[1];
 var it=habPend.find(function(h){return h.id===id});if(!it)return;var p=prod(it);
 var t=p?precioTxt(p,it.v):'';
 if(t){var sm=el.querySelector('small');if(sm){var s=document.createElement('span');s.className='hp-pr';s.textContent=t;sm.appendChild(s)}}
 var w=document.createElement('div');w.className='hp-bt';x.parentNode.insertBefore(w,x);
 if(p){var b=document.createElement('button');b.type='button';b.className='pm-x hp-ed';b.title='Editar';b.setAttribute('aria-label','Editar');
  b.innerHTML=ico('pencil','solo')||'✏️';b.onclick=function(){habPendEditar(id)};w.appendChild(b)}
 w.appendChild(x)})}
window.habPendEditar=function(id){
 var it=habPend.find(function(h){return h.id===id});if(!it)return;var p=prod(it);
 if(!p){toast('Ese producto ya no existe.');return}
 if(typeof permiso==='function'&&!permiso('productos')){toast('Tu usuario no tiene permiso para editar productos.');return}
 var L=precios(p,it.v);
 var ov=document.getElementById('hpEdModal');if(ov)ov.remove();
 ov=document.createElement('div');ov.id='hpEdModal';ov.className='pm-ov show';
 var esc=function(s){return escapeHtml(String(s==null?'':s))};
 ov.innerHTML='<div class="pm-box" style="width:440px;max-width:96vw"><div class="pm-head"><span>✏️ Editar hablador</span><button type="button" class="pm-x" data-c="1" title="Cerrar (Esc)">✕</button></div>'+
  '<div style="padding:12px 14px">'+
  '<label>Nombre del producto</label><input type="text" id="hpEdNom" value="'+esc(p.nombre)+'" autocomplete="off">'+
  '<label style="margin-top:10px;display:block">Costo $ (por unidad)</label><input type="number" step="any" inputmode="decimal" id="hpEdCosto" value="'+(+p.costo||'')+'" onfocus="this.select()">'+
  '<div id="hpEdCostoBs" style="font-size:13px;color:var(--muted);font-weight:700;min-height:16px"></div>'+
  L.map(function(x,i){return'<label style="margin-top:10px;display:block">PVP $ — '+esc(x.nombre)+'</label>'+
   '<input type="number" step="any" inputmode="decimal" class="hpEdPr" data-v="'+esc(x.v)+'" value="'+(x.precio||'')+'" onfocus="this.select()">'+
   '<div class="hp-edbs" style="font-size:13px;color:var(--muted);font-weight:700;min-height:16px"></div>'}).join('')+
  '<div style="font-size:12px;color:var(--muted);margin-top:8px">Al cambiar el costo, el PVP se recalcula solo con la misma utilidad. Igual puedes cambiar el PVP a mano. Se guarda en el producto y en todos los equipos.</div>'+
  '<div style="display:flex;gap:8px;margin-top:12px"><button type="button" class="btn-primary" style="flex:1" id="hpEdOk">💾 Guardar</button><button type="button" class="btn-outline" data-c="1">Cancelar</button></div>'+
  '</div></div>';
 document.body.appendChild(ov);
 var cerrar=function(){ov.remove();document.removeEventListener('keydown',tecla,true)};
 var num=function(i){return parseFloat(String(i.value).replace(',','.'))};
 var fac=function(k){if(/^p\d+$/.test(k)){var pr=(p.presentaciones||[])[+k.slice(1)];return pr&&+pr.factor>0?+pr.factor:1}return 1};
 var ci=document.getElementById('hpEdCosto');
 var bsUpd=function(i){var v=num(i);var b=bsTxt(v);var c=num(ci)*fac(i.getAttribute('data-v'));var u=(c>0&&v>0)?' · Utilidad '+(Math.round((v-c)/c*1000)/10).toLocaleString('es-VE')+'%':'';i.nextElementSibling.textContent=(b?'= '+b:'')+u};
 var todos=function(){var b=bsTxt(num(ci));document.getElementById('hpEdCostoBs').textContent=b?'= '+b:'';ov.querySelectorAll('.hpEdPr').forEach(bsUpd)};
 var dec=function(){try{return __decP()}catch(e){return 2}};
 var utilDe=function(i){var c=num(ci)*fac(i.getAttribute('data-v')),v=num(i);i._u=(c>0&&v>0)?(v-c)/c:null};
 ov.querySelectorAll('.hpEdPr').forEach(function(i){utilDe(i);i.oninput=function(){utilDe(i);bsUpd(i)}});
 ci.oninput=function(){var c=num(ci);if(c>0)ov.querySelectorAll('.hpEdPr').forEach(function(i){if(i._u==null)return;var n=c*fac(i.getAttribute('data-v'))*(1+i._u);i.value=+n.toFixed(dec())});todos()};todos();
 ov.querySelectorAll('[data-c]').forEach(function(b){b.onclick=cerrar});
 ov.onclick=function(e){if(e.target===ov)cerrar()};
 var guardar=function(){
  var nom=document.getElementById('hpEdNom').value.trim();if(!nom){toast('Escribe el nombre del producto.');return}
  var nuevos=[],mal=false;ov.querySelectorAll('.hpEdPr').forEach(function(i){var v=parseFloat(String(i.value).replace(',','.'));if(isNaN(v)||v<0)mal=true;nuevos.push([i.getAttribute('data-v'),v])});
  if(mal){toast('Revisa el precio: debe ser un número.');return}
  var cs=String(document.getElementById('hpEdCosto').value).trim(),cv=cs===''?0:parseFloat(cs.replace(',','.'));
  if(isNaN(cv)||cv<0){toast('Revisa el costo: debe ser un número.');return}
  var q=prod(it);if(!q){toast('Ese producto ya no existe.');cerrar();return}
  q.nombre=nom;
  if(Math.abs((+q.costo||0)-cv)>1e-9){var im=+q.impuesto||0;q.costo=cv;q.costoIn=+(cv/(1+im/100)).toFixed(4);q.costoMon='$';q.costoTasa=tasa()}
  nuevos.forEach(function(n){var k=n[0],v=n[1];
   if(k==='base')q.precio=v;else if(k==='m')q.precioMayor=v;
   else if(/^p\d+$/.test(k)){var pr=(q.presentaciones||[])[+k.slice(1)];if(pr)pr.precio=v}});
  habPend.forEach(function(h){if(h.productoId===q.id){h.nombre=nom;try{h.vNombre=habPendNombreV(q,h.v)}catch(e){}}});
  try{guardarLS()}catch(e){}
  try{habPendGuardar()}catch(e){}
  try{renderProductos()}catch(e){}try{renderCarrito()}catch(e){}try{renderHab()}catch(e){}
  cerrar();toast('✅ Guardado: '+nom)};
 document.getElementById('hpEdOk').onclick=guardar;
 var tecla=function(e){if(!document.body.contains(ov))return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cerrar()}else if(e.key==='Enter'&&e.target&&e.target.tagName==='INPUT'){e.preventDefault();e.stopPropagation();guardar()}};
 document.addEventListener('keydown',tecla,true);
 setTimeout(function(){var f=ov.querySelector('.hpEdPr')||document.getElementById('hpEdNom');if(f){f.focus();try{f.select()}catch(e){}}},60)};
var st=document.createElement('style');
st.textContent='#habPendCard .hp-pr{color:var(--text);font-weight:800}#habPendCard .hp-pr:before{content:" · ";color:var(--muted);font-weight:400}'+
 '#habPendCard .hp-it .hp-bt{display:flex;flex-direction:row;align-items:center;gap:4px;flex:0 0 auto}#habPendCard .hp-ed{color:var(--primary,#2563eb)}';
document.head.appendChild(st);
try{habPendPintar()}catch(e){}
})();
