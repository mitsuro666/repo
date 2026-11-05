#!/usr/bin/env node
const fs = require("fs");
const assert = require("assert");

const source = fs.readFileSync("js/app.js", "utf8");

assert.match(source, /document\.addEventListener\("compositionstart",[\s\S]*fullFieldComposing\.add\(target\)/);
assert.match(source, /document\.addEventListener\("compositionend",[\s\S]*fullFieldComposing\.delete\(target\)/);
assert.match(source, /if \(!tag \|\| fullFieldComposing\.has\(tag\)\) return;/);

function extractFunction(name) {
  const marker = "function " + name + "(";
  const functionStart = source.indexOf(marker);
  if (functionStart < 0) throw new Error("Function not found: " + name);
  const start = source.slice(Math.max(0, functionStart - 6), functionStart) === "async "
    ? functionStart - 6
    : functionStart;
  const signatureEnd = source.indexOf(") {", functionStart + marker.length);
  if (signatureEnd < 0) throw new Error("Function body not found: " + name);
  const bodyStart = signatureEnd + 2;
  let depth = 0;
  let quote = "";
  let escaped = false;
  let lineComment = false;
  let blockComment = false;
  for (let index = bodyStart; index < source.length; index += 1) {
    const character = source[index];
    const next = source[index + 1];
    if (lineComment) {
      if (character === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      if (character === "*" && next === "/") {
        blockComment = false;
        index += 1;
      }
      continue;
    }
    if (quote) {
      if (escaped) escaped = false;
      else if (character === "\\") escaped = true;
      else if (character === quote) quote = "";
      continue;
    }
    if (character === "/" && next === "/") {
      lineComment = true;
      index += 1;
      continue;
    }
    if (character === "/" && next === "*") {
      blockComment = true;
      index += 1;
      continue;
    }
    if (character === '"' || character === "'" || character === "`") {
      quote = character;
      continue;
    }
    if (character === "{") depth += 1;
    if (character === "}") {
      depth -= 1;
      if (depth === 0) return source.slice(start, index + 1);
    }
  }
  throw new Error("Unterminated function: " + name);
}

function loadFunctions(names, setup = "") {
  const declarations = names.map(extractFunction).join("\n");
  return new Function(setup + "\n" + declarations + "\nreturn { " + names.join(", ") + " }; ")();
}

const core = loadFunctions([
  "isRecordObject",
  "parseStoredStringArray",
  "normalizeCardDateValue",
  "normalizeReleaseDateValue",
  "normalizeContinuationPageState",
  "normalizeImportedData",
  "calculateDiscountPercent",
  "calculateCurrentPriceFromDiscount",
  "normalizeWorkno",
  "parseBatchTemplateRjs",
  "collectionPaginationItems"
]);

assert.strictEqual(core.isRecordObject({}), true);
assert.strictEqual(core.isRecordObject([]), false);
assert.strictEqual(core.isRecordObject(null), false);

assert.deepStrictEqual(core.parseStoredStringArray('["剧情","声优"]'), ["剧情", "声优"]);
assert.deepStrictEqual(core.parseStoredStringArray('["剧情",1,null]'), ["剧情"]);
assert.deepStrictEqual(core.parseStoredStringArray("{}"), []);
assert.deepStrictEqual(core.parseStoredStringArray("not-json"), []);

const currentDraft = { recordTitle:"draft", continuationPages:{}, tags:[] };
const normalizeImport = data => core.normalizeImportedData(data, currentDraft);
assert.deepStrictEqual(normalizeImport({ recordTitle:"A" }), { recordTitle:"A" });
assert.deepStrictEqual(normalizeImport({ data:{ recordTitle:"A" } }), { recordTitle:"A" });
assert.deepStrictEqual(normalizeImport({ app:"otome-record-card", version:1, data:{ jpTitle:"old" } }), { jpTitle:"old" });
assert.strictEqual(normalizeImport([]), null);
assert.strictEqual(normalizeImport({ data:[] }), null);
assert.strictEqual(normalizeImport({ data:null }), null);
assert.strictEqual(normalizeImport({}), null);
assert.strictEqual(normalizeImport({ type:"collection", works:[] }), null);
assert.strictEqual(normalizeImport({ app:"otome-record-card", version:2, data:{ recordTitle:"A" } }), null);
assert.strictEqual(normalizeImport({ recordTitle:"A", continuationPages:[] }), null);
assert.strictEqual(normalizeImport({ recordTitle:"A", tags:{} }), null);

assert.deepStrictEqual(
  core.normalizeContinuationPageState({ current:99, pages:["一", { text:"二" }, null] }),
  { current:3, pages:["一", "二", ""] }
);
assert.deepStrictEqual(core.normalizeContinuationPageState({ current:-4, pages:"bad" }), { current:0, pages:[] });
assert.deepStrictEqual(core.normalizeContinuationPageState({ current:1.9, pages:["one", "two"] }), { current:1, pages:["one", "two"] });

const compactSnapshot = loadFunctions([
  "isRecordObject",
  "normalizeContinuationPageState",
  "normalizeCompactContinuationPageState",
  "readCompactContinuationSnapshot"
], `
  const COMPACT_CONTINUATION_STORAGE_KEY = "test";
  const localStorage = { getItem:() => globalThis.__qaCompactSnapshotValue };
`);
globalThis.__qaCompactSnapshotValue = "[]";
assert.strictEqual(compactSnapshot.readCompactContinuationSnapshot(), null);
globalThis.__qaCompactSnapshotValue = '{"current":1,"pages":["续页"]}';
assert.deepStrictEqual(compactSnapshot.readCompactContinuationSnapshot(), {
  current:1, pages:["续页"], singleColumnPages:[true]
});
delete globalThis.__qaCompactSnapshotValue;

assert.strictEqual(core.normalizeCardDateValue("2026年08月30日"), "2026-08-30");
assert.strictEqual(core.normalizeReleaseDateValue("202608"), "2026/08");
assert.strictEqual(core.calculateDiscountPercent("1000", "750"), "25");
assert.strictEqual(core.calculateCurrentPriceFromDiscount("1000", "25"), "750");
assert.strictEqual(core.calculateDiscountPercent("0", "0"), "");

assert.deepStrictEqual(core.parseBatchTemplateRjs("123, RJ123；BJ456 RJ123 bad"), {
  rjs:["RJ123", "BJ456"], invalid:["bad"], duplicates:["RJ123", "RJ123"]
});
assert.deepStrictEqual(core.collectionPaginationItems(10, 1, 1), [1, 2, 3, "ellipsis", 10]);
assert.deepStrictEqual(core.collectionPaginationItems(10, 5, 1), [1, "ellipsis", 4, 5, 6, "ellipsis", 10]);
assert.deepStrictEqual(core.collectionPaginationItems(10, 10, 1), [1, "ellipsis", 8, 9, 10]);

const storage = loadFunctions([
  "isRecordObject",
  "splitStoredState",
  "mergeStoredState"
], `
  const STORAGE_SCHEMA_VERSION = 2;
  const STATE_SETTINGS_FIELDS = ["template", "theme"];
  const STATE_EDITOR_FIELDS = ["coverSrc"];
`);

const split = storage.splitStoredState({ template:"full", theme:"x", coverSrc:"image", recordTitle:"title" });
assert.strictEqual(split.draft.recordTitle, "title");
assert.strictEqual(split.settings.template, "full");
assert.strictEqual(split.editorProject.coverSrc, "image");
assert.deepStrictEqual(storage.mergeStoredState([], {}, {}), null);
assert.deepStrictEqual(storage.mergeStoredState({ storageSchemaVersion:2, recordTitle:"x" }, [], null), {
  storageSchemaVersion:2, recordTitle:"x"
});

const images = loadFunctions([
  "mapStateImageValues",
  "collectStoredImageReferences"
], 'const STATE_IMAGE_REFERENCE_PREFIX = "idb-image-v1:";\n' + source.match(/const STATE_IMAGE_FIELDS = new Set\(\[[\s\S]+?\]\);/)[0]);

const statePersistence = loadFunctions([
  "isStorageQuotaError",
  "isTransientStorageError",
  "persistState"
], `
  const STORAGE_KEY = "legacy";
  const STATE_STORAGE_MODE_KEY = "mode";
  const STATE_STORAGE_MODE_INDEXED_DB = "indexeddb";
  const COMPACT_CONTINUATION_STORAGE_KEY = "compact";
  const STORAGE_SCHEMA_VERSION = 2;
  let stateUsesIndexedDb = true;
  let stateSaveDeferredUntilVisible = false;
  let stateDraftConflict = false;
  let stateDraftSnapshot = null;
  const stateRestoreComplete = true;
  const showDraftConflict = () => { globalThis.__qaDraftConflicts += 1; };
  const localStorage = { getItem:() => null, setItem() {}, removeItem() {} };
  const document = { visibilityState:"hidden" };
  const serializeStateImageReferences = async state => state;
  const writeStateToIndexedDb = state => globalThis.__qaWriteState(state);
  const scheduleStoredImageGarbageCollection = () => {};
`);

const imageCleanup = loadFunctions([
  "collectStoredImageReferences",
  "liveStoredImageReferences",
  "garbageCollectStoredImages",
  "clearRebuildableImageCache"
], `
  const STATE_IMAGE_REFERENCE_PREFIX = "idb-image-v1:";
  const STORED_IMAGE_GC_GRACE_MS = 1;
  const collectionStorageReadyForGc = true;
  const readStateFromIndexedDb = async () => ({ cover:"idb-image-v1:committed" });
  const collectionStoredImageReferencesReader = async () => ["idb-image-v1:collection"];
  const storedImageDataUrlByReference = new Map();
  const storedImageReferenceByDataUrl = new Map();
  const IMAGE_DB_STORE = "images";
  const IMAGE_DB_META_STORE = "image-meta";
  const keys = ["committed", "pending", "collection", "orphan"].map(key => STATE_IMAGE_REFERENCE_PREFIX + key);
  const storedImageKeysAndMetadata = async () => ({
    imageKeys:keys, metaKeys:keys,
    metadata:new Map(keys.map(key => [key, { createdAt:1, cache:true, rebuildUrl:"https://example.invalid" }]))
  });
  const openImageDatabase = async () => ({
    close() {},
    transaction() {
      const tx = {
        objectStore: name => ({ delete: key => globalThis.__qaImageDeletes.push([name, key]) })
      };
      queueMicrotask(() => tx.oncomplete());
      return tx;
    }
  });
`);

const coverMigration = loadFunctions(["migrateGridCoversToCompact"], `
  const cell = index => ({ querySelector:() => ({
    getAttribute:() => globalThis.__qaCovers[index],
    setAttribute:(_, value) => { globalThis.__qaCovers[index] = value; }
  }) });
  const grid9CellEditors = [cell(0)];
  const quickCellEditors = [cell(1)];
  const trioCellEditors = [cell(2)];
  const grid9CoverStorageDataUrl = src => globalThis.__qaCompactCover(src);
  const saveState = async () => { globalThis.__qaCoverSaves += 1; };
`);

const remoteRequests = loadFunctions(["fetchWithTimeout"], `
  const window = {
    setTimeout: callback => { globalThis.__qaRequestDeadline = callback; return 1; },
    clearTimeout: () => { delete globalThis.__qaRequestDeadline; }
  };
  const fetch = (_, { signal }) => globalThis.__qaRemoteResponse(signal);
`);

(async () => {
  const mapped = await images.mapStateImageValues({
    cover:"data:image/png;base64,AA",
    reviewText:"idb-image-v1:literal text",
    tags:["data:image/png;base64,not an image"],
    stickerSources:[{ localSrc:"idb-image-v1:sticker" }],
    standaloneEditorUndoStack:[{ whiteFog:"idb-image-v1:mask" }]
  }, async (value) => "mapped:" + value);
  assert.deepStrictEqual(mapped, {
    cover:"mapped:data:image/png;base64,AA",
    reviewText:"idb-image-v1:literal text",
    tags:["data:image/png;base64,not an image"],
    stickerSources:[{ localSrc:"mapped:idb-image-v1:sticker" }],
    standaloneEditorUndoStack:[{ whiteFog:"mapped:idb-image-v1:mask" }]
  });
  assert.deepStrictEqual(
    Array.from(images.collectStoredImageReferences({ a:"idb-image-v1:one", b:["idb-image-v1:two", "x"] })).sort(),
    ["idb-image-v1:one", "idb-image-v1:two"]
  );
  const writes = [];
  globalThis.__qaWriteState = async state => { writes.push(state); };
  assert.strictEqual(await statePersistence.persistState({ recordTitle:"hidden draft" }), true);
  assert.deepStrictEqual(writes, [{ recordTitle:"hidden draft", storageSchemaVersion:2 }]);
  globalThis.__qaWriteState = async () => { assert.fail("write for an unchanged draft"); };
  assert.strictEqual(await statePersistence.persistState({ recordTitle:"hidden draft" }), true);
  globalThis.__qaWriteState = async () => { throw new DOMException("Suspended", "AbortError"); };
  assert.strictEqual(await statePersistence.persistState({ recordTitle:"unsaved draft" }), false);
  globalThis.__qaDraftConflicts = 0;
  globalThis.__qaWriteState = async () => {
    throw Object.assign(new Error("Concurrent write"), { name:"DraftConflictError" });
  };
  assert.strictEqual(await statePersistence.persistState({ recordTitle:"conflicting draft" }), false);
  assert.strictEqual(globalThis.__qaDraftConflicts, 1);
  globalThis.__qaWriteState = async () => { assert.fail("write after draft conflict"); };
  assert.strictEqual(await statePersistence.persistState({ recordTitle:"queued conflicting draft" }), false);
  assert.strictEqual(globalThis.__qaDraftConflicts, 1);
  delete globalThis.__qaDraftConflicts;
  delete globalThis.__qaWriteState;
  const pendingState = { cover:"idb-image-v1:pending" };
  globalThis.__qaImageDeletes = [];
  assert.deepStrictEqual(await imageCleanup.garbageCollectStoredImages(pendingState, true), { deleted:1, kept:3 });
  assert.deepStrictEqual(globalThis.__qaImageDeletes.splice(0), [
    ["images", "idb-image-v1:orphan"], ["image-meta", "idb-image-v1:orphan"]
  ]);
  assert.strictEqual(await imageCleanup.clearRebuildableImageCache(pendingState), 1);
  assert.deepStrictEqual(globalThis.__qaImageDeletes, [["images", "idb-image-v1:orphan"]]);
  delete globalThis.__qaImageDeletes;
  globalThis.__qaCovers = ["grid old", "quick old", "data:image/jpeg;original"];
  globalThis.__qaCoverSaves = 0;
  const compressed = [];
  globalThis.__qaCompactCover = async src => {
    compressed.push(src);
    if (src === "grid old") globalThis.__qaCovers[0] = "user replacement";
    return "data:image/jpeg;" + src;
  };
  await coverMigration.migrateGridCoversToCompact();
  assert.deepStrictEqual(compressed, ["grid old", "quick old"]);
  assert.deepStrictEqual(globalThis.__qaCovers, ["user replacement", "data:image/jpeg;quick old", "data:image/jpeg;original"]);
  assert.strictEqual(globalThis.__qaCoverSaves, 1);
  await coverMigration.migrateGridCoversToCompact();
  assert.strictEqual(globalThis.__qaCoverSaves, 2);
  await coverMigration.migrateGridCoversToCompact();
  assert.strictEqual(globalThis.__qaCoverSaves, 2);
  delete globalThis.__qaCovers;
  delete globalThis.__qaCoverSaves;
  delete globalThis.__qaCompactCover;
  let bodyStarted;
  const readingBody = new Promise(resolve => { bodyStarted = resolve; });
  globalThis.__qaRemoteResponse = async signal => ({
    ok:true,
    json:() => new Promise((_, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { once:true });
      bodyStarted();
    })
  });
  const stalledBody = remoteRequests.fetchWithTimeout("https://example.invalid", response => response.json());
  const aborted = assert.rejects(stalledBody, { name:"AbortError" });
  await readingBody;
  globalThis.__qaRequestDeadline();
  await aborted;
  assert.strictEqual(globalThis.__qaRequestDeadline, undefined);
  globalThis.__qaRemoteResponse = async () => ({ ok:false, status:503 });
  await assert.rejects(remoteRequests.fetchWithTimeout("https://example.invalid", () => assert.fail("read non-OK body")), /HTTP 503/);
  globalThis.__qaRemoteResponse = async () => ({ ok:true, json:async () => ({ ok:true }) });
  assert.deepStrictEqual(await remoteRequests.fetchWithTimeout("https://example.invalid", response => response.json()), { ok:true });
  assert.strictEqual(globalThis.__qaRequestDeadline, undefined);
  delete globalThis.__qaRemoteResponse;
  console.log("[qa-tests] OK: all assertions passed");
})().catch((error) => {
  console.error(error && error.stack || error);
  process.exit(1);
});
