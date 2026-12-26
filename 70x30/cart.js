(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const cn = (...codes) => String.fromCharCode(...codes);
  const CART_KEY = 'dlsite-intersection-20261225-cart-v1';
  const PURCHASED_KEY = 'dlsite-intersection-purchased-v1';
  const FAVORITES_KEY = 'dlsite-intersection-20261225-favorites-v1';
  const LOWEST_CACHE_KEY = 'dlsite-intersection-20261225-lowest-v2';
  const WORKER_URL = 'https://dlsite-rj-import.shuiyingsheng.workers.dev/';
  const LOWEST_CACHE_TTL = 24 * 60 * 60 * 1000;
  const BUNDLE_MIN = 4;
  const RATE_URL = 'https://api.frankfurter.dev/v2/rate/jpy/cny';
  const RATE_TTL = 15 * 60 * 1000;
  const catalog = window.DLSITE_INTERSECTION;
  const text = {
    add: cn(0x52a0,0x5165,0x8d2d,0x7269,0x8f66), added: cn(0x5df2,0x52a0,0x5165,0xff0c,0x70b9,0x51fb,0x67e5,0x770b,0x8d2d,0x7269,0x8f66),
    readError: cn(0x8d2d,0x7269,0x8f66,0x8bfb,0x53d6,0x5931,0x8d25), saveError: cn(0x8d2d,0x7269,0x8f66,0x4fdd,0x5b58,0x5931,0x8d25),
    remove: cn(0x79fb,0x51fa,0x8d2d,0x7269,0x8f66), unit: cn(0x90e8), yen: cn(0x65e5,0x5143),
    total: cn(0x6298,0x540e,0x7ea6), origTotal: cn(0x539f,0x4ef7,0x5408,0x8ba1), approx: cn(0x7ea6), cny: cn(0x4eba,0x6c11,0x5e01),
    loading: cn(0x6b63,0x5728,0x83b7,0x53d6,0x6c47,0x7387), rateError: cn(0x6c47,0x7387,0x83b7,0x53d6,0x5931,0x8d25),
    invalidRate: cn(0x6c47,0x7387,0x63a5,0x53e3,0x8fd4,0x56de,0x7684,0x6570,0x636e,0x65e0,0x6548),
    timeout: cn(0x8bf7,0x6c42,0x8d85,0x8fc7,0x31,0x32,0x79d2,0xff0c,0x8bf7,0x68c0,0x67e5,0x7f51,0x7edc,0x540e,0x91cd,0x8bd5),
    invalidCart: cn(0x672c,0x5730,0x8d2d,0x7269,0x8f66,0x6570,0x636e,0x683c,0x5f0f,0x65e0,0x6548),
    rateUnavailable: cn(0x4eba,0x6c11,0x5e01,0x91d1,0x989d,0x6682,0x4e0d,0x53ef,0x7528),
    referenceRate: cn(0x53c2,0x8003,0x6c47,0x7387), unknown: document.body.dataset.unknown,
    bundleEmpty: cn(0x6ee1,0x20,0x34,0x20,0x90e8,0x53ef,0x4eab,0x20,0x37,0x30,0x25,0x4f,0x46,0x46,0xff0c,0x518d,0x53e0,0x52a0,0x20,0x33,0x30,0x25,0x4f,0x46,0x46,0x20,0x5238,0xff08,0x5171,0x7ea6,0x20,0x37,0x39,0x25,0x4f,0x46,0x46,0xff09),
    bundleNeedPrefix: cn(0x5f53,0x524d,0x20),
    bundleNeedMid: cn(0x20,0x90e8,0xff0c,0x8fd8,0x5dee,0x20),
    bundleNeedSuffix: cn(0x20,0x90e8,0x751f,0x6548,0x20,0x34,0x672c,0x37,0x30,0x25,0x4f,0x46,0x46,0xff08,0x672a,0x6ee1,0x34,0x90e8,0x6682,0x6309,0x539f,0x4ef7,0x53e0,0x33,0x30,0x25,0x5238,0x4f30,0x7b97,0xff1b,0x6ee1,0x34,0x672c,0x53e0,0x5238,0x7ea6,0x20),
    bundleMetPrefix: cn(0x5df2,0x6ee1,0x20,0x34,0x20,0x90e8,0xff1a,0x5df2,0x6309,0x20,0x37,0x30,0x25,0x4f,0x46,0x46,0x20,0x2b,0x20,0x33,0x30,0x25,0x4f,0x46,0x46,0x20,0x5238,0xff08,0x5171,0x7ea6,0x20,0x37,0x39,0x25,0x4f,0x46,0x46,0xff09,0x4f30,0x7b97,0xff0c,0x7acb,0x7701,0x7ea6,0x20),
    origLabel: cn(0x539f,0x4ef7,0x20),
    dealLabel: cn(0x6ee1,0x34,0x53e0,0x5238,0x20),
    lowestLabel: cn(0x53f2,0x4f4e,0x20),
    lowestNone: cn(0x53f2,0x4f4e,0x20,0x6682,0x65e0),
    lowestNoDiscount: cn(0x53f2,0x4f4e,0x20,0x672a,0x6253,0x8fc7,0x6298),
    lowestLoading: cn(0x53f2,0x4f4e,0x20,0x67e5,0x8be2,0x4e2d,0x2e,0x2e,0x2e),
    lowestError: cn(0x53f2,0x4f4e,0x20,0x70b9,0x51fb,0x91cd,0x8bd5),
    beatTag: cn(0x4f4e,0x4e8e,0x53f2,0x4f4e),
    priceUnknown: cn(0x4ef7,0x683c,0x672a,0x6807,0x6ce8),
    unpricedNote: cn(0x90e8,0x7f3a,0x539f,0x4ef7,0x672a,0x8ba1,0x5165),
    purchasedOff: cn(0x672a,0x8d2d,0x5165),
    purchasedOn: cn(0x5df2,0x8d2d,0x5165),
    favoriteOff: cn(0x672a,0x6536,0x85cf),
    favoriteOn: cn(0x5df2,0x6536,0x85cf),
    cartOff: cn(0x52a0,0x5165,0x8d2d,0x7269,0x8f66),
    cartOn: cn(0x5df2,0x52a0,0x8d2d,0x7269,0x8f66)
  };
  const icon = name => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#i-' + name);
    svg.append(use);
    return svg;
  };
  const money = new Intl.NumberFormat('zh-CN', {maximumFractionDigits: 0});
  const rmb = new Intl.NumberFormat('zh-CN', {minimumFractionDigits: 2, maximumFractionDigits: 2});

  // Price & lowest helpers shared with app.js
  const lowestOverrides = new Map();
  const lowestInFlight = new Map();
  const lowestQueue = [];
  let lowestActive = 0;
  const LOWEST_CONCURRENCY = 3;

  function loadLowestCache() {
    try {
      const raw = JSON.parse(localStorage.getItem(LOWEST_CACHE_KEY) || '{}') || {};
      const now = Date.now();
      for (const [rj, entry] of Object.entries(raw)) {
        if (entry && typeof entry === 'object' && (!entry.ts || now - entry.ts < LOWEST_CACHE_TTL)) {
          lowestOverrides.set(rj, entry);
        }
      }
    } catch (_) { /* Optional live cache. */ }
  }
  function saveLowestCache() {
    try {
      const obj = {};
      for (const [rj, entry] of lowestOverrides.entries()) obj[rj] = entry;
      localStorage.setItem(LOWEST_CACHE_KEY, JSON.stringify(obj));
    } catch (_) { /* Ignore quota issues for optional cache. */ }
  }
  loadLowestCache();

  function officialPrice(work) {
    const val = work && work.pricing ? Number(work.pricing.official) : NaN;
    return Number.isFinite(val) && val > 0 ? Math.round(val) : null;
  }
  function dealPrice(work) {
    const off = officialPrice(work);
    if (off === null) return null;
    return Math.floor(Math.floor(off * 0.3) * 0.7);
  }
  function couponOnlyPrice(work) {
    const off = officialPrice(work);
    if (off === null) return null;
    return Math.floor(off * 0.7);
  }
  function effectiveLowest(work) {
    if (!work) return null;
    if (lowestOverrides.has(work.rj)) return lowestOverrides.get(work.rj);
    return work.lowest || null;
  }
  function isBeatLowest(work) {
    const deal = dealPrice(work);
    const low = effectiveLowest(work);
    if (deal === null || !low) return false;
    if (low.status === 'no_discount') return true;
    if (low.status === 'ok' && typeof low.price === 'number' && Number.isFinite(low.price)) {
      return deal <= low.price;
    }
    return false;
  }
  function isAboveLowest(work) {
    const deal = dealPrice(work);
    const low = effectiveLowest(work);
    if (deal === null || !low || low.status !== 'ok') return false;
    return typeof low.price === 'number' && Number.isFinite(low.price) && deal > low.price;
  }
  function parseDlwatcher(raw, workno) {
    const product = raw && typeof raw === 'object' ? raw : null;
    if (!product) return null;
    const clean = v => String(v || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const resp = clean(product.productId || product.product_id || product.workno || product.id);
    if (resp && resp !== clean(workno)) return null;
    const num = (...vals) => {
      for (const item of vals) {
        if (item == null || String(item).trim() === '') continue;
        const m = String(item).replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
        if (m) return Number(m[0]);
      }
      return NaN;
    };
    const candidates = [
      product.lowestPrice || product.lowest_price || product.lowest,
      product.latestDiscountPrice || product.latest_discount_price || product.latestDiscount
    ].filter(Boolean).map(entry => {
      const pinfo = entry.priceInfo || entry.price_info || entry;
      const dt = String(entry.start || entry.end || '').slice(0, 10);
      return {
        price: num(pinfo.price, pinfo.salesPrice, pinfo.sales_price, entry.price),
        discount: num(pinfo.discountRate, pinfo.discount_rate, entry.discountRate, entry.discount_rate),
        date: /^\d{4}-\d{2}-\d{2}$/.test(dt) ? dt : ''
      };
    }).filter(item => Number.isFinite(item.discount) && item.discount >= 0 && item.discount <= 100);
    if (!candidates.length) {
      return {status: 'no_discount', price: null, discount: null, date: '', source_rj: workno};
    }
    candidates.sort((a, b) => {
      if (Number.isFinite(a.price) && Number.isFinite(b.price) && a.price !== b.price) return a.price - b.price;
      return b.discount - a.discount;
    });
    const best = candidates[0];
    return {
      status: 'ok',
      price: Number.isFinite(best.price) ? Math.round(best.price) : null,
      discount: Math.round(best.discount),
      date: best.date,
      source_rj: workno
    };
  }
  async function queryWorkerOnce(workno) {
    const url = WORKER_URL + '?workno=' + encodeURIComponent(workno) + '&endpoint=dlwatcher';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    try {
      const resp = await fetch(url, {mode: 'cors', credentials: 'omit', signal: controller.signal});
      if (resp.status === 404) return {code: 404, data: null};
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      return {code: 200, data: await resp.json()};
    } finally {
      clearTimeout(timer);
    }
  }
  function mergePastCampaign(work, dlw) {
    const past = work && work.past ? work.past : null;
    if (!past || !Number.isFinite(past.price)) return dlw;
    const dlwPrice = dlw && dlw.status === 'ok' && typeof dlw.price === 'number' && Number.isFinite(dlw.price) ? dlw.price : null;
    if (dlwPrice !== null && dlwPrice <= past.price) {
      return {...dlw, source: 'dlwatcher'};
    }
    const off = officialPrice(work);
    const estDiscount = off ? Math.max(0, Math.min(99, Math.round((1 - past.price / off) * 100))) : (dlw ? dlw.discount : null);
    const merged = {
      status: 'ok',
      price: past.price,
      discount: estDiscount,
      date: '2026-10-23',
      source: past.kind,
      source_rj: work.rj,
      live: dlw ? dlw.live : false,
      ts: dlw ? dlw.ts : Date.now()
    };
    if (dlwPrice !== null) {
      merged.dlw_price = dlwPrice;
      merged.dlw_discount = dlw.discount;
    }
    return merged;
  }
  async function executeLowestFetch(work) {
    const rj = work.rj;
    try {
      const res = await queryWorkerOnce(rj);
      if (res.code === 200) {
        const parsed = parseDlwatcher(res.data, rj);
        if (parsed && parsed.status === 'ok') return mergePastCampaign(work, {...parsed, live: true, ts: Date.now()});
      }
      if (work.parent_rj && work.parent_rj !== rj) {
        const pres = await queryWorkerOnce(work.parent_rj);
        if (pres.code === 200) {
          const pparsed = parseDlwatcher(pres.data, work.parent_rj);
          if (pparsed && pparsed.status === 'ok') return mergePastCampaign(work, {...pparsed, live: true, ts: Date.now()});
        }
      }
      if (res.code === 200) return mergePastCampaign(work, {status: 'no_discount', price: null, discount: null, date: '', source_rj: rj, live: true, ts: Date.now()});
      return mergePastCampaign(work, {status: 'not_found', price: null, discount: null, date: '', source_rj: rj, live: true, ts: Date.now()});
    } catch (error) {
      return mergePastCampaign(work, {status: 'error', price: null, discount: null, date: '', source_rj: rj, error: error.name === 'AbortError' ? text.timeout : (error.message || String(error)), live: true, ts: Date.now()});
    }
  }
  function pumpLowestQueue() {
    while (lowestActive < LOWEST_CONCURRENCY && lowestQueue.length) {
      const job = lowestQueue.shift();
      lowestActive += 1;
      executeLowestFetch(job.work).then(result => {
        lowestOverrides.set(job.work.rj, result);
        saveLowestCache();
        window.dispatchEvent(new CustomEvent('dlsite-lowest-update', {detail: {rj: job.work.rj, lowest: result}}));
        job.resolve(result);
      }).finally(() => {
        lowestActive -= 1;
        lowestInFlight.delete(job.work.rj);
        pumpLowestQueue();
      });
    }
  }
  function fetchLowestLive(work, force = false) {
    if (!work) return Promise.resolve(null);
    if (lowestInFlight.has(work.rj)) return lowestInFlight.get(work.rj);
    if (!force) {
      const existing = effectiveLowest(work);
      if (existing && (existing.status === 'ok' || existing.status === 'no_discount' || existing.status === 'not_found')) {
        return Promise.resolve(existing);
      }
    }
    const promise = new Promise(resolve => {
      lowestQueue.push({work, resolve});
      window.dispatchEvent(new CustomEvent('dlsite-lowest-loading', {detail: {rj: work.rj}}));
      pumpLowestQueue();
    });
    lowestInFlight.set(work.rj, promise);
    return promise;
  }
  function formatLowestShort(work) {
    const low = effectiveLowest(work);
    if (lowestInFlight.has(work.rj)) return {label: text.lowestLoading, cls: 'is-loading', title: text.lowestLoading};
    if (!low) return {label: text.lowestNone, cls: '', title: cn(0x70b9,0x51fb,0x7ecf,0x20,0x57,0x6f,0x72,0x6b,0x65,0x72,0x20,0x5b9e,0x65f6,0x67e5,0x8be2,0x53f2,0x4f4e)};
    if (low.status === 'ok') {
      const beat = isBeatLowest(work);
      const above = isAboveLowest(work);
      const prefix = beat ? '\u2705' : above ? '\u2757' : '';
      let label = '';
      const details = [];
      if (low.source === 'bulk999_coupon50') {
        label = prefix + text.lowestLabel + '\u00a5' + money.format(low.price) + ' (999\u00d750' + cn(0x5238) + ')';
        details.push(cn(0x53f2,0x4f4e,0x6765,0x6e90,0xff1a,0x33,0x672c,0x39,0x39,0x39,0xd7,0x35,0x30,0x25,0x4f,0x46,0x46,0x5238,0xff08,0x6298,0x5408,0x20) + '\u00a5' + money.format(low.price) +
          (low.discount != null ? cn(0xff0c,0x7ea6,0x20) + low.discount + '%OFF' : '') + '\uff09');
        if (low.dlw_price != null) {
          details.push('DLwatcher ' + cn(0x53f2,0x4f4e,0xff1a) + (low.dlw_discount != null ? low.dlw_discount + '%OFF ' : '') + '\u00a5' + money.format(low.dlw_price));
        }
      } else if (low.source === 'bulk999') {
        label = prefix + text.lowestLabel + '\u00a5' + money.format(low.price) + ' (3' + cn(0x672c) + '999)';
        details.push(cn(0x53f2,0x4f4e,0x6765,0x6e90,0xff1a,0x33,0x672c,0x39,0x39,0x39,0x65e5,0x5143,0x6d3b,0x52a8,0xff08,0x6298,0x5408,0x20) + '\u00a5' + money.format(low.price) +
          (low.discount != null ? cn(0xff0c,0x7ea6,0x20) + low.discount + '%OFF' : '') + '\uff09');
        if (low.dlw_price != null) {
          details.push('DLwatcher ' + cn(0x53f2,0x4f4e,0xff1a) + (low.dlw_discount != null ? low.dlw_discount + '%OFF ' : '') + '\u00a5' + money.format(low.dlw_price));
        }
      } else {
        const parts = [prefix + text.lowestLabel];
        if (low.discount != null) parts.push(low.discount + '%OFF');
        if (low.price != null) parts.push('\u00a5' + money.format(low.price));
        label = parts.join(' ');
        details.push(label);
        if (work.past) {
          const pastTag = work.past.kind === 'bulk999_coupon50' ? cn(0x33,0x672c,0x39,0x39,0x39,0xd7,0x35,0x30,0x25,0x5238,0x20,0xa5,0x31,0x36,0x37) : cn(0x33,0x672c,0x39,0x39,0x39,0x20,0xa5,0x33,0x33,0x33);
          details.push(cn(0x66fe,0x53c2,0x52a0,0x20) + pastTag + cn(0xff0c,0x44,0x4c,0x77,0x61,0x74,0x63,0x68,0x65,0x72,0x53f2,0x4f4e,0x66f4,0x4f4e,0x6216,0x6301,0x5e73));
        }
      }
      if (low.date) details.push(cn(0x8bb0,0x5f55,0x65e5,0x671f,0xff1a) + low.date);
      if (low.source_rj && low.source_rj !== work.rj) details.push(cn(0x53c2,0x8003,0x6bcd,0x4f5c,0xff1a) + low.source_rj);
      if (beat) details.push(cn(0x672c,0x6b21,0x6ee1,0x34,0x53e0,0x5238,0x8fbe,0x5230,0x6216,0x4f4e,0x4e8e,0x53f2,0x4f4e,0x4ef7,0xff01));
      else if (above) details.push(cn(0x672c,0x6b21,0x6ee1,0x34,0x53e0,0x5238,0x9ad8,0x4e8e,0x53f2,0x4f4e,0x4ef7));
      details.push(cn(0x70b9,0x51fb,0x7ecf,0x20,0x57,0x6f,0x72,0x6b,0x65,0x72,0x20,0x5237,0x65b0,0x20,0x44,0x4c,0x77,0x61,0x74,0x63,0x68,0x65,0x72));
      return {label, cls: beat ? 'is-beat' : above ? 'is-above' : 'is-ok', title: details.join(' | ')};
    }
    if (low.status === 'no_discount') {
      const beat = isBeatLowest(work);
      return {label: (beat ? '\u2705' : '') + text.lowestNoDiscount, cls: beat ? 'is-beat' : 'is-ok', title: cn(0x44,0x4c,0x77,0x61,0x74,0x63,0x68,0x65,0x72,0x20,0x6682,0x65e0,0x5386,0x53f2,0x6298,0x6263,0x8bb0,0x5f55,0xff0c,0x70b9,0x51fb,0x7ecf,0x20,0x57,0x6f,0x72,0x6b,0x65,0x72,0x20,0x5237,0x65b0)};
    }
    if (low.status === 'error') {
      return {label: text.lowestError, cls: 'is-error', title: (cn(0x67e5,0x8be2,0x5931,0x8d25,0xff1a) + (low.error || '')) + ' | ' + cn(0x70b9,0x51fb,0x91cd,0x8bd5)};
    }
    return {label: text.lowestNone, cls: '', title: cn(0x44,0x4c,0x77,0x61,0x74,0x63,0x68,0x65,0x72,0x20,0x672a,0x6536,0x5f55,0x8be5,0x7f16,0x53f7,0xff0c,0x70b9,0x51fb,0x7ecf,0x20,0x57,0x6f,0x72,0x6b,0x65,0x72,0x20,0x5b9e,0x65f6,0x91cd,0x8bd5)};
  }

  window.DLSITE_PRICE = {
    officialPrice, dealPrice, couponOnlyPrice, effectiveLowest,
    isBeatLowest, fetchLowestLive, formatLowestShort,
    isLowestLoading: rj => lowestInFlight.has(rj), money
  };

  if (!Array.isArray(catalog?.works)) {
    $('cart-open').disabled = true;
    $('favorites-open').disabled = true;
    return;
  }
  const byRJ = new Map(catalog.works.map(work => [work.rj, work]));
  const cart = new Set();
  const purchased = new Set();
  const favorites = new Set();
  const ROW_CACHE_LIMIT = 96;
  const rowCache = new Map();
  const favoritesRowCache = new Map();
  let pendingRemove = null;
  let removeFrom = 'cart';
  let clearFrom = 'cart';
  let rate = null;
  let rateDate = '';
  let rateFetchedAt = 0;
  let rateBusy = false;
  let rateError = '';

  function failure(title, error) {
    $('error-title').textContent = title;
    $('error-message').textContent = title + '\uff1a' + (error.message || String(error));
    if (!$('error-dialog').open) $('error-dialog').showModal();
  }
  try {
    const stored = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    if (!Array.isArray(stored) || !stored.every(rj => typeof rj === 'string')) throw new Error(text.invalidCart);
    stored.forEach(rj => { if (byRJ.has(rj)) cart.add(rj); });
  } catch (error) { failure(text.readError, error); }
  // Shared purchased storage across intersection campaigns; keep all RJ strings intact on write.
  let allPurchasedStore = new Set();
  try {
    const stored = JSON.parse(localStorage.getItem(PURCHASED_KEY) || '[]');
    if (!Array.isArray(stored) || !stored.every(rj => typeof rj === 'string')) throw new Error(cn(0x5df2,0x4e70,0x8bb0,0x5f55,0x683c,0x5f0f,0x65e0,0x6548));
    stored.forEach(rj => {
      allPurchasedStore.add(rj);
      if (byRJ.has(rj)) purchased.add(rj);
    });
  } catch (error) { failure(cn(0x5df2,0x4e70,0x8bb0,0x5f55,0x8bfb,0x53d6,0x5931,0x8d25), error); }
  try {
    const stored = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
    if (!Array.isArray(stored) || !stored.every(rj => typeof rj === 'string')) throw new Error(cn(0x6536,0x85cf,0x6570,0x636e,0x683c,0x5f0f,0x65e0,0x6548));
    stored.forEach(rj => { if (byRJ.has(rj)) favorites.add(rj); });
  } catch (error) { failure(cn(0x6536,0x85cf,0x8bfb,0x53d6,0x5931,0x8d25), error); }

  function mergeSharedPurchased(nextLocal) {
    const merged = new Set(allPurchasedStore);
    for (const rj of byRJ.keys()) {
      if (nextLocal.has(rj)) merged.add(rj);
      else merged.delete(rj);
    }
    return merged;
  }

  function persistFavorites(next) {
    try { localStorage.setItem(FAVORITES_KEY, JSON.stringify([...next])); }
    catch (error) { failure(cn(0x6536,0x85cf,0x4fdd,0x5b58,0x5931,0x8d25), error); return false; }
    favorites.clear();
    next.forEach(rj => favorites.add(rj));
    syncButtons();
    window.dispatchEvent(new Event('dlsite-favorites-change'));
    return true;
  }
  function persist(next) {
    try { localStorage.setItem(CART_KEY, JSON.stringify([...next])); }
    catch (error) { failure(text.saveError, error); return false; }
    cart.clear();
    next.forEach(rj => cart.add(rj));
    syncButtons();
    return true;
  }
  function persistPurchased(next) {
    const nextShared = mergeSharedPurchased(next);
    try { localStorage.setItem(PURCHASED_KEY, JSON.stringify([...nextShared])); }
    catch (error) { failure(cn(0x5df2,0x4e70,0x8bb0,0x5f55,0x4fdd,0x5b58,0x5931,0x8d25), error); return false; }
    allPurchasedStore = nextShared;
    purchased.clear();
    next.forEach(rj => purchased.add(rj));
    syncButtons();
    if ($('cart-dialog').open) renderCart();
    if ($('favorites-dialog').open) renderFavorites();
    return true;
  }
  function togglePurchased(rj) {
    if (!byRJ.has(rj)) return false;
    const next = new Set(purchased);
    if (next.has(rj)) next.delete(rj); else next.add(rj);
    const ok = persistPurchased(next);
    if (ok) window.dispatchEvent(new Event('dlsite-purchases-change'));
    return ok;
  }
  function toggleFavorite(rj) {
    if (!byRJ.has(rj)) return false;
    const next = new Set(favorites);
    if (next.has(rj)) next.delete(rj); else next.add(rj);
    const ok = persistFavorites(next);
    if (ok && $('favorites-dialog').open) renderFavorites();
    return ok;
  }
  function toggleCart(rj) {
    if (!byRJ.has(rj)) return false;
    const next = new Set(cart);
    if (next.has(rj)) next.delete(rj); else next.add(rj);
    const ok = persist(next);
    if (ok && $('cart-dialog').open) renderCart();
    return ok;
  }
  function syncCardActions(scope = document) {
    for (const button of scope.querySelectorAll('[data-card-action][data-rj]')) {
      const rj = button.dataset.rj;
      const action = button.dataset.cardAction;
      let active = false;
      let label = '';
      if (action === 'purchased') {
        active = purchased.has(rj);
        label = active ? text.purchasedOn : text.purchasedOff;
      } else if (action === 'favorite') {
        active = favorites.has(rj);
        label = active ? text.favoriteOn : text.favoriteOff;
      } else if (action === 'cart') {
        active = cart.has(rj);
        label = active ? text.cartOn : text.cartOff;
      } else continue;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
      button.textContent = label;
      button.title = label;
    }
    for (const article of scope.querySelectorAll('article.card[data-rj]')) {
      const badge = article.querySelector('.purchased-badge');
      if (badge) badge.hidden = !purchased.has(article.dataset.rj);
    }
  }
  function syncButtons() {
    const allFavorited = cart.size > 0 && [...cart].every(rj => favorites.has(rj));
    $('cart-favorite').disabled = !cart.size || allFavorited;
    $('cart-favorite').textContent = allFavorited ? cn(0x5df2,0x5168,0x90e8,0x6536,0x85cf) : cn(0x5168,0x90e8,0x52a0,0x5165,0x6536,0x85cf);
    $('favorites-count').textContent = String(favorites.size);
    $('favorites-count').hidden = !favorites.size;
    $('favorites-clear').disabled = !favorites.size;
    $('cart-clear').disabled = cart.size === 0;
    $('cart-purchase').disabled = cart.size === 0;
    $('cart-count').textContent = String(cart.size);
    $('cart-count').hidden = !cart.size;
    syncCardActions(document);
  }
  function renderTotals() {
    let totalOfficial = 0;
    let missingPrice = 0;
    for (const rj of cart) {
      const off = officialPrice(byRJ.get(rj));
      if (off === null) missingPrice += 1;
      else totalOfficial += off;
    }
    const metBundle = cart.size >= BUNDLE_MIN;
    const fullBundleTotal = Math.floor(Math.floor(totalOfficial * 0.3) * 0.7);
    const total = cart.size === 0 ? 0 : metBundle ? fullBundleTotal : Math.floor(totalOfficial * 0.7);
    const saved = Math.max(0, totalOfficial - total);

    const tip = $('cart-bundle-tip');
    tip.classList.toggle('is-met', metBundle);
    if (cart.size === 0) {
      tip.textContent = text.bundleEmpty;
    } else if (!metBundle) {
      const need = BUNDLE_MIN - cart.size;
      tip.textContent = text.bundleNeedPrefix + cart.size + text.bundleNeedMid + need +
        text.bundleNeedSuffix + '\u00a5' + money.format(fullBundleTotal) + '\uff09';
    } else {
      tip.textContent = text.bundleMetPrefix + '\u00a5' + money.format(saved);
    }

    $('cart-jpy').textContent = text.total + ' ' + money.format(total) + ' ' + text.yen;
    $('cart-items-count').textContent = cart.size + ' ' + text.unit;
    $('cart-sub-orig').textContent = totalOfficial > 0
      ? text.origTotal + ' \u00a5' + money.format(totalOfficial) + (missingPrice ? ' (' + missingPrice + text.unpricedNote + ')' : '')
      : '';
    $('cart-cny').textContent = total === 0 ? text.approx + ' \u00a50.00 ' + text.cny :
      rate !== null ? text.approx + ' \u00a5' + rmb.format(total * rate) + ' ' + text.cny :
      rateBusy ? text.loading : text.rateUnavailable;
    $('cart-rate').textContent = rateBusy ? text.loading : rateError ? text.rateError + '\uff1a' + rateError :
      rate !== null ? 'Frankfurter \u00b7 ' + rateDate + ' \u00b7 ' + text.referenceRate + ' 1 JPY = ' + rate.toFixed(6) + ' CNY' : '';
    $('cart-rate-retry').hidden = !rateError || rateBusy;
  }
  function updateCartRowPrice(row, work) {
    const off = officialPrice(work);
    const deal = dealPrice(work);
    const origEl = row.querySelector('.cart-price-orig');
    const finalEl = row.querySelector('.cart-price-final');
    const lowEl = row.querySelector('.cart-price-lowest');
    if (off !== null) {
      origEl.textContent = text.origLabel + '\u00a5' + money.format(off);
      finalEl.textContent = text.dealLabel + '\u00a5' + money.format(deal);
    } else {
      origEl.textContent = text.priceUnknown;
      finalEl.textContent = '';
    }
    const info = formatLowestShort(work);
    lowEl.textContent = info.label;
    lowEl.className = 'cart-price-lowest' + (info.cls === 'is-beat' ? ' is-beat' : info.cls === 'is-above' ? ' is-above' : '');
    lowEl.title = info.title;
  }
  function createCartRow(work, index, kind) {
    const cache = kind === 'favorites' ? favoritesRowCache : rowCache;
    const rj = work.rj;
    const row = $('cart-row-template').content.firstElementChild.cloneNode(true);
    row.dataset.rj = rj;
    row.querySelector('.cart-purchased').hidden = !purchased.has(rj);
    const cover = row.querySelector('.cart-cover');
    const badge = row.querySelector('.cart-rj');
    badge.textContent = work.rj;
    const image = document.createElement('img');
    image.alt = work.title;
    image.width = 88;
    image.height = 66;
    image.loading = index < 6 ? 'eager' : 'lazy';
    image.decoding = 'async';
    image.addEventListener('error', () => {
      if (cache.get(rj) === row) cache.delete(rj);
      cover.replaceChildren(document.createTextNode(document.body.dataset.coverError), badge);
    }, {once: true});
    if (/^(?:\.\.\/(?:set20261225winter|dlsite-coupon-20261216)\/)?images\/RJ\d+\.webp$/.test(work.bk.path)) {
      image.src = work.bk.path;
      cover.append(image);
    } else cover.replaceChildren(document.createTextNode(document.body.dataset.coverError), badge);
    const title = row.querySelector('.cart-title');
    title.href = /^https:\/\/www\.dlsite\.com\//.test(work.url || '') ? work.url : '';
    title.title = work.title;
    title.querySelector('span').textContent = work.title;
    const voices = row.querySelector('.cart-voices');
    voices.textContent = work.voice_actors.join(' / ') || text.unknown;
    voices.title = voices.textContent;
    const circle = row.querySelector('.cart-circle');
    circle.textContent = work.circle.name;
    circle.title = work.circle.name;
    updateCartRowPrice(row, work);
    const removeButton = row.querySelector('.cart-remove');
    const removeLabel = kind === 'favorites' ? cn(0x79fb,0x51fa,0x6536,0x85cf) : text.remove;
    removeButton.setAttribute('aria-label', removeLabel);
    removeButton.title = removeLabel;
    removeButton.addEventListener('click', () => {
      pendingRemove = rj;
      removeFrom = kind;
      $('cart-remove-title').textContent = removeLabel;
      $('cart-remove-name').textContent = work.title;
      $('cart-remove-dialog').showModal();
    });
    return row;
  }
  function renderRows(list, items, cache, kind) {
    const scrollTop = list.parentElement.scrollTop;
    const existing = new Map([...list.children].map(row => [row.dataset.rj, row]));
    const rows = [...items].map((rj, index) => {
      const work = byRJ.get(rj);
      const cached = existing.get(rj) || cache.get(rj);
      const row = cached?.querySelector('.cart-cover img') ? cached : createCartRow(work, index, kind);
      row.querySelector('.cart-purchased').hidden = !purchased.has(rj);
      updateCartRowPrice(row, work);
      const image = row.querySelector('.cart-cover img');
      if (image && index < 6) image.loading = 'eager';
      if (image?.complete && image.naturalWidth > 0) image.decoding = 'sync';
      cache.delete(rj);
      cache.set(rj, row);
      if (cache.size > ROW_CACHE_LIMIT) cache.delete(cache.keys().next().value);
      return row;
    });
    if (list.children.length !== rows.length || rows.some((row, index) => list.children[index] !== row)) {
      list.replaceChildren(...rows);
    }
    list.parentElement.scrollTop = scrollTop;
  }
  function renderCart() {
    renderRows($('cart-list'), cart, rowCache, 'cart');
    $('cart-empty').hidden = cart.size > 0;
    renderTotals();
  }
  function renderFavorites() {
    renderRows($('favorites-list'), favorites, favoritesRowCache, 'favorites');
    $('favorites-empty').hidden = favorites.size > 0;
    $('favorites-items-count').textContent = favorites.size + ' ' + text.unit;
  }
  window.addEventListener('dlsite-lowest-update', () => {
    if ($('cart-dialog').open) renderCart();
    if ($('favorites-dialog').open) renderFavorites();
  });
  async function fetchRate() {
    if (rateBusy) return;
    rateBusy = true;
    rateError = '';
    renderTotals();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(RATE_URL, {signal: controller.signal, cache: 'no-store', credentials: 'omit'});
      if (!response.ok) throw new Error('HTTP ' + response.status + ' ' + response.statusText);
      const data = await response.json();
      if (typeof data.rate !== 'number' || !Number.isFinite(data.rate) || data.rate <= 0 ||
          typeof data.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) throw new Error(text.invalidRate);
      rate = data.rate;
      rateDate = data.date;
      rateFetchedAt = Date.now();
    } catch (error) {
      rate = null;
      rateError = error.name === 'AbortError' ? text.timeout : error.message || String(error);
    } finally {
      clearTimeout(timer);
      rateBusy = false;
      renderTotals();
    }
  }
  function openCart() {
    renderCart();
    if (!$('cart-dialog').open) $('cart-dialog').showModal();
    if (!rate || Date.now() - rateFetchedAt > RATE_TTL) fetchRate();
  }
  $('cart-open').addEventListener('click', openCart);
  $('favorites-open').addEventListener('click', () => {
    renderFavorites();
    if (!$('favorites-dialog').open) $('favorites-dialog').showModal();
  });
  $('cart-favorite').addEventListener('click', () => {
    if (cart.size) persistFavorites(new Set([...favorites, ...cart]));
  });
  $('cart-rate-retry').addEventListener('click', fetchRate);
  $('cart-purchase').addEventListener('click', () => {
    if (!cart.size) return;
    const nextLocal = new Set([...purchased, ...cart]);
    const nextShared = mergeSharedPurchased(nextLocal);
    let previous = null;
    let wrotePurchases = false;
    try {
      previous = localStorage.getItem(PURCHASED_KEY);
      localStorage.setItem(PURCHASED_KEY, JSON.stringify([...nextShared]));
      wrotePurchases = true;
      localStorage.setItem(CART_KEY, '[]');
    } catch (error) {
      if (wrotePurchases) {
        try {
          if (previous === null) localStorage.removeItem(PURCHASED_KEY);
          else localStorage.setItem(PURCHASED_KEY, previous);
        } catch (rollbackError) { error = new Error(error.message + '; rollback: ' + rollbackError.message); }
      }
      failure(cn(0x5df2,0x4e70,0x8bb0,0x5f55,0x4fdd,0x5b58,0x5931,0x8d25), error);
      return;
    }
    allPurchasedStore = nextShared;
    purchased.clear();
    nextLocal.forEach(rj => purchased.add(rj));
    cart.clear();
    syncButtons();
    renderCart();
    $('cart-dialog').close();
    window.dispatchEvent(new Event('dlsite-purchases-change'));
  });
  $('cart-clear').addEventListener('click', () => {
    if (!cart.size) return;
    clearFrom = 'cart';
    $('cart-clear-title').textContent = cn(0x6e05,0x7a7a,0x8d2d,0x7269,0x8f66);
    $('cart-clear-message').textContent = cn(0x786e,0x5b9a,0x5c06,0x8d2d,0x7269,0x8f66,0x4e2d,0x7684,0x5168,0x90e8) + ' ' + cart.size + ' ' + cn(0x90e8,0x4f5c,0x54c1,0x79fb,0x51fa,0xff1f);
    $('cart-clear-dialog').showModal();
  });
  $('favorites-clear').addEventListener('click', () => {
    if (!favorites.size) return;
    clearFrom = 'favorites';
    $('cart-clear-title').textContent = cn(0x6e05,0x7a7a,0x6536,0x85cf);
    $('cart-clear-message').textContent = cn(0x786e,0x5b9a,0x5c06,0x6536,0x85cf,0x4e2d,0x7684,0x5168,0x90e8) + ' ' + favorites.size + ' ' + cn(0x90e8,0x4f5c,0x54c1,0x79fb,0x51fa,0xff1f);
    $('cart-clear-dialog').showModal();
  });
  $('cart-clear-confirm').addEventListener('click', () => {
    const isFavorites = clearFrom === 'favorites';
    if (isFavorites ? persistFavorites(new Set()) : persist(new Set())) {
      $('cart-clear-dialog').close();
      if (isFavorites) renderFavorites(); else renderCart();
    }
  });
  $('cart-remove-dialog').addEventListener('close', () => { pendingRemove = null; });
  $('cart-remove-confirm').addEventListener('click', () => {
    if (!pendingRemove) return;
    const isFavorites = removeFrom === 'favorites';
    const next = new Set(isFavorites ? favorites : cart);
    next.delete(pendingRemove);
    if (isFavorites ? persistFavorites(next) : persist(next)) {
      $('cart-remove-dialog').close();
      if (isFavorites) renderFavorites(); else renderCart();
    }
  });
  function applyBatch(action, rjs) {
    const [kind, operation] = action.split('-');
    const collections = {cart, favorites, purchased};
    const current = collections[kind];
    if (!current || !['add', 'remove'].includes(operation)) {
      failure(cn(0x6279,0x91cf,0x64cd,0x4f5c,0x5931,0x8d25), new Error(cn(0x672a,0x77e5,0x64cd,0x4f5c)));
      return null;
    }
    const next = new Set(current);
    let affected = 0;
    for (const rj of new Set(rjs)) {
      if (!byRJ.has(rj)) continue;
      if (operation === 'add' && !next.has(rj)) { next.add(rj); affected++; }
      if (operation === 'remove' && next.delete(rj)) affected++;
    }
    if (!affected) return 0;
    if (kind === 'cart') {
      if (!persist(next)) return null;
    } else if (kind === 'favorites') {
      if (!persistFavorites(next)) return null;
    } else {
      const nextShared = mergeSharedPurchased(next);
      try { localStorage.setItem(PURCHASED_KEY, JSON.stringify([...nextShared])); }
      catch (error) { failure(cn(0x5df2,0x4e70,0x8bb0,0x5f55,0x4fdd,0x5b58,0x5931,0x8d25), error); return null; }
      allPurchasedStore = nextShared;
      purchased.clear();
      next.forEach(rj => purchased.add(rj));
      syncButtons();
    }
    if ($('cart-dialog').open) renderCart();
    if ($('favorites-dialog').open) renderFavorites();
    if (kind === 'purchased') window.dispatchEvent(new Event('dlsite-purchases-change'));
    return affected;
  }
  function extractWorknos(rawText) {
    const matches = String(rawText || '').toUpperCase().match(/RJ\d{5,}/g) || [];
    return [...new Set(matches)];
  }
  function importPurchasedList(rjs) {
    const clean = [...new Set(rjs.map(s => String(s || '').trim().toUpperCase()).filter(s => /^RJ\d{5,}$/.test(s)))];
    if (!clean.length) return {ok: false, reason: cn(0x672a,0x8bc6,0x522b,0x5230,0x6709,0x6548,0x7684,0x20,0x52,0x4a,0x20,0x7f16,0x53f7,0xff08,0x5982,0x20,0x52,0x4a,0x30,0x31,0x32,0x33,0x34,0x35,0x36,0x37,0xff09)};
    const nextShared = new Set(allPurchasedStore);
    const nextLocal = new Set(purchased);
    let addedTotal = 0;
    let addedLocal = 0;
    for (const rj of clean) {
      if (!nextShared.has(rj)) { nextShared.add(rj); addedTotal += 1; }
      if (byRJ.has(rj) && !nextLocal.has(rj)) { nextLocal.add(rj); addedLocal += 1; }
    }
    try { localStorage.setItem(PURCHASED_KEY, JSON.stringify([...nextShared])); }
    catch (error) {
      failure(cn(0x5df2,0x4e70,0x8bb0,0x5f55,0x4fdd,0x5b58,0x5931,0x8d25), error);
      return {ok: false, reason: error.message || String(error)};
    }
    allPurchasedStore = nextShared;
    purchased.clear();
    nextLocal.forEach(rj => purchased.add(rj));
    syncButtons();
    if ($('cart-dialog').open) renderCart();
    if ($('favorites-dialog').open) renderFavorites();
    window.dispatchEvent(new Event('dlsite-purchases-change'));
    return {
      ok: true,
      parsedCount: clean.length,
      addedTotal,
      addedLocal,
      totalStored: allPurchasedStore.size,
      totalLocal: purchased.size
    };
  }
  function getPurchasedSummary() {
    return {
      totalStored: allPurchasedStore.size,
      totalLocal: purchased.size,
      allRjs: [...allPurchasedStore].sort()
    };
  }

  // Purchased import / export dialog wiring
  const ioDialog = $('purchased-io-dialog');
  const ioStats = $('purchased-io-stats');
  const ioStatus = $('purchased-io-status');
  const ioText = $('purchased-import-text');
  const ioFileInput = $('purchased-file-input');
  const ioFileName = $('purchased-file-name');
  function setIoStatus(message, isError = false) {
    ioStatus.textContent = message;
    ioStatus.classList.toggle('is-error', isError);
  }
  function updateIoStats() {
    const info = getPurchasedSummary();
    ioStats.textContent = cn(0x672c,0x673a,0x5171,0x8bb0,0x5f55,0x20) + info.totalStored + cn(0x20,0x90e8,0x5df2,0x8d2d,0x4e70,0xff08,0x672c,0x6d3b,0x52a8,0x547d,0x4e2d,0x20) + info.totalLocal + cn(0x20,0x90e8,0xff09,0xff0c,0x4ec5,0x4fdd,0x5b58,0x5728,0x5f53,0x524d,0x6d4f,0x89c8,0x5668,0x3002);
  }
  if ($('purchased-io-open') && ioDialog) {
    $('purchased-io-open').addEventListener('click', () => {
      document.querySelectorAll('.filter-group[open]').forEach(details => { details.open = false; });
      updateIoStats();
      setIoStatus('');
      ioFileName.textContent = '';
      if (!ioDialog.open) ioDialog.showModal();
    });
    $('purchased-file-pick').addEventListener('click', () => {
      ioFileInput.value = '';
      ioFileInput.click();
    });
    ioFileInput.addEventListener('change', () => {
      const file = ioFileInput.files && ioFileInput.files[0];
      if (!file) return;
      ioFileName.textContent = file.name;
      const reader = new FileReader();
      reader.onload = () => {
        const found = extractWorknos(String(reader.result || ''));
        if (!found.length) {
          setIoStatus(cn(0x6587,0x4ef6,0x4e2d,0x672a,0x8bc6,0x522b,0x5230,0x6709,0x6548,0x7684,0x20,0x52,0x4a,0x20,0x7f16,0x53f7), true);
          return;
        }
        const hitCount = found.filter(rj => byRJ.has(rj)).length;
        ioText.value = found.join('\n');
        setIoStatus(cn(0x5df2,0x8bc6,0x522b,0x20) + found.length + cn(0x20,0x4e2a,0x20,0x52,0x4a,0x20,0x7f16,0x53f7,0xff08,0x672c,0x6d3b,0x52a8,0x547d,0x4e2d,0x20) + hitCount + cn(0x20,0x90e8,0xff09,0xff0c,0x70b9,0x51fb,0x300c,0x5408,0x5e76,0x5bfc,0x5165,0x300d,0x751f,0x6548));
      };
      reader.onerror = () => {
        setIoStatus(cn(0x6587,0x4ef6,0x8bfb,0x53d6,0x5931,0x8d25,0xff1a) + (reader.error?.message || cn(0x672a,0x77e5,0x9519,0x8bef)), true);
      };
      reader.readAsText(file, 'utf-8');
    });
    $('purchased-import-apply').addEventListener('click', () => {
      const found = extractWorknos(ioText.value);
      const res = importPurchasedList(found);
      if (!res.ok) {
        setIoStatus(res.reason, true);
        return;
      }
      updateIoStats();
      setIoStatus(cn(0x5bfc,0x5165,0x5b8c,0x6210,0xff1a,0x5171,0x89e3,0x6790,0x20) + res.parsedCount + cn(0x20,0x4e2a,0xff0c,0x65b0,0x589e,0x4fdd,0x5b58,0x20) + res.addedTotal + cn(0x20,0x4e2a,0xff08,0x672c,0x6d3b,0x52a8,0x65b0,0x589e,0x6807,0x8bb0,0x20) + res.addedLocal + cn(0x20,0x90e8,0xff09));
    });
    $('purchased-export-copy').addEventListener('click', async () => {
      const info = getPurchasedSummary();
      if (!info.allRjs.length) {
        setIoStatus(cn(0x5f53,0x524d,0x8fd8,0x6ca1,0x6709,0x5df2,0x8d2d,0x4e70,0x8bb0,0x5f55,0x53ef,0x590d,0x5236), true);
        return;
      }
      const textOut = info.allRjs.join('\n');
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(textOut);
        } else {
          ioText.value = textOut;
          ioText.select();
          document.execCommand('copy');
        }
        setIoStatus(cn(0x5df2,0x590d,0x5236,0x5168,0x90e8,0x20) + info.allRjs.length + cn(0x20,0x4e2a,0x5df2,0x8d2d,0x4e70,0x20,0x52,0x4a,0x20,0x7f16,0x53f7,0x5230,0x526a,0x8d34,0x677f));
      } catch (error) {
        ioText.value = textOut;
        ioText.select();
        setIoStatus(cn(0x81ea,0x52a8,0x590d,0x5236,0x53d7,0x9650,0xff0c,0x5df2,0x586b,0x5165,0x4e0a,0x65b9,0x6587,0x672c,0x6846,0xff0c,0x8bf7,0x624b,0x52a8,0x5168,0x9009,0x590d,0x5236,0xff1a) + (error.message || String(error)), true);
      }
    });
    $('purchased-export-file').addEventListener('click', () => {
      const info = getPurchasedSummary();
      if (!info.allRjs.length) {
        setIoStatus(cn(0x5f53,0x524d,0x8fd8,0x6ca1,0x6709,0x5df2,0x8d2d,0x4e70,0x8bb0,0x5f55,0x53ef,0x5bfc,0x51fa), true);
        return;
      }
      try {
        const blob = new Blob([JSON.stringify({
          exported_at: new Date().toISOString(),
          count: info.allRjs.length,
          rjs: info.allRjs
        }, null, 2)], {type: 'application/json;charset=utf-8'});
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'dlsite-purchased-rjs.json';
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setIoStatus(cn(0x5df2,0x5bfc,0x51fa,0x20) + info.allRjs.length + cn(0x20,0x6761,0x5df2,0x8d2d,0x4e70,0x8bb0,0x5f55,0xff08,0x64,0x6c,0x73,0x69,0x74,0x65,0x2d,0x70,0x75,0x72,0x63,0x68,0x61,0x73,0x65,0x64,0x2d,0x72,0x6a,0x73,0x2e,0x6a,0x73,0x6f,0x6e,0xff09));
      } catch (error) {
        setIoStatus(cn(0x5bfc,0x51fa,0x5931,0x8d25,0xff1a) + (error.message || String(error)), true);
      }
    });
  }

  window.DLSITE_CART = {
    refreshButtons: syncButtons, syncCardActions,
    isPurchased: rj => purchased.has(rj),
    isFavorited: rj => favorites.has(rj),
    isInCart: rj => cart.has(rj),
    togglePurchased, toggleFavorite, toggleCart,
    importPurchasedList, getPurchasedSummary, applyBatch
  };
  syncButtons();
})();
