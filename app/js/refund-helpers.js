/* Fink refund helpers — pure, testable functions for refund eligibility and FIFO allocation.
 *
 * These are independent helpers. They do not authenticate users, verify payments,
 * access storage, or make network calls. They receive authoritative timestamps
 * and quantities from their caller.
 */
(function (root) {
  "use strict";

  var MS_PER_DAY = 86400000;
  var REFUND_WINDOW_DAYS = 7;

  function isOrdinaryRefundEligible(paymentTimestamp, currentTimestamp, unusedPurchasedQuantity) {
    if (typeof paymentTimestamp !== "number" || !Number.isFinite(paymentTimestamp)) {
      return {eligible: false, reason: "invalid-payment-timestamp"};
    }
    if (typeof currentTimestamp !== "number" || !Number.isFinite(currentTimestamp)) {
      return {eligible: false, reason: "invalid-current-timestamp"};
    }
    if (typeof unusedPurchasedQuantity !== "number" || !Number.isFinite(unusedPurchasedQuantity)) {
      return {eligible: false, reason: "invalid-unused-quantity"};
    }
    if (unusedPurchasedQuantity <= 0) {
      return {eligible: false, reason: "no-unused-purchased-keys"};
    }
    if (currentTimestamp < paymentTimestamp) {
      return {eligible: false, reason: "current-before-payment"};
    }

    var elapsedMs = currentTimestamp - paymentTimestamp;
    var deadlineMs = REFUND_WINDOW_DAYS * MS_PER_DAY;

    if (elapsedMs > deadlineMs) {
      return {eligible: false, reason: "refund-window-expired"};
    }

    return {eligible: true, reason: "", unusedPurchasedQuantity: unusedPurchasedQuantity};
  }

  function validateAllocation(a, index) {
    if (!a || typeof a !== "object") {
      throw new Error("allocation-" + index + "-not-an-object");
    }
    if (typeof a.id !== "string" || a.id.trim() === "") {
      throw new Error("allocation-" + index + "-missing-id");
    }
    if (typeof a.grantedAt !== "number" || !Number.isFinite(a.grantedAt)) {
      throw new Error("allocation-" + index + "-invalid-grantedAt");
    }
    if (typeof a.quantity !== "number" || !Number.isFinite(a.quantity) || a.quantity < 0) {
      throw new Error("allocation-" + index + "-invalid-quantity");
    }
    if (typeof a.source !== "string" || a.source.trim() === "") {
      throw new Error("allocation-" + index + "-missing-source");
    }
    if (a.source.startsWith("purchase:") && (!a.transactionRef || typeof a.transactionRef !== "string" || a.transactionRef.trim() === "")) {
      throw new Error("allocation-" + index + "-purchase-missing-transactionRef");
    }
  }

  function calculateRemainingAllocations(allocations, spendEvents) {
    if (!Array.isArray(allocations)) {
      throw new Error("allocations-must-be-array");
    }
    if (!Array.isArray(spendEvents)) {
      throw new Error("spendEvents-must-be-array");
    }

    var seenIds = {};
    allocations.forEach(function (a, i) {
      validateAllocation(a, i);
      if (seenIds[a.id]) {
        throw new Error("duplicate-allocation-id-" + a.id);
      }
      seenIds[a.id] = true;
    });

    var sorted = allocations.slice().sort(function (a, b) {
      if (a.grantedAt !== b.grantedAt) return a.grantedAt - b.grantedAt;
      return a.id.localeCompare(b.id);
    });

    var remaining = sorted.map(function (a) {
      return {
        id: a.id,
        source: a.source,
        quantity: a.quantity,
        remaining: a.quantity,
        grantedAt: a.grantedAt,
        transactionRef: a.transactionRef || null
      };
    });

    var totalAvailable = 0;
    remaining.forEach(function (r) { totalAvailable += r.remaining; });

    var totalSpend = 0;
    spendEvents.forEach(function (e, i) {
      if (typeof e !== "number" || !Number.isFinite(e) || e < 0) {
        throw new Error("spend-event-" + i + "-invalid");
      }
      totalSpend += e;
    });

    if (totalSpend > totalAvailable) {
      throw new Error("spend-exceeds-balance");
    }

    spendEvents.forEach(function (spend) {
      var left = spend;
      for (var i = 0; i < remaining.length && left > 0; i++) {
        var take = Math.min(remaining[i].remaining, left);
        remaining[i].remaining -= take;
        left -= take;
      }
    });

    return remaining;
  }

  function getUnusedPurchasedQuantity(remainingAllocations) {
    var total = 0;
    remainingAllocations.forEach(function (r) {
      if (r.source.startsWith("purchase:")) {
        total += r.remaining;
      }
    });
    return total;
  }

  root.FinkRefundHelpers = {
    REFUND_WINDOW_DAYS: REFUND_WINDOW_DAYS,
    MS_PER_DAY: MS_PER_DAY,
    isOrdinaryRefundEligible: isOrdinaryRefundEligible,
    calculateRemainingAllocations: calculateRemainingAllocations,
    getUnusedPurchasedQuantity: getUnusedPurchasedQuantity
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = root.FinkRefundHelpers;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);