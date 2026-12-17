/* GOA · Lista de sugerencias propia · v1
   Los campos con lista de sugerencias (nombre del producto, clientes, categorías, proveedores…)
   usaban la lista del navegador (datalist), donde las flechas a veces no funcionan porque el
   Sistema las usa para saltar de campo. Aquí se muestra una lista propia:
   ↑ ↓ recorren, Enter (o clic) elige, Esc cierra. Si no tocas las flechas, Enter hace lo de siempre. */
(function(){
'use strict';
var MAX=12,box=null,inp=null,items=[],hl=-1;
function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var css=document.createElement('style');
css.textContent='#goaSug{position:fixed;z-index:3500;background:var(--card,#fff);color:var(--text,#111);border:1px solid #c7d2fe;border-radius:10px;box-shadow:0 10px 26px rgba(0,0,0,.22);padding:4px;max-height:50vh;overflow:auto}'+
 '#goaSug div{padding:7px 10px;border-radius:7px;cursor:pointer;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#goaSug div small{opacity:.65;margin-left:6px}'+
 '#goaSug div.hl,#goaSug div:hover{background:#2563eb;color:#fff}';
document.head.appendChild(css);

function adoptar(i){if(i&&i.tagName==='INPUT'&&i.getAttribute('list')){i.dataset.goaList=i.getAttribute('list');i.removeAttribute('list');}}
function opciones(i){var dl=document.getElementById(i.dataset.goaList);if(!dl)return[];
 return [].map.call(dl.querySelectorAll('option'),function(o){return{v:o.value,l:(o.label&&o.label!==o.value)?o.label:(o.textContent!==o.value?o.textContent:'')};});}
function cerrar(){if(box)box.remove();box=null;items=[];hl=-1;}
function pintarHL(){if(!box)return;[].forEach.call(box.children,function(d,k){d.classList.toggle('hl',k===hl);});var e=box.children[hl];if(e)try{e.scrollIntoView({block:'nearest'});}catch(x){}}
function abrir(i){var q=norm(i.value.trim());if(!q){cerrar();return;}
 var ops=opciones(i),a=[],b=[];ops.forEach(function(o){var n=norm(o.v+' '+o.l);if(n.indexOf(q)<0||norm(o.v)===q)return;(norm(o.v).indexOf(q)===0?a:b).push(o);});
 items=a.concat(b).slice(0,MAX);if(!items.length){cerrar();return;}
 inp=i;if(!box){box=document.createElement('div');box.id='goaSug';document.body.appendChild(box);
  box.addEventListener('mousedown',function(e){e.preventDefault();var d=e.target.closest('div[data-k]');if(d)elegir(+d.dataset.k);});}
 box.innerHTML=items.map(function(o,k){return '<div data-k="'+k+'">'+esc(o.v)+(o.l?'<small>'+esc(o.l)+'</small>':'')+'</div>';}).join('');
 hl=-1;var r=i.getBoundingClientRect();box.style.left=r.left+'px';box.style.minWidth=r.width+'px';box.style.maxWidth=Math.max(r.width,320)+'px';
 var top=r.bottom+3;box.style.top=top+'px';if(top+box.offsetHeight>innerHeight-6)box.style.top=Math.max(6,r.top-box.offsetHeight-3)+'px';}
function elegir(k){var o=items[k],i=inp;if(!o||!i)return;cerrar();i.value=o.v;
 try{i.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertReplacementText'}));}catch(e){i.dispatchEvent(new Event('input',{bubbles:true}));}
 i.dispatchEvent(new Event('change',{bubbles:true}));cerrar();i.focus();}

document.addEventListener('focusin',function(e){adoptar(e.target);},true);
document.addEventListener('input',function(e){var t=e.target;if(!t||t.tagName!=='INPUT')return;adoptar(t);if(!t.dataset.goaList)return;
 if(e.inputType==='insertReplacementText')return;abrir(t);},true);
document.addEventListener('focusout',function(e){if(e.target===inp)setTimeout(function(){if(document.activeElement!==inp)cerrar();},120);},true);
window.addEventListener('keydown',function(e){if(!box||e.target!==inp)return;var k=e.key;
 if(k==='ArrowDown'||k==='ArrowUp'){e.preventDefault();e.stopImmediatePropagation();hl=k==='ArrowDown'?Math.min(items.length-1,hl+1):Math.max(0,hl-1);pintarHL();return;}
 if(k==='Enter'&&hl>=0){e.preventDefault();e.stopImmediatePropagation();elegir(hl);return;}
 if(k==='Escape'){e.stopImmediatePropagation();cerrar();return;}
 if(k==='Tab')cerrar();},true);
window.addEventListener('resize',cerrar);
document.addEventListener('scroll',function(e){if(box&&!box.contains(e.target))cerrar();},true);
})();
