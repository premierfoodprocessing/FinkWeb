/*
 * Fink's DOM-free match engine.
 *
 * This is the first refactor seam: callers supply state and receive state.
 * It deliberately knows nothing about jQuery, localStorage, timers, audio, or
 * Journey screens. The legacy UI remains in control until a later phase.
 */
(function(root, factory) {
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkGameCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function(root) {
  "use strict";

  var BOARD_SIZE = 9;
  var SIDES = ["red", "yellow"];
  var MODES = ["single", "continuous", "simulated"];
  var DIFFICULTIES = ["easy", "medium", "hard", "very hard", "impossible"];
  // This opaque in-memory marker cannot be recreated from caller supplied
  // match data or a formatted spend reference.
  var validatedRescueResults = typeof WeakMap === "function" ? new WeakMap() : [];
  var consumedRescueResults = typeof WeakSet === "function" ? new WeakSet() : [];
  var validatedCompletedMatches = typeof WeakSet === "function" ? new WeakSet() : [];

  function copy(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function otherSide(side) {
    return side === "red" ? "yellow" : "red";
  }

  function isComputer(value) {
    return value === "computer" || value === "computer1" || value === "computer2";
  }

  function normalizeParticipant(value, side) {
    var computer = isComputer(value && value.kind || value);
    return {
      id: value && value.id || (computer ? "computer" + (side === "red" ? "1" : "2") : "player" + (side === "red" ? "1" : "2")),
      name: value && value.name || (computer ? "Computer " + (side === "red" ? "1" : "2") : "Player " + (side === "red" ? "1" : "2")),
      kind: computer ? "computer" : "human"
    };
  }

  function normalizeConfig(input) {
    input = input || {};
    var players = input.players || {};
    var config = {
      mode: MODES.indexOf(input.mode) >= 0 ? input.mode : "single",
      linkTarget: [4, 5, 6, 7].indexOf(Number(input.linkTarget)) >= 0 ? Number(input.linkTarget) : 4,
      difficulty: DIFFICULTIES.indexOf(input.difficulty) >= 0 ? input.difficulty : "easy",
      pace: ["relaxed", "normal", "fast", "rapid"].indexOf(input.pace) >= 0 ? input.pace : "normal",
      players: {
        red: normalizeParticipant(players.red || input.redPlayer, "red"),
        yellow: normalizeParticipant(players.yellow || input.yellowPlayer, "yellow")
      }
    };
    if (config.players.red.kind === "computer" && config.players.yellow.kind === "computer") config.mode = "simulated";
    return config;
  }

  function cellId(row, column) {
    return row + "-" + column;
  }

  function parseCell(cell) {
    if (typeof cell === "string") {
      var parts = cell.split("-");
      cell = {row: Number(parts[0]), column: Number(parts[1])};
    }
    if (!cell || !Number.isInteger(cell.row) || !Number.isInteger(cell.column) ||
        cell.row < 0 || cell.row >= BOARD_SIZE || cell.column < 0 || cell.column >= BOARD_SIZE) return null;
    return {row: cell.row, column: cell.column};
  }

  function createMatch(configInput, options) {
    options = options || {};
    var blocked = {};
    (options.blocked || []).forEach(function(cell) {
      var parsed = parseCell(cell);
      if (parsed) blocked[cellId(parsed.row, parsed.column)] = true;
    });
    return {
      version: 1,
      status: "setup",
      config: normalizeConfig(configInput),
      board: {},
      blocked: blocked,
      rescueKeys: {
        red: Math.max(0, Number(options.rescueKeys && options.rescueKeys.red) || 0),
        yellow: Math.max(0, Number(options.rescueKeys && options.rescueKeys.yellow) || 0)
      },
      rescueKeysSpent: {red: 0, yellow: 0},
      startingSide: options.startingSide === "yellow" ? "yellow" : "red",
      turn: options.startingSide === "yellow" ? "yellow" : "red",
      lastMove: null,
      moves: [],
      winner: null
    };
  }

  function startMatch(state) {
    var next = copy(state);
    if (next.status !== "setup") return {state: next, event: {type: "ignored", reason: "match-not-in-setup"}};
    next.status = "playing";
    return {state: next, event: {type: "started", side: next.turn}};
  }

  function turnEffect(state) {
    if (state.status !== "playing") return {type: "none", reason: "match-not-playing"};
    var player = state.config.players[state.turn];
    return player.kind === "computer" ?
      {type: "schedule-computer-turn", side: state.turn, pace: state.config.pace, difficulty: state.config.difficulty} :
      {type: "await-human-turn", side: state.turn};
  }

  function isAdjacent(first, second) {
    return Math.abs(first.row - second.row) <= 1 && Math.abs(first.column - second.column) <= 1 &&
      (first.row !== second.row || first.column !== second.column);
  }

  function legalMoves(state) {
    if (state.status !== "playing") return [];
    var moves = [];
    for (var row = 0; row < BOARD_SIZE; row += 1) {
      for (var column = 0; column < BOARD_SIZE; column += 1) {
        var id = cellId(row, column);
        if (state.board[id] || state.blocked[id]) continue;
        if (!state.moves.length || state.moves.some(function(move) {
          return isAdjacent(move, {row: row, column: column});
        })) moves.push({row: row, column: column});
      }
    }
    return moves;
  }

  function lineLength(board, cell, side, rowStep, columnStep) {
    var length = 1;
    for (var direction = -1; direction <= 1; direction += 2) {
      var row = cell.row + rowStep * direction;
      var column = cell.column + columnStep * direction;
      while (row >= 0 && row < BOARD_SIZE && column >= 0 && column < BOARD_SIZE && board[cellId(row, column)] === side) {
        length += 1;
        row += rowStep * direction;
        column += columnStep * direction;
      }
    }
    return length;
  }

  function winningMove(state, cell, side) {
    return [[0, 1], [1, 0], [1, 1], [1, -1]].some(function(direction) {
      return lineLength(state.board, cell, side, direction[0], direction[1]) >= state.config.linkTarget;
    });
  }

  /*
   * Return the cells ({row, column}) that form the first complete winning
   * combination for `side`, or [] when none exists. Pure read-only query: it
   * does not alter win detection, turn behaviour, or any game rule. Mirrors the
   * four connection axes used by winningMove and reports the full connected run
   * (which may exceed linkTarget), so the complete combination is highlighted.
   */
  function winningCells(state, side) {
    var target = state.config.linkTarget;
    var board = state.board;
    var directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (var row = 0; row < BOARD_SIZE; row += 1) {
      for (var column = 0; column < BOARD_SIZE; column += 1) {
        if (board[cellId(row, column)] !== side) continue;
        for (var d = 0; d < directions.length; d += 1) {
          var rowStep = directions[d][0];
          var columnStep = directions[d][1];
          if (board[cellId(row - rowStep, column - columnStep)] === side) continue;
          var cells = [];
          var distance = 0;
          while (board[cellId(row + rowStep * distance, column + columnStep * distance)] === side) {
            cells.push({row: row + rowStep * distance, column: column + columnStep * distance});
            distance += 1;
          }
          if (cells.length >= target) return cells;
        }
      }
    }
    return [];
  }

  function playMove(state, side, cellInput) {
    var next = copy(state);
    var cell = parseCell(cellInput);
    if (next.status !== "playing") return {state: next, event: {type: "rejected", reason: "match-not-playing"}};
    if (SIDES.indexOf(side) < 0 || side !== next.turn) return {state: next, event: {type: "rejected", reason: "wrong-turn"}};
    if (!cell) return {state: next, event: {type: "rejected", reason: "invalid-cell"}};
    var id = cellId(cell.row, cell.column);
    if (next.board[id] || next.blocked[id]) return {state: next, event: {type: "rejected", reason: "unavailable-cell"}};
    if (next.moves.length && !next.moves.some(function(move) {
      return isAdjacent(move, cell);
    })) return {state: next, event: {type: "rejected", reason: "not-adjacent"}};

    next.board[id] = side;
    next.moves.push({side: side, row: cell.row, column: cell.column});
    next.lastMove = cell;
    if (winningMove(next, cell, side)) {
      next.status = "complete";
      next.winner = side;
      var won = {state: next, event: {type: "won", side: side, cell: cell}};
      markCompleted(next);
      return won;
    }
    next.turn = otherSide(side);
    if (!legalMoves(next).length) {
      next.status = "complete";
      next.winner = "draw";
      markCompleted(next);
      return {state: next, event: {type: "draw"}};
    }
    return {state: next, event: {type: "moved", side: side, nextSide: next.turn, cell: cell}};
  }

  function rescueKeysVisible(state) {
    return !(state.config.players.red.kind === "computer" && state.config.players.yellow.kind === "computer");
  }

  /*
   * A Rescue Key claims an obstacle cell for the current side.  This follows
   * the established Fink rule: clearing an obstacle is a move, not a free
   * board edit, so it can win immediately or hand the turn to the opponent.
   */
  function rescueBlockedCell(state, side, cellInput) {
    var sourceMatch = state;
    var next = copy(state);
    var cell = parseCell(cellInput);
    if (next.status !== "playing") return {state: next, event: {type: "rejected", reason: "match-not-playing"}};
    if (SIDES.indexOf(side) < 0 || side !== next.turn) return {state: next, event: {type: "rejected", reason: "wrong-turn"}};
    if (!cell) return {state: next, event: {type: "rejected", reason: "invalid-cell"}};
    var id = cellId(cell.row, cell.column);
    if (!next.blocked[id]) return {state: next, event: {type: "rejected", reason: "cell-not-blocked"}};
    if ((next.rescueKeys[side] || 0) < 1) return {state: next, event: {type: "rejected", reason: "no-rescue-keys"}};

    delete next.blocked[id];
    next.rescueKeys[side] -= 1;
    next.rescueKeysSpent[side] = (next.rescueKeysSpent[side] || 0) + 1;
    next.board[id] = side;
    next.moves.push({side: side, row: cell.row, column: cell.column, rescued: true});
    next.lastMove = cell;
    if (winningMove(next, cell, side)) {
      next.status = "complete";
      next.winner = side;
      return validatedRescue({state: next, event: {type: "won-with-rescue", side: side, cell: cell}}, sourceMatch);
    }
    next.turn = otherSide(side);
    if (!legalMoves(next).length) {
      next.status = "complete";
      next.winner = "draw";
      return validatedRescue({state: next, event: {type: "draw-after-rescue", side: side, cell: cell}}, sourceMatch);
    }
    return validatedRescue({state: next, event: {type: "rescued", side: side, nextSide: next.turn, cell: cell}}, sourceMatch);
  }

  function validatedRescue(result, sourceMatch) {
    // Mint spend authorization only when this action began from the actual
    // active match. A valid Game Core result from an unrelated board must not
    // become spendable by installing its result into the public runtime later.
    var activeContext = currentActiveRescueContext(sourceMatch, result.event && result.event.side);
    // Store immutable snapshots with the capability: result objects cross the
    // view/store boundary, so later mutation must not change authorized data.
    var evidence = {sourceMatch: sourceMatch, sourceSnapshot: copy(sourceMatch), resultSnapshot: copy(result),
      activeContext: activeContext};
    if (validatedRescueResults.set) validatedRescueResults.set(result, evidence);
    else validatedRescueResults.push({result: result, evidence: evidence});
    if (result.state && result.state.status === "complete") markCompleted(result.state);
    return result;
  }
  function markCompleted(match) {
    if (validatedCompletedMatches.add) validatedCompletedMatches.add(match);
    else if (validatedCompletedMatches.indexOf(match) < 0) validatedCompletedMatches.push(match);
  }
  function isValidatedCompletedMatch(match) {
    return !!match && (validatedCompletedMatches.has ? validatedCompletedMatches.has(match) : validatedCompletedMatches.indexOf(match) >= 0);
  }
  function stable(value) {
    if (Array.isArray(value)) return value.map(stable);
    if (!value || typeof value !== "object") return value;
    return Object.keys(value).sort().reduce(function(result, key) { result[key] = stable(value[key]); return result; }, {});
  }
  function currentActiveRescueContext(sourceMatch, side) {
    var participant = sourceMatch && sourceMatch.config && sourceMatch.config.players && sourceMatch.config.players[side];
    if (!participant || participant.kind !== "human") return null;
    var battleStore = root && root.FinkJourneyBattleStore;
    var runtime = battleStore && battleStore.runtime;
    var live = runtime && runtime.get && runtime.get();
    if (live && live.session && live.session.active === sourceMatch &&
        live.session.activeMatchId !== undefined && live.session.activeMatchId !== null &&
        String(live.playerName || "").trim().toLowerCase() === String(participant.name || "").trim().toLowerCase()) {
      return {mode: "journey", runtime: runtime, live: live, session: live.session,
        playerName: live.playerName, progress: live.progress, matchId: live.session.activeMatchId};
    }
    var classic = root && root.FinkRefactorClassicView;
    if (classic && classic.getActiveMatch && classic.getActiveMatch() === sourceMatch &&
        classic.getActiveMatchId && classic.getActiveMatchId() !== undefined && classic.getActiveMatchId() !== null) {
      return {mode: "classic", view: classic, matchId: classic.getActiveMatchId(), playerName: participant.name};
    }
    return null;
  }
  function activeRescueContextStillMatches(evidence, result) {
    var context = evidence && evidence.activeContext;
    if (!context || !result || !result.state) return false;
    if (context.mode === "journey") {
      var live = context.runtime && context.runtime.get && context.runtime.get();
      return live === context.live && live.session === context.session && live.session.active === result.state &&
        live.session.activeMatchId === context.matchId && live.progress === context.progress &&
        live.playerName === context.playerName;
    }
    return context.mode === "classic" && context.view && context.view.getActiveMatch() === result.state &&
      context.view.getActiveMatchId() === context.matchId;
  }
  // Saved terminal matches are replayed through the same rules before they
  // can authorize a Journey result after reload. Caller-supplied winner flags
  // alone are never accepted as completion evidence.
  function validateCompletedMatch(match) {
    if (!match || match.status !== "complete" || !Array.isArray(match.moves) || !match.moves.length ||
        !match.config || !match.blocked || !match.rescueKeys || !match.rescueKeysSpent) return false;
    var blocked = Object.keys(match.blocked).filter(function(cell) { return match.blocked[cell]; });
    match.moves.forEach(function(move) { if (move && move.rescued) blocked.push(cellId(move.row, move.column)); });
    var initial = createMatch(match.config, {blocked: blocked, startingSide: match.startingSide,
      rescueKeys: {red: Number(match.rescueKeys.red) + Number(match.rescueKeysSpent.red || 0),
        yellow: Number(match.rescueKeys.yellow) + Number(match.rescueKeysSpent.yellow || 0)}});
    initial = startMatch(initial).state;
    var replay = initial;
    for (var i = 0; i < match.moves.length; i += 1) {
      var move = match.moves[i];
      var result = move && move.rescued ? rescueBlockedCell(replay, move.side, cellId(move.row, move.column)) :
        playMove(replay, move && move.side, cellId(move && move.row, move && move.column));
      if (!result || !result.event || result.event.type === "rejected") return false;
      replay = result.state;
      if (replay.status === "complete" && i !== match.moves.length - 1) return false;
    }
    var fields = ["status", "winner", "turn", "board", "blocked", "rescueKeys", "rescueKeysSpent", "moves", "lastMove", "startingSide"];
    if (fields.some(function(key) { return JSON.stringify(stable(replay[key])) !== JSON.stringify(stable(match[key])); })) return false;
    markCompleted(match);
    return true;
  }
  function isValidatedRescueResult(result, sourceMatch) {
    var evidence = validatedRescueResults.get ? validatedRescueResults.get(result) :
      (validatedRescueResults.filter(function(entry) { return entry.result === result; })[0] || {}).evidence;
    return !!evidence && evidence.sourceMatch === sourceMatch && activeRescueContextStillMatches(evidence, result) &&
      JSON.stringify(stable(sourceMatch)) === JSON.stringify(stable(evidence.sourceSnapshot)) &&
      JSON.stringify(stable(result)) === JSON.stringify(stable(evidence.resultSnapshot));
  }
  function consumeValidatedRescueResult(result, sourceMatch) {
    if (!isValidatedRescueResult(result, sourceMatch)) return false;
    var seen = consumedRescueResults.has ? consumedRescueResults.has(result) : consumedRescueResults.indexOf(result) >= 0;
    if (seen) return false;
    if (consumedRescueResults.add) consumedRescueResults.add(result);
    else consumedRescueResults.push(result);
    return true;
  }

  return {
    BOARD_SIZE: BOARD_SIZE,
    SIDES: SIDES.slice(),
    normalizeConfig: normalizeConfig,
    createMatch: createMatch,
    startMatch: startMatch,
    turnEffect: turnEffect,
    legalMoves: legalMoves,
    playMove: playMove,
    rescueKeysVisible: rescueKeysVisible,
    rescueBlockedCell: rescueBlockedCell,
    isValidatedRescueResult: isValidatedRescueResult,
    consumeValidatedRescueResult: consumeValidatedRescueResult,
    winningCells: winningCells,
    validateCompletedMatch: validateCompletedMatch,
    isValidatedCompletedMatch: isValidatedCompletedMatch,
    otherSide: otherSide,
    cellId: cellId
  };
});
