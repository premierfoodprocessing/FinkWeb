(function (root) {
  "use strict";

  var STORAGE_KEY = "fink.anonymous-player.v1";
  var FORMAT_VERSION = 1;

  function create(storage, cryptoApi, clock) {
    if (!storage || typeof storage.getItem !== "function" ||
        typeof storage.setItem !== "function") {
      throw new Error("anonymous-player-storage-unavailable");
    }

    cryptoApi = cryptoApi || root.crypto;
    clock = clock || Date.now;

    function randomHex(byteCount) {
      if (!cryptoApi ||
          typeof cryptoApi.getRandomValues !== "function") {
        throw new Error("secure-random-unavailable");
      }

      var bytes = new Uint8Array(byteCount);
      cryptoApi.getRandomValues(bytes);

      var output = "";
      for (var i = 0; i < bytes.length; i += 1) {
        output += bytes[i].toString(16).padStart(2, "0");
      }
      return output;
    }

    function valid(record) {
      return !!record &&
        record.version === FORMAT_VERSION &&
        typeof record.playerId === "string" &&
        /^[0-9a-f]{32}$/.test(record.playerId) &&
        typeof record.playerSecret === "string" &&
        /^[0-9a-f]{64}$/.test(record.playerSecret) &&
        typeof record.createdAt === "number" &&
        Number.isFinite(record.createdAt);
    }

    function read() {
      var raw = storage.getItem(STORAGE_KEY);
      if (raw === null) return null;

      var record;
      try {
        record = JSON.parse(raw);
      } catch (error) {
        throw new Error("anonymous-player-record-invalid");
      }

      if (!valid(record)) {
        throw new Error("anonymous-player-record-invalid");
      }

      return {
        version: record.version,
        playerId: record.playerId,
        playerSecret: record.playerSecret,
        createdAt: record.createdAt
      };
    }

    function getOrCreate() {
      var existing = read();
      if (existing) return existing;

      var record = {
        version: FORMAT_VERSION,
        playerId: randomHex(16),
        playerSecret: randomHex(32),
        createdAt: clock()
      };

      storage.setItem(STORAGE_KEY, JSON.stringify(record));
      return record;
    }

    return {
      read: read,
      getOrCreate: getOrCreate
    };
  }

  root.FinkAnonymousPlayer = {
    create: create,
    storageKey: STORAGE_KEY
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = root.FinkAnonymousPlayer;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
