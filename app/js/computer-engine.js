/* DOM-free port of Fink's established Finkputer move evaluator. */
(function(root, factory) {
  var api = factory(root.FinkGameCore || (typeof require === "function" ? require("./game-core.js") : null));
  if (typeof module === "object" && module.exports) module.exports = api;
  root.FinkComputerEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function(core) {
  "use strict";
  if (!core) throw new Error("FinkGameCore is required before FinkComputerEngine");
  var directions = [[0, 1], [1, 0], [1, 1], [1, -1]];

  function sameCell(first, second) { return first.row === second.row && first.column === second.column; }
  function compareCells(first, second) { return core.cellId(first.row, first.column).localeCompare(core.cellId(second.row, second.column)); }
  function readerWithMove(reader, cell, color) {
    return function(row, column, requestedColor) {
      return sameCell(cell, {row: row, column: column}) ? requestedColor === color : reader(row, column, requestedColor);
    };
  }
  function lineStrength(cell, color, reader) {
    var strongest = 1, combined = 0;
    directions.forEach(function(direction) {
      var length = 1;
      [-1, 1].forEach(function(sign) {
        var row = cell.row + direction[0] * sign;
        var column = cell.column + direction[1] * sign;
        while (reader(row, column, color)) {
          length += 1;
          row += direction[0] * sign;
          column += direction[1] * sign;
        }
      });
      strongest = Math.max(strongest, length);
      combined += length - 1;
    });
    return {strongest: strongest, combined: combined};
  }
  function wouldComplete(cell, color, target, reader) {
    return lineStrength(cell, color, readerWithMove(reader, cell, color)).strongest >= target;
  }
  function immediateWinningMoves(legal, color, target, reader) {
    return legal.filter(function(cell) { return wouldComplete(cell, color, target, reader); });
  }
  function baseScore(cell, ownColor, opponentColor, reader) {
    var ownLine = lineStrength(cell, ownColor, readerWithMove(reader, cell, ownColor));
    var blockedLine = lineStrength(cell, opponentColor, readerWithMove(reader, cell, ownColor));
    var centreBonus = 8 - (Math.abs(4 - cell.row) + Math.abs(4 - cell.column));
    return ownLine.strongest * ownLine.strongest * 24 + ownLine.combined * 7 +
      blockedLine.strongest * blockedLine.strongest * 16 + blockedLine.combined * 4 + centreBonus;
  }
  function scoreCandidate(cell, legal, ownColor, opponentColor, target, difficulty, reader) {
    var readerAfterMove = readerWithMove(reader, cell, ownColor);
    var remaining = legal.filter(function(move) { return !sameCell(move, cell); });
    var score = baseScore(cell, ownColor, opponentColor, reader);
    if (difficulty === "easy") return score;
    var ownThreats = immediateWinningMoves(remaining, ownColor, target, readerAfterMove).length;
    var opponentThreats = immediateWinningMoves(remaining, opponentColor, target, readerAfterMove).length;
    score += ownThreats * (difficulty === "medium" ? 90 : 260);
    score -= opponentThreats * (difficulty === "medium" ? 220 : 700);
    if (difficulty === "medium") return score;
    if (ownThreats > 1) score += 420;
    if (difficulty === "hard") return score;
    var strongestReply = remaining.reduce(function(best, reply) {
      var response = wouldComplete(reply, opponentColor, target, readerAfterMove) ? 2500 : baseScore(reply, opponentColor, ownColor, readerAfterMove);
      return Math.max(best, response);
    }, 0);
    return score - strongestReply * 0.7;
  }
  function rank(legal, ownColor, opponentColor, target, difficulty, reader) {
    return legal.map(function(cell) { return {cell: cell, score: scoreCandidate(cell, legal, ownColor, opponentColor, target, difficulty, reader)}; }).sort(function(first, second) {
      return second.score - first.score || compareCells(first.cell, second.cell);
    });
  }
  function chooseMove(state, randomFunction) {
    var legal = core.legalMoves(state);
    if (!legal.length) return null;
    var random = randomFunction || Math.random;
    var ownColor = state.turn;
    var opponentColor = core.otherSide(ownColor);
    var target = state.config.linkTarget;
    var difficulty = ["easy", "medium", "hard", "very hard", "impossible"].indexOf(state.config.difficulty) >= 0 ? state.config.difficulty : "easy";
    var reader = function(row, column, color) { return state.board[core.cellId(row, column)] === color; };
    var winningMoves = immediateWinningMoves(legal, ownColor, target, reader);
    if (winningMoves.length) return winningMoves[0];
    var opponentWins = immediateWinningMoves(legal, opponentColor, target, reader);
    var candidates = opponentWins.length && (difficulty !== "easy" || random() < 0.65) ? opponentWins : legal.slice();
    var ranked = candidates.map(function(cell) { return {cell: cell, score: baseScore(cell, ownColor, opponentColor, reader)}; }).sort(function(first, second) {
      return second.score - first.score || compareCells(first.cell, second.cell);
    });
    if (difficulty !== "easy") ranked = rank(ranked.slice(0, Math.min(24, ranked.length)).map(function(item) { return item.cell; }), ownColor, opponentColor, target, difficulty === "very hard" || difficulty === "impossible" ? "hard" : difficulty, reader);
    if (difficulty === "very hard") ranked = rank(ranked.slice(0, Math.min(8, ranked.length)).map(function(item) { return item.cell; }), ownColor, opponentColor, target, "very hard", reader);
    if (difficulty === "impossible") ranked = rank(ranked.map(function(item) { return item.cell; }), ownColor, opponentColor, target, "very hard", reader);
    if (difficulty === "medium" && ranked.length > 1 && random() >= 0.75) return ranked[1].cell;
    if (difficulty !== "easy") return ranked[0].cell;
    var poolSize = Math.min(4, Math.max(1, Math.ceil(ranked.length / 5)));
    return ranked[Math.floor(random() * poolSize)].cell;
  }
  function winningReplyCount(state, side) {
    var probe = JSON.parse(JSON.stringify(state));
    probe.turn = side;
    return core.legalMoves(probe).filter(function(cell) { return core.playMove(probe, side, cell).event.type === "won"; }).length;
  }
  function chooseRescueMove(state) {
    if (!state || state.config.difficulty !== "impossible" || state.config.players[state.turn].kind !== "computer" || (state.rescueKeys[state.turn] || 0) < 1) return null;
    var opponent = core.otherSide(state.turn), best = null, bestCount = Infinity;
    Object.keys(state.blocked || {}).forEach(function(id) {
      if (!state.blocked[id]) return;
      var opened = JSON.parse(JSON.stringify(state));
      delete opened.blocked[id];
      var threat = winningReplyCount(opened, opponent);
      if (!threat) return;
      var result = core.rescueBlockedCell(state, state.turn, id);
      if (result.event.type === "rejected") return;
      var count = result.state.status === "complete" ? 0 : winningReplyCount(result.state, opponent);
      if (count < threat && count < bestCount) { bestCount = count; best = id; }
    });
    return best;
  }
  return {chooseMove: chooseMove, chooseRescueMove: chooseRescueMove};
});
