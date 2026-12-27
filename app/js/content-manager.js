/* Optional avatar video manager.
 * - No auto-downloads. No startup/first-run downloads.
 * - Missing videos are normal and must not block gameplay.
 * - Supports per-video download, verify, stage, activate, remove, local resolve.
 */
(function (root, factory) {
  var api = factory(root.FinkContentCatalog, root.FinkContentStore);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkContentManager = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (catalog, storeApi) {
  "use strict";

  var CACHE_NAME = "fink-avatar-videos-v1";

  function create(options) {
    options = options || {};
    var storage = options.storage || (typeof localStorage === "undefined" ? null : localStorage);
    var store = (options.store || storeApi.create(storage));
    var fetchFn = options.fetch || (typeof fetch === "function" ? fetch.bind(globalThis) : null);
    var now = options.now || function () { return new Date().toISOString(); };
    var baseUrl = options.baseUrl || defaultBaseUrl();
    var manifestFile = options.manifestFile || "manifest.json";
    var manifestUrl = options.manifestUrl || (baseUrl.replace(/\/?$/, "/") + manifestFile);
    var bundledManifestUrl = options.bundledManifestUrl || ("content/avatar-videos/v1/" + manifestFile);
    var listeners = [];
    var objectUrlCache = {};
    // Private delivery: signed, short-lived URLs issued by the entitlement
    // worker for specific assets. No storage credentials or permanent asset URLs.
    var cfg = (typeof globalThis !== "undefined" && globalThis.FINK_CONTENT) || {};
    var monetization = (typeof globalThis !== "undefined" && globalThis.FINK_MONETIZATION) || {};
    var contentApiBaseUrl = String(options.contentApiBaseUrl || cfg.contentApiBaseUrl || "").replace(/\/+$/, "");
    // Optional convenience: explicitly opt in to using the entitlement worker URL.
    if (!contentApiBaseUrl && cfg.useEntitlementWorkerForContent === true) {
      contentApiBaseUrl = String(monetization.workerUrl || "").replace(/\/+$/, "");
    }
    var contentSession = options.contentSession || null;
    if (!contentSession && typeof globalThis !== "undefined" && globalThis.FinkEntitlementSession && contentApiBaseUrl) {
      try { contentSession = globalThis.FinkEntitlementSession.create({ baseUrl: contentApiBaseUrl, storage: storage }); } catch (e) { contentSession = null; }
    }
    // Signed delivery is opt-in (requires explicit config). This prevents
    // breaking existing environments before the private Worker+R2 route is deployed.
    var useSignedDelivery = options.useSignedDelivery;
    if (typeof useSignedDelivery !== "boolean") useSignedDelivery = cfg.useSignedDelivery;
    if (typeof useSignedDelivery !== "boolean") useSignedDelivery = !!contentApiBaseUrl;
    if (options.legacyPublicDelivery === true || cfg.legacyPublicDelivery === true) useSignedDelivery = false;

    function isHttpUrl(value) { return /^https?:\/\//i.test(String(value || "")); }
    function defaultBaseUrl() {
      var cfg = (typeof globalThis !== "undefined" && globalThis.FINK_CONTENT) || {};
      if (isHttpUrl(cfg.avatarVideosBaseUrl)) return String(cfg.avatarVideosBaseUrl);
      if (isHttpUrl(cfg.baseUrl)) return String(cfg.baseUrl);
      // Local/dev default: same-origin content path (works with ./start-server.sh).
      if (typeof location !== "undefined" && location.origin && location.origin !== "null" && isHttpUrl(location.origin)) {
        return location.origin.replace(/\/$/, "") + "/videos/";
      }
      return "https://finklinks.com.ng/videos/";
    }

    function emit(event) { listeners.slice().forEach(function (fn) { try { fn(event); } catch (e) {} }); }
    function on(fn) { if (typeof fn === "function") listeners.push(fn); return function () { listeners = listeners.filter(function (x) { return x !== fn; }); }; }

    function normalizeBase(url) { return String(url || "").replace(/\/?$/, "/"); }
    function joinUrl(base, rel) { return normalizeBase(base) + String(rel || "").replace(/^\/+/, ""); }
    function isSafeRelPath(rel) {
      if (typeof rel !== "string" || !rel || rel.indexOf("\\") >= 0) return false;
      if (rel.indexOf("..") >= 0 || rel.indexOf("//") >= 0) return false;
      if (rel.charAt(0) === "/") return false;
      return /^[A-Za-z0-9._\/\-]+$/.test(rel);
    }

    function sha256Hex(buffer) {
      var subtle = globalThis.crypto && globalThis.crypto.subtle;
      if (!subtle || !buffer) return Promise.reject(new Error("sha256-unavailable"));
      return subtle.digest("SHA-256", buffer).then(function (hash) {
        var bytes = new Uint8Array(hash); var out = [];
        for (var i = 0; i < bytes.length; i++) out.push(("0" + bytes[i].toString(16)).slice(-2));
        return out.join("");
      });
    }

    function hasCordovaFs() {
      return typeof cordova !== "undefined" && !!(cordova.file && cordova.file.dataDirectory) && typeof globalThis.resolveLocalFileSystemURL === "function";
    }
    function hasCacheStorage() { return typeof caches !== "undefined" && !!caches.open; }
    function cacheKey(id) { return "https://fink-content.local/avatar-video/" + encodeURIComponent(id); }
    function cacheStagingKey(id) { return "https://fink-content.local/avatar-video-staging/" + encodeURIComponent(id); }

    function fetchJson(url) {
      if (!fetchFn) return Promise.reject(new Error("fetch-unavailable"));
      return fetchFn(url, { cache: "no-store" }).then(function (res) {
        if (!res || !res.ok) throw new Error("http-" + (res ? res.status : 0));
        return res.json();
      });
    }

    function validateManifest(manifest) {
      if (!manifest || (manifest.manifestVersion !== 3 && manifest.manifestVersion !== 2 && manifest.manifestVersion !== 1)) throw new Error("invalid-manifest");
      if (!Array.isArray(manifest.assets)) throw new Error("invalid-manifest-assets");
      manifest.assets.forEach(function (a) {
        if (!a || typeof a.id !== "string" || !a.id) throw new Error("invalid-asset-id");
        if (!isSafeRelPath(a.path) || !isSafeRelPath(a.logicalPath)) throw new Error("invalid-file-path");
        if (!a.sha256 || typeof a.sha256 !== "string") throw new Error("missing-sha256");
        if (typeof a.bytes !== "number" || a.bytes < 0) throw new Error("invalid-bytes");
      });
      if (manifest.collections !== undefined) {
        if (!Array.isArray(manifest.collections)) throw new Error("invalid-collections");
        manifest.collections.forEach(function (c) {
          if (!c || typeof c.id !== "string" || !c.id) throw new Error("invalid-collection");
          if (!Array.isArray(c.assetIds)) throw new Error("invalid-collection-assets");
        });
      }
      return manifest;
    }

    function loadManifest() {
      return fetchJson(manifestUrl).then(function (m) { validateManifest(m); store.setManifest(m); return m; })
        .catch(function () {
          var cached = store.getManifest();
          if (cached) return cached;
          return fetchJson(bundledManifestUrl).then(function (m) { validateManifest(m); store.setManifest(m); return m; });
        });
    }
    function getManifest() { var cached = store.getManifest(); return cached ? Promise.resolve(cached) : loadManifest(); }
    function assetById(manifest, id) { var assets = (manifest && manifest.assets) || []; for (var i = 0; i < assets.length; i++) if (assets[i].id === id) return assets[i]; return null; }
    function assetByLogicalPath(manifest, logicalPath) { var assets = (manifest && manifest.assets) || []; for (var i = 0; i < assets.length; i++) if (assets[i].logicalPath === logicalPath) return assets[i]; return null; }

    function status(id) {
      var installed = store.getInstalled(id);
      var partial = store.load().partial[id] || null;
      return { id: id, installed: !!(installed && installed.status === "installed"), installedRecord: installed, partial: partial };
    }
    function collectionForHero(manifest, collectionId) {
      var cols = (manifest && manifest.collections) || [];
      for (var i = 0; i < cols.length; i++) if (cols[i].id === collectionId) return cols[i];
      return null;
    }
    function assetsForCollection(manifest, collectionId) {
      var col = collectionForHero(manifest, collectionId);
      if (!col) return [];
      var ids = {};
      (col.assetIds || []).forEach(function (id) { ids[id] = true; });
      return (manifest.assets || []).filter(function (a) { return !!ids[a.id]; });
    }
    function collectionStatusFromManifest(manifest, collectionId) {
      var col = collectionForHero(manifest, collectionId);
      if (!col) return { id: collectionId, known: false, installed: false, partial: false, installedCount: 0, fileCount: 0, bytesTotal: 0, bytesInstalled: 0 };
      var assets = assetsForCollection(manifest, collectionId);
      var installedCount = 0, bytesInstalled = 0, partial = false;
      assets.forEach(function (a) {
        var rec = store.getInstalled(a.id);
        if (rec && rec.status === "installed" && rec.sha256 === a.sha256 && rec.version === (a.version || "1")) {
          installedCount++; bytesInstalled += a.bytes;
        } else if (store.load().partial[a.id]) {
          partial = true;
        }
      });
      var record = store.getCollectionRecord(collectionId) || {};
      return {
        id: collectionId,
        name: col.name,
        heroKey: col.heroKey,
        appearanceId: col.appearanceId,
        known: true,
        installed: installedCount === assets.length && assets.length > 0,
        partial: partial || (installedCount > 0 && installedCount < assets.length),
        installedCount: installedCount,
        fileCount: assets.length,
        bytesTotal: col.bytesTotal || assets.reduce(function (n,a){return n+a.bytes;},0),
        bytesInstalled: bytesInstalled,
        assigned: store.getAssignedCollectionId() === collectionId,
        lastError: record.lastError || ""
      };
    }
    function allStatuses() {
      return getManifest().then(function (manifest) {
        return (manifest.assets || []).map(function (a) {
          var s = status(a.id);
          return { id: a.id, logicalPath: a.logicalPath, label: a.label || a.logicalPath, bytes: a.bytes, installed: s.installed, partial: s.partial, installedRecord: s.installedRecord, version: a.version || "1" };
        });
      });
    }
    function allCollectionStatuses() {
      return getManifest().then(function (manifest) {
        return (manifest.collections || []).map(function (c) { return collectionStatusFromManifest(manifest, c.id); });
      });
    }

    // --- Web Cache Storage backend ---
    function cachePut(id, buffer, mime) {
      if (!hasCacheStorage()) return Promise.reject(new Error("cache-storage-unavailable"));
      return caches.open(CACHE_NAME).then(function (cache) {
        var res = new Response(buffer, { headers: { "Content-Type": mime || "video/mp4", "X-Fink-Asset": id } });
        return cache.put(cacheKey(id), res);
      });
    }
    function cacheMatch(id) {
      if (!hasCacheStorage()) return Promise.resolve(null);
      return caches.open(CACHE_NAME).then(function (cache) { return cache.match(cacheKey(id)); }).then(function (res) {
        if (!res) return null;
        return res.blob().then(function (blob) {
          if (objectUrlCache[id]) return objectUrlCache[id];
          var url = URL.createObjectURL(blob);
          objectUrlCache[id] = url;
          return url;
        });
      }).catch(function () { return null; });
    }
    function cacheDelete(id) {
      if (!hasCacheStorage()) return Promise.resolve();
      if (objectUrlCache[id]) { try { URL.revokeObjectURL(objectUrlCache[id]); } catch (e) {} delete objectUrlCache[id]; }
      return caches.open(CACHE_NAME).then(function (cache) { return cache.delete(cacheKey(id)); });
    }

    // --- Cordova File backend ---
    function storageRoot() {
      if (options.storageRoot) return Promise.resolve(options.storageRoot);
      if (hasCordovaFs()) {
        return new Promise(function (resolve, reject) {
          globalThis.resolveLocalFileSystemURL(cordova.file.dataDirectory, function (entry) {
            entry.getDirectory("fink-avatar-videos", { create: true }, resolve, reject);
          }, reject);
        });
      }
      return Promise.reject(new Error("filesystem-unavailable"));
    }
    function getDir(parent, name, create) { return new Promise(function (resolve, reject) { parent.getDirectory(name, { create: !!create }, resolve, reject); }); }
    function getFile(parent, name, create) { return new Promise(function (resolve, reject) { parent.getFile(name, { create: !!create }, resolve, reject); }); }
    function writeFile(dirEntry, name, blob) {
      return getFile(dirEntry, name, true).then(function (fileEntry) {
        return new Promise(function (resolve, reject) {
          fileEntry.createWriter(function (writer) {
            writer.onwriteend = function () { resolve(fileEntry); };
            writer.onerror = reject;
            writer.write(blob);
          }, reject);
        });
      });
    }
    function readFileBuffer(fileEntry) {
      return new Promise(function (resolve, reject) {
        fileEntry.file(function (file) { var reader = new FileReader(); reader.onloadend = function () { resolve(reader.result); }; reader.onerror = reject; reader.readAsArrayBuffer(file); }, reject);
      });
    }
    function removeEntry(entry) { return new Promise(function (resolve, reject) { if (!entry) return resolve(); var fn = entry.isDirectory ? entry.removeRecursively : entry.remove; fn.call(entry, resolve, reject); }); }
    function fnv1aHex(str) {
      var h = 2166136261;
      for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
      return (h >>> 0).toString(16);
    }
    function fileNameFor(id) {
      // Opaque local filename; logical asset ID remains the key.
      var safe = String(id || "");
      var hex = "";
      try {
        if (globalThis.crypto && globalThis.crypto.subtle && typeof TextEncoder !== "undefined") {
          // async path not usable here; fall back to deterministic opaque name.
        }
      } catch (e) {}
      // Deterministic opaque name (no logical path/id leak in filename).
      var h1 = fnv1aHex(safe);
      var h2 = fnv1aHex("fink:" + safe);
      return "av-" + h2 + h1 + ".bin";
    }

    function storeFile(id, buffer, mime, fromStaging) {
      if (hasCordovaFs()) {
        return storageRoot().then(function (rootDir) { return getDir(rootDir, fromStaging ? "staging" : "installed", true); })
          .then(function (dir) { return writeFile(dir, fileNameFor(id), new Blob([buffer], { type: mime || "video/mp4" })); });
      }
      if (hasCacheStorage()) {
        return caches.open(CACHE_NAME).then(function (cache) {
          var res = new Response(buffer, { headers: { "Content-Type": mime || "video/mp4", "X-Fink-Asset": id } });
          return cache.put(fromStaging ? cacheStagingKey(id) : cacheKey(id), res);
        });
      }
      return Promise.reject(new Error("no-storage-backend"));
    }
    function readStoredBuffer(id, fromStaging) {
      if (hasCordovaFs()) {
        return storageRoot().then(function (rootDir) { return getDir(rootDir, fromStaging ? "staging" : "installed", true); })
          .then(function (dir) { return getFile(dir, fileNameFor(id), false); })
          .then(readFileBuffer);
      }
      if (hasCacheStorage()) {
        return caches.open(CACHE_NAME).then(function (cache) { return cache.match(fromStaging ? cacheStagingKey(id) : cacheKey(id)); }).then(function (res) {
          if (!res) throw new Error("not-found");
          return res.arrayBuffer();
        });
      }
      return Promise.reject(new Error("no-storage-backend"));
    }

    function verifyStored(id, asset, fromStaging) {
      return readStoredBuffer(id, fromStaging).then(function (buffer) {
        if (buffer.byteLength !== asset.bytes) throw new Error("verify-size-mismatch");
        return sha256Hex(buffer).then(function (hash) {
          if (hash !== asset.sha256) throw new Error("verify-hash-mismatch");
          return true;
        });
      });
    }

    function activate(id, asset) {
      if (hasCacheStorage()) {
        return caches.open(CACHE_NAME).then(function (cache) {
          return cache.match(cacheStagingKey(id)).then(function (res) {
            if (!res) throw new Error("staging-missing");
            return cache.put(cacheKey(id), res.clone()).then(function () { return cache.delete(cacheStagingKey(id)); });
          });
        }).then(function () {
          if (objectUrlCache[id]) { try { URL.revokeObjectURL(objectUrlCache[id]); } catch (e) {} delete objectUrlCache[id]; }
          store.markInstalled(id, { id: id, version: asset.version || "1", status: "installed", installedAt: now(), bytes: asset.bytes, logicalPath: asset.logicalPath, sha256: asset.sha256, backend: "cache" });
          emit({ type: "installed", id: id });
          return { ok: true, id: id };
        });
      }
      if (hasCordovaFs()) {
        return storageRoot().then(function (rootDir) {
          return Promise.all([getDir(rootDir, "staging", true), getDir(rootDir, "installed", true)]).then(function (parts) {
            var staging = parts[0], installedDir = parts[1];
            return getFile(staging, fileNameFor(id), false).then(readFileBuffer).then(function (buffer) {
              return writeFile(installedDir, fileNameFor(id), new Blob([buffer], { type: asset.mime || "video/mp4" })).then(function () {
                return getFile(staging, fileNameFor(id), false).then(function (e) { return removeEntry(e); }).catch(function () {});
              });
            });
          });
        }).then(function () {
          store.markInstalled(id, { id: id, version: asset.version || "1", status: "installed", installedAt: now(), bytes: asset.bytes, logicalPath: asset.logicalPath, sha256: asset.sha256, backend: "fs" });
          emit({ type: "installed", id: id });
          return { ok: true, id: id };
        });
      }
      return Promise.reject(new Error("no-storage-backend"));
    }

    function shouldDownloadAsset(asset) {
      var rec = store.getInstalled(asset.id);
      if (!rec || rec.status !== "installed") return true;
      // selective update: only when version/hash differs
      if (rec.sha256 !== asset.sha256) return true;
      if ((rec.version || "1") !== (asset.version || "1")) return true;
      return false;
    }

    function authHeaders() {
      var h = { "Accept": "application/json" };
      var token = "";
      try {
        if (contentSession && typeof contentSession.readToken === "function") token = String(contentSession.readToken() || "");
        else if (typeof globalThis !== "undefined" && globalThis.localStorage) token = String(globalThis.localStorage.getItem("fink.entitlement.session.v1") || "");
      } catch (e) {}
      if (token) h.Authorization = "Bearer " + token;
      return h;
    }

    function ensureContentSession(force) {
      if (!contentSession || typeof contentSession.ensure !== "function") return Promise.resolve({ ok: false, reason: "content-session-unavailable" });
      return Promise.resolve(contentSession.ensure(force ? { force: true } : undefined)).then(function (res) {
        if (res && res.ok === false) return { ok: false, reason: res.reason || "session-unavailable" };
        return { ok: true, sessionToken: (res && res.sessionToken) || "" };
      }).catch(function (err) { return { ok: false, reason: String(err && err.message || err) }; });
    }

    function requestSignedAssetGrant(assetId, retried) {
      if (!fetchFn) return Promise.reject(new Error("fetch-unavailable"));
      if (!contentApiBaseUrl) return Promise.reject(new Error("content-api-not-configured"));
      return ensureContentSession(false).then(function (session) {
        if (!session.ok) throw new Error(session.reason || "session-unavailable");
        return fetchFn(contentApiBaseUrl + "/content/access", {
          method: "POST",
          cache: "no-store",
          headers: Object.assign({ "Content-Type": "application/json" }, authHeaders()),
          body: JSON.stringify({ assetIds: [assetId] })
        });
      }).then(function (res) {
        if (res && res.status === 401 && !retried && contentSession && typeof contentSession.invalidate === "function") {
          return Promise.resolve(contentSession.invalidate()).then(function () { return ensureContentSession(true); }).then(function () { return requestSignedAssetGrant(assetId, true); });
        }
        return Promise.resolve().then(function () { return res && res.json ? res.json() : null; }).catch(function () { return null; }).then(function (payload) {
          if (!res || !res.ok || !payload || payload.ok !== true) {
            var reason = (payload && payload.reason) || ("http-" + (res ? res.status : 0));
            throw new Error(reason);
          }
          var assets = Array.isArray(payload.assets) ? payload.assets : [];
          var found = null;
          for (var i = 0; i < assets.length; i++) if (assets[i] && assets[i].id === assetId && assets[i].url) { found = assets[i]; break; }
          if (!found) throw new Error("signed-url-missing");
          // Authorization is sent by header (never in URL/query).
          return {
            url: joinUrl(contentApiBaseUrl, found.url),
            expiresAt: found.expiresAt || null,
            token: found.token || null,
            authorization: found.authorization || "Bearer"
          };
        });
      });
    }

    function fetchAssetBytes(asset, manifest) {
      // Signed delivery: POST access grant -> GET asset with Authorization header.
      // Legacy delivery: GET manifest-declared URL (used only when explicitly configured).
      if (useSignedDelivery) {
        return requestSignedAssetGrant(asset.id, false).then(function (grant) {
          var headers = { "Accept": "video/mp4,application/octet-stream,*/*" };
          if (grant.token) headers.Authorization = "Bearer " + String(grant.token);
          return fetchFn(grant.url, { method: "GET", cache: "no-store", headers: headers });
        });
      }
      var url = joinUrl((manifest && manifest.baseUrl) || baseUrl, asset.path);
      return fetchFn(url, { method: "GET", cache: "no-store" });
    }

    function downloadAsset(id, onProgress) {
      if (!fetchFn) return Promise.reject(new Error("fetch-unavailable"));
      return getManifest().then(function (manifest) {
        var asset = assetById(manifest, id);
        if (!asset) throw new Error("asset-not-found");
        emit({ type: "download-start", id: id, bytesTotal: asset.bytes });
        store.markPartial(id, { id: id, version: asset.version || "1", status: "downloading", bytesDone: 0, bytesTotal: asset.bytes, startedAt: now() });
        return fetchAssetBytes(asset, manifest).then(function (res) {
          if (!res || !res.ok) throw new Error("http-" + (res ? res.status : 0));
          return res.arrayBuffer();
        }).then(function (buffer) {
          if (buffer.byteLength !== asset.bytes) throw new Error("size-mismatch");
          if (onProgress) onProgress({ id: id, bytesDone: buffer.byteLength, bytesTotal: asset.bytes });
          return sha256Hex(buffer).then(function (hash) {
            if (hash !== asset.sha256) throw new Error("hash-mismatch");
            return storeFile(id, buffer, asset.mime || "video/mp4", true).then(function () {
              return verifyStored(id, asset, true).then(function () { return activate(id, asset); });
            });
          });
        });
      }).catch(function (err) {
        try { store.markPartial(id, { id: id, status: "failed", error: String(err && err.message || err), updatedAt: now() }); } catch (e) {}
        emit({ type: "error", id: id, error: String(err && err.message || err) });
        throw err;
      });
    }

    function removeAsset(id) {
      var done;
      if (hasCacheStorage()) {
        done = caches.open(CACHE_NAME).then(function (cache) {
          return Promise.all([cache.delete(cacheKey(id)), cache.delete(cacheStagingKey(id))]);
        }).then(function () {
          if (objectUrlCache[id]) { try { URL.revokeObjectURL(objectUrlCache[id]); } catch (e) {} delete objectUrlCache[id]; }
        });
      } else if (hasCordovaFs()) {
        done = storageRoot().then(function (rootDir) {
          return Promise.all([
            getDir(rootDir, "installed", true).then(function (dir) { return getFile(dir, fileNameFor(id), false).then(removeEntry).catch(function () {}); }),
            getDir(rootDir, "staging", true).then(function (dir) { return getFile(dir, fileNameFor(id), false).then(removeEntry).catch(function () {}); })
          ]);
        });
      } else done = Promise.resolve();
      return done.then(function () { store.removeInstalled(id); store.clearPartial(id); emit({ type: "removed", id: id }); return { ok: true, id: id }; });
    }

    function downloadCollection(collectionId, onProgress) {
      if (!fetchFn) return Promise.reject(new Error("fetch-unavailable"));
      var prefs = store.getPreferences();
      if (prefs.wifiOnly && !networkAllowsLargeDownload()) return Promise.reject(new Error("wifi-only"));
      return getManifest().then(function (manifest) {
        var assets = assetsForCollection(manifest, collectionId);
        if (!assets.length) throw new Error("collection-not-found");
        var pending = assets.filter(shouldDownloadAsset);
        var total = pending.length;
        var completed = 0;
        store.setCollectionRecord(collectionId, { id: collectionId, status: total ? "downloading" : "installed", total: total, completed: 0, updatedAt: now() });
        emit({ type: "collection-start", collectionId: collectionId, total: total });
        function next(i) {
          if (i >= pending.length) {
            store.setCollectionRecord(collectionId, { id: collectionId, status: "installed", total: total, completed: completed, updatedAt: now(), lastError: "" });
            emit({ type: "collection-installed", collectionId: collectionId });
            return Promise.resolve({ ok: true, collectionId: collectionId, downloaded: completed });
          }
          var asset = pending[i];
          return downloadAsset(asset.id, function (ev) {
            if (onProgress) onProgress({ collectionId: collectionId, assetId: asset.id, file: asset.logicalPath, completed: completed, total: total, bytesDone: ev.bytesDone, bytesTotal: ev.bytesTotal });
          }).then(function () {
            completed++;
            store.setCollectionRecord(collectionId, { id: collectionId, status: "downloading", total: total, completed: completed, updatedAt: now() });
            emit({ type: "collection-progress", collectionId: collectionId, completed: completed, total: total });
            return next(i + 1);
          });
        }
        return next(0).catch(function (err) {
          store.setCollectionRecord(collectionId, { id: collectionId, status: "partial", total: total, completed: completed, updatedAt: now(), lastError: String(err && err.message || err) });
          emit({ type: "collection-error", collectionId: collectionId, error: String(err && err.message || err) });
          throw err;
        });
      });
    }

    function removeCollection(collectionId) {
      return getManifest().then(function (manifest) {
        var assets = assetsForCollection(manifest, collectionId);
        var i = 0;
        function next() { if (i >= assets.length) return Promise.resolve(); var a = assets[i++]; return removeAsset(a.id).catch(function(){}).then(next); }
        return next().then(function () {
          store.removeCollectionRecord(collectionId);
          emit({ type: "collection-removed", collectionId: collectionId });
          return { ok: true, collectionId: collectionId };
        });
      });
    }

    function localUrlForId(id) {
      if (!store.isInstalled(id)) return Promise.resolve(null);
      if (hasCacheStorage()) return cacheMatch(id);
      if (hasCordovaFs()) {
        return storageRoot().then(function (rootDir) {
          return getDir(rootDir, "installed", true).then(function (dir) { return getFile(dir, fileNameFor(id), false); })
            .then(function (entry) { return entry.toURL ? entry.toURL() : (entry.nativeURL || null); });
        }).catch(function () { return null; });
      }
      return Promise.resolve(null);
    }

    // Resolve by logicalPath (used by battle view). Never trigger download.
    // Prefer installed local copy. If not installed, return bundled logicalPath
    // so pre-exclusion builds still work; when core packaging excludes optional
    // videos, the URL will be missing and the video element will fail/skip.
    function resolveMediaUrl(logicalPath) {
      var id = catalog && catalog.idFromLogicalPath ? catalog.idFromLogicalPath(logicalPath) : ("battle-video:" + logicalPath);
      return localUrlForId(id).then(function (url) {
        if (url) return { url: url, source: "installed", id: id, missing: false };
        return { url: logicalPath, source: "bundled", id: id, missing: false };
      }).catch(function () { return { url: logicalPath, source: "bundled", id: id, missing: false }; });
    }

    function remindersEnabled() { return store.getReminders() === "on"; }
    function setRemindersEnabled(enabled) { store.setReminders(enabled ? "on" : "off"); return remindersEnabled(); }

    function getPreferences() { return store.getPreferences(); }
    function setPreference(name, value) { store.setPreference(name, value); return store.getPreferences(); }

    function networkAllowsLargeDownload() {
      var prefs = store.getPreferences();
      if (!prefs.wifiOnly) return true;
      try {
        var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (!conn) return true; // unknown - do not block
        if (conn.type) return conn.type === "wifi" || conn.type === "ethernet";
        if (typeof conn.saveData === "boolean" && conn.saveData) return false;
      } catch (e) {}
      return true;
    }

    function pickRandomCollectionId() {
      var heroes = catalog.heroes();
      var idx = Math.floor(Math.random() * heroes.length);
      if (idx < 0) idx = 0; if (idx >= heroes.length) idx = heroes.length - 1;
      return heroes[idx].collectionId || heroes[idx].appearanceId;
    }

    function getAssignedCollectionId() { return store.getAssignedCollectionId(); }
    function assignStarterCollection() {
      var existing = store.getAssignedCollectionId();
      if (existing && catalog.isKnownCollectionId(existing)) return existing;
      var picked = pickRandomCollectionId();
      store.setAssignedCollectionId(picked);
      emit({ type: "collection-assigned", collectionId: picked });
      return picked;
    }

    function ensureAssignedCollectionDownloaded(onProgress) {
      var id = assignStarterCollection();
      return downloadCollection(id, onProgress);
    }

    function checkForUpdates() {
      // Force manifest refresh from network; fall back to cache if offline.
      return fetchJson(manifestUrl).then(function (m) {
        validateManifest(m);
        store.setManifest(m);
        store.setLastManifestCheckAt(now());
        return m;
      }).catch(function () {
        var cached = store.getManifest();
        if (cached) { store.setLastManifestCheckAt(now()); return cached; }
        throw new Error("manifest-unavailable");
      }).then(function (manifest) {
        var updates = [];
        (manifest.collections || []).forEach(function (col) {
          var assets = assetsForCollection(manifest, col.id);
          var installedCount = 0;
          var changed = [];
          assets.forEach(function (a) {
            var rec = store.getInstalled(a.id);
            if (rec && rec.status === "installed") {
              installedCount++;
              if (rec.sha256 !== a.sha256 || (rec.version || "1") !== (a.version || "1")) changed.push(a.id);
            }
          });
          if (installedCount > 0 && changed.length > 0) {
            updates.push({ collectionId: col.id, changedAssetIds: changed, changedCount: changed.length });
          }
        });
        emit({ type: "update-check", updates: updates, checkedAt: store.getLastManifestCheckAt() });
        return { updates: updates, checkedAt: store.getLastManifestCheckAt() };
      });
    }

    function applyUpdates(onProgress) {
      return checkForUpdates().then(function (result) {
        var updates = result.updates || [];
        var i = 0;
        function next() {
          if (i >= updates.length) return Promise.resolve({ ok: true, updatedCollections: updates.map(function(u){return u.collectionId;}) });
          var u = updates[i++];
          return downloadCollection(u.collectionId, onProgress).then(next);
        }
        return next();
      });
    }

    function ensureCollectionDownloaded(collectionId, onProgress) {
      return downloadCollection(collectionId, onProgress);
    }

    // Version-aware selective synchronisation for a single avatar.
    // Downloads only assets that are missing locally or whose published
    // version/sha256 differs from the installed copy. Assets that are already
    // current are left untouched (no unnecessary mobile-data use). Each
    // replacement is downloaded to staging, size+sha256 verified, then
    // activated; the previous working version is retained until activation
    // succeeds. Never blocks gameplay.
    function syncAvatarVideos(appearanceId, onProgress) {
      if (!appearanceId) return Promise.resolve({ ok: true, skipped: "no-appearance-id" });
      return getManifest().then(function (manifest) {
        var collectionId = catalog && catalog.collectionIdForHero ? catalog.collectionIdForHero(appearanceId) : appearanceId;
        var col = collectionForHero(manifest, collectionId);
        if (!col) return Promise.resolve({ ok: true, skipped: "unknown-collection", collectionId: collectionId });
        var assets = assetsForCollection(manifest, collectionId);
        if (!assets.length) return Promise.resolve({ ok: true, skipped: "no-assets", collectionId: collectionId });
        var pending = assets.filter(shouldDownloadAsset);
        if (!pending.length) {
          if (onProgress) onProgress({ type: "avatar-sync-up-to-date", collectionId: collectionId, appearanceId: appearanceId, assetCount: assets.length });
          return Promise.resolve({ ok: true, collectionId: collectionId, appearanceId: appearanceId, downloaded: 0, upToDate: true, assetCount: assets.length });
        }
        if (onProgress) onProgress({ type: "avatar-sync-start", collectionId: collectionId, appearanceId: appearanceId, pending: pending.length, assetCount: assets.length });
        return downloadCollection(collectionId, onProgress).then(function (result) {
          return Object.assign({ ok: true, collectionId: collectionId, appearanceId: appearanceId, upToDate: false }, result);
        });
      });
    }

    function maybeBackgroundStartup(onProgress) {
      // Assign starter on first launch (persisted). Then download assigned
      // collection in background (non-blocking). Wi-Fi-only preference is respected.
      // autoUpdate controls update checks/replacements, not the initial starter download.
      var assigned = assignStarterCollection();
      var prefs = store.getPreferences();
      if (prefs.wifiOnly && !networkAllowsLargeDownload()) {
        return Promise.resolve({ ok: true, assigned: assigned, skipped: "wifi-only" });
      }
      return downloadCollection(assigned, onProgress).catch(function (err) {
        // Background failure is non-blocking; partial state retained for resume.
        emit({ type: "background-error", collectionId: assigned, error: String(err && err.message || err) });
        return { ok: false, assigned: assigned, error: String(err && err.message || err) };
      });
    }

    function shouldCheckManifest(intervalMs) {
      var last = store.getLastManifestCheckAt();
      if (!last) return true;
      var t = Date.parse(last);
      if (!isFinite(t)) return true;
      return (Date.now() - t) >= (intervalMs || 6 * 60 * 60 * 1000);
    }

    function checkForUpdatesIfDue(intervalMs) {
      if (!shouldCheckManifest(intervalMs)) return Promise.resolve({ ok: true, skipped: "not-due", checkedAt: store.getLastManifestCheckAt() });
      return checkForUpdates().then(function (r) { return { ok: true, updates: r.updates, checkedAt: r.checkedAt }; }).catch(function (err) {
        return { ok: false, error: String(err && err.message || err) };
      });
    }

    return {
      baseUrl: baseUrl, manifestUrl: manifestUrl,
      loadManifest: loadManifest, getManifest: getManifest,
      status: status, allStatuses: allStatuses, on: on,
      allCollectionStatuses: allCollectionStatuses, collectionStatusFromManifest: collectionStatusFromManifest,
      downloadAsset: downloadAsset, removeAsset: removeAsset,
      downloadCollection: downloadCollection, removeCollection: removeCollection,
      getAssignedCollectionId: getAssignedCollectionId, assignStarterCollection: assignStarterCollection,
      ensureAssignedCollectionDownloaded: ensureAssignedCollectionDownloaded,
      checkForUpdates: checkForUpdates, applyUpdates: applyUpdates,
      maybeBackgroundStartup: maybeBackgroundStartup,
      ensureCollectionDownloaded: ensureCollectionDownloaded,
      syncAvatarVideos: syncAvatarVideos,
      shouldCheckManifest: shouldCheckManifest, checkForUpdatesIfDue: checkForUpdatesIfDue,
      getPreferences: getPreferences, setPreference: setPreference, networkAllowsLargeDownload: networkAllowsLargeDownload,
      resolveMediaUrl: resolveMediaUrl, localUrlForId: localUrlForId,
      remindersEnabled: remindersEnabled, setRemindersEnabled: setRemindersEnabled
    };
  }

  return { create: create };
});
