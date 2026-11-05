// Run with Node 20: node --experimental-websocket qa-browser.js <Chrome executable>
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const fs = require("node:fs/promises");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");

const chromePath = process.argv[2];
if (!chromePath || typeof WebSocket !== "function") throw new Error("Supply a Chrome executable and enable Node's WebSocket client");
const mimeTypes = {
  ".html":"text/html; charset=utf-8", ".css":"text/css", ".js":"text/javascript",
  ".json":"application/json", ".png":"image/png", ".webp":"image/webp",
  ".ttf":"font/ttf", ".woff2":"font/woff2"
};

async function until(read, description) {
  const deadline = Date.now() + 10000;
  do {
    const value = await read();
    if (value) return value;
    await delay(30);
  } while (Date.now() < deadline);
  throw new Error("Timed out waiting for " + description);
}

async function run() {
  const tempRoot = await fs.realpath(os.tmpdir());
  const profile = await fs.mkdtemp(path.join(tempRoot, "otome-browser-qa-"));
  const server = http.createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
      const file = path.resolve(__dirname, "." + (pathname === "/" ? "/index.html" : pathname));
      const relative = path.relative(__dirname, file);
      if (relative.startsWith("..") || path.isAbsolute(relative) || relative.startsWith(".")) {
        response.writeHead(403).end();
        return;
      }
      const body = await fs.readFile(file);
      response.writeHead(200, { "Content-Type":mimeTypes[path.extname(file)] || "application/octet-stream" }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  let browser;
  let socket;
  try {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    browser = spawn(chromePath, [
      "--headless=new", "--no-first-run", "--disable-background-networking", "--remote-debugging-port=0",
      "--user-data-dir=" + profile, "about:blank"
    ], { stdio:"ignore", windowsHide:true });
    const port = await until(async () => {
      if (browser.exitCode !== null) throw new Error("Chrome exited with status " + browser.exitCode);
      return (await fs.readFile(path.join(profile, "DevToolsActivePort"), "utf8").catch(() => "")).split("\n")[0];
    }, "Chrome DevTools port");
    const tab = await until(async () => {
      const targets = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
      return targets.find(target => target.type === "page" && target.url === "about:blank");
    }, "Chrome test tab");
    socket = new WebSocket(tab.webSocketDebuggerUrl);
    await once(socket, "open");
    let sequence = 0;
    const pending = new Map();
    const pageErrors = [];
    socket.addEventListener("message", event => {
      const message = JSON.parse(event.data);
      if (message.method === "Runtime.exceptionThrown") pageErrors.push(message.params.exceptionDetails);
      pending.get(message.id)?.(message);
    });
    async function send(method, params = {}, sessionId) {
      const id = ++sequence;
      let timeout;
      try {
        const message = await new Promise((resolve, reject) => {
          pending.set(id, resolve);
          timeout = setTimeout(() => reject(new Error("DevTools timeout: " + method)), 12000);
          socket.send(JSON.stringify({ id, method, params, sessionId }));
        });
        if (message.error) throw new Error(message.error.message);
        return message.result;
      } finally {
        clearTimeout(timeout);
        pending.delete(id);
      }
    }
    async function evaluate(expression, sessionId) {
      const { result, exceptionDetails } = await send("Runtime.evaluate", {
        expression, awaitPromise:true, returnByValue:true
      }, sessionId);
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result.value;
    }
    await send("Runtime.enable");
    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width:390, height:844, deviceScaleFactor:2, mobile:true });
    await send("Emulation.setTouchEmulationEnabled", { enabled:true });
    const url = "http://127.0.0.1:" + server.address().port + "/";
    const ready = () => until(() => evaluate('!!document.querySelector("#collectionGrid .collection-empty, #collectionGrid [data-id]")'), "app startup");
    await send("Page.navigate", { url });
    try {
      await ready();
      await until(() => evaluate('performance.getEntriesByType("resource").filter(entry => new URL(entry.name).pathname === "/version.json").length >= 2'), "draft restore");
    } catch (error) {
      const page = await evaluate("({ url:location.href, title:document.title, dialog:document.querySelector('#appDialogMessage')?.textContent, scripts:[...document.scripts].map(script => script.src).filter(Boolean) })");
      throw new Error(error.message + " " + JSON.stringify({ page, pageErrors }));
    }
    await evaluate(`window.auditDb = async (name, store, mode, operation) => {
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open(name);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        return await new Promise((resolve, reject) => {
          const tx = db.transaction(store, mode);
          const request = operation(tx.objectStore(store));
          tx.oncomplete = () => resolve(request.result);
          tx.onabort = () => reject(tx.error);
        });
      } finally { db.close(); }
    };`);
    const draftTitle = () => evaluate(`auditDb("otome-record-card-state-v1", "state", "readonly", store => store.get("current")).then(record => record?.recordTitle)`);
    await evaluate(`document.querySelector("#recordTitle").textContent = "draft baseline";
      document.querySelector("#recordTitle").dispatchEvent(new Event("input", { bubbles:true }));`);
    await until(async () => await draftTitle() === "draft baseline", "initial draft write");
    await evaluate(`(async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 32;
      canvas.height = 24;
      canvas.getContext("2d").fillRect(0, 0, 32, 24);
      const image = await new Promise(resolve => canvas.toBlob(resolve));
      const input = document.querySelector("#coverInput");
      const transfer = new DataTransfer();
      transfer.items.add(new File([image], "cover.png", { type:"image/png" }));
      input.files = transfer.files;
      input.dispatchEvent(new Event("change", { bubbles:true }));
    })()`);
    await until(() => evaluate(`auditDb("otome-record-card-state-v1", "editor-projects", "readonly",
      store => store.get("current")).then(state => state?.coverOriginalSrc?.startsWith("idb-image-v1:"))`), "stored cover reference");
    const draftWithReferencePrefix = "idb-image-v1:literal text";
    await evaluate(`document.querySelector("#recordTitle").textContent = ${JSON.stringify(draftWithReferencePrefix)};
      document.querySelector("#recordTitle").dispatchEvent(new Event("input", { bubbles:true }));
      Object.defineProperty(document, "visibilityState", { configurable:true, value:"hidden" });
      document.dispatchEvent(new Event("visibilitychange"));`);
    await until(async () => await draftTitle() === draftWithReferencePrefix, "hidden draft write");
    await evaluate(`delete document.visibilityState;
      auditDb("otome-record-card-collection", "works", "readwrite",
        store => store.put({ id:"RJ10001", rj:"RJ10001", title:"Original record", tags:[] }));`);

    const dbHelper = await evaluate("auditDb.toString()");
    await send("Page.navigate", { url:url + "?audit=reload" });
    await until(() => evaluate('!!document.querySelector(\'#collectionGrid [data-id="RJ10001"]\')'), "restored collection");
    await until(() => evaluate('document.querySelector("#recordTitle")?.textContent === ' + JSON.stringify(draftWithReferencePrefix)), "restored draft");
    await until(() => evaluate('document.querySelector("#coverImage").naturalWidth === 32'), "restored cover");
    await evaluate("window.auditDb = " + dbHelper);
    await evaluate(`document.querySelector('[data-page="collection"]').click();
      document.querySelector('#collectionGrid [data-id="RJ10001"]').click();
      auditDb("otome-record-card-collection", "works", "readwrite",
        store => store.add({ id:"RJ10002", rj:"RJ10002", title:"Concurrent record", tags:[] }));`);
    const saveAs = id => evaluate(`document.querySelector("#collectionDetailRj").textContent = ${JSON.stringify(id)};
      document.querySelector("#collectionDetailSaveButton").click();`);
    const works = () => evaluate('auditDb("otome-record-card-collection", "works", "readonly", store => store.getAll())');
    await saveAs("RJ10002");
    await until(() => evaluate('!document.querySelector("#appDialogModal").hidden'), "duplicate-key error dialog");
    assert.deepEqual((await works()).map(work => [work.id, work.title]), [
      ["RJ10001", "Original record"], ["RJ10002", "Concurrent record"]
    ]);
    await evaluate('document.querySelector("#appDialogConfirmButton").click()');
    await saveAs("RJ10003");
    await until(async () => (await works()).some(work => work.id === "RJ10003"), "atomic collection rename");
    assert.deepEqual((await works()).map(work => work.id), ["RJ10002", "RJ10003"]);

    await until(() => evaluate('!document.querySelector("#appDialogModal").hidden'), "collection success dialog");
    await evaluate(`document.querySelector("#appDialogConfirmButton").click();
      const input = document.querySelector("#importDataInput");
      const transfer = new DataTransfer();
      transfer.items.add(new File(['{"type":"collection","works":[]}'], "wrong-backup.json", { type:"application/json" }));
      input.files = transfer.files;
      input.dispatchEvent(new Event("change", { bubbles:true }));`);
    await until(() => evaluate('!document.querySelector("#appDialogModal").hidden'), "invalid project import dialog");
    assert.equal(await evaluate('document.querySelector("#recordTitle").textContent'), draftWithReferencePrefix);
    assert.equal(await draftTitle(), draftWithReferencePrefix);

    await evaluate('document.querySelector("#appDialogConfirmButton").click(); document.querySelector(\'[data-page="template"]\').click()');
    for (const template of ["full", "compact", "grid9", "quick", "trio"]) {
      await evaluate(`document.querySelector('[data-template="${template}"]').click();
        if ("${template}" === "full" || "${template}" === "compact") document.querySelector("#templateAddPage").click();
        document.querySelector("#downloadButton").click();`);
      const imageReady = '(() => { const image = document.querySelector("#exportPreviewImage"); return !document.querySelector("#exportModal").hidden && image.complete && image.naturalWidth > 0; })()';
      await until(() => evaluate(imageReady), template + " mobile export");
      const dimensions = () => evaluate('(() => { const image = document.querySelector("#exportPreviewImage"); return [image.naturalWidth, image.naturalHeight]; })()');
      assert.deepEqual(await dimensions(), [1080, 1440]);
      if (template === "full" || template === "compact") {
        assert.equal(await evaluate('document.querySelector("#exportPageCount").textContent'), "02 / 02");
        await evaluate('document.querySelector("#exportPrevPage").click()');
        await until(() => evaluate(imageReady), template + " export first page");
        assert.deepEqual(await dimensions(), [1080, 1440]);
        assert.equal(await evaluate('document.querySelector("#exportPageCount").textContent'), "01 / 02");
      }
      await evaluate('document.querySelector("#modalCloseButton").click()');
    }

    await evaluate(`auditDb("otome-record-card-collection", "works", "readwrite",
      store => store.add({ id:"RJ10004", title:"Missing cover", tags:[], cover:"idb-image-v1:missing" }));`);
    await send("Page.navigate", { url:url + "?audit=backup" });
    await until(() => evaluate('!!document.querySelector(\'#collectionGrid [data-id="RJ10004"]\')'), "collection with missing cover");
    await evaluate(`window.auditBackups = [];
      const originalCreate = URL.createObjectURL;
      URL.createObjectURL = blob => {
        if (blob.type === "application/json") window.auditBackups.push(blob);
        return originalCreate.call(URL, blob);
      };
      const originalClick = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function() {
        if (!this.download?.endsWith(".json")) originalClick.call(this);
      };
      document.querySelector("#collectionExportButton").click();`);
    const backupPrompt = 'document.querySelector("#appDialogModal")?.hidden === false && document.querySelector("#appDialogMessage").textContent.includes("RJ10004")';
    await until(() => evaluate(backupPrompt), "partial backup confirmation");
    assert.equal(await evaluate("auditBackups.length"), 0);
    await evaluate('document.querySelector("#appDialogCancelButton").click(); document.querySelector("#collectionExportButton").click();');
    await until(() => evaluate(backupPrompt), "partial backup confirmation after cancellation");
    assert.equal(await evaluate("auditBackups.length"), 0);
    await evaluate('document.querySelector("#appDialogConfirmButton").click()');
    const backup = await until(() => evaluate('auditBackups[0]?.text().then(JSON.parse)'), "confirmed partial backup");
    assert.equal(backup.works.find(work => work.id === "RJ10004").cover, "");
    assert.equal(backup.works.find(work => work.id === "RJ10003").title, "Original record");

    await send("Page.addScriptToEvaluateOnNewDocument", { source:`
      if (location.search === "?audit=blocked") {
        window.auditRestoreFailure = "armed";
        const open = IDBFactory.prototype.open;
        IDBFactory.prototype.open = function(name, ...args) {
          if (name !== "otome-record-card-state-v1") return open.call(this, name, ...args);
          IDBFactory.prototype.open = open;
          window.auditRestoreFailure = "fired";
          const request = { error:new DOMException("Simulated storage interruption", "AbortError") };
          setTimeout(() => request.onerror(), 0);
          return request;
        };
      }
    ` });
    await send("Page.navigate", { url:url + "?audit=blocked" });
    await until(() => evaluate('location.search === "?audit=blocked" && window.auditRestoreFailure === "fired"'), "simulated IndexedDB read failure");
    await until(() => evaluate('document.querySelector("#appDialogModal")?.hidden === false'), "restore error dialog");
    await evaluate("window.auditDb = " + dbHelper);
    await evaluate(`document.querySelector("#recordTitle").textContent = "cannot replace stored draft";
      document.querySelector("#recordTitle").dispatchEvent(new Event("input", { bubbles:true }));`);
    await delay(250);
    assert.equal(await draftTitle(), draftWithReferencePrefix);

    const readyToEdit = 'performance.getEntriesByType("resource").filter(entry => new URL(entry.name).pathname === "/version.json").length >= 2';
    await send("Page.navigate", { url:url + "?audit=tab-a" });
    await until(() => evaluate('location.search === "?audit=tab-a" && ' + readyToEdit), "first editor tab");
    await evaluate("window.auditDb = " + dbHelper);
    const { targetId } = await send("Target.createTarget", { url:"about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten:true });
    await send("Page.enable", {}, sessionId);
    await send("Runtime.enable", {}, sessionId);
    const otherTabUrl = url + "?audit=tab-b";
    await send("Page.navigate", { url:otherTabUrl }, sessionId);
    await until(() => evaluate(readyToEdit, sessionId), "second editor tab");
    const enterTitle = (title, targetSession) => evaluate(`
      document.querySelector("#recordTitle").textContent = ${JSON.stringify(title)};
      document.querySelector("#recordTitle").dispatchEvent(new Event("input", { bubbles:true }));
    `, targetSession);
    const titleInTab = targetSession => evaluate('document.querySelector("#recordTitle")?.textContent', targetSession);
    const conflictOpen = 'document.querySelector("#appDialogModal")?.hidden === false && !document.querySelector("#appDialogLinkButton").hidden';
    await enterTitle("saved in tab A");
    await until(async () => await draftTitle() === "saved in tab A", "first tab commit");
    await enterTitle(draftWithReferencePrefix, sessionId);
    await delay(250);
    assert.equal(await evaluate(conflictOpen, sessionId), false);
    assert.equal(await draftTitle(), "saved in tab A");
    await enterTitle("unsaved in tab B", sessionId);
    await until(() => evaluate(conflictOpen, sessionId), "second tab conflict dialog");
    assert.equal(await draftTitle(), "saved in tab A");
    assert.equal(await titleInTab(sessionId), "unsaved in tab B");
    await evaluate(`window.auditDraftBackup = null;
      const originalCreate = URL.createObjectURL;
      URL.createObjectURL = blob => {
        if (blob.type.startsWith("application/json")) window.auditDraftBackup = blob;
        return originalCreate.call(URL, blob);
      };
      HTMLAnchorElement.prototype.click = () => {};
      document.querySelector("#appDialogConfirmButton").click();
    `, sessionId);
    const conflictBackup = await until(() => evaluate('window.auditDraftBackup?.text().then(JSON.parse)', sessionId), "local conflict backup");
    assert.equal(conflictBackup.data.recordTitle, "unsaved in tab B");
    await enterTitle("still local in B", sessionId);
    await delay(250);
    assert.equal(await draftTitle(), "saved in tab A");

    await send("Page.navigate", { url:otherTabUrl + "-reload-test" }, sessionId);
    await until(() => evaluate('location.search.endsWith("-reload-test") && ' + readyToEdit, sessionId), "second tab refreshed");
    assert.equal(await titleInTab(sessionId), "saved in tab A");
    await enterTitle("next save in tab A");
    await until(async () => await draftTitle() === "next save in tab A", "next first tab commit");
    await enterTitle("discard in tab B", sessionId);
    await until(() => evaluate(conflictOpen, sessionId), "conflict before reload");
    await evaluate('document.querySelector("#appDialogLinkButton").click()', sessionId);
    await until(async () => await titleInTab(sessionId) === "next save in tab A", "reload from conflict dialog");
    assert.equal(await draftTitle(), "next save in tab A");
    assert.deepEqual(pageErrors, []);
    console.log("[qa-browser] OK: draft restore, import rejection, collection rename/backup, PNG templates and two-tab conflicts");
  } finally {
    socket?.close();
    if (browser && browser.exitCode === null) {
      const exited = once(browser, "exit");
      browser.kill();
      await exited;
    }
    server.close();
    const resolvedProfile = await fs.realpath(profile);
    assert.equal(path.dirname(resolvedProfile), tempRoot);
    assert.ok(path.basename(resolvedProfile).startsWith("otome-browser-qa-"));
    await fs.rm(resolvedProfile, { recursive:true, force:true, maxRetries:4, retryDelay:200 });
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
