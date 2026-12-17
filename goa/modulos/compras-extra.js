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
css.textContent='#goaIngModal input,#goaIngModal select,#goaPrModal input{font-size:17px}.goa-cf-ed{border:none;background:none;cursor:pointer;font-size:15px;padding:0 4px;vertical-align:middle}'+
 '.goa-rec{display:flex;align-items:center;gap:8px;margin:2px 0 10px;font-size:14px}.goa-rec input{width:auto;min-height:0}'+
 '#goaRecBanner{background:#fff7ed;border:1px solid #fdba74;color:#9a3412;border-radius:12px;padding:10px 12px;margin:0 0 12px;font-size:14px}#goaRecBanner b{color:#7c2d12}';
document.head.appendChild(css);

/* ---------- 1. Ventana "Ingresar a la compra" ----------
   Escanear o buscar + Enter (o Añadir) abre la misma ventana siempre:
   Entra como (presentación) · Cantidad · Costo de esa presentación (automático) · Total.
   Cambiar cualquiera recalcula los otros. Enter agrega. */
function opsDe(p){try{return presCompraOps(p)||[];}catch(e){return [];}}
function fCant(x){try{return fmtCant(x);}catch(e){return String(x);}}
function etq(o,p){var u=p.unidad||'und';return o.factor===1&&!o.nombre?'Unidad ('+u+')':o.nombre+' — trae '+fCant(o.factor)+' '+u;}
function monC(){return v('cfMoneda')==='Bs'?'Bs':'$';}
function aMon(usd){var t=+ajustes.tasa||0;return monC()==='Bs'?usd*t:usd;}
function r(x,d){return +(+x).toFixed(d==null?2:d);}
var ing=null;
function modalIng(){var m=$('goaIngModal');if(m)return m;m=document.createElement('div');m.id='goaIngModal';m.className='pm-ov';
 m.innerHTML='<div class="pm-box" style="width:520px;max-width:96vw"><div class="pm-head"><span>📥 Ingresar a la compra</span><button class="pm-x" type="button" data-x>✕</button></div>'+
 '<div style="padding:12px 14px"><div id="giNom" style="font-weight:800;font-size:16px"></div><div id="giIva" style="margin:4px 0 8px"></div>'+
 '<label>Entra como</label><select id="giPres"></select>'+
 '<div class="row" style="margin-top:6px"><div><label>Cantidad</label><input id="giCant" type="number" step="any" min="0" inputmode="decimal"></div>'+
 '<div><label id="giCostoLbl">Costo</label><input id="giCosto" type="number" step="any" min="0" inputmode="decimal"></div>'+
 '<div><label>Total</label><input id="giTotal" type="number" step="any" min="0" inputmode="decimal"></div></div>'+
 '<div id="giInfo" class="hint" style="margin:6px 0 10px"></div>'+
 '<div style="display:flex;gap:8px"><button type="button" class="btn-primary" style="flex:1" data-ok>✅ Agregar (Enter)</button><button type="button" class="btn-outline" data-x>Esc</button></div></div></div>';
 document.body.appendChild(m);
 m.addEventListener('click',function(e){if(e.target.closest('[data-x]'))cerrarIng();else if(e.target.closest('[data-ok]'))okIng();else if(e.target.closest('#giIvaBtn'))ivaIng();});
 $('giPres').addEventListener('change',function(){presIng(true);});
 $('giCant').addEventListener('input',function(){calcIng('cant');});
 $('giCosto').addEventListener('input',function(){calcIng('costo');});
 $('giTotal').addEventListener('input',function(){calcIng('total');});
 m.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cerrarIng();return;}
  if(e.key!=='Enter')return;e.preventDefault();e.stopPropagation();var id=e.target.id;
  if(id==='giPres'){$('giCant').focus();$('giCant').select();}else if(id==='giCant'){$('giCosto').focus();$('giCosto').select();}else okIng();});
 return m;}
function pintarIva(){var p=ing&&ing.p;if(!p)return;$('giIva').innerHTML='<button type="button" id="giIvaBtn" class="btn-sm '+(p.iva?'':'btn-outline')+'" style="'+(p.iva?'background:var(--success);color:#fff':'')+'" title="Toca para cambiar">'+(p.iva?'IVA '+ivaTasa()+'%':'Exento')+'</button> <small style="color:var(--muted)">toca para cambiar</small>';}
function ivaIng(){var p=ing.p,imp=p.iva?0:ivaTasa(),base=(+p.costo||0)/(1+(+p.impuesto||0)/100);p.iva=!p.iva;p.impuesto=imp;if(base>0)p.costo=r(base*(1+imp/100),4);try{guardarLS();}catch(e){}pintarIva();aviso(p.nombre+': '+(p.iva?'con IVA '+imp+'%':'EXENTO'));}
function presIng(recalcCosto){var o=ing.ops[+$('giPres').value]||ing.ops[0];ing.f=o.factor||1;
 $('giCostoLbl').textContent='Costo por '+(o.nombre||'unidad')+' ('+monC()+')';
 if(recalcCosto||!ing.costoDado){var c=0;try{c=cfCostoBaseUSD(ing.p)*ing.f;}catch(e){}$('giCosto').value=c>0?r(aMon(c),monC()==='Bs'?2:4):'';}
 calcIng('costo');}
function calcIng(de){var c=num($('giCant').value),k=num($('giCosto').value),t=num($('giTotal').value);
 if(de==='total'){if(c>0&&t>=0)$('giCosto').value=r(t/c,4);}else{if(c>0&&k>=0)$('giTotal').value=r(c*k,2);}
 c=num($('giCant').value);k=num($('giCosto').value);var u=ing.p.unidad||'und',m=monC();
 $('giInfo').textContent=c>0?'= '+fCant(r(c*ing.f,4))+' '+u+(k>0?' a '+m+' '+f2(k/ing.f)+' c/u':'')+(ing.antesUSD>0?' · antes '+m+' '+f2(aMon(ing.antesUSD))+' c/u':''):'';}
function abrirIng(p,cant,costo){var m=modalIng(),ops=opsDe(p);if(!ops.length)ops=[{nombre:'',factor:1}];
 ing={p:p,ops:ops,f:1,costoDado:costo!=null&&!isNaN(costo),antesUSD:0};try{ing.antesUSD=cfCostoBaseUSD(p);}catch(e){}
 $('giNom').textContent=p.nombre;pintarIva();
 $('giPres').innerHTML=ops.map(function(o,i){return '<option value="'+i+'">'+etq(o,p).replace(/</g,'&lt;')+'</option>';}).join('');
 $('giPres').closest('div').style.display='';$('giPres').style.display=ops.length>1?'':'none';$('giPres').previousElementSibling.style.display=ops.length>1?'':'none';
 $('giCant').value=cant>0?cant:1;$('giTotal').value='';if(ing.costoDado)$('giCosto').value=costo;
 presIng(!ing.costoDado);m.classList.add('show');
 setTimeout(function(){var f=ops.length>1?$('giPres'):$('giCant');f.focus();try{f.select();}catch(e){}},60);}
function cerrarIng(){var m=$('goaIngModal');if(m)m.classList.remove('show');ing=null;var b=$('cfBuscar');if(b)b.focus();}
function okIng(){if(!ing)return;var c=num($('giCant').value),k=num($('giCosto').value);
 if(!(c>0)){aviso('Escribe la cantidad.');$('giCant').focus();return;}
 if(!(k>=0)){aviso('Escribe el costo.');$('giCosto').focus();return;}
 var p=ing.p,f=ing.f,o=ing.ops[+$('giPres').value]||ing.ops[0];cerrarIng();
 cp0(p,r(c*f,4),r(k/f,6),0);
 if(f!==1)aviso('Agregado: '+fCant(c)+' '+(o.nombre||'unidad')+' = '+fCant(r(c*f,4))+' '+(p.unidad||'und'));
 var it=null;try{it=compraItems.find(function(x){return x.productoId===p.id;});}catch(e){}if(it)setTimeout(function(){preguntarCosto(it);},80);}
var cp0=window.cfPush;
if(typeof window.cfAdd==='function'){var ca0=window.cfAdd;
 window.cfAdd=function(){var t=v('cfBuscar').trim();if(!t)return ca0.apply(this,arguments);var p=prodPorTexto(t);if(!p)return ca0.apply(this,arguments);
  var cant=num(v('cfCant'))||1,co=v('cfCosto').trim()!==''?num(v('cfCosto')):null;
  try{$('cfBuscar').value='';$('cfCant').value='1';$('cfCosto').value='';}catch(e){}
  abrirIng(p,cant,co);};}

/* ---------- 2. Precio de venta: % utilidad y PVP a la vez ---------- */
var pr=null,preguntando=false;
function modalPr(){var m=$('goaPrModal');if(m)return m;m=document.createElement('div');m.id='goaPrModal';m.className='pm-ov';
 m.innerHTML='<div class="pm-box" style="width:520px;max-width:96vw"><div class="pm-head"><span>🏷️ Precio de venta</span><button class="pm-x" type="button" data-x>✕</button></div>'+
 '<div style="padding:12px 14px"><div id="gpNom" style="font-weight:800;font-size:16px"></div><div id="gpTxt" class="hint" style="margin:4px 0 8px"></div>'+
 '<div class="row"><div><label>📈 % Utilidad</label><input id="gpUtil" type="number" step="0.1" inputmode="decimal"></div><div><label>🏷️ PVP $</label><input id="gpPvp" type="number" step="0.01" inputmode="decimal" style="font-weight:800"><div id="gpBs" style="font-weight:800;color:#1d4ed8;font-size:13px;margin-top:2px"></div></div></div>'+
 '<div id="gpGan" style="font-size:12px;color:var(--success);font-weight:700;min-height:16px;margin:4px 0 10px"></div>'+
 '<div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn-primary" style="flex:1;min-width:160px" data-ok>✅ Usar este precio (Enter)</button><button type="button" class="btn-outline" style="flex:1;min-width:160px" data-misma>Dejar la misma utilidad</button><button type="button" class="btn-outline" data-x>Esc: no cambiar</button></div></div></div>';
 document.body.appendChild(m);
 m.addEventListener('click',function(e){if(e.target.closest('[data-x]'))cerrarPr(false);else if(e.target.closest('[data-ok]'))okPr();else if(e.target.closest('[data-misma]'))mismaPr();});
 $('gpUtil').addEventListener('input',function(){var u=num(this.value);if(u>=0&&(goaModo()||u<100))$('gpPvp').value=r(PU(pr.c,u),2);pintarPr();});
 $('gpPvp').addEventListener('input',function(){var p=num(this.value);if(p>0)$('gpUtil').value=r(U(null,p,pr.c),1);pintarPr();});
 m.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cerrarPr(false);}else if(e.key==='Enter'){e.preventDefault();e.stopPropagation();okPr();}});
 return m;}
function goaModo(){try{return goaModoCosto();}catch(e){return false;}}
function pintarPr(){var p=num($('gpPvp').value),t=+ajustes.tasa||0;$('gpBs').textContent=p>0&&t?'Bs '+(function(){try{return fmtBs(p*t);}catch(e){return Math.round(p*t);}})():'';
 $('gpGan').textContent=p>0?'Ganas $'+f2(p-pr.c)+' por '+(pr.p.unidad||'unidad').toLowerCase():'';}
async function preguntarCosto(it){if(!it||preguntando)return;var p=null;try{p=productos.find(function(x){return x.id===it.productoId;});}catch(e){}
 if(!p||!(+p.precio>0))return;var imp=+p.impuesto||0,c=cfCostoUSD(it)*(1+imp/100),cAnt=+p.costo||0;if(!(c>0))return;
 preguntando=true;it.pvpManual=false;cfSugerir(it);
 var mismo=it.nuevoPvp>0?it.nuevoPvp:+p.precio;
 pr={it:it,p:p,c:c,mismo:mismo};var m=modalPr();
 $('gpNom').textContent=p.nombre;
 $('gpTxt').textContent='Costo '+(cAnt>0&&Math.abs(c-cAnt)>=0.0005?(c>cAnt?'subió':'bajó')+' de $'+f2(cAnt)+' a $'+f2(c):'$'+f2(c)+' (igual)')+' · PVP actual $'+f2(p.precio)+(cAnt>0?' ('+r(U(null,+p.precio,cAnt),1)+'%)':'');
 $('gpPvp').value=r(mismo,2);$('gpUtil').value=r(U(null,mismo,c),1);pintarPr();
 m.classList.add('show');setTimeout(function(){$('gpUtil').focus();$('gpUtil').select();},60);}
function cerrarPr(){var m=$('goaPrModal');if(m)m.classList.remove('show');preguntando=false;pr=null;try{cfRenderItems();}catch(e){}var b=$('cfBuscar');if(b)b.focus();}
function mismaPr(){if(!pr)return;pr.it.pvpManual=false;pr.it.actualizar=true;aviso('Misma utilidad: PVP $'+f2(pr.mismo));cerrarPr();}
function okPr(){if(!pr)return;var p=r(num($('gpPvp').value),2);if(!(p>0)){aviso('PVP no válido.');return;}
 if(Math.abs(p-pr.mismo)<0.005)return mismaPr();
 pr.it.nuevoPvp=p;pr.it.pvpManual=true;pr.it.actualizar=true;aviso('PVP $'+f2(p)+' · utilidad '+r(U(null,p,pr.c),1)+'%');cerrarPr();}
if(typeof window.cfFilaCosto==='function'){var cfc0=window.cfFilaCosto;
 window.cfFilaCosto=function(i){var res=cfc0.apply(this,arguments);var it=null;try{it=compraItems[i];}catch(e){}if(it)setTimeout(function(){preguntarCosto(it);},50);return res;};}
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
var pend=false;new MutationObserver(function(){if(pend)return;pend=true;Promise.resolve().then(function(){pend=false;try{montarRec();etiquetasIva();}catch(e){}});})
 .observe(document.documentElement,{childList:true,subtree:true});
setTimeout(function(){revisar(false);},4000);setInterval(function(){revisar(false);},30*60*1000);
window.GOACompras={revisar:revisar,porVencer:porVencer,preguntarCosto:preguntarCosto};
})();
