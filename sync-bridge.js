(function (root) {
  "use strict";

  const PATCHES_KEY = "makolet_tzivon_catalog_patches_v1";
  const ORDERS_KEY = "makolet_tzivon_orders_v1";
  const CLOUD_CFG_KEY = "makolet_tzivon_cloud_cfg_v1";
  const CHANNEL_NAME = "makolet_tzivon_sync";
  const DEFAULT_CLOUD_API_URL = "https://makolet-tzivon-sync.vercel.app";

  let bc = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel(CHANNEL_NAME);
    }
  } catch (e) {}

  function safeJsonParse(raw, fallback) {
    try {
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function readLS(key, fallback) {
    try {
      if (typeof localStorage === "undefined") return fallback;
      return safeJsonParse(localStorage.getItem(key), fallback);
    } catch (e) {
      return fallback;
    }
  }

  function writeLS(key, val) {
    try {
      if (typeof localStorage === "undefined") return;
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function notifyChannel(type, payload) {
    try {
      if (bc) bc.postMessage({ type, payload, ts: Date.now() });
    } catch (e) {}
  }

  // =========================================================================
  // 1. LIVE CASHONTAB4 34-CATEGORY TAXONOMY & SIMILARITY ENGINE
  // =========================================================================
  const SITE_CATEGORY_ORDER = [
    "אורז וקטניות", "פסטה ואטריות", "קמחים ואפיה", "אופים עוגה ועוגיות",
    "ריבות וממרחים מתוקים", "טורטיות וקרקרים", "רטבים ומטבלים", "גבינה מותכת",
    "אגוזים וגרעינים", "פירות מיובשים", "שיבולת שועל", "מוצרי קוקוס",
    "שימורים וכבושים", "שמנים וחומץ", "ביצים", "סושי ואסייתי",
    "משקאות", "יינות", "ללא גלוטן", "מזווה מטבח",
    "תחליפי חלב", "עוגיות וחטיפים", "קפה תה וחליטות", "סוכרים",
    "מחיות פירות", "טיפוח והיגיינה", "מוצרי אלוורה", "סבון מיכל",
    "כלים מתכלים וקשיות", "ניירות אפיה אריזה ואחסון", "חומרי ניקוי", "כללי לא למאכל",
    "לחתול ולכלב", "תבלינים"
  ];
  const SITE_CATEGORY_INDEX = new Map(SITE_CATEGORY_ORDER.map((c, i) => [c, i]));
  const LEGACY_AI_CAT_SET = new Set([
    "תבלינים, מרקים ומלח", "אפייה, קמחים וסוכר", "אורז, קטניות ודגנים",
    "פסטה, אטריות ומנות חמות", "שימורים, זיתים וכבושים", "שמנים, רטבים ואסייתי",
    "ממרחים, ריבות, דבש וטחינה", "אגוזים, גרעינים ופירות מיובשים",
    "עוגיות, שוקולד וחטיפים", "טורטיות, קרקרים ופריכיות", "קפה, תה וחליטות",
    "משקאות, מיצים וסמוזי", "ביצים, חלב ותחליפי חלב", "שיער, רחצה ודאודורנטים",
    "טיפוח פנים, גוף ושמנים", "היגיינה, תינוקות ונייר", "חומרי ניקוי וכביסה",
    "מטבח, שקיות, חד פעמי ובית"
  ]);

  const COMPLEMENTARY_MAP = {
    "אורז וקטניות": "שמנים וחומץ",
    "פסטה ואטריות": "שימורים וכבושים",
    "קמחים ואפיה": "ביצים",
    "אופים עוגה ועוגיות": "סוכרים",
    "ריבות וממרחים מתוקים": "טורטיות וקרקרים",
    "טורטיות וקרקרים": "רטבים ומטבלים",
    "רטבים ומטבלים": "פסטה ואטריות",
    "גבינה מותכת": "טורטיות וקרקרים",
    "אגוזים וגרעינים": "פירות מיובשים",
    "פירות מיובשים": "אגוזים וגרעינים",
    "שיבולת שועל": "תחליפי חלב",
    "מוצרי קוקוס": "סושי ואסייתי",
    "שימורים וכבושים": "אורז וקטניות",
    "שמנים וחומץ": "תבלינים",
    "ביצים": "קמחים ואפיה",
    "סושי ואסייתי": "אורז וקטניות",
    "משקאות": "עוגיות וחטיפים",
    "יינות": "אגוזים וגרעינים",
    "ללא גלוטן": "תחליפי חלב",
    "מזווה מטבח": "תבלינים",
    "תחליפי חלב": "קפה תה וחליטות",
    "עוגיות וחטיפים": "קפה תה וחליטות",
    "קפה תה וחליטות": "עוגיות וחטיפים",
    "סוכרים": "קמחים ואפיה",
    "מחיות פירות": "שיבולת שועל",
    "טיפוח והיגיינה": "סבון מיכל",
    "מוצרי אלוורה": "טיפוח והיגיינה",
    "סבון מיכל": "טיפוח והיגיינה",
    "כלים מתכלים וקשיות": "ניירות אפיה אריזה ואחסון",
    "ניירות אפיה אריזה ואחסון": "חומרי ניקוי",
    "חומרי ניקוי": "ניירות אפיה אריזה ואחסון",
    "כללי לא למאכל": "חומרי ניקוי",
    "לחתול ולכלב": "כללי לא למאכל",
    "תבלינים": "שמנים וחומץ"
  };

  const HEBREW_STOPWORDS = new Set([
    "של", "עם", "ללא", "בטעם", "טעם", "אורגני", "אורגנית", "אורגניים",
    "טבעי", "טבעית", "במארז", "מארז", "יח", "גרם", "קג", "מל", "ליטר",
    "רגיל", "יבש", "שמן", "לכל", "סוגי", "אישי", "קלאסי", "דק", "עבה", "מלא",
    "בוטני", "botany", "דגש", "סוגת", "ליב", "אקופרנד", "תבואות", "סקיני", "לוריא"
  ]);

  function cleanTitle(str) {
    return String(str || "")
      .toLowerCase()
      .replace(/["'״׳`.,\-–—/\\()\[\]*!?:;]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function stripCatNumber(cat) {
    return String(cat || "").replace(/^\d+\.\s*/, "").trim();
  }

  function assignSmartCategories(sku) {
    const cleanCats = Array.isArray(sku && sku.cats)
      ? sku.cats.map(stripCatNumber).filter((c) => c && !LEGACY_AI_CAT_SET.has(c))
      : [];
    const dedup = [];
    for (const c of cleanCats) {
      if (!dedup.includes(c)) dedup.push(c);
    }
    if (dedup.length > 0) return dedup;
    const primary = stripCatNumber(sku && sku.primaryCat);
    if (primary && !LEGACY_AI_CAT_SET.has(primary)) return [primary];
    return ["מזווה מטבח"];
  }

  function classifyAndBuildCategories(skus) {
    const activeSkus = (skus || []).filter((s) => s && !s._deleted && s.inStock !== false);
    const working = (skus || []).filter((s) => s && !s._deleted);

    const counts = new Map();
    const bestImg = new Map();
    const fallbackImg = new Map();

    for (const sku of working) {
      const assigned = assignSmartCategories(sku);
      sku._computedCats = assigned;
      sku.cats = assigned;
      sku.primaryCat = assigned[0] || "מזווה מטבח";
      const photoUrl = sku.customPhoto || sku.origUrl || (sku.img && String(sku.img).startsWith("http") ? sku.img : "");
      for (const c of assigned) {
        counts.set(c, (counts.get(c) || 0) + 1);
        if (photoUrl) {
          if (sku.inStock !== false && !bestImg.has(c)) bestImg.set(c, photoUrl);
          if (!fallbackImg.has(c)) fallbackImg.set(c, photoUrl);
        }
      }
    }

    const sortedCats = Array.from(counts.entries())
      .sort((a, b) => {
        const ia = SITE_CATEGORY_INDEX.has(a[0]) ? SITE_CATEGORY_INDEX.get(a[0]) : 9999;
        const ib = SITE_CATEGORY_INDEX.has(b[0]) ? SITE_CATEGORY_INDEX.get(b[0]) : 9999;
        if (ia !== ib) return ia - ib;
        return b[1] - a[1] || a[0].localeCompare(b[0], "he");
      })
      .map(([cat, cnt]) => {
        const chosenPhoto = bestImg.get(cat) || fallbackImg.get(cat) || "./logo_circle.png";
        return {
          id: cat,
          label: cat,
          count: cnt,
          img: chosenPhoto,
          photo: chosenPhoto
        };
      });

    return { boxes: sortedCats, activeSkus, allSkus: working };
  }

  function extractCoreTokens(sku) {
    const words = cleanTitle(`${sku.name || ""} ${sku.posName || ""}`).split(" ").filter(Boolean);
    return words.filter((w) => w.length >= 2 && !/^\d+$/.test(w) && !HEBREW_STOPWORDS.has(w));
  }

  function computeSimilarProducts(targetSku, allSkus, limit) {
    const maxItems = limit || 8;
    if (!targetSku || !Array.isArray(allSkus)) return [];
    const targetTokens = extractCoreTokens(targetSku);
    const targetFirst = targetTokens[0] || "";
    const targetTokenSet = new Set(targetTokens);
    const targetCats = targetSku.cats || [];
    const targetPrimary = targetCats[0] || "";
    const targetBrand = cleanTitle(targetSku.brand || "");
    const targetPrice = Number(targetSku.price) || 0;

    const scored = [];
    for (const cand of allSkus) {
      if (!cand || cand.id === targetSku.id || cand._deleted || cand.inStock === false) continue;
      const candTokens = extractCoreTokens(cand);
      const candFirst = candTokens[0] || "";
      const candCats = cand.cats || [];
      const candPrimary = candCats[0] || "";

      let score = 0;
      if (targetFirst && candFirst && targetFirst === candFirst) score += 32;

      let sharedTokens = 0;
      for (const ct of candTokens) {
        if (targetTokenSet.has(ct)) sharedTokens++;
      }
      score += Math.min(3, sharedTokens) * 28;

      if (targetPrimary && candPrimary === targetPrimary) score += 38;
      let sharedCats = 0;
      for (const cc of candCats) {
        if (targetCats.includes(cc)) sharedCats++;
      }
      score += sharedCats * 16;

      const candBrand = cleanTitle(cand.brand || "");
      if (targetBrand && candBrand && targetBrand === candBrand) score += 20;

      if (targetPrice > 0 && cand.price > 0) {
        const ratio = Math.abs(cand.price - targetPrice) / Math.max(targetPrice, cand.price);
        if (ratio <= 0.35) score += Math.round((1 - ratio / 0.35) * 10);
      }

      if (score >= 16) {
        scored.push({ sku: cand, score });
      }
    }

    scored.sort((a, b) => b.score - a.score || Math.abs((a.sku.price || 0) - targetPrice) - Math.abs((b.sku.price || 0) - targetPrice));
    return scored.slice(0, maxItems).map((x) => x.sku);
  }

  function getComplementaryCategory(targetSku, boxes) {
    if (!targetSku || !Array.isArray(boxes) || boxes.length < 2) return null;
    const primary = (targetSku.cats && targetSku.cats[0]) || "";
    const mapped = COMPLEMENTARY_MAP[primary];
    if (mapped) {
      const hit = boxes.find((b) => b.id === mapped);
      if (hit) return hit;
    }
    const candidates = boxes.filter((b) => b.id !== "all" && !(targetSku.cats || []).includes(b.id));
    return candidates[0] || null;
  }

  function searchSkus(skus, queryRaw) {
    const list = Array.isArray(skus) ? skus : [];
    const q = cleanTitle(queryRaw || "");
    if (!q) return list;

    const qWords = q.split(" ").filter(Boolean);
    const scored = [];
    for (const sku of list) {
      if (!sku || sku._deleted) continue;
      const nameNorm = cleanTitle(sku.posName || sku.name || "");
      const nameWords = nameNorm.split(" ").filter(Boolean);
      const barcode = String(sku.barcode || "");

      let score = 0;
      if (q.length === 1) {
        if (nameNorm.startsWith(q)) score = 300;
        else if (nameWords.some((w) => w.startsWith(q))) score = 220;
      } else {
        const metaNorm = cleanTitle(`${sku.primaryCat || ""} ${(sku.cats || []).join(" ")} ${sku.unit || ""} ${sku.kw || ""}`);
        if (barcode && barcode.includes(q)) score = 320;
        else if (nameNorm.startsWith(q)) score = 300;
        else if (qWords.every((qw) => nameWords.some((nw) => nw.startsWith(qw)))) score = 260;
        else if (nameNorm.includes(q)) score = 210;
        else if (metaNorm.includes(q)) score = 160;
        else {
          const allCombined = nameNorm + " " + metaNorm;
          if (qWords.every((qw) => allCombined.includes(qw))) score = 130;
        }
      }

      if (score > 0) scored.push({ sku, score });
    }

    scored.sort((a, b) => b.score - a.score || (a.sku.name || "").localeCompare(b.sku.name || "", "he"));
    return scored.map((x) => x.sku);
  }

  // =========================================================================
  // 2. LIVE SYNC BRIDGE (LOCAL STORAGE + BROADCAST CHANNEL + CLOUD REST API)
  // =========================================================================
  function getCloudConfig() {
    const saved = readLS(CLOUD_CFG_KEY, null);
    if (saved && typeof saved === "object" && Object.prototype.hasOwnProperty.call(saved, "apiUrl")) {
      let url = saved.apiUrl || "";
      if (url.includes("makolet-tzivon-sync.makolet-tzivon.workers.dev")) {
        url = DEFAULT_CLOUD_API_URL;
        writeLS(CLOUD_CFG_KEY, { apiUrl: url, adminPin: saved.adminPin || "" });
      }
      return { apiUrl: url, adminPin: saved.adminPin || "" };
    }
    return { apiUrl: DEFAULT_CLOUD_API_URL, adminPin: "" };
  }

  function setCloudConfig(cfg) {
    const clean = {
      apiUrl: String((cfg && cfg.apiUrl) || "").trim().replace(/\/+$/, ""),
      adminPin: String((cfg && cfg.adminPin) || "").trim()
    };
    writeLS(CLOUD_CFG_KEY, clean);
    notifyChannel("cloud_cfg_updated", clean);
    return clean;
  }

  function getCatalogPatches() {
    const raw = readLS(PATCHES_KEY, null);
    if (raw && typeof raw === "object") {
      return {
        edits: raw.edits || {},
        added: Array.isArray(raw.added) ? raw.added : [],
        deleted: Array.isArray(raw.deleted) ? raw.deleted : [],
        updatedAt: raw.updatedAt || 0
      };
    }
    return { edits: {}, added: [], deleted: [], updatedAt: 0 };
  }

  function saveCatalogPatches(patches) {
    const next = {
      edits: patches.edits || {},
      added: patches.added || [],
      deleted: patches.deleted || [],
      updatedAt: Date.now()
    };
    writeLS(PATCHES_KEY, next);
    notifyChannel("catalog_updated", next);
    pushCloudCatalog(next);
    return next;
  }

  function applyCatalogPatches(baseSkus) {
    const patches = getCatalogPatches();
    const deletedSet = new Set(patches.deleted || []);
    const out = [];

    for (const raw of baseSkus || []) {
      if (!raw || deletedSet.has(raw.id)) continue;
      const clone = Object.assign({}, raw, {
        cats: Array.isArray(raw.cats) ? raw.cats.slice() : []
      });
      const ed = patches.edits[clone.id];
      if (ed) {
        if (ed.name != null) clone.name = ed.name;
        if (ed.posName != null) clone.posName = ed.posName;
        if (ed.price != null) clone.price = Number(ed.price);
        if (ed.unit != null) clone.unit = ed.unit;
        if (ed.barcode != null) clone.barcode = ed.barcode;
        if (ed.customPhoto) clone.customPhoto = ed.customPhoto;
        if (typeof ed.inStock === "boolean") clone.inStock = ed.inStock;
        if (Array.isArray(ed.cats) && ed.cats.length > 0) {
          const cleanCats = ed.cats.map(stripCatNumber).filter((c) => c && !LEGACY_AI_CAT_SET.has(c));
          if (cleanCats.length > 0) {
            clone.cats = cleanCats;
            clone.primaryCat = cleanCats[0];
            clone._customCats = true;
          }
        }
      }
      out.push(clone);
    }

    for (const addItem of patches.added || []) {
      if (!addItem || deletedSet.has(addItem.id)) continue;
      const clone = Object.assign({}, addItem, {
        cats: Array.isArray(addItem.cats) && addItem.cats.length > 0 ? addItem.cats.slice() : ["מזווה וכללי"],
        _customCats: true,
        _isCustomAdded: true
      });
      clone.primaryCat = clone.cats[0];
      out.unshift(clone);
    }

    return out;
  }

  function upsertProductEdit(skuId, fields) {
    const patches = getCatalogPatches();
    const addedIdx = patches.added.findIndex((x) => x.id === skuId);
    if (addedIdx >= 0) {
      patches.added[addedIdx] = Object.assign({}, patches.added[addedIdx], fields);
    } else {
      patches.edits[skuId] = Object.assign({}, patches.edits[skuId] || {}, fields);
    }
    return saveCatalogPatches(patches);
  }

  function addCustomProduct(product) {
    const patches = getCatalogPatches();
    const id = product.id || ("custom_" + Date.now());
    const item = {
      id,
      name: String(product.name || "").trim(),
      posName: String(product.posName || product.name || "").trim(),
      unit: String(product.unit || "יחידה").trim(),
      barcode: String(product.barcode || "").trim(),
      price: Number(product.price) || 0,
      cats: Array.isArray(product.cats) && product.cats.length > 0 ? product.cats : ["מזווה וכללי"],
      primaryCat: (product.cats && product.cats[0]) || "מזווה וכללי",
      img: product.img || "p01",
      customPhoto: product.customPhoto || "",
      inStock: product.inStock !== false,
      _customCats: true
    };
    patches.added.unshift(item);
    saveCatalogPatches(patches);
    return item;
  }

  function deleteProduct(skuId) {
    const patches = getCatalogPatches();
    patches.added = patches.added.filter((x) => x.id !== skuId);
    if (!patches.deleted.includes(skuId)) patches.deleted.push(skuId);
    delete patches.edits[skuId];
    return saveCatalogPatches(patches);
  }

  function getOrdersLocal() {
    const list = readLS(ORDERS_KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function saveOrdersLocal(list) {
    writeLS(ORDERS_KEY, list);
    notifyChannel("orders_updated", { count: list.length });
  }

  async function submitOrder(order) {
    const oid = (order && (order.orderId || order.id)) || ("TZ-" + Math.floor(100000 + Math.random() * 900000));
    const cleanOrder = Object.assign({}, order, {
      id: oid,
      orderId: oid,
      createdAt: (order && order.createdAt) || Date.now(),
      dateText: (order && order.dateText) || new Date().toLocaleString("he-IL", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }),
      status: (order && order.status) || "new"
    });

    const list = getOrdersLocal();
    const existingIdx = list.findIndex((o) => o.orderId === oid || o.id === oid);
    if (existingIdx >= 0) list[existingIdx] = cleanOrder;
    else list.unshift(cleanOrder);
    saveOrdersLocal(list);

    const cfg = getCloudConfig();
    if (cfg.apiUrl && cfg.apiUrl.startsWith("https://")) {
      try {
        await fetch(cfg.apiUrl + "/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cleanOrder)
        });
      } catch (e) {}
    }
    return cleanOrder;
  }

  async function updateOrderStatus(orderId, status, extra) {
    const list = getOrdersLocal();
    const idx = list.findIndex((o) => o.orderId === orderId || o.id === orderId);
    if (idx >= 0) {
      list[idx] = Object.assign({}, list[idx], extra || {}, { status });
      saveOrdersLocal(list);
    }
    const cfg = getCloudConfig();
    if (cfg.apiUrl && cfg.apiUrl.startsWith("https://")) {
      try {
        const headers = { "Content-Type": "application/json" };
        if (cfg.adminPin) headers["X-Admin-Pin"] = cfg.adminPin;
        await fetch(cfg.apiUrl + "/api/orders/" + encodeURIComponent(orderId), {
          method: "PATCH",
          headers,
          body: JSON.stringify(Object.assign({ status }, extra || {}))
        });
      } catch (e) {}
    }
    return list;
  }

  async function toggleOrderLinePicked(orderId, lineIdx) {
    const list = getOrdersLocal();
    const ord = list.find((o) => o.orderId === orderId || o.id === orderId);
    if (ord && Array.isArray(ord.lines) && ord.lines[lineIdx]) {
      const line = ord.lines[lineIdx];
      if (line.qty != null && Number(line.qty) <= 0) {
        line.picked = false;
        return list;
      }
      line.picked = !line.picked;
      saveOrdersLocal(list);
      const cfg = getCloudConfig();
      if (cfg.apiUrl && cfg.apiUrl.startsWith("https://")) {
        try {
          const headers = { "Content-Type": "application/json" };
          if (cfg.adminPin) headers["X-Admin-Pin"] = cfg.adminPin;
          await fetch(cfg.apiUrl + "/api/orders/" + encodeURIComponent(orderId), {
            method: "PATCH",
            headers,
            body: JSON.stringify({ lines: ord.lines })
          });
        } catch (e) {}
      }
    }
    return list;
  }

  async function updateOrderLineQty(orderId, lineIdx, delta, fallbackUnitPrice) {
    const list = getOrdersLocal();
    const ord = list.find((o) => o.orderId === orderId || o.id === orderId);
    if (ord && Array.isArray(ord.lines) && ord.lines[lineIdx]) {
      if (ord.origTotalPrice == null) ord.origTotalPrice = Number(ord.totalPrice || 0);
      const line = ord.lines[lineIdx];
      if (line.origQty == null) line.origQty = Number(line.qty != null ? line.qty : 1);
      if ((line.price == null || Number(line.price) === 0) && Number(fallbackUnitPrice) > 0) {
        line.price = Number(fallbackUnitPrice);
      }
      const nextQty = Math.max(0, Number(line.qty != null ? line.qty : 1) + Number(delta || 0));
      line.qty = nextQty;
      if (nextQty === 0) line.picked = false;

      const sum = ord.lines.reduce((acc, l) => acc + Number(l.qty != null ? l.qty : 1) * Number(l.price || 0), 0);
      ord.totalPrice = Math.round(sum * 100) / 100;
      saveOrdersLocal(list);

      const cfg = getCloudConfig();
      if (cfg.apiUrl && cfg.apiUrl.startsWith("https://")) {
        try {
          const headers = { "Content-Type": "application/json" };
          if (cfg.adminPin) headers["X-Admin-Pin"] = cfg.adminPin;
          await fetch(cfg.apiUrl + "/api/orders/" + encodeURIComponent(orderId), {
            method: "PATCH",
            headers,
            body: JSON.stringify({
              lines: ord.lines,
              totalPrice: ord.totalPrice,
              origTotalPrice: ord.origTotalPrice
            })
          });
        } catch (e) {}
      }
    }
    return list;
  }

  async function deleteOrder(orderId) {
    const list = getOrdersLocal().filter((o) => o.orderId !== orderId && o.id !== orderId);
    saveOrdersLocal(list);
    const cfg = getCloudConfig();
    if (cfg.apiUrl && cfg.apiUrl.startsWith("https://")) {
      try {
        const headers = {};
        if (cfg.adminPin) headers["X-Admin-Pin"] = cfg.adminPin;
        await fetch(cfg.apiUrl + "/api/orders/" + encodeURIComponent(orderId), {
          method: "DELETE",
          headers
        });
      } catch (e) {}
    }
    return list;
  }

  async function pushCloudCatalog(patches) {
    const cfg = getCloudConfig();
    if (!cfg.apiUrl || !cfg.apiUrl.startsWith("https://")) return false;
    try {
      const headers = { "Content-Type": "application/json" };
      if (cfg.adminPin) headers["X-Admin-Pin"] = cfg.adminPin;
      const res = await fetch(cfg.apiUrl + "/api/catalog", {
        method: "PUT",
        headers,
        body: JSON.stringify(patches)
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  async function fetchCloudCatalog() {
    const cfg = getCloudConfig();
    if (!cfg.apiUrl || !cfg.apiUrl.startsWith("https://")) return null;
    try {
      const res = await fetch(cfg.apiUrl + "/api/catalog", { cache: "no-store" });
      if (!res.ok) return null;
      const remote = await res.json();
      if (remote && typeof remote === "object") {
        const local = getCatalogPatches();
        if ((remote.updatedAt || 0) > (local.updatedAt || 0)) {
          writeLS(PATCHES_KEY, remote);
          notifyChannel("catalog_updated", remote);
          return remote;
        }
      }
    } catch (e) {}
    return null;
  }

  async function fetchCloudOrders() {
    const cfg = getCloudConfig();
    if (!cfg.apiUrl || !cfg.apiUrl.startsWith("https://")) return getOrdersLocal();
    try {
      const headers = {};
      if (cfg.adminPin) headers["X-Admin-Pin"] = cfg.adminPin;
      const res = await fetch(cfg.apiUrl + "/api/orders", { headers, cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.orders)) {
          writeLS(ORDERS_KEY, data.orders);
          return data.orders;
        }
      }
    } catch (e) {}
    return getOrdersLocal();
  }

  async function lookupBarcode(barcode) {
    const clean = String(barcode || "").replace(/[^\d]/g, "");
    if (!clean) return { ok: false, found: false, barcode: "", photos: [] };
    const cfg = getCloudConfig();
    if (cfg.apiUrl && cfg.apiUrl.startsWith("https://")) {
      try {
        const res = await fetch(cfg.apiUrl + "/api/lookup?barcode=" + encodeURIComponent(clean), { cache: "no-store" });
        if (res.ok) return await res.json();
      } catch (e) {}
    }
    // Direct client fallback via OpenFoodFacts if cloud API unavailable
    try {
      const res = await fetch("https://world.openfoodfacts.org/api/v2/product/" + encodeURIComponent(clean) + ".json?fields=product_name,product_name_he,brands,quantity,image_front_url,image_url");
      if (res.ok) {
        const j = await res.json();
        const p = j && j.product;
        const photo = (p && (p.image_front_url || p.image_url)) || "";
        const name = (p && (p.product_name_he || p.product_name)) || "";
        return { ok: true, found: Boolean(name || photo), barcode: clean, name, brand: (p && p.brands) || "", unit: (p && p.quantity) || "", photo, photos: photo ? [photo] : [] };
      }
    } catch (e) {}
    return { ok: false, found: false, barcode: clean, photos: [] };
  }

  async function searchProductImages(query) {
    const q = String(query || "").trim();
    if (!q) return { ok: false, photos: [] };
    const cfg = getCloudConfig();
    if (cfg.apiUrl && cfg.apiUrl.startsWith("https://")) {
      try {
        const res = await fetch(cfg.apiUrl + "/api/image-search?q=" + encodeURIComponent(q), { cache: "no-store" });
        if (res.ok) return await res.json();
      } catch (e) {}
    }
    return { ok: false, photos: [] };
  }

  function onSync(callback) {
    if (typeof callback !== "function") return;
    if (bc) {
      bc.addEventListener("message", (evt) => callback(evt.data));
    }
    if (typeof window !== "undefined") {
      window.addEventListener("storage", (evt) => {
        if (evt.key === PATCHES_KEY) callback({ type: "catalog_updated" });
        else if (evt.key === ORDERS_KEY) callback({ type: "orders_updated" });
      });
    }
  }

  const TaxonomyApi = {
    classifyAndBuildCategories,
    computeSimilarProducts,
    getComplementaryCategory,
    assignSmartCategories,
    stripCatNumber,
    searchSkus
  };

  const SyncApi = {
    getCloudConfig,
    setCloudConfig,
    getCatalogPatches,
    saveCatalogPatches,
    applyCatalogPatches,
    upsertProductEdit,
    addCustomProduct,
    deleteProduct,
    getOrdersLocal,
    saveOrdersLocal,
    submitOrder,
    updateOrderStatus,
    toggleOrderLinePicked,
    updateOrderLineQty,
    deleteOrder,
    fetchCloudCatalog,
    fetchCloudOrders,
    pushCloudCatalog,
    lookupBarcode,
    searchProductImages,
    onSync
  };

  root.MakoletTaxonomy = TaxonomyApi;
  root.MakoletSync = SyncApi;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { MakoletTaxonomy: TaxonomyApi, MakoletSync: SyncApi };
  }
})(typeof window !== "undefined" ? window : globalThis);
