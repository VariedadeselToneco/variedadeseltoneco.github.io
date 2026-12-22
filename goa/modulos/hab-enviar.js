/* GOA · Habladores: enviar los marcados a la PC · v1 (solo sistema del negocio)
   En Habladores, el botón "📤 Enviar a la PC (N)" manda los habladores marcados (con sus
   presentaciones) a la cola "Habladores pedidos", que se comparte por la nube del negocio.
   En la computadora aparecen en el recuadro de pedidos y se imprimen con su botón de siempre. */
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
function enviar(){var l=pedidos();if(!l.length){aviso('Marca primero los habladores que quieres enviar.');return;}
 var n=0,rep=0,yo=quien(),eq=dev(),ahora=new Date().toISOString();
 l.forEach(function(x){if(habPend.some(function(h){return h.productoId===x.p.id&&(h.v===x.v||h.v==='all');})){rep++;return;}
  habPend.push({id:nuevoId(),productoId:x.p.id,nombre:x.p.nombre,v:x.v,vNombre:nomV(x.p,x.v),pedidoPor:yo,equipo:eq,fecha:ahora});n++;});
 try{habPendGuardar();}catch(e){}
 var nube=false;try{nube=enNegocio();}catch(e){}
 aviso(n?'📤 '+n+' hablador(es) enviados a la PC'+(rep?' ('+rep+' ya estaban pedidos)':'')+(nube?'':' · ⚠️ este equipo no está conectado a la nube del negocio: solo quedaron aquí'):'Esos habladores ya estaban pedidos: la PC los tiene en la cola.');
 if(n){try{habSel={};habPresSel={};renderHab();}catch(e){}}}

function pintar(){var lista=$('habLista');if(!lista)return;var b=$('goaHabEnv');
 if(!b){b=document.createElement('div');b.id='goaHabEnv';b.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0';
  b.innerHTML='<button type="button" class="btn-primary btn-sm" id="goaHabEnvBtn">📤 Enviar a la PC</button><small style="color:var(--muted)">Marca los habladores aquí (también desde el teléfono) y se imprimen en la computadora.</small>';
  lista.parentNode.insertBefore(b,lista);$('goaHabEnvBtn').addEventListener('click',enviar);}
 var n=pedidos().length,t='📤 Enviar a la PC'+(n?' ('+n+')':'');var bt=$('goaHabEnvBtn');if(bt&&bt.textContent!==t)bt.textContent=t;}
if(typeof window.renderHab==='function'){var rh0=window.renderHab;window.renderHab=function(){var r=rh0.apply(this,arguments);try{pintar();}catch(e){}return r;};}
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#habLista'))setTimeout(pintar,30);},true);
document.addEventListener('change',function(e){if(e.target.closest&&e.target.closest('#habLista'))setTimeout(pintar,30);},true);
setTimeout(pintar,1500);
window.GOAHabEnviar={enviar:enviar,pedidos:pedidos};
})();
