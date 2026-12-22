/* GOA · Productos: ver todo en $ o en Bs · v1
   Arriba de Productos: "Ver precios en: $ Dólares | Bs Bolívares" (se recuerda en este equipo).
   En Bs:
   - Las casillas de precio en $ de la ficha (máximo, oferta, mayor, mínimo, presentaciones) se
     reemplazan en pantalla por casillas en Bs. Lo escrito se convierte a $ (tasa del día) en la
     casilla original, así el Sistema calcula y guarda en $ como siempre.
   - El costo: si su selector está en $, también se muestra y se escribe en Bs; si está en Bs, queda igual.
   - Los montos que solo se muestran (lista de productos, costo proporcional, ganancia, pestañas
     de presentaciones, etiquetas) se ven en Bs. Al volver a $ todo regresa como estaba. */
(function(){
'use strict';
var K='goa_prod_mon';
function $(id){return document.getElementById(id);}
function tasa(){try{return +ajustes.tasa||0;}catch(e){return 0;}}
function modo(){try{return localStorage.getItem(K)==='Bs'?'Bs':'$';}catch(e){return '$';}}
function setModo(m){try{localStorage.setItem(K,m);}catch(e){}}
function enBs(){return modo()==='Bs'&&tasa()>0;}
function nTxt(t){t=String(t||'').replace(/[^0-9.,]/g,'');if(t.indexOf(',')>=0)t=t.replace(/\./g,'').replace(',','.');return parseFloat(t);}
function bsF(x){try{return fmtBs(x);}catch(e){return (Math.round(x*100)/100).toLocaleString('es-VE');}}
function region(){return $('panel-productos');}

var css=document.createElement('style');
css.textContent='#goaProdMon{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 10px}#goaProdMon span{font-size:13px;color:var(--muted,#64748b)}'+
 '#goaProdMon button{border:1px solid #c7d2fe;background:#fff;color:#1e3a8a;border-radius:999px;padding:5px 12px;font-size:13px;font-weight:700;cursor:pointer}#goaProdMon button.on{background:#2563eb;color:#fff;border-color:#2563eb}'+
 '.goa-bsin{border-color:#93c5fd!important;background:#eff6ff!important}.goa-oculto{display:none!important}';
document.head.appendChild(css);

/* ---------- casillas de precio en Bs ---------- */
var pares=[];
function costoEnDolar(){var s=$('prodCostoMon');return !s||s.value!=='Bs';}
function esMonto(inp){if(!inp||inp.type!=='number'||inp.readOnly||inp.classList.contains('goa-bsin'))return false;
 if(inp.id==='prodCostoIn')return costoEnDolar();
 if(/^prodPrecio/.test(inp.id)||inp.id==='ppPrecio')return true;
 var c=inp.closest('div');var l=c&&c.querySelector('label');var t=l?l.textContent:'';return /\(\$\)|\$\s*$/.test(t.trim());}
function crearPar(o){var p=document.createElement('input');p.type='number';p.step='0.01';p.min='0';p.inputMode='decimal';p.className=o.className+' goa-bsin';p.placeholder=o.placeholder?o.placeholder.replace(/0\.00/,'0,00 Bs'):'Bs';
 p.style.cssText=o.style.cssText;p.title='En bolívares (tasa '+bsF(tasa())+'). Se guarda en $ automáticamente.';
 var par={o:o,p:p,ult:null};
 p.addEventListener('focus',function(){try{p.select();}catch(e){}});
 p.addEventListener('input',function(){var b=parseFloat(String(p.value).replace(',','.')),t=tasa();if(!(t>0))return;
  o.value=isNaN(b)?'':String(+(b/t).toFixed(4));par.ult=o.value;o.dispatchEvent(new Event('input',{bubbles:true}));});
 p.addEventListener('change',function(){o.dispatchEvent(new Event('change',{bubbles:true}));});
 p.addEventListener('keydown',function(e){if(e.key==='Enter'){var ev=new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true});o.dispatchEvent(ev);}});
 o.parentNode.insertBefore(p,o.nextSibling);o.classList.add('goa-oculto');
 if(o.id==='prodCostoIn'){var sel=$('prodCostoMon');if(sel){var et=document.createElement('span');et.className='goa-bset';et.textContent='Bs';et.title='Costo escrito en bolívares (se guarda en $)';et.style.cssText='display:inline-flex;align-items:center;justify-content:center;min-width:54px;padding:0 10px;border:1px solid #93c5fd;border-radius:10px;background:#eff6ff;font-weight:800;color:#1e3a8a';sel.parentNode.insertBefore(et,sel);sel.classList.add('goa-oculto');par.et=et;par.sel=sel;}}
 sync(par,true);return par;}
function sync(par,forzar){var o=par.o,p=par.p;if(!forzar&&o.value===par.ult)return;par.ult=o.value;if(document.activeElement===p&&!forzar)return;
 var v=parseFloat(o.value);p.value=isNaN(v)?'':(Math.round(v*tasa()*100)/100).toFixed(2);}
function montarPares(){var r=region();if(!r)return;pares=pares.filter(function(x){var ok=x.o.isConnected&&x.p.isConnected&&!(x.o.id==='prodCostoIn'&&!costoEnDolar());if(!ok)soltar(x);return ok;});
 r.querySelectorAll('input[type=number]').forEach(function(o){if(!esMonto(o)||pares.some(function(x){return x.o===o;}))return;pares.push(crearPar(o));});}
function soltar(x){x.p.remove();x.o.classList.remove('goa-oculto');if(x.et){x.et.remove();x.sel.classList.remove('goa-oculto');}}
function quitarPares(){pares.forEach(soltar);pares=[];}

/* ---------- montos que solo se muestran ---------- */
var originales=new Map();
function convTexto(t,enLabel){var s=t.replace(/\$\s?(\d[\d.,]*)/g,function(m,n){var v=nTxt(n);return isNaN(v)?m:'Bs '+bsF(v*tasa());});
 if(enLabel)s=s.replace(/\(\$\)/g,'(Bs)').replace(/\$(?!\s?\d)/g,'Bs');return s;}
var obs=null,ocupado=false;
function convertir(){var r=region();if(!r||!enBs())return;ocupado=true;
 try{var w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT,{acceptNode:function(n){var e=n.parentElement;if(!e||!/\$/.test(n.nodeValue))return NodeFilter.FILTER_REJECT;
   if(e.closest('script,style,option,select,textarea,#goaProdMon'))return NodeFilter.FILTER_REJECT;return NodeFilter.FILTER_ACCEPT;}});
  var ns=[];while(w.nextNode())ns.push(w.currentNode);
  ns.forEach(function(n){var enL=!!n.parentElement.closest('label,th,h3,.ft-pu');var nv=convTexto(n.nodeValue,enL);if(nv!==n.nodeValue){if(!originales.has(n))originales.set(n,n.nodeValue);n.nodeValue=nv;}});}
 finally{if(obs)obs.takeRecords();ocupado=false;}}
function restaurar(){originales.forEach(function(v,n){if(n.isConnected)n.nodeValue=v;});originales.clear();}

/* ---------- selector arriba de Productos ---------- */
function montarSelector(){var r=region();if(!r)return;if($('goaProdMon')){pintarSelector();return;}var d=document.createElement('div');d.id='goaProdMon';
 d.innerHTML='<span>Ver precios en:</span><button type="button" data-m="$">$ Dólares</button><button type="button" data-m="Bs">Bs Bolívares</button><span id="goaProdMonT"></span>';
 r.insertBefore(d,r.firstChild);
 d.addEventListener('click',function(e){var b=e.target.closest('button[data-m]');if(!b)return;if(b.dataset.m==='Bs'&&!(tasa()>0)){try{toast('Falta la tasa del día para ver en Bs.');}catch(x){}return;}
  setModo(b.dataset.m);aplicar();});
 pintarSelector();}
function pintarSelector(){var d=$('goaProdMon');if(!d)return;var m=enBs()?'Bs':'$';d.querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.m===m);});
 var t=$('goaProdMonT');if(t)t.textContent=m==='Bs'?'· tasa Bs '+bsF(tasa())+' por $':'';}
function aplicar(){pintarSelector();
 if(enBs()){montarPares();convertir();}
 else{quitarPares();restaurar();}}

/* ---------- arranque ---------- */
function vigilar(){var r=region();if(!r||obs)return;obs=new MutationObserver(function(){if(ocupado||!enBs())return;Promise.resolve().then(function(){montarPares();convertir();});});
 obs.observe(r,{childList:true,subtree:true,characterData:true});}
setInterval(function(){pintarSelector();if(!enBs())return;pares.forEach(function(x){if(x.o.isConnected)sync(x,false);});},400);
function iniciar(){montarSelector();vigilar();if(enBs()){montarPares();convertir();}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
document.addEventListener('change',function(e){if(e.target&&e.target.id==='prodCostoMon'&&enBs())setTimeout(montarPares,0);},true);
setTimeout(iniciar,1500);
/* al abrir un producto nuevo o editar uno, poner el costo en la moneda elegida */
['editarProducto','nuevoProducto','cancelarProducto'].forEach(function(fn){var f=window[fn];if(typeof f!=='function')return;window[fn]=function(){var r=f.apply(this,arguments);setTimeout(function(){if(enBs()){montarPares();convertir();}},60);return r;};});
window.GOAProdMon={aplicar:aplicar,modo:modo};
})();
