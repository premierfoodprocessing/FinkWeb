/* First visible refactor slice: isolated Classic Player 1 vs Player 2. */
(function() {
  "use strict";
  var core = window.FinkGameCore;
  var sessions = window.FinkMatchSession;
  var stores = window.FinkMatchStore;
  var profileStores = window.FinkProfileStore;
  var computer = window.FinkComputerEngine;
  var journeyStore = window.FinkJourneyStore;
  if (!core || !sessions || !stores || !profileStores || !computer) throw new Error("Fink refactor modules did not load");

  var journeyPreview = new URLSearchParams(window.location.search).get("journey") === "1";
  if (journeyPreview && !journeyStore) throw new Error("Fink Journey adapter did not load");
  var journeySnapshot = journeyPreview ? journeyStore.read() : null;
  var journeyBattle = journeyPreview ? journeyStore.battleSettings(journeySnapshot) : null;
  var initialConfig = journeyPreview ? {
    mode: "continuous",
    linkTarget: journeyBattle.linkTarget,
    difficulty: journeyBattle.difficulty,
    pace: "normal",
    players: {red: {id: "journey-hero", name: journeyBattle.playerName || "Journey Hero", kind: "human"}, yellow: "computer2"}
  } : {
    mode: "single",
    linkTarget: 4,
    difficulty: "easy",
    players: {red: "player1", yellow: "player2"}
  };

  var session = sessions.createSession(initialConfig);
  var matchStore = stores.create();
  session.savedMatches = matchStore.load().savedMatches;
  var profileStore = profileStores.create();
  var profiles = profileStore.load();
  var board = document.getElementById("refactor-board");
  var turn = document.getElementById("refactor-turn");
  var status = document.getElementById("refactor-status");
  var start = document.getElementById("refactor-start");
  var replay = document.getElementById("refactor-replay");
  var settings = document.getElementById("refactor-settings");
  var settingsDialog = document.getElementById("refactor-settings-dialog");
  var settingsForm = document.getElementById("refactor-settings-form");
  var settingsCancel = document.getElementById("refactor-settings-cancel");
  var matchup = document.getElementById("refactor-matchup");
  var matchupRow = document.getElementById("refactor-matchup-row");
  var linkTarget = document.getElementById("refactor-link-target");
  var difficulty = document.getElementById("refactor-difficulty");
  var pace = document.getElementById("refactor-pace");
  var humanPlayer = document.getElementById("refactor-human-player");
  var humanPlayerRow = document.getElementById("refactor-human-player-row");
  var difficultyRow = document.getElementById("refactor-difficulty-row");
  var paceRow = document.getElementById("refactor-pace-row");
  var computerNote = document.getElementById("refactor-computer-note");
  var journeyNote = document.getElementById("refactor-journey-note");
  var journeyReturn = document.getElementById("refactor-journey-return");
  var confirmationDialog = document.getElementById("refactor-confirmation-dialog");
  var confirmationCopy = document.getElementById("refactor-confirmation-copy");
  var confirmationActions = document.getElementById("refactor-confirmation-actions");
  var redPlayer = document.getElementById("refactor-red-player");
  var yellowPlayer = document.getElementById("refactor-yellow-player");
  var linksPill = document.getElementById("refactor-links-pill");
  var powerPill = document.getElementById("refactor-power-pill");
  var speedPill = document.getElementById("refactor-speed-pill");
  var profileDialog = document.getElementById("refactor-profile-dialog");
  var profileForm = document.getElementById("refactor-profile-form");
  var profileName = document.getElementById("refactor-profile-name");
  var profileCopy = document.getElementById("refactor-profile-copy");
  var computerTimer = null;

  function cellId(row, column) { return row + "-" + column; }
  function sideLabel(side) { return session.active.config.players[side].name; }

  function show(element) { element.hidden = false; }
  function hide(element) { element.hidden = true; }
  function persistSavedMatches() { matchStore.save(session.savedMatches); }
  function applyProfileSlots() {
    if (journeyPreview) return;
    if (session.active.status !== "setup") return;
    if (session.active.config.players.yellow.kind === "computer" || session.active.config.players.red.kind === "computer") {
      var humanSide = session.active.config.players.red.kind === "human" ? "red" : "yellow";
      var human = profiles.people[session.active.config.players[humanSide].name] || profiles.slots[humanSide];
      if (human) session.active.rescueKeys[humanSide] = human.keys;
      return;
    }
    ["red", "yellow"].forEach(function(side) {
      if (session.active.config.players[side].kind === "computer") return;
      var slot = profiles.slots[side];
      session.active.config.players[side] = {id: side === "red" ? "player1" : "player2", name: slot.name, kind: "human"};
      session.active.rescueKeys[side] = slot.keys;
    });
  }
  applyProfileSlots();
  function cancelComputerTurn() { if (computerTimer) { clearTimeout(computerTimer); computerTimer = null; } }
  function runTurnEffect(effect) {
    cancelComputerTurn();
    if (!effect || effect.type !== "schedule-computer-turn") return;
    var matchId = effect.matchId;
    computerTimer = setTimeout(function() {
      computerTimer = null;
      if (session.activeMatchId !== matchId || session.active.status !== "playing" || session.active.turn !== effect.side || session.active.config.players[effect.side].kind !== "computer") return;
      var choice = computer.chooseMove(session.active);
      if (!choice) return;
      var result = core.playMove(session.active, effect.side, choice);
      session.active = result.state;
      render();
      runTurnEffect(sessions.activeTurnEffect(session));
    }, 300);
  }

  function showConfirmation(canSave) {
    confirmationCopy.textContent = canSave ? "Your current game can be saved before the new game starts." : "Start a new game with these settings?";
    confirmationActions.innerHTML = canSave ?
      "<button type='button' data-action='save-and-start'>Save current game and start new game</button><button type='button' data-action='start-new'>Start new game</button><button type='button' data-action='cancel'>Cancel</button>" :
      "<button type='button' data-action='start-new'>Start new game</button><button type='button' data-action='cancel'>Cancel</button>";
    show(confirmationDialog);
  }

  function showSavedMatchChoice() {
    confirmationCopy.textContent = "A saved game exists for these settings.";
    confirmationActions.innerHTML = "<button type='button' data-saved-action='resume'>Resume saved game</button><button type='button' data-saved-action='start-new'>Start new game</button>";
    show(confirmationDialog);
  }

  function openSettings() {
    var config = session.active.config;
    cancelComputerTurn();
    session = sessions.beginSettings(session).session;
    matchup.value = journeyPreview ? "journey" : (config.players.yellow.kind === "computer" ? "computer" : "friend");
    linkTarget.value = String(config.linkTarget);
    difficulty.value = config.difficulty;
    pace.value = config.pace;
    if (!journeyPreview) refreshHumanPlayers(config.players.red.kind === "computer" ? "yellow" : "red");
    updateComputerFields();
    show(settingsDialog);
  }

  function refreshHumanPlayers(selectedSide) {
    var choices = ["red", "yellow"].filter(function(side) { return profiles.slots[side].named; });
    if (!choices.length) choices = ["red"];
    humanPlayer.innerHTML = choices.map(function(side) { return "<option value='" + side + "'>" + profiles.slots[side].name + " (" + (side === "red" ? "Red" : "Yellow") + ")</option>"; }).join("");
    humanPlayer.value = choices.indexOf(selectedSide) >= 0 ? selectedSide : choices[0];
  }

  function updateComputerFields() {
    var computerMatch = journeyPreview || matchup.value === "computer";
    matchupRow.hidden = journeyPreview;
    humanPlayerRow.hidden = journeyPreview || !computerMatch;
    difficultyRow.hidden = !computerMatch;
    paceRow.hidden = !computerMatch;
    computerNote.hidden = !computerMatch;
    journeyNote.hidden = !journeyPreview;
  }

  function stagedConfig() {
    if (journeyPreview) return initialConfig;
    return {
      mode: "single",
      linkTarget: Number(linkTarget.value),
      difficulty: difficulty.value,
      pace: pace.value,
      players: matchup.value === "computer" && humanPlayer.value === "yellow" ?
        {red: "computer1", yellow: {id: "player2", name: profiles.slots.yellow.name, kind: "human"}} :
        {red: {id: "player1", name: profiles.slots.red.name, kind: "human"}, yellow: matchup.value === "computer" ? "computer2" : {id: "player2", name: profiles.slots.yellow.name, kind: "human"}}
    };
  }

  function render() {
    var match = session.active;
    var legal = {};
    core.legalMoves(match).forEach(function(cell) { legal[cellId(cell.row, cell.column)] = true; });
    var winning = (match.status === "complete" && (match.winner === "red" || match.winner === "yellow")) ? core.winningCells(match, match.winner) : [];
    function isWinningCell(row, column) {
      return winning.some(function(cell) { return cell.row === row && cell.column === column; });
    }
    var html = "<div class='game_board_grid' role='grid' aria-label='9 by 9 Fink board'>";
    for (var row = 0; row < core.BOARD_SIZE; row += 1) {
      for (var column = 0; column < core.BOARD_SIZE; column += 1) {
        var id = cellId(row, column);
        var side = match.board[id];
        var classes = "cells" + (side ? " " + side + " clicked" : "") + (isWinningCell(row, column) ? " winning_cell" : "") + (legal[id] ? " enabled" : "");
        var disabled = !legal[id] ? " disabled" : "";
        html += "<button type='button' class='" + classes + "' data-cell='" + id + "' aria-label='Row " + (row + 1) + ", column " + (column + 1) + "'" + disabled + "></button>";
      }
    }
    board.innerHTML = html + "</div>";
    /* Never reveal the responsive shell until all 81 cells are present. */
    board.classList.add("board_ready");
    journeyReturn.hidden = !journeyPreview;
    start.hidden = match.status !== "setup";
    replay.hidden = match.status !== "complete";
    redPlayer.textContent = match.config.players.red.name + " · " + match.rescueKeys.red + " keys";
    yellowPlayer.textContent = match.config.players.yellow.name + " · " + match.rescueKeys.yellow + " keys";
    linksPill.textContent = "Links · " + match.config.linkTarget;
    powerPill.textContent = "Power · " + (match.config.difficulty === "medium" ? "Normal" : match.config.difficulty.replace(/\b\w/g, function(letter) { return letter.toUpperCase(); }));
    speedPill.textContent = "Speed · " + match.config.pace.replace(/\b\w/g, function(letter) { return letter.toUpperCase(); });
    if (match.status === "setup") {
      turn.removeAttribute("data-side");
      turn.textContent = "Ready to start";
    } else if (match.status === "playing") {
      turn.setAttribute("data-side", match.turn);
      turn.textContent = sideLabel(match.turn) + "'s turn";
    } else {
      if (match.winner === "red" || match.winner === "yellow") turn.setAttribute("data-side", match.winner);
      else turn.removeAttribute("data-side");
      turn.textContent = match.winner === "draw" ? "It is a draw — play again for a fresh board." : sideLabel(match.winner) + " makes " + match.config.linkTarget + " links and wins!";
      if (!journeyPreview && (match.winner === "red" || match.winner === "yellow") && !profiles.slots[match.winner].named && match.config.players[match.winner].kind === "human") {
        profileDialog.dataset.side = match.winner;
        profileCopy.textContent = "Save " + match.config.players[match.winner].name + " with 5 keys.";
        show(profileDialog);
      }
    }
  }

  start.addEventListener("click", function() {
    var prepared = sessions.prepareStart(session);
    session = prepared.session;
    if (prepared.event.type === "choose-saved-match") { showSavedMatchChoice(); return; }
    var result = sessions.startActiveMatch(session);
    session = result.session;
    status.textContent = "";
    render();
    runTurnEffect(result.effect);
  });

  replay.addEventListener("click", function() {
    var result = sessions.replayActiveMatch(session);
    session = result.session;
    applyProfileSlots();
    status.textContent = "";
    render();
  });

  settings.addEventListener("click", openSettings);

  settingsCancel.addEventListener("click", function() {
    session = sessions.cancelSettings(session).session;
    hide(settingsDialog);
    runTurnEffect(sessions.activeTurnEffect(session));
  });

  matchup.addEventListener("change", function() {
    updateComputerFields();
    if (matchup.value === "computer") refreshHumanPlayers(session.active.config.players.red.kind === "computer" ? "yellow" : "red");
  });

  settingsForm.addEventListener("submit", function(event) {
    event.preventDefault();
    session = sessions.stageConfig(session, stagedConfig()).session;
    var result = sessions.closeSettings(session);
    session = result.session;
    persistSavedMatches();
    hide(settingsDialog);
    if (result.event.type === "confirm-match-change") showConfirmation(result.event.canSave);
    else { render(); runTurnEffect(sessions.activeTurnEffect(session)); }
  });

  confirmationActions.addEventListener("click", function(event) {
    var action = event.target.getAttribute("data-action");
    if (!action) return;
    var result = sessions.confirmMatchChange(session, action);
    session = result.session;
    persistSavedMatches();
    if (result.event.type === "choose-saved-match") {
      showSavedMatchChoice();
      return;
    }
    hide(confirmationDialog);
    applyProfileSlots();
    render();
    runTurnEffect(result.effect || sessions.activeTurnEffect(session));
  });

  confirmationActions.addEventListener("click", function(event) {
    var action = event.target.getAttribute("data-saved-action");
    if (!action) return;
    var result = sessions.chooseSavedMatch(session, action);
    session = result.session;
    persistSavedMatches();
    hide(confirmationDialog);
    applyProfileSlots();
    render();
    runTurnEffect(result.effect || sessions.activeTurnEffect(session));
  });

  board.addEventListener("click", function(event) {
    var cell = event.target.getAttribute("data-cell");
    if (!cell || session.active.status !== "playing") return;
    var result = core.playMove(session.active, session.active.turn, cell);
    session.active = result.state;
    status.textContent = result.event.type === "rejected" ? "That move is not available." : "";
    render();
    runTurnEffect(sessions.activeTurnEffect(session));
  });

  profileForm.addEventListener("submit", function(event) {
    event.preventDefault();
    var side = profileDialog.dataset.side;
    var name = profileName.value.trim();
    if (!side || !name) return;
    profiles.slots[side] = {name: name, keys: 5, named: true};
    profiles.people[name] = {name: name, keys: 5};
    session.active.config.players[side].name = name;
    session.active.rescueKeys[side] = 5;
    profileStore.save(profiles);
    profileName.value = "";
    hide(profileDialog);
    render();
  });

  render();
  updateComputerFields();
})();
