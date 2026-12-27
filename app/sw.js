// Keeps the whole app on the phone, so it works with no signal. FILES and VERSION
// are filled in by the build.
const VERSION = 'kml2cad-2c2a345dc9a1';
const FILES = ["./", "./dotnet/ACadSharp.wasm", "./dotnet/System.Collections.Concurrent.wasm", "./dotnet/System.Collections.NonGeneric.wasm", "./dotnet/System.Collections.Specialized.wasm", "./dotnet/System.Collections.wasm", "./dotnet/System.ComponentModel.Primitives.wasm", "./dotnet/System.ComponentModel.TypeConverter.wasm", "./dotnet/System.ComponentModel.wasm", "./dotnet/System.IO.Pipelines.wasm", "./dotnet/System.Linq.Expressions.wasm", "./dotnet/System.Linq.wasm", "./dotnet/System.Memory.wasm", "./dotnet/System.ObjectModel.wasm", "./dotnet/System.Private.CoreLib.wasm", "./dotnet/System.Private.Uri.wasm", "./dotnet/System.Private.Xml.wasm", "./dotnet/System.Runtime.InteropServices.JavaScript.wasm", "./dotnet/System.Runtime.InteropServices.wasm", "./dotnet/System.Runtime.wasm", "./dotnet/System.Text.Encoding.CodePages.wasm", "./dotnet/System.Text.Encoding.Extensions.wasm", "./dotnet/System.Text.Encodings.Web.wasm", "./dotnet/System.Text.Json.wasm", "./dotnet/System.Text.RegularExpressions.wasm", "./dotnet/System.Threading.Thread.wasm", "./dotnet/System.Threading.wasm", "./dotnet/System.Xml.ReaderWriter.wasm", "./dotnet/System.wasm", "./dotnet/dotnet.js", "./dotnet/dotnet.native.js", "./dotnet/dotnet.native.wasm", "./dotnet/dotnet.runtime.js", "./dotnet/dwgwasm.wasm", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./index.html", "./manifest.webmanifest", "./phone.js", "./py/ezdxf.whl", "./py/kml2cad.zip", "./pyodide/certifi-2026.4.22-py3-none-any.whl", "./pyodide/fonttools-4.62.1-py3-none-any.whl", "./pyodide/lxml-6.1.3-cp314-cp314-pyemscripten_2026_0_wasm32.whl", "./pyodide/numpy-2.4.6-cp314-cp314-pyemscripten_2026_0_wasm32.whl", "./pyodide/pyodide-lock.json", "./pyodide/pyodide.asm.mjs", "./pyodide/pyodide.asm.wasm", "./pyodide/pyodide.mjs", "./pyodide/pyparsing-3.3.2-py3-none-any.whl", "./pyodide/pyproj-3.7.2-cp314-cp314-pyemscripten_2026_0_wasm32.whl", "./pyodide/python_stdlib.zip", "./pyodide/typing_extensions-4.15.0-py3-none-any.whl", "./worker.js"];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION)
    .then((cache) => cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((n) => n.startsWith('kml2cad-') && n !== VERSION)
      .map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith('http')) return;
  event.respondWith(caches.match(event.request).then((kept) => kept || fetch(event.request).then((response) => {
    // Web fonts are kept the first time they are fetched.
    if (/fonts\.(googleapis|gstatic)\.com/.test(event.request.url)) {
      const copy = response.clone();
      caches.open(VERSION).then((cache) => cache.put(event.request, copy));
    }
    return response;
  })));
});
