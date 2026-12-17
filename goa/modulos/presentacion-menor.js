/* GOA · Presentaciones: más grande, más pequeña o "trae N de otra" · v2
   En la ficha de la presentación:
     - "Más grande que la base": ¿Cuántas trae? [N] de [PAQUETE ▾ / UNIDAD / …]
         Ej. base PAQUETE (3 chimós), UNIDAD = 1/3 → COMBO trae 4 de UNIDAD → factor 4/3.
         El Sistema hace la cuenta; se recuerda "deNom"/"deN" para mostrarlo igual al reabrir.
     - "Más pequeña (se divide)": la base se divide en N (100 UNIDAD = 1 PAQUETE) → factor 1/N.
   El Sistema ya maneja factores con decimales; esto solo da la forma de escribirlos. */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function pres(){try{return presEdit[presSel]||null;}catch(e){return null;}}
function lista(){try{return presEdit||[];}catch(e){return [];}}
function baseNom(){var u=$('prodUnidad');var t=u&&(u.value||'');return (t||'unidad base').toUpperCase();}
function r4(x){return +(+x).toFixed(4);}
function num(v){return parseFloat(String(v||'').replace(',','.'));}
function fmtN(n){try{return fmtCant(n);}catch(e){return String(n);}}

var css=document.createElement('style');
css.textContent='.goa-ppm{display:flex;gap:6px;margin:4px 0 6px;flex-wrap:wrap}.goa-ppm button{border:1px solid #c7d2fe;background:#fff;color:#1e3a8a;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700;cursor:pointer}.goa-ppm button.on{background:#2563eb;color:#fff;border-color:#2563eb}'+
 '.goa-ppde{display:flex;align-items:center;gap:6px;margin-top:6px;font-size:13px}.goa-ppde select{flex:1;min-width:0;padding:6px 8px;border-radius:8px}';
document.head.appendChild(css);

function modo(inp){return inp.dataset.goaModo||'mayor';}
/* factor de la presentación elegida en "de": base = 1 */
function factorDe(v){if(v==='base'||v==null||v==='')return 1;var q=lista()[+v];return q&&+q.factor>0?+q.factor:1;}
function nomDe(v){if(v==='base'||v==null||v==='')return baseNom();var q=lista()[+v];return q?(q.nombre||'presentación'):baseNom();}

function texto(){var inp=$('ppFactor'),t=$('ppFacTxt'),p=pres();if(!inp||!t||!p)return;
 var f=+p.factor||0;if(!(f>0))return;var nom=p.nombre||'presentación',b=baseNom().toLowerCase(),s;
 if(modo(inp)==='menor'){s=fmtN(r4(1/f))+' '+nom+' = 1 '+b;}
 else{var sel=$('goaPpDe'),v=sel?sel.value:'base';
  s=v!=='base'?'1 '+nom+' = '+fmtN(num(inp.value))+' '+nomDe(v)+' ('+fmtN(r4(f))+' '+b+')':'1 '+nom+' = '+fmtN(r4(f))+' '+b;}
 if(t.textContent!==s)t.textContent=s;}

function pintar(box,inp){var m=modo(inp);box.querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.m===m);});
 var l=document.querySelector('label[for="ppFactor"]');if(l)l.textContent=m==='menor'?'¿En cuántas se divide 1 '+baseNom().toLowerCase()+'?':'¿Cuántas trae?';
 var de=$('goaPpDeBox');if(de)de.style.display=m==='menor'?'none':'';}

function llenarDe(sel,p){var h='<option value="base">'+baseNom()+' (unidad base)</option>';
 lista().forEach(function(q,i){if(q===p||!(+q.factor>0))return;h+='<option value="'+i+'">'+(q.nombre||'presentación')+'</option>';});
 var v=sel.value;sel.innerHTML=h;if(v&&sel.querySelector('option[value="'+v+'"]'))sel.value=v;}

function aplicar(){var inp=$('ppFactor'),p=pres();if(!inp||!p)return;var n=num(inp.value);if(!(n>0))return;
 var m=modo(inp),f,sel=$('goaPpDe');
 if(m==='menor'){f=1/n;delete p.deNom;delete p.deN;}
 else{var v=sel?sel.value:'base';f=n*factorDe(v);if(v!=='base'){p.deNom=nomDe(v);p.deN=n;}else{delete p.deNom;delete p.deN;}}
 try{presPanelCampo('ppFactor',String(f));}catch(e){}
 p=pres();if(p&&m!=='menor'&&sel&&sel.value!=='base'){p.deNom=nomDe(sel.value);p.deN=n;}
 texto();}

function montar(){var inp=$('ppFactor');if(!inp||inp.dataset.goaPpm)return;inp.dataset.goaPpm='1';
 var p=pres(),f=p?+p.factor||0:0;
 /* ¿estaba definida como "N de otra presentación"? */
 var deIdx=-1;if(p&&p.deNom&&p.deN>0)lista().forEach(function(q,i){if(q!==p&&q.nombre===p.deNom&&+q.factor>0&&Math.abs(q.factor*p.deN-f)<0.0005)deIdx=i;});
 var menor=f>0&&f<1&&deIdx<0;
 inp.dataset.goaModo=menor?'menor':'mayor';
 if(menor)inp.value=r4(1/f);else if(deIdx>=0)inp.value=p.deN;
 var box=document.createElement('div');box.className='goa-ppm';
 box.innerHTML='<button type="button" data-m="mayor" title="Ej: Caja que trae 24, o Combo que trae 4 unidades">Más grande / trae varias</button><button type="button" data-m="menor" title="Ej: bolsa suelta de un paquete de 100">Más pequeña (se divide)</button>';
 inp.parentNode.insertBefore(box,inp);
 var de=document.createElement('div');de.className='goa-ppde';de.id='goaPpDeBox';
 de.innerHTML='<span>de</span><select id="goaPpDe" title="¿Trae unidades de cuál? La base u otra presentación"></select>';
 inp.parentNode.insertBefore(de,inp.nextSibling);
 var sel=$('goaPpDe');llenarDe(sel,p);if(deIdx>=0)sel.value=String(deIdx);
 sel.addEventListener('focus',function(){llenarDe(sel,pres());});
 sel.addEventListener('change',aplicar);
 pintar(box,inp);
 box.addEventListener('click',function(e){var b=e.target.closest('button[data-m]');if(!b)return;
  if(b.dataset.m===modo(inp))return;inp.dataset.goaModo=b.dataset.m;pintar(box,inp);aplicar();inp.focus();});
 texto();}

/* el número escrito se convierte según el modo ("se divide" o "de otra presentación") */
window.addEventListener('input',function(e){var t=e.target;if(!t||t.id!=='ppFactor')return;
 var sel=$('goaPpDe');if(modo(t)!=='menor'&&(!sel||sel.value==='base')){var p=pres();if(p){delete p.deNom;delete p.deN;}return;}
 e.stopImmediatePropagation();aplicar();},true);

var pend=false;
new MutationObserver(function(){if(pend)return;pend=true;Promise.resolve().then(function(){pend=false;try{montar();texto();}catch(e){}});})
 .observe(document.documentElement,{childList:true,subtree:true,characterData:true});
window.GOAPres={aplicar:aplicar};
})();
