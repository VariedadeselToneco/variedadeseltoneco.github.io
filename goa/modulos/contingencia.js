/* GOA · Aviso de contingencia (sin internet / por sincronizar) · v1
   Barra abajo de la pantalla: Sin internet (la caja sigue) · ventas guardadas aquí por subir ·
   documentos por imprimir en la fiscal. Al volver: "Subiendo…" y luego "Todo sincronizado".
   El momento en que se perdió la conexión se guarda en este equipo (sobrevive a un apagón). */
(function(){
'use strict';
var K='goa_offline_desde';
function $(id){return document.getElementById(id);}
function desde(){try{return localStorage.getItem(K)||'';}catch(e){return'';}}
function marcar(v){try{if(v)localStorage.setItem(K,v);else localStorage.removeItem(K);}catch(e){}}
function usaNube(){try{return !!ajustes.negocioId;}catch(e){return false;}}
function estado(){if(!navigator.onLine)return'off';if(!usaNube())return'ok';
 try{if(typeof nubeOK==='function'&&!nubeOK())return'off';}catch(e){}
 try{return (_nb&&_nb.estado)||'sync';}catch(e){return'sync';}}
function pendientesLocales(){var d=desde();if(!d)return 0;var t=new Date(d).getTime();try{return ventas.filter(function(v){return v.fecha&&new Date(v.fecha).getTime()>=t;}).length;}catch(e){return 0;}}
function fiscalPend(){try{return ventas.filter(function(v){return v.fiscalPendiente&&!v.anulada;}).length;}catch(e){return 0;}}
function hace(iso){var m=Math.round((Date.now()-new Date(iso).getTime())/60000);if(m<1)return'hace un momento';if(m<60)return'hace '+m+' min';var h=Math.floor(m/60);return'hace '+h+' h '+(m%60)+' min';}
var bar=null,okHasta=0,prev='',syncDesde=0;
function pintar(){var e=estado(),fp=fiscalPend();
 if(e==='off'&&!desde())marcar(new Date().toISOString());
 var n=usaNube()?pendientesLocales():0,d=desde();
 if(e==='ok'&&d){marcar('');okHasta=Date.now()+5000;}
 if(e==='sync'){if(!syncDesde)syncDesde=Date.now();}else syncDesde=0;
 var html='',cls='';
 if(e==='off'){cls='cg-off';html='📴 <b>Sin internet</b> · la caja sigue funcionando'+(d?' ('+hace(d)+')':'')+' · '+(n?'<b>'+n+'</b> venta(s) guardada(s) aquí, se suben solas al volver':'lo que vendas se guarda aquí');}
 else if(e==='sync'&&usaNube()&&(d||Date.now()-syncDesde>5000)){cls='cg-sync';html='🔄 <b>Sincronizando</b>'+(n?' · subiendo '+n+' venta(s) hechas sin internet':'')+'…';}
 else if(Date.now()<okHasta){cls='cg-ok';html='✅ <b>Internet de vuelta</b> · todo sincronizado';}
 if(fp&&(cls||true)){html+=(html?' · ':'')+'🧾 <b>'+fp+'</b> por imprimir en la fiscal <a href="#" onclick="GOAConting.reintentar();return false">Reintentar</a>';if(!cls)cls='cg-fis';}
 if(!bar){bar=document.createElement('div');bar.id='cgBar';document.body.appendChild(bar);}
 if(!html){bar.style.display='none';prev='';return;}
 if(html!==prev){bar.innerHTML=html;bar.className=cls;prev=html;}
 bar.style.display='';}
var st=document.createElement('style');
st.textContent='#cgBar{position:fixed;left:50%;transform:translateX(-50%);bottom:10px;z-index:9000;max-width:calc(100% - 24px);padding:7px 14px;border-radius:99px;font-size:13px;box-shadow:0 4px 14px rgba(0,0,0,.18);line-height:1.35;text-align:center}'+
 '#cgBar a{color:inherit;font-weight:700;text-decoration:underline;margin-left:4px}'+
 '#cgBar.cg-off{background:#7f1d1d;color:#fff}#cgBar.cg-sync{background:#92400e;color:#fff}#cgBar.cg-ok{background:#166534;color:#fff}#cgBar.cg-fis{background:#fffbeb;color:#78350f;border:1px solid #f59e0b}'+
 '@media print{#cgBar{display:none!important}}';
document.head.appendChild(st);
window.GOAConting={estado:estado,pendientes:pendientesLocales,pintar:pintar,reintentar:function(){if(window.GOAFiscal&&GOAFiscal.reintentar)GOAFiscal.reintentar();else toast('Ve a Ajustes → Impresora fiscal.');}};
window.addEventListener('online',function(){setTimeout(pintar,300);});window.addEventListener('offline',pintar);
setInterval(pintar,2000);setTimeout(pintar,1500);
})();
