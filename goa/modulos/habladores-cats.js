/* GOA · Habladores: varias categorías a la vez · v1
   En Habladores → Por categoría, la opción "📚 Varias categorías" muestra todas las categorías
   marcadas; se desmarcan las que se quieren dejar fuera (se recuerda en este equipo).
   Los habladores salen con los productos de las categorías marcadas, ordenados por categoría. */
(function(){
'use strict';
var VAR='__varias__',K='goa_hab_excluir';
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function excl(){try{return JSON.parse(localStorage.getItem(K)||'[]')||[];}catch(e){return [];}}
function guardarExcl(a){try{localStorage.setItem(K,JSON.stringify(a));}catch(e){}}
function cats(){var l=[];try{productos.forEach(function(p){var c=p.categoria||'General';if(l.indexOf(c)<0)l.push(c);});}catch(e){}return l.sort();}
function enVarias(){try{return habMetodo==='categoria'&&habCat===VAR;}catch(e){return false;}}

if(typeof window.habItems==='function'){var hi0=window.habItems;
 window.habItems=function(){if(!enVarias()||String(habBuscar||'').trim())return hi0.apply(this,arguments);
  var fuera=excl(),out=[],vistos={};
  try{cats().forEach(function(c){if(fuera.indexOf(c)>=0)return;habCat=c;hi0.apply(this,[]).forEach(function(it){if(!vistos[it.key]){vistos[it.key]=1;out.push(it);}});});}
  finally{habCat=VAR;}
  return out;};}

function pintar(){if(!document.getElementById('habLista'))return;var s=document.querySelector('select[onchange^="habCat="]');if(!s)return;
 if(!s.querySelector('option[value="'+VAR+'"]')){var o=document.createElement('option');o.value=VAR;o.textContent='📚 Varias categorías (marca o desmarca)';s.insertBefore(o,s.firstChild);}
 if(enVarias())s.value=VAR;
 var box=document.getElementById('goaHabCats');
 if(!enVarias()){if(box)box.remove();return;}
 if(!box){box=document.createElement('div');box.id='goaHabCats';box.style.cssText='margin:8px 0;padding:8px 10px;border:1px solid var(--border,#e2e8f0);border-radius:10px';s.parentNode.insertBefore(box,s.nextSibling);}
 var fuera=excl(),l=cats(),n=l.filter(function(c){return fuera.indexOf(c)<0;}).length;
 box.innerHTML='<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:6px"><b style="font-size:13px">'+n+' de '+l.length+' categorías marcadas</b>'+
  '<button type="button" class="btn-outline btn-sm" data-t="1">Marcar todas</button><button type="button" class="btn-outline btn-sm" data-t="0">Desmarcar todas</button></div>'+
  '<div style="display:flex;flex-wrap:wrap;gap:4px 14px">'+l.map(function(c){return '<label style="display:flex;align-items:center;gap:6px;font-weight:500;margin:0"><input type="checkbox" style="width:auto;min-height:0" data-c="'+esc(c)+'"'+(fuera.indexOf(c)<0?' checked':'')+'> '+esc(c)+'</label>';}).join('')+'</div>';
 box.onchange=function(e){var c=e.target.getAttribute('data-c');if(c==null)return;var f=excl().filter(function(x){return x!==c;});if(!e.target.checked)f.push(c);guardarExcl(f);renderHab();};
 box.onclick=function(e){var b=e.target.closest('button[data-t]');if(!b)return;guardarExcl(b.dataset.t==='1'?[]:cats());renderHab();};}
if(typeof window.renderHab==='function'){var rh0=window.renderHab;window.renderHab=function(){var r=rh0.apply(this,arguments);try{pintar();}catch(e){console.error(e);}return r;};}
window.GOAHabCats={pintar:pintar};
})();
