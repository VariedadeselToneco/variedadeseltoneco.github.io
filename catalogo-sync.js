/* catalogo-sync.js - Catálogo con los precios vivos de GOA.
   - Productos y precios: Firestore `listas/toneco` (lo publica GOA solo, lectura pública).
   - Solo salen los que GOA marca con existencia (x[5] = 1); los que están en 0 se ocultan.
   - Categoría: la que manda GOA en la lista (x[4]); si no viene, el diccionario del
     catálogo (catalogo-categorias.js); si tampoco, se agrupa en NUEVOS.
   - Precio al mayor: pestaña Mayor del Google Sheet publicado (no vive en GOA). */
(function () {
  var FS_KEY = 'AIzaSyDeWewWGToWWBaFbIhHq9zQCPjVAD37E5s';
  var FS_URL = 'https://firestore.googleapis.com/v1/projects/goa-business-a308f/databases/(default)/documents/listas/toneco?key=' + FS_KEY;
  var SHEET = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTnIxShBMRhOYPdlLhfik4Lz9vfCm3Aw_hpEgtGJNAmuD4fjEjbxEcHa4BMZBGQ642e0Nqx2LSM9cfV/pub';
  var URL_MAYOR = SHEET + '?gid=1972859874&single=true&output=csv';
  var MAYOR = 'PRECIO AL MAYOR', NUEVOS = 'NUEVOS';

  function norm(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
  }
  function num(s) {
    s = String(s == null ? '' : s).replace(/[^\d.,-]/g, '');
    if (!s) return NaN;
    var lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
    if (lc > -1 && ld > -1) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (lc > -1) s = s.replace(',', '.');
    return parseFloat(s);
  }
  function hid(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return 100000 + (Math.abs(h) % 900000);
  }
  function parseCSV(text) {
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cur); rows.push(row); row = []; cur = '';
      } else cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  function find(hs) {
    for (var k = 1; k < arguments.length; k++) {
      for (var j = 0; j < hs.length; j++) if (hs[j].indexOf(arguments[k]) > -1) return j;
    }
    return -1;
  }
  function table(rows, need) {
    for (var i = 0; i < Math.min(rows.length, 40); i++) {
      var c = need(rows[i].map(norm));
      if (c) return { c: c, data: rows.slice(i + 1) };
    }
    return null;
  }
  function tic(url) {
    return url + (url.indexOf('?') > -1 ? '&' : '?') + 't=' + Math.floor(Date.now() / 60000);
  }
  function getJSON(url) {
    return fetch(tic(url), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function getCSV(url) {
    return fetch(tic(url), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(parseCSV);
  }

  /* Lista viva de GOA: {p:[[id,nombre,precioUS$,codigos,categoria,hay(1/0)],...], tasa, t} */
  function leerFirestore(doc) {
    var f = (doc && doc.fields) || {};
    var raw = f.p && f.p.stringValue;
    if (!raw) throw new Error('La lista de GOA no trae productos');
    var p = JSON.parse(raw);
    if (!Array.isArray(p) || !p.length) throw new Error('La lista de GOA está vacía');
    return p;
  }

  /* Nombres cortos o viejos que usa GOA para las categorías del catálogo */
  var ALIAS = { 'CONFITERIA': 'GOLOSINAS Y TONECURAS', 'GOLOSINAS': 'GOLOSINAS Y TONECURAS', 'HP': 'HIGIENE PERSONAL Y HOGAR',
    'HIGIENE': 'HIGIENE PERSONAL Y HOGAR', 'LIMPIEZA': 'HIGIENE PERSONAL Y HOGAR', 'NEVERA': 'CHARCUTERIA', 'GRANOS': 'VIVERES',
    'SALSAS': 'VIVERES', 'FERRETERIA': 'VARIEDADES Y FERRETERIA', 'VARIEDADES': 'VARIEDADES Y FERRETERIA', 'MASCOTAS': 'COMIDA PARA ANIMALES' };
  /* Categoría publicada por GOA (si es una de las del catálogo) o la del diccionario */
  function catClave(valor, claves) {
    var k = norm(valor);
    if (ALIAS[k]) k = ALIAS[k];
    return k && claves[k] && k !== norm(MAYOR) && k !== norm(NUEVOS) ? claves[k] : '';
  }
  function categoriaDe(nombre, catGoa, claves) {
    var c = catClave(catGoa, claves);
    if (c) return c;
    try {
      if (window.catCatalogoDe) c = catClave(window.catCatalogoDe(nombre), claves);
    } catch (e) {}
    return c || '';
  }

  function productosDeGoa(lista, claves, idByName) {
    var prods = [], seen = {};
    lista.forEach(function (x) {
      if (!Array.isArray(x)) return;
      var name = String(x[1] || '').trim(), price = +x[2];
      if (!name || !(price > 0)) return;
      if (x.length > 5 && x[5] === 0) return;   // GOA dice que no hay existencia: no sale en el catálogo
      var key = norm(name);
      if (!key || seen[key]) return;
      seen[key] = true;
      prods.push({
        id: idByName[key] || hid(key),
        cat: categoriaDe(name, x[4], claves) || NUEVOS,
        name: name,
        price: Math.round(price * 100) / 100
      });
    });
    return prods;
  }

  function sincronizar() {
    var grid = document.getElementById('categories-grid');
    if (grid) grid.innerHTML = '<p class="col-span-2 text-center text-slate-400 text-sm py-10">Cargando catálogo...</p>';

    Promise.all([
      getJSON(FS_URL),
      getCSV(URL_MAYOR).catch(function () { return null; })
    ]).then(function (res) {
      var lista = leerFirestore(res[0]), may = res[1];

      // Categorías válidas del catálogo (las que existen como tarjetas)
      var claves = {};
      Object.keys(categoriesData).forEach(function (k) { claves[norm(k)] = k; });
      // Memoria de ids por nombre para conservar el carrito y los productos por peso
      var idByName = {};
      initialProducts.forEach(function (p) { if (p.cat !== MAYOR) idByName[norm(p.name)] = p.id; });

      var prods = productosDeGoa(lista, claves, idByName);

      // Precio al mayor: sigue viviendo en el Google Sheet
      var mayor = null;
      var tm = may && table(may, function (hs) {
        var n = find(hs, 'NOMBRE', 'PRODUCTO', 'DESCRIP'), p = find(hs, 'MAXIMO', 'VENTA', 'PRECIO');
        return n > -1 && p > -1 ? { n: n, p: p } : null;
      });
      if (tm) {
        mayor = [];
        tm.data.forEach(function (r) {
          var name = String(r[tm.c.n] || '').trim(), price = num(r[tm.c.p]);
          if (!name || !(price > 0)) return;
          mayor.push({ id: idByName[norm(name)] || hid(norm(name)), cat: MAYOR, name: name, price: price });
        });
      } else {
        mayor = rawProducts.filter(function (p) { return p.cat === MAYOR; });
      }

      rawProducts = mayor.concat(prods);
      if (prods.some(function (p) { return p.cat === NUEVOS; })) categoriesData[NUEVOS] = { icon: 'fa-star' };
      else delete categoriesData[NUEVOS];

      Object.keys(cart).forEach(function (id) {
        var p = rawProducts.find(function (x) { return x.id === +id; });
        if (p) cart[id].product = p; else delete cart[id];
      });

      try {
        saveProductsToStorage();
        localStorage.setItem('toneco_products_ver', CATALOG_VERSION);
      } catch (e) {}

      avisarCambios(prods);
      populateAdminCategories();
      renderCategoriesGrid();
      updateCartUI();
      if (currentCategory && categoriesData[currentCategory]) selectCategory(currentCategory);
      else if (currentCategory) showCategoriesView();
      console.log('Catálogo sincronizado con GOA:', prods.length, 'productos +', mayor.length, 'al mayor');
    }).catch(function (e) {
      console.warn('No se pudo sincronizar con GOA, se usa la lista guardada:', e);
      renderCategoriesGrid();
    });
  }

  /* Aviso "Catálogo actualizado": compara con lo que el cliente vio la última vez */
  function avisarCambios(prods) {
    try {
      var KEY = 'toneco_visto', antes = JSON.parse(localStorage.getItem(KEY) || 'null'), ahora = {};
      prods.forEach(function (p) { ahora[norm(p.name)] = Math.round(p.price * 100); });
      localStorage.setItem(KEY, JSON.stringify(ahora));
      if (!antes) return;
      var nuevos = 0, precios = 0;
      Object.keys(ahora).forEach(function (k) {
        if (!(k in antes)) nuevos++; else if (antes[k] !== ahora[k]) precios++;
      });
      if (!nuevos && !precios) return;
      var t = [];
      if (nuevos) t.push(nuevos + (nuevos === 1 ? ' producto nuevo' : ' productos nuevos'));
      if (precios) t.push(precios + (precios === 1 ? ' precio actualizado' : ' precios actualizados'));
      var d = document.createElement('div');
      d.setAttribute('role', 'status');
      d.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:60;max-width:92vw;background:linear-gradient(90deg,#317baa,#f59e0b);color:#fff;padding:10px 16px;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:600 14px/1.35 system-ui,sans-serif;text-align:center;transition:opacity .4s';
      d.innerHTML = '🆕 <b>Catálogo actualizado</b><br><span style="font-weight:500;font-size:13px">' + t.join(' · ') + '</span>';
      d.onclick = function () { d.remove(); };
      document.body.appendChild(d);
      setTimeout(function () { d.style.opacity = '0'; setTimeout(function () { d.remove(); }, 450); }, 7000);
    } catch (e) {}
  }

  function start() { setTimeout(sincronizar, 0); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
