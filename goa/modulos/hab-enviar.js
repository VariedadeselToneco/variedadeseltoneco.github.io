/* GOA · Habladores: enviar los marcados a la PC · v1 (solo sistema del negocio)
   En Habladores, el botón "📤 Enviar a la PC (N)" manda los habladores marcados (con sus
   presentaciones) a la cola "Habladores pedidos", que se comparte por la nube del negocio.
   En la computadora aparecen en el recuadro de pedidos y se imprimen con su botón de siempre.
   v2: lo marcado no se pierde si se cierra la app; el buscador no pierde la casilla al quedar vacío;
   en el teléfono "Imprimir" manda a la PC; la PC puede imprimir sola lo que llega del teléfono.
   v3: cada envío lleva el tamaño y la moneda elegidos en el teléfono; la PC imprime así (por tandas). */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function aviso(t){try{toast(t);}catch(e){}}
function sel(){try{return Object.keys(habSel||{}).filter(function(k){return habSel[k];});}catch(e){return [];}}
function prod(id){try{return productos.find(function(p){return p.id===id;})||null;}catch(e){return null;}}
function quien(){try{return esperaQuien();}catch(e){var u=window.usuarioActual;return u&&u.nombre||'';}}
function dev(){try{return nbDev();}catch(e){return '';}}
function nuevoId(){try{return nbId('h');}catch(e){return 'h'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);}}
function nomV(p,v){try{return habPendNombreV(p,v);}catch(e){return v==='base'?'Precio normal':v;}}

function pedidos(){var out=[];sel().forEach(function(k){var m;
 if((m=/^p:(.+)$/.exec(k))){var p=prod(m[1]);if(!p)return;var vs=[];try{vs=(habPresSel&&habPresSel[k])||[];}catch(e){}if(!vs.length)vs=['base'];vs.forEach(function(v){out.push({p:p,v:v});});}
 else if((m=/^u:([^:]+):(.+)$/.exec(k))){var q=prod(m[1]);if(!q)return;var i=(q.presentaciones||[]).findIndex(function(x){return x.nombre===m[2];});out.push({p:q,v:i>=0?'p'+i:'base'});}});
 return out;}
function modalidad(){var t=$('habTam'),m=$('habMoneda');return {tam:t?t.value:'',moneda:m?m.value:'',tamNombre:t&&t.selectedOptions[0]?t.selectedOptions[0].textContent.replace(/\s*\(.*\)\s*$/,''):''};}
function enviar(){var l=pedidos();if(!l.length){aviso('Marca primero los habladores que quieres enviar.');return;}
 var n=0,rep=0,yo=quien(),eq=dev(),ahora=new Date().toISOString(),md=modalidad();
 l.forEach(function(x){if(habPend.some(function(h){return h.productoId===x.p.id&&(h.v===x.v||h.v==='all')&&(h.tam||'')===md.tam;})){rep++;return;}
  habPend.push({id:nuevoId(),productoId:x.p.id,nombre:x.p.nombre,v:x.v,vNombre:nomV(x.p,x.v)+(md.tamNombre?' · '+md.tamNombre:''),tam:md.tam,moneda:md.moneda,tamNombre:md.tamNombre,pedidoPor:yo,equipo:eq,fecha:ahora});n++;});
 try{habPendGuardar();}catch(e){}
 var nube=false;try{nube=enNegocio();}catch(e){}
 aviso(n?'📤 '+n+' hablador(es) enviados a la PC'+(rep?' ('+rep+' ya estaban pedidos)':'')+(nube?'':' · ⚠️ este equipo no está conectado a la nube del negocio: solo quedaron aquí'):'Esos habladores ya estaban pedidos: la PC los tiene en la cola.');
 if(n){try{habSel={};habPresSel={};renderHab();}catch(e){}}}

function pintar(){var lista=$('habLista');if(!lista)return;var b=$('goaHabEnv');
 if(!b){b=document.createElement('div');b.id='goaHabEnv';b.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0';
  b.innerHTML='<button type="button" class="btn-primary btn-sm" id="goaHabEnvBtn">📤 Enviar a la PC</button><small style="color:var(--muted)">Marca los habladores aquí (también desde el teléfono) y se imprimen en la computadora.</small>';
  lista.parentNode.insertBefore(b,lista);$('goaHabEnvBtn').addEventListener('click',enviar);}
 var n=pedidos().length,t='📤 Enviar a la PC'+(n?' ('+n+')':'');var bt=$('goaHabEnvBtn');if(bt&&bt.textContent!==t)bt.textContent=t;}

/* ---------- 2. No perder lo marcado si se cierra la app ---------- */
var EK='goa_hab_estado',restaurado=false,tg=null;
function guardarEstado(){clearTimeout(tg);tg=setTimeout(function(){try{localStorage.setItem(EK,JSON.stringify({sel:habSel,pres:habPresSel,metodo:habMetodo,cat:habCat,buscar:habBuscar,fecha:Date.now()}));}catch(e){}},200);}
function restaurarEstado(){if(restaurado)return;restaurado=true;try{var e=JSON.parse(localStorage.getItem(EK)||'null');if(!e)return;
 if(e.sel&&typeof e.sel==='object')habSel=e.sel;if(e.pres&&typeof e.pres==='object')habPresSel=e.pres;if(e.metodo)habMetodo=e.metodo;if(e.cat!=null)habCat=e.cat;if(e.buscar!=null)habBuscar=e.buscar;}catch(x){}}
restaurarEstado();

/* ---------- 3. Buscador: al borrar la última letra no se pierde la casilla ---------- */
if(typeof window.habBuscarCambio==='function'){var hb0=window.habBuscarCambio;
 window.habBuscarCambio=function(v){var r=hb0.apply(this,arguments);
  if(!String(v||'')){var i=document.querySelector('#habLista input[oninput^="habBuscarCambio"]');if(i&&document.activeElement!==i){try{i.focus({preventScroll:true});}catch(e){i.focus();}}}
  return r;};}

/* ---------- 4. Teléfono: "Imprimir" manda a la PC ---------- */
function esTelefono(){try{return matchMedia('(pointer:coarse)').matches&&innerWidth<900;}catch(e){return false;}}
function esBotonImprimir(b){return b&&b.tagName==='BUTTON'&&/Imprimir seleccionados/i.test(b.textContent||'')&&!!b.closest('#panel-reportes,#habLista,.panel');}
document.addEventListener('click',function(e){if(!esTelefono())return;var b=e.target.closest&&e.target.closest('button');if(!esBotonImprimir(b)&&!(b&&b.dataset.goaImpPc))return;
 if(!document.getElementById('habLista'))return;e.preventDefault();e.stopImmediatePropagation();enviar();},true);
function notaModalidad(){var b=$('goaHabEnv');if(!b)return;var n=$('goaHabMd');if(!n){n=document.createElement('small');n.id='goaHabMd';n.style.cssText='width:100%;color:#1d4ed8;font-weight:700';b.appendChild(n);}var md=modalidad(),m=$('habMoneda'),t='Se imprimirán en: '+(md.tamNombre||'—')+' · '+(m&&m.selectedOptions[0]?m.selectedOptions[0].textContent:'');if(n.textContent!==t)n.textContent=t;}
function etiquetarTelefono(){notaModalidad();if(!esTelefono())return;document.querySelectorAll('button').forEach(function(b){if(!esBotonImprimir(b)&&!b.dataset.goaImpPc)return;if(!document.getElementById('habLista'))return;
 b.dataset.goaImpPc='1';var n=pedidos().length,t='🖨️ Imprimir en la PC'+(n?' ('+n+')':'');if(b.textContent!==t)b.textContent=t;});}

/* ---------- 5. PC: imprimir solo lo que llega del teléfono ---------- */
var AK='goa_hab_autoprint',IK='goa_hab_impresos';
function auto(){try{return localStorage.getItem(AK)==='1';}catch(e){return false;}}
function impresos(){try{return JSON.parse(localStorage.getItem(IK)||'{}')||{};}catch(e){return {};}}
function marcarImpresos(ids){var m=impresos(),lim=Date.now()-7*864e5;Object.keys(m).forEach(function(k){if(m[k]<lim)delete m[k];});ids.forEach(function(id){m[id]=Date.now();});try{localStorage.setItem(IK,JSON.stringify(m));}catch(e){}}
var imprimiendo=false,ta=null;
function nuevosRemotos(){var yo=dev(),m=impresos();try{return habPend.filter(function(h){return h.equipo&&h.equipo!==yo&&!m[h.id]&&prod(h.productoId);});}catch(e){return [];}}
function revisarAuto(){if(!auto()||imprimiendo||esTelefono())return;var l=nuevosRemotos();if(!l.length)return;clearTimeout(ta);ta=setTimeout(imprimirAuto,1500);}
function esperarImpresion(ms){return new Promise(function(ok){var hecho=false;function fin(){if(hecho)return;hecho=true;window.removeEventListener('afterprint',fin);ok();}window.addEventListener('afterprint',fin);setTimeout(fin,ms);});}
function ponerSelect(id,v){var e=$(id);if(e&&v&&[].some.call(e.options,function(o){return o.value===v;}))e.value=v;}
async function imprimirAuto(){if(imprimiendo)return;var l=nuevosRemotos();if(!l.length)return;
 var t=0;try{t=+ajustes.tasa||0;}catch(e){}if(!(t>0)){aviso('⚠️ Llegaron '+l.length+' hablador(es) del teléfono pero falta la tasa del día: escríbela y se imprimen.');return;}
 imprimiendo=true;var s0=habSel,p0=habPresSel,tam0=($('habTam')||{}).value,mon0=($('habMoneda')||{}).value,ids=l.map(function(h){return h.id;});
 marcarImpresos(ids);
 var grupos={},orden=[];l.forEach(function(h){var k=(h.tam||tam0||'')+'|'+(h.moneda||mon0||'');if(!grupos[k]){grupos[k]=[];orden.push(k);}grupos[k].push(h);});
 try{for(var g=0;g<orden.length;g++){var lote=grupos[orden[g]],S={},P={},par=orden[g].split('|');
   lote.forEach(function(h){var k='p:'+h.productoId,arr=P[k]=P[k]||[];S[k]=true;
    if(h.v==='all'){var p=prod(h.productoId);try{habOpciones({key:k,nombre:p.nombre,precio:+p.precio||0,cat:p.categoria||''}).forEach(function(o){if(o.v!=='all'&&arr.indexOf(o.v)<0)arr.push(o.v);});}catch(e){arr.push('base');}}
    else if(arr.indexOf(h.v||'base')<0)arr.push(h.v||'base');});
   ponerSelect('habTam',par[0]);ponerSelect('habMoneda',par[1]);habSel=S;habPresSel=P;
   var espera=esperarImpresion(par[0]==='grande'?15000:8000);
   try{habImprimir();}catch(e){console.error(e);}
   await espera;}
  habPend=habPend.filter(function(h){return ids.indexOf(h.id)<0;});try{habPendGuardar();}catch(e){}
  aviso('🖨️ Impresos '+l.length+' hablador(es) enviados por '+(l[0].pedidoPor||'el teléfono')+(orden.length>1?' ('+orden.length+' tandas)':''));}
 finally{habSel=s0;habPresSel=p0;ponerSelect('habTam',tam0);ponerSelect('habMoneda',mon0);imprimiendo=false;try{renderHab();}catch(e){}}}
/* "Imprimir pendientes" a mano en la PC: si todos traen el mismo tamaño y moneda, se usan */
if(typeof window.habPendImprimir==='function'){var hpi0=window.habPendImprimir;
 window.habPendImprimir=async function(){var tam0=($('habTam')||{}).value,mon0=($('habMoneda')||{}).value,ts={},ms={};
  try{habPend.forEach(function(h){if(h.tam)ts[h.tam]=1;if(h.moneda)ms[h.moneda]=1;});}catch(e){}
  var kt=Object.keys(ts),km=Object.keys(ms);if(kt.length===1)ponerSelect('habTam',kt[0]);if(km.length===1)ponerSelect('habMoneda',km[0]);
  if(kt.length>1)aviso('Hay habladores pedidos en tamaños distintos: se imprimen todos en '+(($('habTam')||{}).selectedOptions||[{}])[0].textContent+'. Para respetar cada tamaño usa la impresión automática.');
  try{return await hpi0.apply(this,arguments);}finally{ponerSelect('habTam',tam0);ponerSelect('habMoneda',mon0);}};}
function casillaAuto(){var b=document.getElementById('goaHabEnv');if(!b||esTelefono()||document.getElementById('goaHabAuto'))return;
 var l=document.createElement('label');l.id='goaHabAuto';l.style.cssText='display:flex;align-items:center;gap:6px;font-weight:600;font-size:13px;margin:0;width:100%';
 l.innerHTML='<input type="checkbox" style="width:auto;min-height:0"'+(auto()?' checked':'')+'> 🖨️ En esta computadora, imprimir solo los habladores que lleguen del teléfono';
 b.appendChild(l);l.querySelector('input').addEventListener('change',function(){try{localStorage.setItem(AK,this.checked?'1':'0');}catch(e){}aviso(this.checked?'Impresión automática activada en esta computadora':'Impresión automática apagada');if(this.checked){marcarImpresos([]);revisarAuto();}});}
if(typeof window.habPendPintar==='function'){var hp0=window.habPendPintar;window.habPendPintar=function(){var r=hp0.apply(this,arguments);try{revisarAuto();}catch(e){}return r;};}
setInterval(revisarAuto,4000);

if(typeof window.renderHab==='function'){var rh0=window.renderHab;window.renderHab=function(){var r=rh0.apply(this,arguments);try{pintar();casillaAuto();etiquetarTelefono();guardarEstado();}catch(e){}return r;};}
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#habLista'))setTimeout(function(){pintar();etiquetarTelefono();guardarEstado();},30);},true);
document.addEventListener('change',function(e){if(e.target&&(e.target.id==='habTam'||e.target.id==='habMoneda'))setTimeout(notaModalidad,0);if(e.target.closest&&e.target.closest('#habLista'))setTimeout(function(){pintar();etiquetarTelefono();guardarEstado();},30);},true);
setTimeout(function(){pintar();casillaAuto();etiquetarTelefono();},1500);
window.GOAHabEnviar={enviar:enviar,pedidos:pedidos,imprimirAuto:imprimirAuto,revisarAuto:revisarAuto};
})();
