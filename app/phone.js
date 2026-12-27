// Connects the app page to the converter running on this phone.
(function () {
  var waiting = new Map(), next = 0, worker, lastUrl;
  var status = document.getElementById('engine-status');

  function begin() {
    status.textContent = 'Getting the converter ready…';
    worker = new Worker('./worker.js', { type: 'module' });
    worker.onmessage = function (event) {
      var message = event.data;
      if (message.state === 'ready') { status.textContent = 'Ready. Works without internet.'; return; }
      if (message.state === 'failed') {
        status.textContent = 'The converter could not start. Check your connection and reopen the app.';
        console.error(message.error);
        return;
      }
      var done = waiting.get(message.id);
      waiting.delete(message.id);
      if (done) done(message);
    };
  }

  async function post(url, body) {
    var upload = body.get('file');
    if (upload.size > 50 * 1024 * 1024) throw new Error('That file is over 50 MB, too large to convert on a phone.');
    var job = { id: ++next, op: url === '/api/inspect' ? 'inspect' : 'convert',
                name: upload.name, buffer: await upload.arrayBuffer(), form: {} };
    body.forEach(function (value, key) { if (key !== 'file') job.form[key] = value; });
    var message = await new Promise(function (resolve) {
      waiting.set(job.id, resolve);
      worker.postMessage(job, [job.buffer]);
    });
    var out = JSON.parse(message.details);
    if (out.error) throw new Error(out.error);
    if (message.file) {
      if (lastUrl) URL.revokeObjectURL(lastUrl);
      out.file = new File([message.file], out.filename, { type: 'application/octet-stream' });
      out.url = lastUrl = URL.createObjectURL(out.file);
    }
    return out;
  }

  /* Where the phone allows it, hand the drawing to the share sheet (Files, WhatsApp, mail). */
  function deliver(link, out) {
    if (!(navigator.canShare && navigator.canShare({ files: [out.file] }))) return;
    link.textContent = 'Save or share ' + out.filename;
    link.onclick = async function (event) {
      event.preventDefault();
      try { await navigator.share({ files: [out.file] }); }
      catch (error) {
        if (error.name === 'AbortError') return;  /* the person closed the sheet */
        link.onclick = null;
        link.textContent = 'Download ' + out.filename;
      }
    };
  }

  window.kml2cadPhone = { post: post, deliver: deliver };
  begin();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(console.error);
})();
