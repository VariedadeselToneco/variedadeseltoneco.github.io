/* GOA · Impresora fiscal The Factory HKA (protocolo directo por Web Serial) · v6
   - v6: verifica el monto a pagar con la impresora (S2) antes de cobrar y reimprime copias desde la memoria de auditoría.
   - v5: nota de crédito fiscal (devoluciones) y Reporte Z desde el cierre de caja.
   - Apagada por defecto. Se activa por equipo en Ajustes (se guarda en este navegador, no en la nube).
   - Al terminar una venta (F9) manda la factura a la impresora y guarda el número y serial que ella devuelve.
   - Sin IGTF en la impresora (el negocio no es contribuyente especial): pagos con medios 01-19. */
(function(){
var STX=2,ETX=3,ENQ=5,ACK=6,NAK=0x15;
var CFG_KEY='goa_fiscal_cfg';
var MEDIOS_DEF={'Efectivo Bs':'01','Efectivo $':'02','Tarjeta de Débito':'13','Tarjeta de Crédito':'14','Biopago':'15','Pago móvil':'16','Transferencia Bs':'17','Transferencia Zelle $':'18','__credito':'19'};
function cfg(){var c={};try{c=JSON.parse(localStorage.getItem(CFG_KEY)||'{}')||{}}catch(e){}c.medios=Object.assign({},MEDIOS_DEF,c.medios||{});return c}
function guardarCfg(c){try{localStorage.setItem(CFG_KEY,JSON.stringify(c))}catch(e){}}
var F={port:null,buf:[],reader:null,cola:Promise.resolve(),log:[]};
window.GOAFiscal=F;
function L(t){F.log.push(new Date().toLocaleTimeString()+' '+t);if(F.log.length>400)F.log.shift();var el=document.getElementById('fsLog');if(el){el.textContent=F.log.slice(-80).join('\n');el.scrollTop=el.scrollHeight}}
function hex(a){return Array.from(a).map(function(b){return b.toString(16).padStart(2,'0').toUpperCase()}).join(' ')}
function ascii(t){return String(t==null?'':t).normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\x20-\x7E]/g,'').trim()}
function trama(d){var a=[];for(var i=0;i<d.length;i++)a.push(d.charCodeAt(i)&255);var l=ETX;a.forEach(function(b){l^=b});return new Uint8Array([STX].concat(a,[ETX,l]))}
function pad(n,len){n=Math.round(Math.abs(n));var s=String(n);while(s.length<len)s='0'+s;return s.slice(-len)}
function r2(x){return Math.round((+x||0)*100)/100}
function esperar(cond,ms){return new Promise(function(res){var t0=Date.now();(function m(){var r=cond();if(r!==undefined)return res(r);if(Date.now()-t0>ms)return res(null);setTimeout(m,30)})()})}
function enCola(fn){var p=F.cola.then(fn,fn);F.cola=p.catch(function(){});return p}
async function leerBucle(){var p=F.port;while(p&&p.readable&&F.port===p){F.reader=p.readable.getReader();try{while(true){var r=await F.reader.read();if(r.done)break;if(r.value&&r.value.length){F.buf.push.apply(F.buf,r.value);if(F.crudo)L('  ⬅ '+hex(r.value))}}}catch(e){L('Lectura: '+e.message)}finally{try{F.reader.releaseLock()}catch(e){}F.reader=null}if(!F.port)break}}
async function escribir(bytes){if(F.crudo)L('  ➡ '+hex(bytes));var w=F.port.writable.getWriter();try{await w.write(bytes)}finally{w.releaseLock()}}
async function abrir(p){var c=cfg();await p.open({baudRate:9600,dataBits:8,parity:'even',stopBits:1,flowControl:c.rtscts?'hardware':'none'});try{await p.setSignals({dataTerminalReady:true,requestToSend:true})}catch(e){}F.port=p;F.buf=[];leerBucle();L('Puerto abierto');pintar()}
F.conectar=async function(){if(!('serial' in navigator)){toast('Este navegador no puede conectar la impresora. Usa Chrome o Edge en computadora.');return}var p;try{p=await navigator.serial.requestPort()}catch(e){return}if(F.port){await F.desconectar()}try{await abrir(p);var ps=await navigator.serial.getPorts();var olv=0;for(var i=0;i<ps.length;i++){if(ps[i]!==p&&ps[i].forget){try{await ps[i].forget();olv++}catch(e){}}}if(olv)L('Se olvidaron '+olv+' puerto(s) que no son la impresora');ps=await navigator.serial.getPorts();var c=cfg();c.puerto=ps.indexOf(p);c.activa=true;guardarCfg(c);pintar();toast('Impresora fiscal conectada y activada en este equipo')}catch(e){toast('No se pudo abrir el puerto: '+e.message);L('Error al abrir: '+e.message)}};
F.olvidarPuertos=async function(){if(!('serial' in navigator))return;if(typeof dialogo==='function'&&!(await dialogo('¿Olvidar todos los puertos vinculados? Después toca "Conectar / cambiar puerto" y elige el de la impresora.')))return;await F.desconectar();var ps=await navigator.serial.getPorts(),n=0;for(var i=0;i<ps.length;i++){if(ps[i].forget){try{await ps[i].forget();n++}catch(e){}}}L('Puertos olvidados: '+n);var c=cfg();c.puerto=-1;guardarCfg(c);pintar();toast(n?'🧹 Listo: '+n+' puerto(s) olvidados. Ahora toca Conectar y elige el de la impresora.':'Este navegador no deja olvidar puertos; quítalos en la configuración de Chrome (Puertos serie).')};
F.desvincular=async function(){var ok=typeof dialogo==='function'?await dialogo('¿Desvincular la impresora fiscal de ESTE equipo?\n\nSe desconecta, se olvidan los puertos y se apaga la impresora fiscal aquí. Las ventas seguirán funcionando normal, sin imprimir en la fiscal.\nLos otros equipos no cambian.'):confirm('¿Desvincular la impresora fiscal de este equipo?');if(!ok)return;
 try{await F.desconectar()}catch(e){}var n=0;try{if('serial' in navigator){var ps=await navigator.serial.getPorts();for(var i=0;i<ps.length;i++){if(ps[i].forget){try{await ps[i].forget();n++}catch(e){}}}}}catch(e){}
 var c=cfg();c.activa=false;c.puerto=-1;guardarCfg(c);L('Impresora desvinculada de este equipo (puertos olvidados: '+n+')');
 var pend=(typeof ventas!=='undefined'?ventas:[]).filter(function(v){return v.fiscalPendiente&&!v.anulada});
 if(pend.length&&typeof dialogo==='function'&&await dialogo('Hay '+pend.length+' venta(s) marcadas como "pendiente de imprimir en la fiscal".\n¿Quitarles esa marca? (las ventas no cambian, solo deja de salir el aviso)')){pend.forEach(function(v){delete v.fiscalPendiente;delete v.fiscalError;guardar(v)})}
 pintar();toast('⛔ Impresora fiscal desvinculada de este equipo. Para volver a usarla: Conectar / cambiar puerto.')};
F.desconectar=async function(){var p=F.port;F.port=null;try{if(F.reader)await F.reader.cancel()}catch(e){}try{if(p)await p.close()}catch(e){}L('Puerto cerrado');pintar()};
async function autoConectar(intento){intento=intento||0;var c=cfg();if(!c.activa||!('serial' in navigator)||F.port)return;try{var ps=await navigator.serial.getPorts();var p=ps[c.puerto>=0?c.puerto:0]||ps[0];if(p)await abrir(p)}catch(e){if(intento<3){L('Puerto ocupado, reintento en '+(2*(intento+1))+' s…');setTimeout(function(){autoConectar(intento+1)},2000*(intento+1))}else L('No se pudo reconectar: '+e.message+'. ¿Hay otra ventana de GOA o la página de pruebas abierta? Ciérrala y toca Conectar.')}}
async function enqUnaVez(ms){F.buf=[];await escribir(new Uint8Array([ENQ]));var r=await esperar(function(){var i=F.buf.indexOf(STX);return i<0||F.buf.length<i+5?undefined:F.buf.slice(i,i+5)},ms||3000);return r?{s1:r[1],s2:r[2]}:null}
async function leerEnq(){for(var k=0;k<2;k++){var r=await enqUnaVez(3000);if(r){L('Estado 0x'+r.s1.toString(16)+' error 0x'+r.s2.toString(16));return r}L('Sin respuesta al ENQ'+(k?'':' · reintento'));await new Promise(function(z){setTimeout(z,400)})}return null}
async function vive(){var t=await lectura('S1');return !!t}
F.estado=function(){return enCola(async function(){if(!F.port)return null;var e=await leerEnq();if(e)return e;if(await vive()){L('El estado (ENQ) no respondió, pero la impresora sí contesta a S1');return {s1:0x60,s2:0x40,soloS1:true}}return null})};
async function cmd(d,ms){F.buf=[];await escribir(trama(d));var r=await esperar(function(){var i=F.buf.findIndex(function(b){return b===ACK||b===NAK});return i<0?undefined:F.buf[i]},ms||8000);L('→ '+d+'  '+(r===ACK?'ACK':r===NAK?'NAK':'sin respuesta'));return r===ACK?'ACK':r===NAK?'NAK':null}
async function lectura(d){F.buf=[];await escribir(trama(d));var r=await esperar(function(){var i=F.buf.indexOf(STX),j=F.buf.indexOf(ETX,i+1);return i<0||j<0||F.buf.length<j+2?undefined:F.buf.slice(i+1,j)},5000);try{await escribir(new Uint8Array([ACK]))}catch(e){}if(!r){L('Sin respuesta a '+d);return null}var t=String.fromCharCode.apply(null,r);L('← '+d+' ('+t.length+' caracteres): '+JSON.stringify(t));return t}
F.comando=function(d){return enCola(function(){return cmd(d)})};
F.diagnostico=function(){return enCola(async function(){if(!F.port){toast('Conecta primero la impresora.');return}F.crudo=true;L('===== DIAGNÓSTICO GOA fiscal v6 =====');try{var sg=await F.port.getSignals();L('Señales: CTS='+sg.clearToSend+' DSR='+sg.dataSetReady+' DCD='+sg.dataCarrierDetect+' RI='+sg.ringIndicator)}catch(e){L('Señales: no disponibles ('+e.message+')')}
 for(var n=1;n<=3;n++){var r=await enqUnaVez(3000);L('Prueba ENQ #'+n+': '+(r?'responde 0x'+r.s1.toString(16)+'/0x'+r.s2.toString(16):'SIN RESPUESTA'));await new Promise(function(z){setTimeout(z,300)})}
 var t=await lectura('S1');L('S1: '+(t?'responde ('+t.length+' caracteres)':'SIN RESPUESTA'));if(t){var p=parseS1(t);L('S1 leído → factura '+p.factura+' · serial '+p.serial+' · campos '+p.campos)}
 var r3=await enqUnaVez(3000);L('ENQ después de S1: '+(r3?'responde':'SIN RESPUESTA'));
 F.crudo=false;L('===== FIN DEL DIAGNÓSTICO =====');toast('Diagnóstico terminado. Toca "Copiar registro" y pégalo en el chat.')})};
F.copiarRegistro=async function(){var t=F.log.join('\n');try{await navigator.clipboard.writeText(t);toast('Registro copiado. Pégalo en el chat.')}catch(e){toast('No se pudo copiar; toma una foto del registro.')}};
function parseS1(t){var p=String(t).split(/[\x0A\x0D\x20]+/).filter(Boolean);var r;if(p.length>=16)r={factura:p[2],notaCredito:p[6],rif:p[12],serial:p[13]};else if(p.length>=14)r={factura:p[2],notaCredito:p[12],rif:p[8],serial:p[9]};else{var largo=t.length>=110;r={factura:t.substr(21,8),notaCredito:largo?t.substr(47,8):t.substr(88,8),serial:(largo?t.substr(92,10):t.substr(66,10)).trim(),rif:(largo?t.substr(81,11):t.substr(55,11)).trim()}}r.bruto=t;r.campos=p.length;return r}
F.parseS1=parseS1;
F.s1=function(){return enCola(async function(){var t=await lectura('S1');return t?parseS1(t):null})};
function medioDe(metodo){var c=cfg();return (c.medios[metodo]||'01').padStart(2,'0').slice(-2)}
function comandosVenta(v){var tasa=+v.tasaUsada||+ajustes.tasa||0,redondea=ajustes.redondearBs!==false,out=[];
 var doc=(v.cliente&&v.cliente.documento)||'',nom=(v.cliente&&v.cliente.nombre)||'';
 if(doc&&doc!=='V-00000000'){out.push(['iR*'+ascii(doc).slice(0,20),'RIF/C.I. del cliente']);if(nom)out.push(['iS*'+ascii(nom).slice(0,40),'Razón social'])}
 (v.items||[]).forEach(function(it){var bs=(+it.precio||0)*tasa;bs=redondea?Math.round(bs):r2(bs);var q=+it.cantidad||0;out.push([(it.iva?'!':' ')+pad(bs*100,10)+pad(q*1000,8)+ascii(it.nombre||it.baseNombre||'Producto').slice(0,40),(it.nombre||'Producto')])});
 if((+v.descuento||0)>0.0001){out.push(['3','Subtotal']);out.push(['q-'+pad(r2(v.descuento*tasa)*100,9),'Descuento'])}
 var pg=(v.pagos||[]).map(function(p){var bs=p.moneda==='USD'?(+p.equivalenteUSD||+p.monto||0)*tasa:(+p.monto||0);return {medio:medioDe(p.metodo),bs:r2(bs),txt:p.metodo}}).filter(function(p){return p.bs>0});
 if((+v.saldo||0)>0.005)pg.push({medio:medioDe('__credito'),bs:r2(v.saldo*tasa),txt:'Saldo a crédito'});
 if(!pg.length)pg.push({medio:medioDe('Efectivo Bs'),bs:0,txt:'Efectivo'});
 pg.forEach(function(p,i){if(i<pg.length-1)out.push(['2'+p.medio+pad(p.bs*100,12),'Pago parcial: '+p.txt,{pago:1,medio:p.medio,bs:p.bs,txt:p.txt}]);else out.push(['1'+p.medio,'Pago y cierre: '+p.txt,{pago:1,medio:p.medio,bs:p.bs,txt:p.txt}])});
 return out}
F.comandosVenta=comandosVenta;
function esNC(v){return v&&v.tipoDocumento==='NOTA_CREDITO'}
function origDe(nc){return (typeof ventas!=='undefined'?ventas:[]).find(function(x){return x.id===nc.facturaAfectadaId})||null}
function fechaDMA(iso){var d=new Date(iso||Date.now());return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear()}
function medioReembolso(nc){var r=String(nc.reembolso||'');if(r==='credito')return medioDe('__credito');var m=r.split('|')[0];return m&&m!=='ninguno'?medioDe(m):medioDe('Efectivo Bs')}
function comandosNC(nc){var o=origDe(nc)||{},tasa=+nc.tasaUsada||+o.tasaUsada||+ajustes.tasa||0,redondea=ajustes.redondearBs!==false,out=[];
 var num=String((o.fiscal&&o.fiscal.numero)||'').replace(/\D/g,'');
 out.push(['iF*'+pad(+num||0,11),'Número de la factura afectada']);
 out.push(['iD*'+fechaDMA((o.fiscal&&o.fiscal.fecha)||o.fecha),'Fecha de la factura afectada']);
 out.push(['iI*'+ascii((o.fiscal&&o.fiscal.serial)||F.serial||'').slice(0,10),'Serial de la impresora']);
 var doc=(nc.cliente&&nc.cliente.documento)||'',nom=(nc.cliente&&nc.cliente.nombre)||'';
 if(!doc||doc==='V-00000000'){doc='V-00000000';nom=nom&&!/^cliente general$/i.test(nom)?nom:'CONSUMIDOR FINAL'}
 out.push(['iR*'+ascii(doc).slice(0,20),'RIF/C.I. del cliente']);out.push(['iS*'+ascii(nom||'CLIENTE').slice(0,40),'Razón social']);
 (nc.items||[]).forEach(function(it){var bs=(+it.precio||0)*tasa;bs=redondea?Math.round(bs):r2(bs);var q=Math.abs(+it.cantidad||0);out.push(['d'+(it.iva?'1':'0')+pad(bs*100,10)+pad(q*1000,8)+ascii(it.nombre||it.baseNombre||'Producto').slice(0,40),'Devuelve: '+(it.nombre||'Producto')])});
 if(nc.motivo)out.push(['@'+ascii('Motivo: '+nc.motivo).slice(0,40),'Motivo']);
 if(Math.abs(+nc.descuento||0)>0.0001){out.push(['3','Subtotal']);out.push(['q-'+pad(r2(Math.abs(nc.descuento)*tasa)*100,9),'Descuento'])}
 out.push(['1'+medioReembolso(nc),'Cierre de la nota de crédito',{pago:1,medio:medioReembolso(nc),bs:r2(Math.abs(+nc.total||0)*tasa),txt:'Reembolso'}]);
 return out}
F.comandosNC=comandosNC;
function parseS2(t){var p=String(t||'').split(/[\x0A\x0D\x20]+/).filter(Boolean);if(p[0]==='S2')p.shift();var monto=null,tipo=null;
 if(p.length>=7&&/^\d+$/.test(p[4])){monto=+p[4]/100;tipo=p[6]}else if(t&&t.length>=90){var m=t.substr(74,17).trim();if(/^\d+$/.test(m))monto=+m/100}
 return {monto:monto,tipo:tipo,bruto:t}}
F.parseS2=parseS2;
/* Antes del primer pago: pregunta a la impresora cuánto suma el documento (S2) y ajusta los pagos parciales si hay diferencia de redondeo */
async function verificarS2(v,lista,i){var t=await lectura('S2');var s2=parseS2(t);if(s2.monto==null){L('S2 sin monto legible; se cobra con los montos del Sistema');return lista}
 var pagos=lista.slice(i).filter(function(x){return x[2]&&x[2].pago}).map(function(x){return x[2]});var sist=r2(pagos.reduce(function(a,p){return a+p.bs},0));var dif=r2(s2.monto-sist);
 v.fiscalS2={impresora:s2.monto,sistema:sist,dif:dif};L('S2: la impresora suma Bs '+s2.monto.toFixed(2)+' · el Sistema Bs '+sist.toFixed(2)+' · diferencia '+dif.toFixed(2));
 if(Math.abs(dif)>Math.max(1,sist*0.01))toast('⚠️ La impresora suma Bs '+s2.monto.toFixed(2)+' y el Sistema Bs '+sist.toFixed(2)+'. Se cobra lo que dice la impresora; revisa precios e IVA.');
 if(pagos.length<2||Math.abs(dif)<0.005)return lista;
 if(!(s2.monto>0)||Math.abs(dif)>sist*0.25){L('S2: diferencia muy grande, no se tocan los pagos (revisar con HKA)');return lista}
 var parciales=pagos.slice(0,-1),sp=parciales.reduce(function(a,p){return a+p.bs},0),ult=pagos[pagos.length-1],lim=r2(s2.monto-0.01);
 if(sp>lim){var f=lim/sp;parciales.forEach(function(p){p.bs=Math.floor(p.bs*f*100)/100});L('Pagos parciales ajustados para no pasar el total de la impresora')}
 var nuevos=parciales.map(function(p){return ['2'+p.medio+pad(p.bs*100,12),'Pago parcial: '+p.txt,p]});nuevos.push(['1'+ult.medio,'Pago y cierre: '+ult.txt,ult]);
 return lista.slice(0,i).concat(lista.slice(i).filter(function(x){return!(x[2]&&x[2].pago)}),nuevos)}
/* Reimpresión desde la memoria de auditoría de la impresora */
function fecha7(iso){var d=new Date(iso+'T12:00:00');return '0'+String(d.getDate()).padStart(2,'0')+String(d.getMonth()+1).padStart(2,'0')+String(d.getFullYear()).slice(-2)}
F.reimprimir=function(tipo,modo,desde,hasta){return enCola(async function(){if(!F.port){toast('Conecta primero la impresora fiscal.');return false}
 var c;if(tipo==='U')c='RU00000000000000';else if(modo==='fecha'){if(!desde)return toast('Elige la fecha.'),false;c='R'+tipo.toLowerCase()+fecha7(desde)+fecha7(hasta||desde)}else{var a=parseInt(String(desde).replace(/\D/g,''),10),b=parseInt(String(hasta||desde).replace(/\D/g,''),10);if(!a)return toast('Escribe el número.'),false;if(b<a)b=a;c='R'+tipo+pad(a,7)+pad(b,7)}
 if(tipo==='*'&&modo!=='fecha')c=c.replace('R*','R@');
 toast('🖨️ Pidiendo la copia a la impresora…');var r=await cmd(c,30000);toast(r==='ACK'?'✅ La impresora está imprimiendo la copia.':'❌ La impresora no aceptó la reimpresión ('+c+').');return r==='ACK'})};
F.copiaDe=function(v){if(!v||!v.fiscal||!v.fiscal.numero){toast('Esta venta no tiene número fiscal.');return}return F.reimprimir(esNC(v)?'C':'F','num',v.fiscal.numero,v.fiscal.numero)};
F.imprimirVenta=function(v){return enCola(async function(){
 var nc=esNC(v),doc=nc?'nota de crédito':'factura';
 if(nc){var o=origDe(v);if(!o||!o.fiscal||!o.fiscal.numero){L('NC '+v.numero+': la factura original no salió por la impresora fiscal; no se imprime en la fiscal');toast('ℹ️ La factura original no se imprimió en la impresora fiscal, así que esta devolución tampoco va a la fiscal.');return false}}
 if(!F.port){v.fiscalPendiente=true;guardar(v);toast('⚠️ La impresora fiscal no está conectada. La '+doc+' quedó pendiente de imprimir.');return false}
 toast('🧾 Imprimiendo '+doc+' fiscal…');L('— '+(nc?'Nota de crédito ':'Venta ')+(v.numero||v.id));
 var e=await leerEnq();
 if(!e){if(await vive()){L('El estado no respondió, pero la impresora sí contesta (S1): se continúa');e={s1:0x60,s2:0x40}}else{v.fiscalPendiente=true;guardar(v);toast('⚠️ La impresora fiscal no responde. La venta quedó pendiente de imprimir.');return false}}
 if(e.s2!==0x40){v.fiscalPendiente=true;guardar(v);toast('⚠️ La impresora fiscal tiene un error (sin papel, tapa abierta…). Revísala y reintenta desde Ajustes.');return false}
 if(e.s1===0x41||e.s1===0x61||e.s1===0x69){v.fiscalPendiente=true;guardar(v);toast('⚠️ La impresora tiene una factura abierta. Anúlala desde Ajustes y reintenta.');return false}
 var antes=null;try{var t0=await lectura('S1');var p0=t0?parseS1(t0):null;if(p0)antes=nc?p0.notaCredito:p0.factura}catch(x){}
 var lista=nc?comandosNC(v):comandosVenta(v),s2hecho=false;
 var nPagos=lista.filter(function(x){return x[2]&&x[2].pago}).length,usarS2=nPagos>1&&cfg().s2!==false;if(!usarS2&&nPagos)L('Un solo pago'+(cfg().s2===false?' (S2 apagado)':'')+': no se consulta S2');
 for(var i=0;i<lista.length;i++){if(usarS2&&!s2hecho&&lista[i][2]&&lista[i][2].pago){s2hecho=true;try{lista=await verificarS2(v,lista,i)}catch(e){L('S2: '+e.message)}}var r=await cmd(lista[i][0]);if(r!=='ACK'){v.fiscalPendiente=true;v.fiscalError='Falló: '+lista[i][1];guardar(v);toast('❌ La impresora rechazó: '+lista[i][1]+'. Revisa Ajustes → Impresora fiscal.');return false}}
 await new Promise(function(z){setTimeout(z,400)});
 var e2=await leerEnq();if(e2&&(e2.s1===0x41||e2.s1===0x61||e2.s1===0x69)){L('La factura quedó abierta: se envía el cierre 199');var r9=await cmd('199');if(r9!=='ACK'){v.fiscalPendiente=true;v.fiscalError='No cerró (199)';guardar(v);toast('❌ La impresora no cerró la factura. Revisa Ajustes → Impresora fiscal.');return false}}
 var t=await lectura('S1');var s1=t?parseS1(t):null;
 if(s1&&s1.serial)F.serial=s1.serial;
 v.fiscal={numero:s1?(nc?s1.notaCredito:s1.factura):'',serial:s1?s1.serial:'',fecha:new Date().toISOString(),tipo:nc?'NC':'FAC'};if(v.fiscalS2){v.fiscal.s2=v.fiscalS2;delete v.fiscalS2}L((nc?'Nota de crédito':'Factura')+' fiscal guardada: N° '+v.fiscal.numero+' · serial '+v.fiscal.serial);
 if(v.fiscal.numero)v.numeroControlFiscal=v.fiscal.numero;
 delete v.fiscalPendiente;delete v.fiscalError;
 var dudosa=antes!=null&&s1&&(v.fiscal.numero===antes||/^0+$/.test(String(v.fiscal.numero||'')));
 if(dudosa){v.fiscalDudosa=true;L('⚠️ La impresora aceptó la '+doc+' pero su número no avanzó ('+(antes||'—')+' → '+(v.fiscal.numero||'—')+'): no la registró. Revisa el programa de la impresora.');guardar(v);toast('⚠️ La impresora aceptó la '+doc+' pero NO la registró (su número sigue en '+(v.fiscal.numero||'?')+'). Revisa el programa de la impresora fiscal.');return true}
 delete v.fiscalDudosa;guardar(v);
 toast('✅ '+(nc?'Nota de crédito':'Factura')+' fiscal N° '+(v.fiscal.numero||'?')+' impresa');return true})};
function guardar(v){try{guardarLS()}catch(e){}try{nubePushVenta(v)}catch(e){}pintar();try{pvFiscal()}catch(e){}}
function pvFiscal(){var m=document.getElementById('pvModal');if(!m||!cfg().activa)return;var b=m.querySelector('button[onclick="pvAccion(1)"]');if(!b)return;var v=(typeof pvId!=='undefined'&&pvId)?ventas.find(function(x){return x.id===pvId}):null;if(!v)return;var html=v.fiscal&&v.fiscal.numero?'<kbd>1</kbd> 🧾 Factura fiscal N° '+v.fiscal.numero+' impresa ✅':v.fiscalPendiente?'<kbd>1</kbd> ⚠️ Factura fiscal pendiente · Reintentar':'<kbd>1</kbd> ⏳ Imprimiendo factura fiscal…';if(b.innerHTML!==html)b.innerHTML=html}
F.pvFiscal=pvFiscal;
if(typeof pvAccion==='function'){var pa0=pvAccion;pvAccion=function(n){if(n===1&&cfg().activa){var v=(typeof pvId!=='undefined'&&pvId)?ventas.find(function(x){return x.id===pvId}):null;if(v&&v.fiscal&&v.fiscal.numero){toast('La factura fiscal N° '+v.fiscal.numero+' ya se imprimió en la impresora fiscal.');return pa0.call(this,5)}if(v&&v.fiscalPendiente){var m=document.getElementById('pvModal');if(m)m.classList.remove('show');F.imprimirVenta(v);return}if(v){toast('La factura fiscal se está imprimiendo…');return}}return pa0.apply(this,arguments)}}
setInterval(function(){try{var m=document.getElementById('pvModal');if(m&&m.classList.contains('show'))pvFiscal()}catch(e){}},400);
F.reintentar=async function(){var pend=ventas.filter(function(v){return v.fiscalPendiente&&!v.anulada});if(!pend.length){toast('No hay ventas pendientes de imprimir.');return}for(var i=0;i<pend.length;i++){var ok=await F.imprimirVenta(pend[i]);if(!ok)break}};
F.anularAbierta=async function(){if(!await dialogo('¿Anular la factura que quedó abierta en la impresora fiscal?'))return;var r=await F.comando('7');toast(r==='ACK'?'Factura abierta anulada en la impresora.':'La impresora no aceptó la anulación.')};
var ZKEY='goa_fiscal_z';
function hoyStr(d){d=d?new Date(d):new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
F.ultimoZ=function(){try{return JSON.parse(localStorage.getItem(ZKEY)||'null')}catch(e){return null}};
F.zHoy=function(){var z=F.ultimoZ();return !!(z&&hoyStr(z.fecha)===hoyStr())};
F.fiscalesHoy=function(){return (typeof ventas!=='undefined'?ventas:[]).filter(function(v){return v.fiscal&&v.fiscal.numero&&hoyStr(v.fiscal.fecha)===hoyStr()}).length};
F.reporte=async function(tipo,sinPreguntar){if(!F.port){toast('Conecta primero la impresora fiscal.');return false}if(tipo==='Z'&&!sinPreguntar&&!await dialogo('¿Sacar el Reporte Z? Cierra el día fiscal en la impresora y no se puede deshacer.'))return false;
 if(tipo==='Z'&&(typeof ventas!=='undefined')){var pend=ventas.filter(function(v){return v.fiscalPendiente&&!v.anulada}).length;if(pend&&!await dialogo('Hay '+pend+' documento(s) pendiente(s) de imprimir en la fiscal. Después del Z saldrán con fecha de mañana. ¿Sacar el Z igual?'))return false}
 var r=await F.comando('I0'+tipo);
 if(r==='ACK'&&tipo==='Z'){var u=window.usuarioActual&&usuarioActual.nombre||'';try{localStorage.setItem(ZKEY,JSON.stringify({fecha:new Date().toISOString(),usuario:u}))}catch(e){}L('Reporte Z sacado'+(u?' por '+u:''))}
 toast(r==='ACK'?'Reporte '+tipo+' enviado a la impresora.':'La impresora no aceptó el Reporte '+tipo+'.');pintar();try{zPintarCierre()}catch(e){}return r==='ACK'};
F.programarMedios=async function(){if(!F.port){toast('Conecta primero la impresora fiscal.');return}var c=cfg(),nombres={};Object.keys(c.medios).forEach(function(k){nombres[c.medios[k]]=k==='__credito'?'Credito':ascii(k).replace('Transferencia','Transf.').slice(0,14)});var ok=0,mal=0;for(var m in nombres){var r=await F.comando('PE'+m+nombres[m]);r==='ACK'?ok++:mal++}toast(mal?('Se programaron '+ok+' y fallaron '+mal+'. Puede que haga falta un Reporte Z antes.'):'Formas de pago programadas en la impresora.')};
/* Enganche con el cobro: después de que GOA guarda la venta, se imprime la factura fiscal */
if(typeof ncConfirmar==='function'){var nc0=ncConfirmar;ncConfirmar=async function(){var n=ventas.length;var reem=(document.getElementById('ncReembolso')||{}).value||'';var r=await nc0.apply(this,arguments);try{var c=cfg();if(ventas.length>n){var v=ventas[ventas.length-1];if(v&&esNC(v)){v.reembolso=reem;if(c.activa)await F.imprimirVenta(v)}}}catch(e){L('Error al imprimir la nota de crédito: '+e.message)}return r}}
function zPintarCierre(){var m=document.getElementById('cierreModal');if(!m)return;var acc=m.querySelector('.ci-acc');var b=document.getElementById('ciFiscal');var c=cfg();if(!c.activa||!acc){if(b)b.remove();return}
 if(!b){b=document.createElement('div');b.id='ciFiscal';b.style.cssText='border:1.5px solid #f59e0b;background:#fffbeb;color:#78350f;border-radius:10px;padding:8px 10px;margin:8px 0;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between'}
 if(b.nextSibling!==acc)acc.parentNode.insertBefore(b,acc);
 var z=F.ultimoZ(),hoy=F.zHoy(),n=F.fiscalesHoy();
 b.innerHTML='<div><b>🧾 Impresora fiscal</b> · '+n+' documento(s) fiscal(es) hoy<br><small>'+(hoy?'✅ Reporte Z de hoy sacado a las '+new Date(z.fecha).toLocaleTimeString('es-VE',{hour:'2-digit',minute:'2-digit'})+(z.usuario?' por '+z.usuario:''):'⏳ Falta el Reporte Z de hoy (cierra el día fiscal)')+(F.port?'':' · impresora sin conectar')+'</small></div><div style="display:flex;gap:6px"><button type="button" class="btn-outline btn-sm" onclick="GOAFiscal.reporte(\'X\')">Reporte X</button>'+(hoy?'':'<button type="button" class="btn-primary btn-sm" onclick="GOAFiscal.reporte(\'Z\')">Sacar Reporte Z</button>')+'</div>'}
F.zPintarCierre=zPintarCierre;
if(typeof cierrePintar==='function'){var cp0=cierrePintar;cierrePintar=function(){var r=cp0.apply(this,arguments);try{zPintarCierre()}catch(e){}return r}}
if(typeof cierreCerrar==='function'){var cc0=cierreCerrar;var zPreguntado='';cierreCerrar=function(){var args=arguments,self=this;var c=cfg();
 if(c.activa&&c.zAlCerrar!==false&&F.port&&!F.zHoy()&&F.fiscalesHoy()>0&&zPreguntado!==hoyStr()){zPreguntado=hoyStr();cc0.apply(self,args);
  dialogo('¿Ya terminaste el día? Saca el Reporte Z para cerrar el día fiscal en la impresora.\n(Si todavía vas a seguir vendiendo hoy, toca Esc.)').then(function(ok){if(ok)F.reporte('Z',true)});return}
 return cc0.apply(self,args)}}
if(typeof finalizarVenta==='function'){var fv0=finalizarVenta;finalizarVenta=async function(){var n=ventas.length;var r=await fv0.apply(this,arguments);try{var c=cfg();if(c.activa&&ventas.length>n){var v=ventas[ventas.length-1];if(v&&v.medioEmision!=='CONTINGENCIA_TALONARIO'&&v.tipoDocumento==='FACTURA')await F.imprimirVenta(v)}}catch(e){L('Error al imprimir: '+e.message)}return r}}
/* Sección en Ajustes */
function pintar(){var box=document.getElementById('fsBox');if(!box)return;var c=cfg(),conectada=!!F.port,pend=(typeof ventas!=='undefined'?ventas:[]).filter(function(v){return v.fiscalPendiente&&!v.anulada}).length;
 document.getElementById('fsActiva').checked=!!c.activa;document.getElementById('fsFlujo').checked=!!c.rtscts;var s2c=document.getElementById('fsS2');if(s2c)s2c.checked=c.s2!==false;
 var est=document.getElementById('fsEstado');est.textContent=!('serial' in navigator)?'Este navegador no puede conectar impresoras (usa Chrome o Edge en computadora).':conectada?'🟢 Conectada':'⚪ Sin conectar';
 var zz=F.ultimoZ?F.ultimoZ():null;document.getElementById('fsPend').textContent=(pend?('⚠️ '+pend+' documento(s) pendiente(s) de imprimir · '):'')+(zz?'Último Reporte Z: '+new Date(zz.fecha).toLocaleString('es-VE'):'');
 var t=document.getElementById('fsMedios');if(t&&!t.dataset.ok){t.dataset.ok=1;t.innerHTML=Object.keys(c.medios).map(function(k){return '<label style="display:flex;justify-content:space-between;gap:8px;margin:3px 0"><span>'+(k==='__credito'?'Saldo a crédito (fiado)':k)+'</span><input data-m="'+k+'" value="'+c.medios[k]+'" maxlength="2" inputmode="numeric" style="width:56px;text-align:center"></label>'}).join('');t.querySelectorAll('input').forEach(function(i){i.onchange=function(){var c2=cfg();c2.medios[i.dataset.m]=(i.value||'').replace(/\D/g,'').padStart(2,'0').slice(-2);i.value=c2.medios[i.dataset.m];guardarCfg(c2)}})}}
F.pintar=pintar;
(function(){var c=cfg();if(c.enqModo){delete c.enqModo;guardarCfg(c)}})();
function montar(){var aj=document.getElementById('panel-ajustes');if(!aj||document.getElementById('fsBox'))return;var d=document.createElement('div');d.id='fsBox';d.className='card';d.style.cssText='margin-top:16px;padding:16px;border:1px solid var(--border);border-radius:14px;background:var(--card)';
 d.innerHTML='<h3 style="margin:0 0 6px">🧾 Impresora fiscal (The Factory HKA)</h3><div style="font-size:13px;color:var(--muted);margin-bottom:8px">Se activa solo en este equipo. Al cobrar (F9), la factura sale por la impresora fiscal y GOA guarda el número que ella da.</div>'+
 '<label style="display:flex;gap:8px;align-items:center;font-weight:700"><input type="checkbox" id="fsActiva"> Usar impresora fiscal en este equipo</label>'+
 '<div id="fsEstado" style="margin:8px 0;font-weight:700"></div><div id="fsPend" style="color:#b45309;font-weight:700"></div>'+
 '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0"><button type="button" class="btn-primary btn-sm" id="fsCon">🔌 Conectar / cambiar puerto</button><button type="button" class="btn-outline btn-sm" id="fsEst">📋 Probar estado</button><button type="button" class="btn-sm" id="fsDesv" style="background:var(--danger,#dc2626);color:#fff" title="Desconecta, olvida los puertos y apaga la impresora fiscal en este equipo">⛔ Desvincular impresora</button><button type="button" class="btn-outline btn-sm" id="fsOlv" title="Borra todos los puertos vinculados para volver a elegir el correcto">🧹 Olvidar puertos</button><button type="button" class="btn-outline btn-sm" id="fsX">Reporte X</button><button type="button" class="btn-outline btn-sm" id="fsZ">Reporte Z</button><button type="button" class="btn-outline btn-sm" id="fsRe">Reintentar pendientes</button><button type="button" class="btn-outline btn-sm" id="fsAn">Anular factura abierta</button></div>'+
 '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:700">Formas de pago en la impresora</summary><div style="font-size:12px;color:var(--muted);margin:4px 0">Número de forma de pago (01 a 19) que usa la impresora para cada forma de pago de GOA.</div><div id="fsMedios" style="max-width:360px"></div><button type="button" class="btn-outline btn-sm" id="fsProg" style="margin-top:6px">Programar nombres en la impresora</button></details>'+
 '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:700">Reimprimir copia desde la impresora</summary><div style="font-size:12px;color:var(--muted);margin:4px 0">Saca de nuevo un documento guardado en la memoria de la impresora (sale como COPIA).</div><div style="display:flex;flex-wrap:wrap;gap:6px;align-items:flex-end"><label style="font-size:12px">Documento<select id="fsRTipo"><option value="F">Facturas</option><option value="C">Notas de crédito</option><option value="Z">Reportes Z</option><option value="X">Reportes X</option><option value="S">Facturas y notas</option><option value="U">Último documento</option></select></label><label style="font-size:12px">Buscar por<select id="fsRModo"><option value="num">Número</option><option value="fecha">Fecha</option></select></label><label style="font-size:12px">Desde<input id="fsRDesde" style="width:120px"></label><label style="font-size:12px">Hasta<input id="fsRHasta" style="width:120px"></label><button type="button" class="btn-outline btn-sm" id="fsRBtn">🖨️ Reimprimir</button></div></details>'+
 '<details style="margin-top:6px" open><summary style="cursor:pointer;font-weight:700">Opciones técnicas y registro <small style="font-weight:400;color:var(--muted)">· módulo fiscal v6</small></summary><div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0"><button type="button" class="btn-primary btn-sm" id="fsDiag">🔍 Diagnóstico completo</button><button type="button" class="btn-outline btn-sm" id="fsCop">📋 Copiar registro</button></div><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="fsZCierre"> Preguntar por el Reporte Z al cerrar el cierre de caja (Alt+X)</label><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="fsFlujo"> Usar control de flujo RTS/CTS</label><label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="fsS2"> Con pagos mixtos, consultar el subtotal (S2) antes de pagar <small style="color:var(--muted)">(apágalo si la impresora cancela la factura)</small></label><pre id="fsLog" style="max-height:200px;overflow:auto;background:#0f172a;color:#e2e8f0;padding:8px;border-radius:8px;font-size:12px;white-space:pre-wrap"></pre></details>';
 aj.appendChild(d);
 document.getElementById('fsActiva').onchange=function(){var c=cfg();c.activa=this.checked;guardarCfg(c);toast(this.checked?'Impresora fiscal activada en este equipo':'Impresora fiscal desactivada');if(this.checked)autoConectar();pintar()};
 var rm=document.getElementById('fsRModo');rm.onchange=function(){var f=rm.value==='fecha';['fsRDesde','fsRHasta'].forEach(function(id){var e=document.getElementById(id);e.type=f?'date':'text';e.value='';e.placeholder=f?'':'N°'})};rm.onchange();
 document.getElementById('fsRBtn').onclick=function(){F.reimprimir(document.getElementById('fsRTipo').value,rm.value,document.getElementById('fsRDesde').value,document.getElementById('fsRHasta').value)};
 document.getElementById('fsZCierre').checked=cfg().zAlCerrar!==false;document.getElementById('fsZCierre').onchange=function(){var c=cfg();c.zAlCerrar=this.checked;guardarCfg(c)};
 document.getElementById('fsFlujo').onchange=function(){var c=cfg();c.rtscts=this.checked;guardarCfg(c);toast('Reconecta la impresora para aplicar el cambio')};
 document.getElementById('fsS2').onchange=function(){var c=cfg();c.s2=this.checked;guardarCfg(c);toast(this.checked?'S2 activado para pagos mixtos':'S2 apagado: no se consulta el subtotal')};
 document.getElementById('fsCon').onclick=F.conectar;
 document.getElementById('fsOlv').onclick=F.olvidarPuertos;
 document.getElementById('fsDesv').onclick=F.desvincular;
 document.getElementById('fsEst').onclick=async function(){var e=await F.estado();toast(!e?'La impresora no respondió. Toca "Diagnóstico completo" y mándame el registro.':e.soloS1?'✅ La impresora responde (por S1).':(e.s2===0x40?'✅ La impresora responde y no tiene errores.':'⚠️ La impresora responde con un error (0x'+e.s2.toString(16)+').'))};
 document.getElementById('fsX').onclick=function(){F.reporte('X')};document.getElementById('fsZ').onclick=function(){F.reporte('Z')};
 document.getElementById('fsRe').onclick=F.reintentar;document.getElementById('fsAn').onclick=F.anularAbierta;document.getElementById('fsProg').onclick=F.programarMedios;document.getElementById('fsDiag').onclick=F.diagnostico;document.getElementById('fsCop').onclick=F.copiarRegistro;
 pintar();var el=document.getElementById('fsLog');if(el)el.textContent=F.log.slice(-80).join('\n')}
montar();setInterval(function(){montar();},1500);
autoConectar();
})();
