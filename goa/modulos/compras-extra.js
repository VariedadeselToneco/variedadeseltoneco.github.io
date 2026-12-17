/* GOA · Compras más prácticas · v1
   1. Fila para añadir: elegir la PRESENTACIÓN en que entra (Caja, Paquete, Unidad…) y el costo
      se reparte por unidad base. Enter en Cantidad → Costo; Enter en Costo → Añadir.
   2. Al escribir un costo: pregunta "Dejar la misma utilidad" (el PVP se recalcula) o
      "Recalcular" (escribes el PVP nuevo o la utilidad con %).
   3. Columna IVA: dice "IVA 16%" o "Exento" y al tocarla también cambia el producto.
   4. ✏️ junto al nombre: abre la ficha del producto (código, IVA, presentaciones, PVP).
   5. Recordatorio opcional: avisa 2 días antes de que venza una factura de compra a crédito. */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function v(id){var e=$(id);return e?String(e.value||''):'';}
function num(x){return parseFloat(String(x||'').replace(/\s/g,'').replace(',','.'));}
function f2(x){try{return fmt(x);}catch(e){return (+x||0).toFixed(2);}}
function aviso(t){try{toast(t);}catch(e){}}
function prodPorTexto(t){t=String(t||'').trim();if(!t)return null;var l=t.toLowerCase();
 try{return productos.find(function(p){return tieneCodigo(p,t)||p.nombre.toLowerCase()===l||(p.comando&&p.comando===l);})||null;}catch(e){return null;}}
function ivaTasa(){try{var r=+ajustes.ivaRate||+ajustes.iva||16;return r>0&&r<100?r:16;}catch(e){return 16;}}
function U(p,precio,costo){try{return goaUP(costo,precio);}catch(e){return precio?(precio-costo)/precio*100:0;}}
function PU(c,u){try{return goaPU(c,u);}catch(e){return c/(1-u/100);}}

var css=document.createElement('style');
css.textContent='#goaCfPresBox select{min-width:150px}.goa-cf-ed{border:none;background:none;cursor:pointer;font-size:15px;padding:0 4px;vertical-align:middle}'+
 '.goa-rec{display:flex;align-items:center;gap:8px;margin:2px 0 10px;font-size:14px}.goa-rec input{width:auto;min-height:0}'+
 '#goaRecBanner{background:#fff7ed;border:1px solid #fdba74;color:#9a3412;border-radius:12px;padding:10px 12px;margin:0 0 12px;font-size:14px}#goaRecBanner b{color:#7c2d12}';
document.head.appendChild(css);

/* ---------- 1. Presentación de entrada ---------- */
function opsDe(p){try{return presCompraOps(p)||[];}catch(e){return [];}}
function etq(o,p){var u=p.unidad||'und';return o.factor===1&&!o.nombre?'Unidad ('+u+')':o.nombre+' — trae '+(function(){try{return fmtCant(o.factor);}catch(e){return o.factor;}})()+' '+u;}
function pintarPres(){var b=$('cfBuscar');if(!b)return;var box=$('goaCfPresBox'),p=prodPorTexto(b.value),ops=p?opsDe(p):[];
 if(!box){var cant=$('cfCant');if(!cant)return;var cell=cant.parentNode;box=document.createElement('div');box.id='goaCfPresBox';box.style.flex='1';
  box.innerHTML='<label>Entra como</label><select id="goaCfPres"></select>';cell.parentNode.insertBefore(box,cell);}
 if(ops.length<2){box.style.display='none';box.dataset.pid='';return;}
 if(box.dataset.pid===p.id){box.style.display='';return;}
 box.dataset.pid=p.id;box.style.display='';
 $('goaCfPres').innerHTML=ops.map(function(o,i){return '<option value="'+i+'">'+etq(o,p).replace(/</g,'&lt;')+'</option>';}).join('');}
if(typeof window.cfConPres==='function'){var ccp0=window.cfConPres;
 window.cfConPres=function(p,cant,costo){var box=$('goaCfPresBox'),s=$('goaCfPres');
  if(box&&box.style.display!=='none'&&box.dataset.pid===p.id&&s){var ops=opsDe(p),o=ops[+s.value]||ops[0],f=o.factor||1,t=+ajustes.tasa||0;
   if(costo==null){var c=cfCostoBaseUSD(p)*f;costo=v('cfMoneda')==='Bs'?+(c*t).toFixed(2):+c.toFixed(4);}
   cfPush(p,+(cant*f).toFixed(4),+(costo/f).toFixed(6),0);
   if(f!==1)aviso('Agregado: '+cant+' '+(o.nombre||'unidad')+' = '+(+(cant*f).toFixed(4))+' '+(p.unidad||'und')+' de '+p.nombre);
   box.dataset.pid='';pintarPres();return;}
  return ccp0.apply(this,arguments);};}

/* ---------- 2. Pregunta al escribir el costo ---------- */
var preguntando=false;
async function preguntarCosto(it){if(!it||preguntando)return;var p=null;try{p=productos.find(function(x){return x.id===it.productoId;});}catch(e){}
 if(!p||!(+p.precio>0))return;
 preguntando=true;
 try{var imp=+p.impuesto||0,cNuevo=cfCostoUSD(it)*(1+imp/100),cAnt=+p.costo||0;
  if(!(cNuevo>0))return;
  it.pvpManual=false;cfSugerir(it);
  var mismo=it.nuevoPvp>0?it.nuevoPvp:+p.precio,uAnt=cAnt>0?U(p,+p.precio,cAnt):U(p,+p.precio,cNuevo);
  var cambio=cAnt>0&&Math.abs(cNuevo-cAnt)>=0.0005?(cNuevo>cAnt?'subió':'bajó')+' de $'+f2(cAnt)+' a $'+f2(cNuevo):'quedó igual ($'+f2(cNuevo)+')';
  var o1='1. Dejar la misma utilidad ('+uAnt.toFixed(1)+'%) → PVP $'+f2(mismo),o2='2. Recalcular: escribir el PVP o la utilidad';
  var r=await dialogo(p.nombre+'\nEl costo '+cambio+'. PVP actual $'+f2(p.precio)+'.\n¿Qué hacemos con el precio de venta?',{select:[o1,o2]});
  if(r===null||r===false||r===undefined){cfRenderItems();return;}
  if(r===o1){it.pvpManual=false;it.actualizar=true;cfRenderItems();return;}
  var w=await dialogo('Nuevo PVP de '+p.nombre+' en $ (costo $'+f2(cNuevo)+').\nO escribe la utilidad con %, por ejemplo: 30%',{input:true,valor:(+mismo).toFixed(2)});
  if(w===null||w===false||w===undefined||String(w).trim()===''){cfRenderItems();return;}
  var s=String(w).trim(),pvp;
  if(/%\s*$/.test(s)){var u=num(s);if(!(u>=0)){aviso('Utilidad no válida.');return;}pvp=+PU(cNuevo,u).toFixed(2);}else pvp=+num(s).toFixed(2);
  if(!(pvp>0)){aviso('PVP no válido.');cfRenderItems();return;}
  it.nuevoPvp=pvp;it.pvpManual=true;it.actualizar=true;cfRenderItems();
  aviso('PVP $'+f2(pvp)+' · utilidad '+U(p,pvp,cNuevo).toFixed(1)+'%');
 }catch(e){console.error(e);}finally{preguntando=false;}}
if(typeof window.cfPush==='function'){var cp0=window.cfPush;
 window.cfPush=function(p){var tecleado=v('cfCosto').trim()!=='';var r=cp0.apply(this,arguments);
  if(tecleado){var it=null;try{it=compraItems.find(function(x){return x.productoId===p.id;});}catch(e){}if(it)setTimeout(function(){preguntarCosto(it);},50);}
  return r;};}
if(typeof window.cfFilaCosto==='function'){var cfc0=window.cfFilaCosto;
 window.cfFilaCosto=function(i){var r=cfc0.apply(this,arguments);var it=null;try{it=compraItems[i];}catch(e){}if(it)setTimeout(function(){preguntarCosto(it);},50);return r;};}

/* ---------- 3. IVA / Exento visible y aplicado al producto ---------- */
if(typeof window.cfToggleIva==='function'){var ti0=window.cfToggleIva;
 window.cfToggleIva=function(i){var r=ti0.apply(this,arguments);
  try{var it=compraItems[i],p=productos.find(function(x){return x.id===it.productoId;});
   if(p&&!it.ficha){var imp=it.iva?ivaTasa():0;if(!!p.iva!==!!it.iva){var base=(+p.costo||0)/(1+(+p.impuesto||0)/100);p.iva=!!it.iva;p.impuesto=imp;if(base>0)p.costo=+(base*(1+imp/100)).toFixed(4);guardarLS();
    aviso(p.nombre+': '+(it.iva?'con IVA '+imp+'%':'EXENTO')+' (guardado en el producto)');}}}catch(e){}
  return r;};}
function etiquetasIva(){var t=$('cfItems');if(!t)return;t.querySelectorAll('button[onclick^="cfToggleIva"]').forEach(function(b){
 var si=/S[ií]/.test(b.textContent)||/IVA/.test(b.textContent)&&!/Exento/.test(b.textContent);var txt=si?'IVA '+ivaTasa()+'%':'Exento';
 if(b.textContent!==txt){b.textContent=txt;b.title='Toca para cambiar (se guarda también en el producto)';}});
 /* ✏️ junto al nombre */
 t.querySelectorAll('tbody tr').forEach(function(tr,i){var td=tr.querySelector('td.tl');if(!td||td.querySelector('.goa-cf-ed'))return;
  var b=document.createElement('button');b.type='button';b.className='goa-cf-ed';b.textContent='✏️';b.title='Editar este producto (código, IVA, presentaciones y PVP)';
  b.onclick=function(){try{cfFicha(i);}catch(e){}};td.insertBefore(b,td.firstChild);});}

/* ---------- 5. Recordatorio de vencimiento ---------- */
var RK='goa_cf_recordar';
function montarRec(){var vf=$('cfVenceF');if(!vf||$('goaCfRec'))return;var row=vf.closest('.row');if(!row)return;
 var d=document.createElement('label');d.className='goa-rec';var on=false;try{on=localStorage.getItem(RK)==='1';}catch(e){}
 d.innerHTML='<input type="checkbox" id="goaCfRec"'+(on?' checked':'')+'> 🔔 Avisarme 2 días antes de que venza esta factura <small style="color:var(--muted)">(opcional, si es a crédito)</small>';
 row.parentNode.insertBefore(d,row.nextSibling);
 $('goaCfRec').addEventListener('change',function(){try{localStorage.setItem(RK,this.checked?'1':'0');}catch(e){}});}
if(typeof window.cfDarEntrada==='function'){var de0=window.cfDarEntrada;
 window.cfDarEntrada=async function(){var rec=!!($('goaCfRec')&&$('goaCfRec').checked),n0=0;try{n0=cxp.length;}catch(e){}
  var r=await de0.apply(this,arguments);
  try{if(rec&&cxp.length>n0){cxp.slice(n0).forEach(function(c){if(!c.pagado)c.recordar=true;});guardarLS();revisar(true);}}catch(e){}
  return r;};}
function saldo(c){var ab=(c.abonos||[]).reduce(function(a,x){return a+(+x.monto||0);},0);return (+c.monto||0)-ab;}
function porVencer(){var hoy=new Date();hoy.setHours(0,0,0,0);var out=[];
 try{(cxp||[]).forEach(function(c){if(!c.recordar||c.pagado||!(saldo(c)>0.009)||!c.vence)return;var d=new Date(c.vence);d.setHours(0,0,0,0);var dias=Math.round((d-hoy)/864e5);if(dias<=2)out.push({c:c,dias:dias});});}catch(e){}
 return out.sort(function(a,b){return a.dias-b.dias;});}
function revisar(silencio){var l=porVencer(),h=$('panel-home');var b=$('goaRecBanner');
 if(!l.length){if(b)b.remove();return;}
 if(h&&!b){b=document.createElement('div');b.id='goaRecBanner';h.insertBefore(b,h.firstChild);}
 var txt=l.map(function(x){var c=x.c,cuando=x.dias<0?'<b>vencida hace '+(-x.dias)+' día(s)</b>':x.dias===0?'<b>vence HOY</b>':'vence en '+x.dias+' día(s)';
  return (c.proveedorNombre||'Proveedor')+' · '+(c.descripcion||'Factura')+' · '+(c.moneda==='Bs'?'Bs ':'$')+f2(saldo(c))+' · '+cuando;});
 if(b)b.innerHTML='🔔 <b>Facturas de compra por vencer</b><br>'+txt.join('<br>');
 if(!silencio){var k='goa_rec_avisado_'+new Date().toISOString().slice(0,10);try{if(!sessionStorage.getItem(k)){sessionStorage.setItem(k,'1');aviso('🔔 Tienes '+l.length+' factura(s) de compra por vencer. Míralas en Inicio.');}}catch(e){}}}


/* ---------- 6. Ficha rápida: ver montos en $ o en Bs ---------- */
var MK='goa_ap_mon';
function apMon(){try{return localStorage.getItem(MK)==='Bs'?'Bs':'$';}catch(e){return '$';}}
function tasa(){try{return +ajustes.tasa||0;}catch(e){return 0;}}
function nTxt(t){t=String(t||'').replace(/[^0-9.,-]/g,'');if(t.indexOf(',')>=0)t=t.replace(/\./g,'').replace(',','.');return parseFloat(t);}
function bs(x){var t=tasa();if(!t||!(x>0))return '';try{return 'Bs '+fmtBs(x*t);}catch(e){return 'Bs '+Math.round(x*t);}}
function nota(el,txt,grande){if(!el)return;var n=el.nextElementSibling;if(!n||!n.classList||!n.classList.contains('goa-apbs')){n=document.createElement('div');n.className='goa-apbs';el.parentNode.insertBefore(n,el.nextSibling);}
 n.style.cssText='font-weight:800;color:#1d4ed8;font-size:'+(grande?'15px':'12px')+';margin-top:2px';if(n.textContent!==txt)n.textContent=txt;n.style.display=txt?'':'none';}
var pintandoAp=false;
function pintarAp(){var m=$('ajustePvpModal');if(!m||pintandoAp)return;pintandoAp=true;
 try{var sw=$('goaApMon');
  if(!sw){var nom=$('apNombre');if(!nom)return;sw=document.createElement('div');sw.id='goaApMon';sw.className='goa-ppm';sw.style.margin='6px 0';
   sw.innerHTML='<span style="font-size:12px;color:var(--muted);align-self:center">Ver en:</span><button type="button" data-m="$">$ Dólares</button><button type="button" data-m="Bs">Bs Bolívares</button>';
   nom.parentNode.insertBefore(sw,nom.nextSibling);
   sw.addEventListener('click',function(e){var b=e.target.closest('button[data-m]');if(!b)return;try{localStorage.setItem(MK,b.dataset.m);}catch(x){}pintandoAp=false;pintarAp();});}
  var mon=apMon();sw.querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.m===mon);});
  var en=mon==='Bs';
  [['apCostoNue',1],['fcCostoCalc',1],['apPvp',1]].forEach(function(x){var el=$(x[0]);if(!el)return;var raw=el.value,v=nTxt(raw);
   var esBs=/Bs/i.test(raw);nota(el,en&&v>0?(esBs?'':bs(v)):'',true);});
  var g=$('apGan');if(g){var mm=/\$\s*([\d.,]+)/.exec(g.textContent);var gb=g.querySelector('.goa-apgb');
   if(en&&mm){if(!gb){gb=document.createElement('span');gb.className='goa-apgb';g.appendChild(gb);}var t=' · '+bs(nTxt(mm[1]));if(gb.textContent!==t)gb.textContent=t;}else if(gb)gb.remove();}
  var a=$('apCostoAntTxt');if(a){var ma=/\$\s*([\d.,]+)/.exec(a.textContent);var ab=a.querySelector('.goa-apgb');
   if(en&&ma){if(!ab){ab=document.createElement('span');ab.className='goa-apgb';a.appendChild(ab);}var ta=' · '+bs(nTxt(ma[1]));if(ab.textContent!==ta)ab.textContent=ta;}else if(ab)ab.remove();}
  var fp=$('fcPres');if(fp)fp.querySelectorAll('tbody tr').forEach(function(tr){var td=tr.children;if(td.length<5)return;
   var c=td[2],pv=td[4].querySelector('input');
   var cs=c.querySelector('.goa-apbs');var cv=nTxt(c.firstChild&&c.firstChild.nodeType===3?c.firstChild.textContent:c.textContent);
   if(en&&cv>0){if(!cs){cs=document.createElement('div');cs.className='goa-apbs';cs.style.cssText='font-size:11px;font-weight:700;color:#1d4ed8';c.appendChild(cs);}var t1=bs(cv);if(cs.textContent!==t1)cs.textContent=t1;}else if(cs)cs.remove();
   if(pv)nota(pv,en&&nTxt(pv.value)>0?bs(nTxt(pv.value)):'',false);});
  var th=m.querySelectorAll('#fcPres th');
 }catch(e){console.error(e);}finally{pintandoAp=false;}}
document.addEventListener('input',function(e){if(e.target&&e.target.closest&&e.target.closest('#ajustePvpModal'))setTimeout(pintarAp,0);},true);
document.addEventListener('change',function(e){if(e.target&&e.target.closest&&e.target.closest('#ajustePvpModal'))setTimeout(pintarAp,0);},true);
new MutationObserver(function(ms){if(pintandoAp)return;for(var i=0;i<ms.length;i++){var t=ms[i].target;if(t.closest&&(t.closest('.goa-apbs')||t.closest('.goa-apgb')||t.closest('#goaApMon')))continue;
  var m=$('ajustePvpModal');if(m&&m.classList.contains('show')){setTimeout(pintarAp,0);return;}}})
 .observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});

/* ---------- arranque ---------- */
document.addEventListener('keydown',function(e){var t=e.target;if(!t||e.key!=='Enter')return;
 if(t.id==='cfCant'){e.preventDefault();var c=$('cfCosto');if(c){c.focus();try{c.select();}catch(x){}}}
 else if(t.id==='cfCosto'){e.preventDefault();try{cfAdd();}catch(x){}}},true);
document.addEventListener('input',function(e){if(e.target&&e.target.id==='cfBuscar')setTimeout(pintarPres,0);},true);
document.addEventListener('change',function(e){if(e.target&&e.target.id==='cfBuscar')setTimeout(pintarPres,0);},true);
var pend=false;new MutationObserver(function(){if(pend)return;pend=true;Promise.resolve().then(function(){pend=false;try{montarRec();etiquetasIva();}catch(e){}});})
 .observe(document.documentElement,{childList:true,subtree:true});
setTimeout(function(){revisar(false);},4000);setInterval(function(){revisar(false);},30*60*1000);
window.GOACompras={revisar:revisar,porVencer:porVencer,preguntarCosto:preguntarCosto};
})();
