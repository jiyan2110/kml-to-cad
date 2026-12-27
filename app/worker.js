// The converter itself, off the main thread: Python for the drawing, .NET for DWG.
import { loadPyodide } from './pyodide/pyodide.mjs';
import { dotnet } from './dotnet/dotnet.js';

async function start() {
  const runtime = await dotnet.create();
  const { Writer } = await runtime.getAssemblyExports('dwgwasm.dll');

  const py = await loadPyodide({ indexURL: './pyodide/' });
  await py.loadPackage(['numpy', 'fonttools', 'pyparsing', 'typing-extensions', 'pyproj', 'lxml', 'certifi'],
    { messageCallback() {} });
  const bytes = async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(url + ' ' + response.status);
    return new Uint8Array(await response.arrayBuffer());
  };
  const site = py.runPython('import site; site.getsitepackages()[0]');
  py.unpackArchive(await bytes('./py/ezdxf.whl'), 'zip', { extractDir: site });
  py.unpackArchive(await bytes('./py/kml2cad.zip'), 'zip', { extractDir: site });

  const mobile = py.pyimport('kml2cad.mobile');
  mobile.use_dwg_writer((dxf) => {
    const input = dxf.toJs();
    dxf.destroy();
    const manifest = Writer.Convert(input);
    return py.toPy([py.toPy(Writer.Take()), manifest]);
  });
  return { py, mobile };
}

const ready = start();
ready.then(() => postMessage({ state: 'ready' }), (error) => postMessage({ state: 'failed', error: String(error) }));

// One job at a time, in the order asked.
let queue = Promise.resolve();
onmessage = ({ data: job }) => {
  queue = queue.then(async () => {
    try {
      const { py, mobile } = await ready;
      const input = py.toPy(new Uint8Array(job.buffer));
      try {
        if (job.op === 'inspect') {
          postMessage({ id: job.id, details: mobile.inspect(input) });
          return;
        }
        const reply = mobile.run(input, job.name, JSON.stringify(job.form));
        const [details, file] = reply.toJs();
        reply.destroy();
        postMessage({ id: job.id, details, file }, [file.buffer]);
      } finally {
        input.destroy();
      }
    } catch (error) {
      postMessage({ id: job.id, details: JSON.stringify({ error: 'The converter stopped: ' + error.message }) });
    }
  });
};
