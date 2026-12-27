function drawboard() {
    test("drawboard");
    var data 	= "<div class='game_board_grid' role='grid' aria-label='9 by 9 Fink board'>";
    for(x=0; x<rows; x++){
		    for(y=0; y<columns; y++){
	          data += "<button type='button' data-role='none' role='gridcell' class='cells' id='"+x+"-"+y+"' data-x='"+x+"' data-y='"+y+"' aria-label='Row "+(x+1)+", column "+(y+1)+"' onclick='onClick($(this))'></button>";
			  }
	  }
		data += "</div>";
	var board = $("#inserttable");
	$(data).appendTo(board);
	if (board.find(".cells").length == rows * columns) board.addClass("board_ready");
    test("drawboard");
}

function drawscores() {
    test("drawscores");
    $("#scores tr:gt(0)").remove();
    //var data 	= "<table>";
    //scoreBoardRes();
      if (localStorage.getItem("drawscores")){
        retrieveddrawscores = localStorage.getItem('drawscores');
        defaultScoreBoard = readLeaderboard();
        defaultScoreBoard.sort(function(a,b) {return Number(b.score) - Number(a.score);});
      } else {
        defaultScoreBoard = [];

        localStorage.setItem("drawscores", JSON.stringify(defaultScoreBoard));
        retrieveddrawscores = localStorage.getItem('drawscores');
        defaultScoreBoard = JSON.parse(retrieveddrawscores);
      }
    var profiles = readPlayerProfiles();
    var emptyState = document.getElementById("scoreboard-empty");
    if (emptyState) emptyState.style.display = defaultScoreBoard.length == 0 ? "block" : "none";
    for(x=0; x<defaultScoreBoard.length; x++){
      var profile = ensurePlayerProfile(defaultScoreBoard[x]['name'], defaultScoreBoard[x]['mode'], profiles).profile;
      data = "<tr><td class='scores'>"+defaultScoreBoard[x]['mode']+"</td><td>"+defaultScoreBoard[x]['name']+"</td><td>"+defaultScoreBoard[x]['win']+"</td><td>"+defaultScoreBoard[x]['score']+"</td><td>"+profile.tokens+"</td></tr>";
      $(data).appendTo("#scores");
	  }
    writePlayerProfiles(profiles);
    test("drawscores");
}
