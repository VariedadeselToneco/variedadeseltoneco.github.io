/* GOA · Unir categorías repetidas · v1
   Detecta categorías que son la misma escrita distinto (mayúsculas, acentos, espacios:
   "Confiteria" / "CONFITERÍA" / "confitería "). Con un botón en Categorías las une:
   deja una sola, pasa los productos a esa y borra las demás. Antes guarda un respaldo. */
(function(){
'use strict';
function $(id){return document.getElementById(id);}
function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();}
function esc(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

function grupos(){var g={},cats=[],prods=[];try{cats=ajustes.categorias||[];prods=productos||[];}catch(e){}
 function add(nom,deLista,cat){if(!nom||!String(nom).trim())return;var k=norm(nom);var x=g[k]=g[k]||{vars:{}};var v=x.vars[nom]=x.vars[nom]||{nombre:nom,prods:0,lista:0,codigo:''};
  if(deLista){v.lista++;if(cat&&cat.codigo&&!v.codigo)v.codigo=cat.codigo;}else v.prods++;}
 cats.forEach(function(c){add(c.nombre,true,c);});
 prods.forEach(function(p){add(p.categoria,false);});
 var out=[];Object.keys(g).forEach(function(k){var vs=Object.keys(g[k].vars).map(function(n){return g[k].vars[n];});
  var dupLista=vs.reduce(function(a,v){return a+v.lista;},0)>1;
  if(vs.length>1||dupLista){
   /* se queda: la de la lista con código, luego la de más productos, luego la escrita en MAYÚSCULAS */
   vs.sort(function(a,b){return (b.lista?1:0)-(a.lista?1:0)||(b.codigo?1:0)-(a.codigo?1:0)||b.prods-a.prods||(b.nombre===b.nombre.toUpperCase())-(a.nombre===a.nombre.toUpperCase());});
   out.push({queda:vs[0].nombre,vars:vs});}});
 return out;}

async function unir(){var gs=grupos();if(!gs.length){try{toast('No hay categorías repetidas.');}catch(e){}pintar();return;}
 var txt=gs.map(function(g){return '• '+g.queda+'  ←  '+g.vars.slice(1).map(function(v){return v.nombre;}).concat(g.vars[0].lista>1?['(repetida en la lista)']:[]).join(', ');}).join('\n');
 var ok;try{ok=await dialogo('Se van a unir estas categorías (los productos pasan a la primera):\n\n'+txt+'\n\nAntes se guarda un respaldo. ¿Unir?');}catch(e){ok=confirm(txt);}
 if(!ok)return;
 try{localStorage.setItem('goa_respaldo_cat_'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-'),JSON.stringify({categorias:ajustes.categorias,prodCat:productos.map(function(p){return [p.id,p.categoria];})}));}catch(e){}
 var mapa={},nP=0,nC=0;gs.forEach(function(g){g.vars.forEach(function(v){mapa[v.nombre]=g.queda;});});
 productos.forEach(function(p){if(p.categoria!=null&&mapa[p.categoria]!=null&&p.categoria!==mapa[p.categoria]){p.categoria=mapa[p.categoria];nP++;}});
 var vistos={},nuevas=[];(ajustes.categorias||[]).forEach(function(c){var k=norm(c.nombre);var g=gs.find(function(x){return norm(x.queda)===k;});
  if(!g){nuevas.push(c);return;}
  if(vistos[k]){var q=vistos[k];if(!q.codigo&&c.codigo)q.codigo=c.codigo;nC++;return;}
  c.nombre=g.queda;vistos[k]=c;nuevas.push(c);});
 ajustes.categorias=nuevas;
 try{guardarLS();}catch(e){}
 try{renderCategorias();}catch(e){}try{renderVentaGrid();}catch(e){}try{renderProductos();}catch(e){}
 pintar();try{toast('✅ Categorías unidas: '+gs.length+' · '+nP+' producto(s) movidos · '+nC+' repetida(s) borradas.');}catch(e){}}

function pintar(){var l=$('catLista');if(!l)return;var b=$('goaCatDup');var gs=grupos();
 if(!b){b=document.createElement('div');b.id='goaCatDup';b.style.margin='0 0 10px';l.parentNode.insertBefore(b,l);}
 if(!gs.length){b.innerHTML='';return;}
 b.innerHTML='<div class="hint" style="background:#fff7ed;border:1px solid #fdba74;border-radius:10px;padding:10px;color:#9a3412">⚠️ Hay <b>'+gs.length+'</b> categoría(s) repetida(s): '+gs.slice(0,6).map(function(g){return esc(g.vars.map(function(v){return v.nombre;}).join(' = '));}).join(' · ')+(gs.length>6?'…':'')+
  '<br><button type="button" class="btn-primary btn-sm" style="margin-top:8px" onclick="GOACategorias.unir()">🧹 Unir categorías repetidas</button></div>';}

if(typeof renderCategorias==='function'){var rc0=renderCategorias;renderCategorias=function(){var r=rc0.apply(this,arguments);try{pintar();}catch(e){}return r;};}
setTimeout(pintar,1500);
window.GOACategorias={grupos:grupos,unir:unir};
})();
