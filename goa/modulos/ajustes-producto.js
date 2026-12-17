/* GOA · Ajustes: borrar producto desde la ficha, decimales en precios, habladores sin saltos */
(function(){
/* ---- 2) Decimales en los precios ($): 2 a 5 ---- */
window.__decP=function(){try{var d=+(ajustes&&ajustes.decPrecio)||2;return Math.max(2,Math.min(5,d))}catch(e){return 2}};
fmt=function(n){return Number(n||0).toLocaleString('es-VE',{minimumFractionDigits:2,maximumFractionDigits:__decP()})};
function pasos(){document.querySelectorAll('#panel-productos input[step="0.01"],input[id^="prodPrecio"],input[id^="pres"][step="0.01"]').forEach(function(i){i.step='any'})}
function cajaDec(){var red=document.getElementById('ajRedBs');if(!red)return;var sel=document.getElementById('ajDecP');
 if(!sel){var lab=red.closest('label');var w=document.createElement('div');w.style.marginTop='12px';
  w.innerHTML='<label style="font-weight:700;display:block">🔢 Decimales en los precios en $</label><select id="ajDecP" style="margin-top:6px"><option value="2">2 decimales (1,25)</option><option value="3">3 decimales (1,255)</option><option value="4">4 decimales (1,2555)</option><option value="5">5 decimales (1,25555)</option></select><div class="hint" style="margin-top:4px">Para productos de precio muy bajo o que vendes por unidad suelta. Los ceros de más no se muestran.</div>';
  (lab&&lab.parentNode?lab.parentNode:red.parentNode).appendChild(w);sel=document.getElementById('ajDecP');
  sel.onchange=function(){ajustes.decPrecio=+this.value;guardarLS();try{renderProductos()}catch(e){}try{renderCarrito()}catch(e){}toast('Precios con hasta '+this.value+' decimales')}}
 if(document.activeElement!==sel)sel.value=String(__decP())}
/* ---- 1) Borrar producto desde la ficha que estás editando ---- */
function botonBorrar(){var c=document.getElementById('btnCancelarEdicion');if(!c)return;var b=document.getElementById('btnBorrarProd');
 if(!b){b=document.createElement('button');b.id='btnBorrarProd';b.type='button';b.className='btn-danger';b.textContent='🗑️ Borrar producto';
  b.onclick=async function(){var id=(document.getElementById('prodEditId')||{}).value;if(!id)return;await eliminarProducto(id);
   if(!productos.some(function(p){return p.id===id})){try{cancelarEdicionProducto()}catch(e){}toast('Producto borrado')}};
  c.parentNode.insertBefore(b,c.nextSibling)}
 var editando=!!((document.getElementById('prodEditId')||{}).value);b.style.display=editando&&c.style.display!=='none'?'':'none'}
/* ---- 3) Habladores: al marcar no se sube la pantalla ni se pierde la búsqueda ---- */
if(typeof renderHab==='function'){var rh0=renderHab;renderHab=function(){var L=document.getElementById('habLista'),pos=[],n=L;
  while(n){if(n.scrollTop)pos.push([n,n.scrollTop]);n=n.parentElement}var y=window.scrollY,h=L?L.offsetHeight:0;if(L&&h)L.style.minHeight=h+'px';
  var r=rh0.apply(this,arguments);pos.forEach(function(x){x[0].scrollTop=x[1]});window.scrollTo(0,y);if(L)L.style.minHeight='';
  requestAnimationFrame(function(){pos.forEach(function(x){if(x[0].scrollTop!==x[1])x[0].scrollTop=x[1]});if(Math.abs(window.scrollY-y)>2)window.scrollTo(0,y)});return r}}
function todo(){try{pasos()}catch(e){}try{cajaDec()}catch(e){}try{botonBorrar()}catch(e){}}
todo();setInterval(todo,800);
})();
