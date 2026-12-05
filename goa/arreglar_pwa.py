#!/usr/bin/env python3
"""Correr SIEMPRE después de copiar una versión nueva de GOA a goa/index.html.
El build de GOA trae el manifiesto pegado dentro de la página (data:...) y Chrome en
Android no puede instalar la app así. Esto lo cambia por manifest.webmanifest y
registra sw.js (modo sin internet).   uso: python3 goa/arreglar_pwa.py"""
import os, re
f = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'index.html')
s = open(f, encoding='utf-8').read()
s = re.sub(r'<link rel="manifest" href="data:application/manifest\+json;base64,[^"]+">',
           '<link rel="manifest" href="manifest.webmanifest">', s)
reg = '<script>if("serviceWorker" in navigator&&location.protocol==="https:")addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});</script>\n'
if 'register("sw.js")' not in s:
    i = s.rindex('</body>'); s = s[:i] + reg + s[i:]
open(f, 'w', encoding='utf-8').write(s)
print('ok: manifiesto', 'manifest.webmanifest' in s, '| sw', 'register("sw.js")' in s)
