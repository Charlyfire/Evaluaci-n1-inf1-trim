const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, firefox } = require('playwright');

const entry = path.join(__dirname, '..', 'index.html');
const origin = 'https://pdi.test';
const formats = [
  { download: 'gradesCsv', save: 'saveGradesCsv', name: 'tabla-notas-y-observaciones.csv', mime: 'text/csv', ext: '.csv' },
  { download: 'gradesDoc', save: 'saveGradesDoc', name: 'valoracion-notas-y-observaciones.doc', mime: 'application/msword', ext: '.doc' },
  { download: 'csv', save: 'saveEvidenceCsv', name: 'mi-aula-evaluacion.csv', mime: 'text/csv', ext: '.csv' }
];
const student = 'Alumna «Cloe» "Año"';
const fixture = { students: [{ id: 'demo', name: student }], records: [{
  id: 'demo-result', studentId: 'demo', blockId: 'fits', date: '2026-12-03',
  rated: true, level: 2, note: 'Probó con la caja pequeña.', trials: [],
  supplementary: { realFit: 'support' }
}] };

async function setup(browser, errors, html = entry, viewport = { width: 1280, height: 900 }) {
  const page = await browser.newPage({ acceptDownloads: true, viewport });
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => d.accept());
  await page.addInitScript(db => localStorage.setItem('mi_aula_pdi_v1', JSON.stringify(db)), fixture);
  const outbound = [];
  await page.route('**/*', route => {
    if(route.request().url() === origin + '/') {
      return route.fulfill({ contentType: 'text/html', body: fs.readFileSync(html, 'utf8') });
    }
    const url = route.request().url();
    if(/^https?:/.test(url)) outbound.push(url);
    return route.abort();
  });
  await page.clock.setFixedTime(new Date('2026-12-03T12:00:00Z'));
  await page.goto(origin);
  await page.click('#teacherBtn');
  return { page, outbound };
}
async function download(page, id, name) {
  const pending = page.waitForEvent('download', { timeout: 5000 });
  await page.locator('#' + id).click();
  const file = await pending;
  assert.equal(file.suggestedFilename(), name);
  return fs.readFileSync(await file.path());
}
async function status(page, match) {
  await page.waitForFunction(text => document.querySelector('#exportStatus').textContent.includes(text), match);
}
async function unsupported(browser, errors, label) {
  const { page, outbound } = await setup(browser, errors, entry, { width: 390, height: 840 });
  if(label === 'sin selector simulado') await page.evaluate(() => { window.showSaveFilePicker = undefined; });
  assert.equal(await page.evaluate(() => typeof window.showSaveFilePicker), 'undefined');
  for(const f of formats) {
    const button = page.locator('#' + f.save);
    const box = await button.boundingBox();
    assert.ok(box.height >= 48 && box.x >= 0 && box.x + box.width <= 390, 'El botón táctil cabe en móvil');
    const fallback = await download(page, f.save, f.name);
    await status(page, 'Descargas y cópialo a la memoria USB');
    assert.doesNotMatch(await page.locator('#exportStatus').textContent(), /Archivo guardado/);
    const ordinary = await download(page, f.download, f.name);
    assert.deepEqual(fallback, ordinary);
    assert.equal(await page.locator('#exportStatus').textContent(), '');
  }
  assert.deepEqual(outbound, []);
  await page.close();
  console.log('OK: ' + label + ', descargas convencionales y botones táctiles');
}
(async () => {
  const errors = [];
  const browser = await chromium.launch({
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}),
    headless: true, args: ['--no-sandbox']
  });
  try {
    const { page, outbound } = await setup(browser, errors);
    const files = [];
    for(const f of formats) {
      const file = await download(page, f.download, f.name);
      files.push(file);
      assert.deepEqual([...file.subarray(0, 3)], [239, 187, 191], 'Mantiene la marca UTF-8');
      assert.match(file.toString('utf8'), /Alumna «Cloe»/);
      assert.match(file.toString('utf8'), /Probó con la caja pequeña/);
    }
    const backup = await download(page, 'backup', 'mi-aula-copia.json');
    assert.equal(JSON.parse(backup.toString('utf8').replace(/^\uFEFF/, '')).students[0].name, student);
    if(process.env.PDI_BASELINE_HTML) {
      const before = await setup(browser, errors, process.env.PDI_BASELINE_HTML);
      for(const [i, f] of formats.entries()) {
        assert.deepEqual(files[i], await download(before.page, f.download, f.name));
      }
      assert.deepEqual(backup, await download(before.page, 'backup', 'mi-aula-copia.json'));
      await before.page.close();
      console.log('OK: CSV, Word, evidencias y JSON idénticos byte a byte a la versión anterior');
    }
    // Stub only the native system dialog; Chromium writes the resulting Blob to a real local file handle.
    await page.evaluate(() => {
      window.showSaveFilePicker = async options => {
        window.pdiOptions = options;
        assertActivation();
        const root = await navigator.storage.getDirectory();
        return root.getFileHandle('usb-ejemplo-' + options.suggestedName, { create: true });
      };
      function assertActivation() { if(!navigator.userActivation.isActive) throw Error('Picker sin gesto'); }
    });
    for(const [i, f] of formats.entries()) {
      await page.locator('#' + f.save).click();
      await status(page, 'Archivo guardado: usb-ejemplo-' + f.name);
      const saved = await page.evaluate(async name => {
        const root = await navigator.storage.getDirectory();
        const file = await (await root.getFileHandle('usb-ejemplo-' + name)).getFile();
        return { options: window.pdiOptions, bytes: Array.from(new Uint8Array(await file.arrayBuffer())) };
      }, f.name);
      assert.equal(saved.options.suggestedName, f.name);
      assert.deepEqual(saved.options.types[0].accept[f.mime], [f.ext]);
      assert.deepEqual(Buffer.from(saved.bytes), files[i]);
    }
    let unexpectedDownloads = 0;
    page.on('download', () => ++unexpectedDownloads);
    await page.evaluate(() => {
      window.showSaveFilePicker = async () => { throw new DOMException('Cancelado', 'AbortError'); };
    });
    await page.click('#saveGradesCsv');
    assert.equal(await page.locator('#exportStatus').textContent(), '');
    assert.equal(unexpectedDownloads, 0);
    for(const stage of ['create', 'write', 'close']) {
      await page.evaluate(stage => {
        window.abortedStream = false;
        window.showSaveFilePicker = async () => ({
          name: 'USB.csv', createWritable: async () => {
            if(stage === 'create') throw new DOMException('Sin permisos','NotAllowedError');
            return {
              write: async () => { if(stage === 'write') throw new DOMException('Sin espacio','QuotaExceededError'); },
              close: async () => { if(stage === 'close') throw new DOMException('USB extraído','AbortError'); },
              abort: async () => { window.abortedStream = true; }
            };
          }
        });
      }, stage);
      await page.click('#saveGradesCsv');
      await status(page, 'No se pudo guardar');
      assert.doesNotMatch(await page.locator('#exportStatus').textContent(), /Archivo guardado/);
      assert.equal(await page.evaluate(() => window.abortedStream), stage !== 'create');
      assert.equal(unexpectedDownloads, 0);
    }
    await page.evaluate(() => {
      window.showSaveFilePicker = async () => ({
        name: 'Pendiente.csv', createWritable: async () => ({
          write: async () => {},
          close: () => new Promise(resolve => { window.finishWriting = resolve; })
        })
      });
    });
    await page.click('#saveGradesCsv');
    await page.waitForFunction(() => typeof window.finishWriting === 'function');
    assert.equal(await page.locator('#exportStatus').textContent(), '');
    await page.evaluate(() => window.finishWriting());
    await status(page, 'Archivo guardado: Pendiente.csv');
    await page.evaluate(() => {
      window.showSaveFilePicker = async () => { throw new DOMException('Bloqueado','SecurityError'); };
    });
    assert.deepEqual(await download(page, 'saveGradesCsv', formats[0].name), files[0]);
    await status(page, 'Descargas y cópialo a la memoria USB');
    assert.deepEqual(outbound, []);
    console.log('OK: escritura local, espera al cierre, cancelación, errores, permisos y formatos');
    await unsupported(browser, errors, 'sin selector simulado');
    if(process.env.PDI_TEST_FIREFOX === '1') {
      const ff = await firefox.launch({ headless: true });
      try { await unsupported(ff, errors, 'Firefox sin selector'); }
      finally { await ff.close(); }
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
