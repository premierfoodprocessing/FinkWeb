/*******************************************************************************************/
//This code is to enable all neighbouringcells for play.
var computerTurnTimer = null;

function enableNeighbouringCells(x,y){
  test("enableNeighbouringCells");
  x = parseInt(x, 10);
  y = parseInt(y, 10);
  clicked.push([x, y]);
  // The opening move may be placed anywhere. Once it is made, remove that
  // opening freedom so every later move must remain linked to the played area.
  if (clicked.length == 1) $(".cells").removeClass("enabled");
  var offsets = [[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1]];
  for (var index = 0; index < offsets.length; index++) {
    var neighbourX = x + offsets[index][0];
    var neighbourY = y + offsets[index][1];
    if (neighbourX < 0 || neighbourX >= rows || neighbourY < 0 || neighbourY >= columns) continue;
    var neighbour = $("#" + neighbourX + "-" + neighbourY);
    if (cellCanBeEnabled(neighbour.attr("class"))) neighbour.addClass("enabled");
  }
  test("enableNeighbouringCells");
}

function cellCanBeEnabled(className) {
  return className.indexOf("clicked") < 0 && className.indexOf("blocked") < 0;
}

function markLastPlayedCell(cell) {
  $(".cells.last_played").removeClass("last_played");
  $(cell).addClass("last_played");
}
/*******************************************************************************************/
//This code is to check the winner.
function calculateWinner(){
  test("calculateWinner");
  redBrick = "cells red clicked";
  yellowBrick = "cells yellow clicked";
  if (localStorage.getItem("fink")) {
    fink_number = localStorage.getItem("fink");
  } else {
    fink_number = "4";
  }
  redWin = parseInt(localStorage.getItem("player_score1"));
  yelWin = parseInt(localStorage.getItem("player_score2"));

  // To check horizontal result
  for(x=0; x<rows; x++)	{
    for(y=0; y<columns; y++)	{
      a=y+1;
      b=a+1;
      c=b+1;
      d=c+1;
      e=d+1;
      theclass = $("#"+x+"-"+y).attr("class");
      theclassA = $("#"+x+"-"+a).attr("class");
      theclassB = $("#"+x+"-"+b).attr("class");
      theclassC = $("#"+x+"-"+c).attr("class");
      theclassD = $("#"+x+"-"+d).attr("class");
      theclassE = $("#"+x+"-"+e).attr("class");

      theid     = $("#"+x+"-"+y).attr("id");
      theidA    = $("#"+x+"-"+a).attr("id");
      theidB    = $("#"+x+"-"+b).attr("id");
      theidC    = $("#"+x+"-"+c).attr("id");
      theidD    = $("#"+x+"-"+d).attr("id");
      theidE    = $("#"+x+"-"+e).attr("id");

      switch (fink_number){
        case "4":
          if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclass == redBrick)) {
                winner = "red";
                winnerDisplay(winner);
                continue;
            }
          else {
            if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclass == yellowBrick)) {
                winner = "yellow";
                winnerDisplay(winner);
                continue;
              }
             else {
              if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclass == !redBrick || !yellowBrick)) {
                break;
                }else if ((theclass == redBrick && redBrick + redBrick == 45 ) || (theclass == yellowBrick && yellowBrick + yellowBrick == 44)) {
                  winner = "draw";
                  if (typeof suspendGameAudio == "function") suspendGameAudio();
                  if (typeof stopTribalPercussion == "function") stopTribalPercussion();
                  var journeyState = isJourneyBattleMode(localStorage.getItem("singleMulti")) ? readJourneyState() : null;
                  if (journeyState && journeyState.battle === 23) {
                    if (typeof playGrandDrumroll == "function") playGrandDrumroll();
                  } else {
                    if (typeof playDrumrollTada == "function") playDrumrollTada();
                  }
                  document.getElementById("winner").innerHTML  = "Draw";
                  document.getElementById("nextplayer").innerHTML  = "The Winner is ";
                  $(".id").removeAttr("nextplayer");
                  }
              }
            }
            break;
        case "5":
          if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == theclassD) && (theclass == redBrick)) {
                winner = "red";
                winnerDisplay(winner);
                continue;
          }
          else {
            if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == theclassD) && (theclass == yellowBrick)) {
                winner = "yellow";
                winnerDisplay(winner);
                continue;
            }
            else {
              if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == theclassD) && (theclass == !redBrick || !yellowBrick)) {
                break;
                }
                else if ((theclass == redBrick && redBrick + redBrick == 45 ) || (theclass == yellowBrick && yellowBrick + yellowBrick == 44)) {
                  winner = "draw";
                  document.getElementById("winner").innerHTML  = "Draw";
                  document.getElementById("nextplayer").innerHTML  = "The Winner is ";
                  $(".id").removeAttr("nextplayer");
                  }
            }
          }
            break;
        case "6":
          if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == theclassD) && (theclassD == theclassE) && (theclass == redBrick)) {
                winner = "red";
                winnerDisplay(winner);
              continue;
          }
          else {
            if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == theclassD) && (theclassD == theclassE) && (theclass == yellowBrick)) {
                winner = "yellow";
                winnerDisplay(winner);
                continue;
            }
            else {
              if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == theclassD) && (theclassD == theclassE) && (theclass == !redBrick || !yellowBrick))		{
              break;
              }
              else if ((theclass == redBrick && redBrick + redBrick == 45 ) || (theclass == yellowBrick && yellowBrick + yellowBrick == 44)) {
                  winner = "draw";
                  document.getElementById("winner").innerHTML  = "Draw";
                  document.getElementById("nextplayer").innerHTML  = "The Winner is ";
                  $(".id").removeAttr("nextplayer");
                  }
            }
          }
          break;
        }
    }
  }

  // To check virtical result
  for(x=0; x<rows; x++)	{
    for(y=0; y<columns; y++)  {
        f=x+1;
        g=f+1;
        h=g+1;
        i=h+1;
        j=i+1;
        theclass = $("#"+x+"-"+y).attr("class");
        theclassF = $("#"+f+"-"+y).attr("class");
        theclassG = $("#"+g+"-"+y).attr("class");
        theclassH = $("#"+h+"-"+y).attr("class");
        theclassI = $("#"+i+"-"+y).attr("class");
        theclassJ = $("#"+j+"-"+y).attr("class");
        switch (fink_number){
        case "4":
          if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclass == redBrick)) {
                winner = "red";
                winnerDisplay(winner);
              continue;
            }
          else {
            if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclass == yellowBrick)) {
                winner = "yellow";
                winnerDisplay(winner);
              continue;
            }
            else {
              if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclass == !redBrick || !yellowBrick)) {
                break;
                }
                else if ((theclass == redBrick && redBrick + redBrick == 45 ) || (theclass == yellowBrick && yellowBrick + yellowBrick == 44)) {
                  winner = "draw";
                  document.getElementById("winner").innerHTML  = "Draw";
                  document.getElementById("nextplayer").innerHTML  = "The Winner is ";
                  $(".id").removeAttr("nextplayer");
                  }
            }
          }
            break;
        case "5":
          if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == theclassI) && (theclass == redBrick)) {
                winner = "red";
                winnerDisplay(winner);
              continue;
            }
          else {
            if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == theclassI) && (theclass == yellowBrick)) {
                winner = "yellow";
                winnerDisplay(winner);
              continue;
            }
            else {
              if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == theclassI) && (theclass == !redBrick || !yellowBrick)) {
              break;
              }
              else if ((theclass == redBrick && redBrick + redBrick == 45 ) || (theclass == yellowBrick && yellowBrick + yellowBrick == 44)) {
                  winner = "draw";
                  document.getElementById("winner").innerHTML  = "Draw";
                  document.getElementById("nextplayer").innerHTML  = "The Winner is ";
                  $(".id").removeAttr("nextplayer");
                  }
            }
          }
            break;
        case "6":
          if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == theclassI) && (theclassI == theclassJ) && (theclass == redBrick)) {
                winnerDisplay(winner);
              continue;
            }
            else {
              if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == theclassI) && (theclassI == theclassJ) && (theclass == yellowBrick)) {
                  winnerDisplay(winner);
                continue;
              }
              else {
                if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == theclassI) && (theclassI == theclassJ) && (theclass == !redBrick || !yellowBrick)) {
                break;
                }
                else if ((theclass == redBrick && redBrick + redBrick == 45 ) || (theclass == yellowBrick && yellowBrick + yellowBrick == 44)) {
                  winner = "draw";
                  document.getElementById("winner").innerHTML  = "Draw";
                  document.getElementById("nextplayer").innerHTML  = "The Winner is ";
                  $(".id").removeAttr("nextplayer");
                  }
              }
            }
            break;
        }
    }
  }

  //This code is to check LeftRightDiagonal column and RightLeftDiagonal column
  for(x=0; x<rows; x++){
    for(y=0; y<columns; y++)	{
      /*
      01 = [5,0],[6,1],[7,2],[8,3]
      02 = [4,0],[5,1],[6,2],[7,3],[8,4]
      03 = [3,0],[4,1],[5,2],[6,3],[7,4],[8,5]
      04 = [2,0],[3,1],[4,2],[5,3],[6,4],[7,5],[8,6]
      05 = [1,0],[2,1],[3,2],[4,3],[5,4],[6,5],[7,6],[8,7]
      06 = [0,0],[1,1],[2,2],[3,3],[4,4],[5,5],[6,6],[7,7],[8,8]
      07 = [0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8]
      08 = [0,2],[1,3],[2,4],[3,5],[4,6],[5,7],[6,8]
      09 = [0,3],[1,4],[2,5],[3,6],[4,7],[5,8]
      10 = [0,4],[1,5],[2,6],[3,7],[4,8]
      11 = [0,5],[1,6],[2,7],[3,8]
      */
      //This code is to check LeftRightDiagonal column
      theclassLR = $("#"+x+"-"+y).attr("class");
      xyCellDownLeftK	= [x+1, y-1];	//LR
      xyCellDownLeftL	= [x+2, y-2];	//LR
      xyCellDownLeftM	= [x+3, y-3];	//LR
      xyCellDownLeftN	= [x+4, y-4];	//LR
      xyCellDownLeftO	= [x+5, y-5];	//LR
      theclassLRK = "";
      theclassLRL = "";
      theclassLRM = "";
      theclassLRN = "";
      theclassLRO = "";
      if( (xyCellDownLeftK[0] < 0) || (xyCellDownLeftK[0] >= rows) || (xyCellDownLeftK[1] < 0) || (xyCellDownLeftK[1] >= columns) ){
      }else{
        theclassLRK = $("#"+xyCellDownLeftK[0]+"-"+xyCellDownLeftK[1]).attr("class");
      }
      if( (xyCellDownLeftL[0] < 0) || (xyCellDownLeftL[0] >= rows) || (xyCellDownLeftL[1] < 0) || (xyCellDownLeftL[1] >= columns) ){
      }else{
        theclassLRL = $("#"+xyCellDownLeftL[0]+"-"+xyCellDownLeftL[1]).attr("class");
      }
      if( (xyCellDownLeftM[0] < 0) || (xyCellDownLeftM[0] >= rows) || (xyCellDownLeftM[1] < 0) || (xyCellDownLeftM[1] >= columns) ){
      }else{
        theclassLRM = $("#"+xyCellDownLeftM[0]+"-"+xyCellDownLeftM[1]).attr("class");
      }
      if( (xyCellDownLeftN[0] < 0) || (xyCellDownLeftN[0] >= rows) || (xyCellDownLeftN[1] < 0) || (xyCellDownLeftN[1] >= columns) ){
      }else{
        theclassLRN = $("#"+xyCellDownLeftN[0]+"-"+xyCellDownLeftN[1]).attr("class");
      }
      if( (xyCellDownLeftO[0] < 0) || (xyCellDownLeftO[0] >= rows) || (xyCellDownLeftO[1] < 0) || (xyCellDownLeftO[1] >= columns) ){
      }else{
        theclassLRO = $("#"+xyCellDownLeftO[0]+"-"+xyCellDownLeftO[1]).attr("class");
      }

        switch (fink_number){
        case "4":
          if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLR == redBrick)) {
            winner = "red";
            winnerDisplay(winner);
            continue;
          }
          else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLR == yellowBrick)) {
            winner = "yellow";
            winnerDisplay(winner);
            continue;
          }
          else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLR == !redBrick || !yellowBrick)) { break;
          }
          else if ((theclass == redBrick && redBrick + redBrick == 45 ) || (theclass == yellowBrick && yellowBrick + yellowBrick == 44)) {
            winner = "draw";
            document.getElementById("winner").innerHTML  = "Draw";
            document.getElementById("nextplayer").innerHTML  = "The Winner is ";
            $(".id").removeAttr("nextplayer");
            }
            break;
        case "5":
          if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == theclassLRN) && (theclassLR == redBrick)) {
            winner = "red";
           winnerDisplay(winner);
            continue;
          }
          else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == theclassLRN) && (theclassLR == yellowBrick)) {
            winner = "yellow";
            winnerDisplay(winner);
            continue;
          }
          else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == theclassLRN) && (theclassLR == !redBrick || !yellowBrick)) { break;
          }
          else if ((theclass == redBrick && redBrick + redBrick == 45 ) || (theclass == yellowBrick && yellowBrick + yellowBrick == 44)) {
            winner = "draw";
            document.getElementById("winner").innerHTML  = "Draw";
            document.getElementById("nextplayer").innerHTML  = "The Winner is ";
            $(".id").removeAttr("nextplayer");
            }

            break;
        case "6":
          if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == theclassLRN) && (theclassLRN == theclassLRO) && (theclassLR == redBrick)) {
            winner = "red";
            winnerDisplay(winner);
            continue;
          }
          else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == theclassLRN) && (theclassLRN == theclassLRO) && (theclassLR == yellowBrick)) {
            winner = "yellow";
            winnerDisplay(winner);
            continue;
          }
          else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == theclassLRN) && (theclassLRN == theclassLRO) && (theclassLR == !redBrick || !yellowBrick)) { break;
          }
          else if ((theclass == redBrick && redBrick + redBrick == 45 ) || (theclass == yellowBrick && yellowBrick + yellowBrick == 44)) {
            winner = "draw";
            document.getElementById("winner").innerHTML  = "Draw";
            document.getElementById("nextplayer").innerHTML  = "The Winner is ";
            $(".id").removeAttr("nextplayer");
            }
            break;
        }
    }
  }

  //This code is to check RightLeftDiagonal column
  for(x=0; x<rows; x++){
    for(y=0; y<columns; y++)	{
      /*
      01 = [5,8],[6,7],[7,6],[8,5]
      02 = [4,8],[5,7],[6,6],[7,5],[8,4]
      03 = [3,8],[4,7],[5,6],[6,5],[7,4],[8,5]
      04 = [2,8],[3,7],[4,6],[5,5],[6,4],[7,5],[8,6]
      05 = [1,8],[2,7],[3,6],[4,5],[5,4],[6,5],[7,6],[8,7]
      06 = [0,8],[1,7],[2,6],[3,5],[4,4],[5,3],[6,2],[7,1],[8,0]
      07 = [0,7],[1,6],[2,5],[3,4],[4,3],[5,2],[6,1],[7,0]
      08 = [0,6],[1,5],[2,4],[3,3],[4,2],[5,1],[6,0]
      09 = [0,5],[1,4],[2,3],[3,2],[4,1],[5,0]
      10 = [0,4],[1,3],[2,2],[3,1],[4,0]
      11 = [0,3],[1,2],[2,1],[3,0]
      */
        theclassRL = $("#"+x+"-"+y).attr("class");
        xyCellDownRightN = [x+1,	y+1];	//RL
        xyCellDownRightO = [x+2,	y+2];	//RL
        xyCellDownRightP = [x+3,	y+3];	//RL
        xyCellDownRightQ = [x+4,	y+4];	//RL
        xyCellDownRightR = [x+5,	y+5];	//RL
        theclassRLN = "";
        theclassRLO = "";
        theclassRLP = "";
        theclassRLQ = "";
        theclassRLR = "";
        if ((xyCellDownRightN[0] < 0) || (xyCellDownRightN[0] >= rows) || (xyCellDownRightN[1] < 0) || (xyCellDownRightN[1] >= columns)) {
        }else{
          theclassRLN = $("#"+xyCellDownRightN[0]+"-"+xyCellDownRightN[1]).attr("class");
        }
        if ((xyCellDownRightO[0] < 0) || (xyCellDownRightO[0] >= rows) || (xyCellDownRightO[1] < 0) || (xyCellDownRightO[1] >= columns)) {
        }else{
          theclassRLO = $("#"+xyCellDownRightO[0]+"-"+xyCellDownRightO[1]).attr("class");
        }
        if ((xyCellDownRightP[0] < 0) || (xyCellDownRightP[0] >= rows) || (xyCellDownRightP[1] < 0) || (xyCellDownRightP[1] >= columns)) {
        }else{
          theclassRLP = $("#"+xyCellDownRightP[0]+"-"+xyCellDownRightP[1]).attr("class");
        }
        if ((xyCellDownRightQ[0] < 0) || (xyCellDownRightQ[0] >= rows) || (xyCellDownRightQ[1] < 0) || (xyCellDownRightQ[1] >= columns)) {
        }else{
          theclassRLQ = $("#"+xyCellDownRightQ[0]+"-"+xyCellDownRightQ[1]).attr("class");
        }
        if ((xyCellDownRightR[0] < 0) || (xyCellDownRightR[0] >= rows) || (xyCellDownRightR[1] < 0) || (xyCellDownRightR[1] >= columns)) {
        }else{
          theclassRLR = $("#"+xyCellDownRightR[0]+"-"+xyCellDownRightR[1]).attr("class");
        }
        switch (fink_number){
          case "4":
            if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRL == redBrick)) {
              winner = "red";
              winnerDisplay(winner);
              continue;
            }
            else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRL == yellowBrick)) {
              winner = "yellow";
             winnerDisplay(winner);
              continue;
            }
            else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRL == !redBrick || !yellowBrick)) { break;
            }
            else if ((theclass == redBrick && redBrick + redBrick == 45 ) || (theclass == yellowBrick && yellowBrick + yellowBrick == 44)) {
              winner = "draw";
              document.getElementById("winner").innerHTML  = "Draw";
              document.getElementById("nextplayer").innerHTML  = "The Winner is ";
              $(".id").removeAttr("nextplayer");
              }
              break;
          case "5":
            if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == theclassRLQ) && (theclassRL == redBrick)) {
              winner = "red";
              winnerDisplay(winner);
              continue;
            }else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == theclassRLQ) && (theclassRL == yellowBrick)) {
              winner = "yellow";
              winnerDisplay(winner);
              continue;
            }else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == theclassRLQ) && (theclassRL == !redBrick || !yellowBrick)) { break;
            }
            else if ((theclass == redBrick && redBrick + redBrick == 45 ) || (theclass == yellowBrick && yellowBrick + yellowBrick == 44)) {
              winner = "draw";
              document.getElementById("winner").innerHTML  = "Draw";
              document.getElementById("nextplayer").innerHTML  = "The Winner is ";
              $(".id").removeAttr("nextplayer");
              }
              break;
          case "6":
            if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == theclassRLQ) && (theclassRLQ == theclassRLR) && (theclassRL == redBrick)) {
              winner = "red";
              winnerDisplay(winner);
              continue;
            }
            else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == theclassRLQ) && (theclassRLQ == theclassRLR) && (theclassRL == yellowBrick)) {
              winner = "yellow";
              winnerDisplay(winner);
              continue;
            }
            else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == theclassRLQ) && (theclassRLQ == theclassRLR) && (theclassRL == !redBrick || !yellowBrick)) {
              break;
            }
            else if ((theclass == redBrick && redBrick + redBrick == 45 ) || (theclass == yellowBrick && yellowBrick + yellowBrick == 44)) {
              winner = "draw";
              document.getElementById("winner").innerHTML  = "Draw";
              document.getElementById("nextplayer").innerHTML  = "The Winner is ";
              $(".id").removeAttr("nextplayer");
              }
              break;
          }

      }
    }

  if (winner == "red")
  {
    highlightWinningLine("red");
    // playwinner();   // Deprecated: using new drumroll sounds instead
    setWinner = displayRED;
    showWinnerCelebration(setWinner);
    finkstore(winner);
  }
  else if (winner == "yellow")
  {
    highlightWinningLine("yellow");
    // playwinner();   // Deprecated: using new drumroll sounds instead
    setWinner = displayYELLOW;
    showWinnerCelebration(setWinner);
    finkstore(winner);
  }
  else if ($(".cells.enabled").length == 0 && !winningRescueOpportunityRemains()) {
    winner = "draw";
    showDrawCelebration();
  }
  //console.log("timmer 1"+ gameTimmer);
  score_count = score_count + 1; 
  return winner,score_count;

  test("calculateWinner");
}

function displayWinnerBox(setWinner) {
  test("displayWinnerBox");
  $(".id").removeAttr("nextplayer");
  document.getElementById('saveWinner').style.display='block'; 
  document.getElementById('fade').style.display='block';
  document.getElementById("winner").innerHTML  = setWinner;  
  winnerRecorded = false;
  document.getElementById("scoreSaveMessage").textContent = "";
  document.getElementById("saveScoreButton").disabled = false;
  document.getElementById("saveScoreButton").removeAttribute("data-saved");
  document.getElementById("newPlayerName").disabled = false;
  setWinnerNameControlsVisible(true);
  var playerName = "";
  if (journeyPostGamePending && (winner == "red" || winner == "yellow")) {
    // Journey already has a named hero. Record the result and advance without
    // reopening the generic post-game name-entry panel.
    playerName = playerNameForColor(winner);
    $("#newPlayerName").val(playerName);
    if (isComputerPlayerName(playerName)) {
      recordComputerWinner();
    } else if (!winnerRecorded) {
      addNewPlayer();
      recordJourneyVictory();
      winnerRecorded = true;
    }
    setWinnerNameControlsVisible(false);
    document.getElementById("saveWinner").style.display = "none";
    document.getElementById("fade").style.display = "none";
    startJourneyPostGameCountdown();
    return;
  }
  if (setWinner == displayRED) {
    playerName = $('#player1').text();
    //console.log(playerName);
    if (playerName != "Player 1")  {
          $("#newPlayerName").val($('#player1').text());
        }
    else {
      return;
    } 
  } else if (setWinner == displayYELLOW) {
    playerName = $('#player2').text();
    //console.log(playerName);
    if (playerName != "Player 2") {
          $("#newPlayerName").val($('#player2').text());
        }
    else {
      return;
    }   
  } else {
    //THIS IS A DRAW SITUATION THAT NEEDS TO BE DEFINED!
  }
  if (isComputerPlayerName(playerName)) {
    recordComputerWinner();
    setWinnerNameControlsVisible(false);
    document.getElementById("scoreSaveMessage").textContent =
      (winner == "red" ? "Computer Red" : "Computer Yellow") + " saved automatically";
    startJourneyPostGameCountdown();
    return;
  }
  if (isSavedPlayerName(playerName)) saveWinnerScore(true);
  startJourneyPostGameCountdown();
  test("displayWinnerBox");
}

function setWinnerNameControlsVisible(visible) {
  var controls = document.querySelectorAll(".winner_name_control");
  for (var index = 0; index < controls.length; index++) {
    controls[index].style.display = visible ? "" : "none";
  }
}

function showWinnerCelebration(setWinner) {
  var automatedMatch = isComputerVsComputerContinuous();
  var journeyMatch = isJourneyBattleMode(localStorage.getItem("singleMulti"));
  journeyPostGamePending = journeyMatch;
  if (automatedMatch) {
    stopComputerVsComputerLoop("winner");
    recordAutomatedComputerWin();
  }
  var announcement = document.getElementById("winnerAnnouncement");
  announcement.classList.toggle("journey_winner_announcement", journeyMatch);
  document.getElementById("winnerAnnouncementPiece").innerHTML = setWinner;
  document.getElementById("winnerAnnouncementText").innerHTML = winner == "red" ? "Red wins!" : "Yellow wins!";
  updateWinnerAnnouncementGame();
  announcement.style.display = "block";
  document.getElementById("fade").style.display = "block";
  showSingleRematchControl();
  var resultShown = false;
  var recoveryControl = document.getElementById("journey-result-recovery");
  function showResultPanel() {
    if (resultShown) return true;
    resultShown = true;
    if (journeyResultRecoveryTimer != null) window.clearTimeout(journeyResultRecoveryTimer);
    journeyResultRecoveryTimer = null;
    journeyResultRecoveryAction = null;
    if (recoveryControl) recoveryControl.hidden = true;
    announcement.style.display = "none";
    if (automatedMatch) advanceAutomatedMatch();
    else displayWinnerBox(setWinner);
    return true;
  }
  if (recoveryControl) recoveryControl.hidden = !journeyMatch;
  journeyResultRecoveryAction = journeyMatch ? showResultPanel : null;
  var resultDelay = automatedMatch ? AUTO_MATCH_DELAY : journeyMatch ? JOURNEY_WINNER_DELAY : WINNER_MESSAGE_DELAY;
  setTimeout(showResultPanel, resultDelay);
  if (journeyMatch) journeyResultRecoveryTimer = window.setTimeout(showResultPanel, resultDelay + 2500);
}

function showJourneyResultNow() {
  if (typeof journeyResultRecoveryAction != "function") return false;
  return journeyResultRecoveryAction();
}

function cancelJourneyPostGameCountdown() {
  if (journeyPostGameTimer != null) window.clearTimeout(journeyPostGameTimer);
  journeyPostGameTimer = null;
}

function startJourneyPostGameCountdown() {
  cancelJourneyPostGameCountdown();
  if (!journeyPostGamePending) return false;
  journeyPostGameTimer = window.setTimeout(function() {
    cancelJourneyPostGameCountdown();
    continueJourney();
  }, JOURNEY_POST_GAME_SECONDS * 1000);
  return true;
}

function completedGameDescription() {
  var links = parseInt(localStorage.getItem("fink"), 10) || 4;
  var storedDifficulty = String(localStorage.getItem("level") || "easy");
  var difficulty = storedDifficulty == "medium" ? "Normal" : storedDifficulty.replace(/\b\w/g, function(letter) {
    return letter.toUpperCase();
  });
  return links + " links · " + difficulty;
}

function updateWinnerAnnouncementGame() {
  var game = document.getElementById("winnerAnnouncementGame");
  if (game) game.textContent = completedGameDescription();
}

function findWinningCellIds(color, target, classReader) {
  var reader = classReader || boardCellHasColor;
  var directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (var row = 0; row < rows; row++) {
    for (var column = 0; column < columns; column++) {
      if (!reader(row, column, color)) continue;
      for (var directionIndex = 0; directionIndex < directions.length; directionIndex++) {
        var rowStep = directions[directionIndex][0];
        var columnStep = directions[directionIndex][1];
        if (reader(row - rowStep, column - columnStep, color)) continue;
        var winningCells = [];
        var distance = 0;
        while (reader(row + rowStep * distance, column + columnStep * distance, color)) {
          winningCells.push((row + rowStep * distance) + "-" + (column + columnStep * distance));
          distance++;
        }
        if (winningCells.length >= target) return winningCells;
      }
    }
  }
  return [];
}

function findWinningLineThroughCell(cellId, color, target, classReader) {
  var reader = classReader || boardCellHasColor;
  var coordinates = String(cellId).split("-");
  var row = parseInt(coordinates[0], 10);
  var column = parseInt(coordinates[1], 10);
  if (isNaN(row) || isNaN(column) || !reader(row, column, color)) return [];
  var directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (var directionIndex = 0; directionIndex < directions.length; directionIndex++) {
    var rowStep = directions[directionIndex][0];
    var columnStep = directions[directionIndex][1];
    var line = [row + "-" + column];
    var distance = 1;
    while (reader(row - rowStep * distance, column - columnStep * distance, color)) {
      line.unshift((row - rowStep * distance) + "-" + (column - columnStep * distance));
      distance++;
    }
    distance = 1;
    while (reader(row + rowStep * distance, column + columnStep * distance, color)) {
      line.push((row + rowStep * distance) + "-" + (column + columnStep * distance));
      distance++;
    }
    if (line.length >= target) return line;
  }
  return [];
}

function calculateWinnerFromMove(cellId, color, classReader) {
  var target = parseInt(localStorage.getItem("fink"), 10) || 4;
  var winningCells = findWinningLineThroughCell(cellId, color, target, classReader);
  if (winningCells.length >= target) {
    winner = color;
    winnerDisplay(winner);
    $(".cells").removeClass("winning_cell");
    for (var index = 0; index < winningCells.length; index++) $("#" + winningCells[index]).addClass("winning_cell");
    // playwinner();   // Deprecated: using new drumroll sounds instead
    showWinnerCelebration(color == "red" ? displayRED : displayYELLOW);
    finkstore(winner);
  } else if ($(".cells.enabled").length == 0 && !winningRescueOpportunityRemains()) {
    winner = "draw";
    showDrawCelebration();
  }
  score_count += 1;
  return winner;
}

function rescueMoveCompletedLine(color, target, classReader) {
  return findWinningCellIds(color, target, classReader).length >= target;
}

function highlightWinningLine(color) {
  $(".cells").removeClass("winning_cell");
  var winningCells = findWinningCellIds(color, parseInt(localStorage.getItem("fink"), 10));
  for (var index = 0; index < winningCells.length; index++) {
    $("#" + winningCells[index]).addClass("winning_cell");
  }
  return winningCells;
}

function showDrawCelebration() {
  var automatedMatch = isComputerVsComputerContinuous();
  if (automatedMatch) stopComputerVsComputerLoop("draw");
  recordMonetizationCompletion();
  recordDrawProfiles();
  $(".cells").removeClass("enabled");
  $(".id").removeAttr("nextplayer");
  document.getElementById("winnerAnnouncementPiece").innerHTML = "";
  document.getElementById("winnerAnnouncementText").innerHTML = "It's a draw";
  updateWinnerAnnouncementGame();
  document.getElementById("winnerAnnouncement").style.display = "block";
  document.getElementById("fade").style.display = "block";
  showSingleRematchControl();
  setTimeout(function() {
    document.getElementById("winnerAnnouncement").style.display = "none";
    if (automatedMatch) advanceAutomatedMatch(true);
    else document.getElementById("drawPrompt").style.display = "block";
  }, automatedMatch ? AUTO_MATCH_DELAY : WINNER_MESSAGE_DELAY);
}

function isComputerVsComputerContinuous() {
  return isContinuousMode() &&
    localStorage.getItem("player1") == "computer1" &&
    localStorage.getItem("player2") == "computer2";
}

function isContinuousMode() {
  var playMode = localStorage.getItem("singleMulti");
  return playMode == "continuous" || playMode == "simulated";
}

function recordMonetizationCompletion() {
  if (monetizationGameRecorded || typeof finkMonetization == "undefined") return null;
  monetizationGameRecorded = true;
  var mode = localStorage.getItem("singleMulti") || "single";
  var result = finkMonetization.completedGame(mode);
  if (typeof refreshFinkMonetizationTestStatus == "function") refreshFinkMonetizationTestStatus();
  return result;
}

function isJourneyBattleMode(playMode) {
  return playMode != "single" && playMode != "simulated" && localStorage.getItem("journeyBattleActive") == "true";
}

function hideGameStartControl() {
  var container = document.getElementById("gofink_button");
  if (!container) return false;
  container.style.display = "none";
  container.hidden = true;
  return true;
}

function hideJourneyStartControl() {
  // A paused Journey flag may coexist with an ordinary Single practice game.
  // Hide the generic control only while an actual Journey battle owns the board.
  if (!isJourneyBattleMode(localStorage.getItem("singleMulti"))) return false;
  return hideGameStartControl();
}

var PAUSED_MATCHES_KEY = "finkPausedMatches";
var pendingPausedMatch = null;

function pausedMatchKey(match) {
  return [match.player1, match.player2, match.mode].map(function(value) {
    return String(value || "").trim().toLowerCase();
  }).join("|");
}

function readPausedMatches() {
  try {
    var matches = JSON.parse(localStorage.getItem(PAUSED_MATCHES_KEY) || "{}");
    return matches && typeof matches == "object" ? matches : {};
  } catch (error) { return {}; }
}

function writePausedMatches(matches) {
  localStorage.setItem(PAUSED_MATCHES_KEY, JSON.stringify(matches || {}));
}

function hasPausedMatch(match) {
  return !!readPausedMatches()[pausedMatchKey(match)];
}

function savePausedMatch(match) {
  if (!match || localStorage.getItem("journeyBattleActive") == "true") return false;
  var board = document.getElementById("inserttable");
  if (!board || !board.querySelector(".cells.enabled") || winner.length > 0) return false;
  var matches = readPausedMatches();
  matches[pausedMatchKey(match)] = {
    version: 1,
    savedAt: Date.now(),
    match: match,
    board: board.innerHTML,
    values: {
      clicks: clicks, nextplayer: nextplayer, enables_array: enables_array,
      clicked_array: clicked_array, newClicked: newClicked, clickedVal: clickedVal,
      winner: winner, clicked: clicked, playerplayed: playerplayed,
      redPlayed: redPlayed, yellowPlayed: yellowPlayed, whoIsPlaying: whoIsPlaying,
      count: count, playCount: playCount, playToken: playToken, score_count: score_count,
      currentStartingColor: currentStartingColor, startingMoveOffset: startingMoveOffset,
      rescueTokensSpentThisGame: rescueTokensSpentThisGame,
      continuousPlayCount: continuousPlayCount
    }
  };
  writePausedMatches(matches);
  return true;
}

function requestPausedMatchDecision(match) {
  pendingPausedMatch = match;
  var dialog = document.getElementById("paused-match-confirm");
  if (!dialog) return false;
  var redName = playerNameForColor("red");
  var yellowName = playerNameForColor("yellow");
  document.getElementById("paused-match-message").textContent =
    "A paused " + (match.mode || "single") + " game for " + redName + " and " + yellowName + " is ready. Resume it or start a fresh board.";
  dialog.hidden = false;
  document.getElementById("fade").style.display = "block";
  return true;
}

function closePausedMatchDecision() {
  var dialog = document.getElementById("paused-match-confirm");
  if (dialog) dialog.hidden = true;
  var settings = document.getElementById("light");
  if (settings) settings.style.display = "none";
  document.getElementById("fade").style.display = "none";
}

function restorePausedMatch(match) {
  var matches = readPausedMatches();
  var snapshot = matches[pausedMatchKey(match)];
  if (!snapshot || !snapshot.board || !snapshot.values) return false;
  var board = document.getElementById("inserttable");
  if (!board) return false;
  var values = snapshot.values;
  var savedMatch = snapshot.match || match;
  board.innerHTML = snapshot.board;
  player1 = savedMatch.player1 || localStorage.getItem("player1");
  player2 = savedMatch.player2 || localStorage.getItem("player2");
  if (player1) localStorage.setItem("player1", player1);
  if (player2) localStorage.setItem("player2", player2);
  if (savedMatch.mode) localStorage.setItem("singleMulti", savedMatch.mode);
  clicks = values.clicks || 0; nextplayer = values.nextplayer || "";
  enables_array = values.enables_array || []; clicked_array = values.clicked_array || [];
  newClicked = values.newClicked || []; clickedVal = values.clickedVal || [];
  winner = values.winner || ""; clicked = values.clicked || [];
  playerplayed = values.playerplayed || 0; redPlayed = values.redPlayed || [];
  yellowPlayed = values.yellowPlayed || []; whoIsPlaying = values.whoIsPlaying || "human";
  count = values.count || 0; playCount = values.playCount || 0; playToken = values.playToken || [];
  score_count = values.score_count || 0; currentStartingColor = values.currentStartingColor || "red";
  startingMoveOffset = values.startingMoveOffset || 0;
  rescueTokensSpentThisGame = values.rescueTokensSpentThisGame || {red: 0, yellow: 0};
  continuousPlayCount = values.continuousPlayCount || 0;
  localStorage.setItem("continuousPlayCount_store", String(continuousPlayCount));
  hideGameStartControl();
  updateRescueTokenDisplay("paused-match-restored");
  updateSpectatorControl();
  return true;
}

function resumePausedMatch() {
  var match = pendingPausedMatch;
  pendingPausedMatch = null;
  var restored = !!match && restorePausedMatch(match);
  closePausedMatchDecision();
  if (restored && isComputerVsComputerContinuous()) resumeComputerVsComputerLoop();
  return restored;
}

function startFreshPausedMatch() {
  var match = pendingPausedMatch;
  pendingPausedMatch = null;
  closePausedMatchDecision();
  if (!match) return false;
  var matches = readPausedMatches();
  delete matches[pausedMatchKey(match)];
  writePausedMatches(matches);
  localStorage.setItem("repeatContinuousLevelOnce", "true");
  playSingleMulti();
  return true;
}

function blockerCountForMode(playMode) {
  return isJourneyBattleMode(playMode) ? journeyObstacleCount(readJourneyState()) : continuousPlayCount;
}

function recordAutomatedComputerWin() {
  finkNumLevel();
  var automatedScore = parseInt((81 - score_count) * fink_num_level, 10);
  var automatedName = winner == "red" ? "Computer Red" : "Computer Yellow";
  var automatedMode = winner == "red" ? "Red" : "Yellow";
  recordLeaderboardWin(automatedName, automatedMode, automatedScore);
}

function recordComputerWinner() {
  if (winnerRecorded || (winner != "red" && winner != "yellow")) return false;
  finkNumLevel();
  var computerName = winner == "red" ? "Computer Red" : "Computer Yellow";
  var computerMode = winner == "red" ? "Red" : "Yellow";
  var computerScore = parseInt((81 - score_count) * fink_num_level, 10);
  recordLeaderboardWin(computerName, computerMode, computerScore);
  winnerRecorded = true;
  return true;
}

function advanceAutomatedMatch(repeatLevel) {
  if (repeatLevel) {
    localStorage.setItem("repeatContinuousLevelOnce", "true");
    localStorage.setItem("drawLinkTargetOverride", nextDrawLinkTarget(localStorage.getItem("fink")));
  } else {
    localStorage.removeItem("repeatContinuousLevelOnce");
    localStorage.removeItem("drawLinkTargetOverride");
  }
  resetAutomatedRoundState();
  playSingleMulti();
}

function resetAutomatedRoundState() {
  stopComputerVsComputerLoop("round-reset");
  cancelPendingComputerTurn();
  clicks = 0;
  nextplayer = "";
  enables_array = [];
  clicked_array = [];
  newClicked = [];
  clickedVal = [];
  winner = "";
  clicked = [];
  playerplayed = 0;
  whoIsPlaying = "";
  redPlayed = [];
  yellowPlayed = [];
  position = [];
  poskeeper = [];
  clickpos = [];
  mainarr = [];
  mainarrV = {};
  count = 0;
  playCount = 0;
  playToken = [];
  score_count = 0;
  winnerRecorded = false;
  matchScoreRecorded = false;
  monetizationGameRecorded = false;
  moveResolutionPending = false;
  rescueBreakInProgress = false;
  rescueTokensSpentThisGame = {red: 0, yellow: 0};
  spectatorPaused = false;
  $("#inserttable").removeClass("board_ready").empty();
  drawboard();
  var journeyState = isJourneyBattleMode(localStorage.getItem("singleMulti")) ? readJourneyState() : null;
  var battleNumber = journeyState ? (journeyState.battle + 1) : 1;
  if (typeof setAudioPlaybackRate == "function") setAudioPlaybackRate(battleNumber);
  if (aud9) { try { aud9.pause(); aud9.currentTime = 0; } catch(e) {} }
  if (typeof playTribalPercussion == "function") playTribalPercussion();
  $("#singleMulti").empty();
  $(".cells").removeClass("winning_cell");
  document.getElementById("winnerAnnouncement").style.display = "none";
  document.getElementById("drawPrompt").style.display = "none";
  document.getElementById("saveWinner").style.display = "none";
  document.getElementById("fade").style.display = "none";
  markSimulationProgress("round-reset");
  updateSpectatorControl();
}

function cancelPendingComputerTurn() {
  if (computerTurnTimer != null) window.clearTimeout(computerTurnTimer);
  computerTurnTimer = null;
}

function scheduleComputerTurn(computerTurn) {
  cancelPendingComputerTurn();
  computerTurnTimer = window.setTimeout(function() {
    computerTurnTimer = null;
    if (winner.length < 1 && whoIsPlaying == "computer") computerPlay(computerTurn);
  }, computerTurnDelay());
}

function replayDraw() {
  if (isJourneyBattleMode(localStorage.getItem("singleMulti"))) {
    localStorage.removeItem("journeyBattleActive");
    sessionStorage.setItem("finkJourneyAutoStart", "true");
    window.location.href = "journey.html";
    return true;
  }
  localStorage.setItem("skipSettingsOnce", "true");
  reloadfink();
}

function isSavedPlayerName(playerName) {
  var normalizedName = String(playerName || "").trim().toLowerCase();
  if (normalizedName === "" || normalizedName == "player 1" || normalizedName == "player 2") return false;
  var scores = readLeaderboard();
  for (var index = 0; index < scores.length; index++) {
    if (String(scores[index].name || "").trim().toLowerCase() == normalizedName) return true;
  }
  return false;
}

function isComputerPlayerName(playerName) {
  return /^computer(?:\s+(?:red|yellow))?$/i.test(String(playerName || "").trim());
}

function saveWinnerScore(automatic) {
  if (!automatic) cancelJourneyPostGameCountdown();
  var playerName = $.trim($("#newPlayerName").val());
  var saveButton = document.getElementById("saveScoreButton");
  if (playerName === "" || isComputerPlayerName(playerName) || winnerRecorded || saveButton.getAttribute("data-saved") == "true") return false;
  $("#newPlayerName").val(playerName);
  addNewPlayer();
  recordJourneyVictory();
  winnerRecorded = true;
  saveButton.setAttribute("data-saved", "true");
  saveButton.disabled = true;
  document.getElementById("newPlayerName").disabled = true;
  document.getElementById("scoreSaveMessage").textContent = automatic ? "Score saved automatically" : "Score saved";
  return true;
}

function playAgain() {
  if (localStorage.getItem("singleMulti") == "single" && !isJourneyBattleMode(localStorage.getItem("singleMulti"))) {
    return startNewSingleGame();
  }
  cancelJourneyPostGameCountdown();
  saveWinnerScore();
  localStorage.setItem("skipSettingsOnce", "true");
  reloadfink();
}

function showSingleRematchControl() {
  var container = document.getElementById("gofink_button");
  var control = document.getElementById("gofink_button1");
  if (!container || !control) return false;
  if (localStorage.getItem("journeyBattleActive") == "true" || localStorage.getItem("singleMulti") != "single" || isJourneyBattleMode(localStorage.getItem("singleMulti"))) {
    hideJourneyStartControl();
    return false;
  }
  container.hidden = false;
  control.setAttribute("data-action", "new-game");
  control.setAttribute("aria-label", "Start a new game with the same settings");
  control.classList.add("game_rematch_button");
  var label = control.querySelector("span");
  if (label) {
    label.textContent = "↻ New Game";
    label.setAttribute("aria-hidden", "false");
  }
  container.style.display = "block";
  return true;
}

function handleGameControl() {
  var control = document.getElementById("gofink_button1");
  if (control && control.getAttribute("data-action") == "new-game") return startNewSingleGame();
  playSingleMulti();
  return true;
}

function startNewSingleGame() {
  if (localStorage.getItem("singleMulti") != "single" || isJourneyBattleMode(localStorage.getItem("singleMulti"))) return false;
  cancelJourneyPostGameCountdown();
  if (winner == "red" || winner == "yellow") saveWinnerScore();
  localStorage.setItem("skipSettingsOnce", "true");
  sessionStorage.setItem("finkAutoStartSingle", "true");
  document.getElementById("saveWinner").style.display = "none";
  document.getElementById("drawPrompt").style.display = "none";
  document.getElementById("fade").style.display = "none";
  reloadfink();
  return true;
}

function journeyOwnerWon(color) {
  if (localStorage.getItem("journeyBattleActive") != "true") return false;
  var journeyOwner = localStorage.getItem(JOURNEY_ACTIVE_PLAYER_KEY);
  return !!journeyOwner && !isComputerPlayerName(journeyOwner) && playerNameForColor(color) == journeyOwner;
}

function recordJourneyVictory() {
  if (!isJourneyBattleMode(localStorage.getItem("singleMulti")) || !journeyOwnerWon(winner)) return false;
  var journeyOwner = localStorage.getItem(JOURNEY_ACTIVE_PLAYER_KEY);
  var previousState = readJourneyState(journeyOwner);
  var nextState = advanceJourneyState(journeyOwner);
  if (previousState.zone != nextState.zone || previousState.realm != nextState.realm) {
    sessionStorage.setItem("finkJourneyCrossover", JSON.stringify({
      fromRealm: previousState.realm,
      fromZone: previousState.zone,
      toRealm: nextState.realm,
      toZone: nextState.zone,
      playerName: journeyOwner
    }));
  }
  localStorage.removeItem("journeyBattleActive");
  return true;
}

function continueJourney() {
  cancelJourneyPostGameCountdown();
  saveWinnerScore();
  if (localStorage.getItem("journeyBattleActive") == "true") {
    localStorage.removeItem("journeyBattleActive");
  }
  sessionStorage.setItem("finkJourneyAutoStart", "true");
  window.location.href = "journey.html";
}

var heroGateDestination = "journey";
var heroGateReturnFocus = null;

function namedHeroProfiles() {
  var profiles = readPlayerProfiles();
  var heroes = [];
  Object.keys(profiles.players || {}).forEach(function(id) {
    var profile = profiles.players[id];
    if (profile && isNamedHumanPlayer(profile.name)) heroes.push(profile);
  });
  heroes.sort(function(first, second) { return first.name.localeCompare(second.name); });
  return heroes;
}

function reservedHeroName(name) {
  return /^(?:player\s*[12]|computer(?:\s+(?:red|yellow))?)$/i.test(String(name || "").trim());
}

function populateHeroGate() {
  var heroes = namedHeroProfiles();
  var field = document.getElementById("existing-hero-field");
  var select = document.getElementById("journey-hero-select");
  select.innerHTML = "";
  heroes.forEach(function(hero) {
    var option = document.createElement("option");
    option.value = hero.name;
    option.textContent = hero.name + " · " + (hero.tokens || 0) + " Silver Keys";
    select.appendChild(option);
  });
  field.hidden = heroes.length == 0;
  return heroes;
}

function requestHeroGate(destination) {
  heroGateDestination = destination || "journey";
  heroGateReturnFocus = document.activeElement;
  var heroes = populateHeroGate();
  var gate = document.getElementById("hero-gate");
  var settings = document.getElementById("light");
  document.getElementById("hero-gate-title").textContent = heroes.length ? "Choose your hero" : "Create your hero";
  document.getElementById("hero-gate-copy").textContent = heroes.length ?
    "Choose your hero or create another." :
    "Every Journey needs a hero. Create yours and begin with 5 welcome keys.";
  document.getElementById("hero-gate-confirm").textContent = heroGateDestination == "first-battle" ? "Start First Battle" :
    heroGateDestination == "journey" ? "Enter Journey" : "Use hero";
  document.getElementById("hero-gate-status").textContent = "";
  document.getElementById("journey-hero-name").value = "";
  if (settings && settings.style.display == "block") settings.inert = true;
  gate.hidden = false;
  document.getElementById("fade").style.display = "block";
  (heroes.length ? document.getElementById("journey-hero-select") : document.getElementById("journey-hero-name")).focus();
  return true;
}

function createHeroProfile(name) {
  var profiles = readPlayerProfiles();
  var id = profileId(name);
  if (profiles.players[id]) return profiles.players[id];
  var profile = createPlayerProfile(name, "Hero");
  profile.tokens = 5;
  profile.tokensEarned = 5;
  profiles.players[id] = profile;
  writePlayerProfiles(profiles);
  writeJourneyState(defaultJourneyState(name), name);
  var scores = readLeaderboard();
  scores.push({mode: "Hero", name: name, win: 0, score: 0});
  localStorage.setItem("drawscores", JSON.stringify(scores));
  defaultScoreBoard = scores;
  return profile;
}

function configureHeroVsComputer(name) {
  localStorage.setItem("player1", name);
  localStorage.setItem("player2", "computer2");
  localStorage.setItem("singleMulti", "single");
  localStorage.setItem(JOURNEY_ACTIVE_PLAYER_KEY, name);
  appendPlayerList();
  $('#s_player1').val(name);
  $('#s_player2').val("computer2");
  $('#s_singleMulti').val("single");
  $('#player1').text(name);
  $('#player2').text("Computer");
  updateJourneyMapAvailability("single");
}

function confirmHeroGate() {
  var typedName = String(document.getElementById("journey-hero-name").value || "").trim();
  var selectedName = document.getElementById("journey-hero-select").value;
  var name = typedName || selectedName;
  var status = document.getElementById("hero-gate-status");
  if (!name) { status.textContent = "Please enter your hero name."; return false; }
  if (reservedHeroName(name)) { status.textContent = "Please choose a name other than Player or Computer."; return false; }
  if (name.length < 2) { status.textContent = "Your hero name needs at least 2 characters."; return false; }
  var existing = namedHeroProfiles().some(function(hero) { return profileId(hero.name) == profileId(name); });
  if (typedName && existing) { status.textContent = "That hero already exists. Choose the hero from the list above."; return false; }
  var profile = existing ? readPlayerProfiles().players[profileId(name)] : createHeroProfile(name);
  configureHeroVsComputer(profile.name);
  if (sessionStorage.getItem("finkJourneyStoryAwaitingHero") == "true") {
    var introductionsSeen = {};
    try { introductionsSeen = JSON.parse(localStorage.getItem("finkJourneyIntroductionsSeen") || "{}"); }
    catch (error) { introductionsSeen = {}; }
    introductionsSeen[profileId(profile.name)] = true;
    localStorage.setItem("finkJourneyIntroductionsSeen", JSON.stringify(introductionsSeen));
    sessionStorage.removeItem("finkJourneyStoryAwaitingHero");
  }
  if (!existing) sessionStorage.setItem("finkJourneyWelcomeHero", profile.name);
  closeHeroGate(false);
  if (heroGateDestination == "first-battle") {
    localStorage.setItem("journeyBattleActive", "true");
    localStorage.setItem("singleMulti", "continuous");
    window.location.href = "index.html?journey=1";
  }
  else if (heroGateDestination == "journey") window.location.href = "journey.html";
  else {
    document.getElementById("journey-entry-notice").hidden = false;
    document.getElementById("journey-entry-notice").textContent = profile.name + " is ready to face the Computer.";
  }
  return true;
}

function closeHeroGate(restoreFocus) {
  document.getElementById("hero-gate").hidden = true;
  var settings = document.getElementById("light");
  if (settings) settings.inert = false;
  document.getElementById("fade").style.display = settings && settings.style.display == "block" ? "block" : "none";
  if (restoreFocus && heroGateReturnFocus && heroGateReturnFocus.focus) heroGateReturnFocus.focus();
}

function cancelHeroGate() {
  closeHeroGate(true);
  var notice = document.getElementById("journey-entry-notice");
  notice.hidden = false;
  notice.textContent = "You need a hero name before entering Journey battles.";
  window.setTimeout(function() { notice.hidden = true; }, 4000);
  return false;
}

function returnToJourneyMap() {
  if (localStorage.getItem("journeyBattleActive") == "true") {
    cancelJourneyPostGameCountdown();
    if (isJourneyBattleMode(localStorage.getItem("singleMulti"))) saveJourneyBattleSnapshot();
    sessionStorage.setItem("finkJourneyReturnToGame", "true");
    window.location.href = "journey.html?return=game";
    return true;
  }
  if (isContinuousMode()) return false;
  return requestHeroGate("journey");
}

function saveJourneyBattleSnapshot() {
  if (localStorage.getItem("journeyBattleActive") != "true") return false;
  var board = document.getElementById("inserttable");
  if (!board) return false;
  var snapshot = {
    board: board.innerHTML,
    values: {
      clicks: clicks, nextplayer: nextplayer, enables_array: enables_array,
      clicked_array: clicked_array, newClicked: newClicked, clickedVal: clickedVal,
      winner: winner, clicked: clicked, playerplayed: playerplayed,
      redPlayed: redPlayed, yellowPlayed: yellowPlayed, whoIsPlaying: whoIsPlaying,
      count: count, playCount: playCount, playToken: playToken, score_count: score_count,
      currentStartingColor: currentStartingColor, startingMoveOffset: startingMoveOffset,
      rescueTokensSpentThisGame: rescueTokensSpentThisGame, player1: player1, player2: player2
    }
  };
  try {
    sessionStorage.setItem("finkJourneyBattleSnapshot", JSON.stringify(snapshot));
    return true;
  } catch (error) { return false; }
}

function restoreJourneyBattleSnapshot() {
  var raw = sessionStorage.getItem("finkJourneyBattleSnapshot");
  if (!raw) return false;
  var snapshot;
  try { snapshot = JSON.parse(raw); } catch (error) { sessionStorage.removeItem("finkJourneyBattleSnapshot"); return false; }
  if (!snapshot || !snapshot.board || !snapshot.values) return false;
  var board = document.getElementById("inserttable");
  if (!board) return false;
  hideJourneyStartControl();
  board.innerHTML = snapshot.board;
  var values = snapshot.values;
  clicks = values.clicks || 0; nextplayer = values.nextplayer || "";
  enables_array = values.enables_array || []; clicked_array = values.clicked_array || [];
  newClicked = values.newClicked || []; clickedVal = values.clickedVal || [];
  winner = values.winner || ""; clicked = values.clicked || [];
  playerplayed = values.playerplayed || 0; redPlayed = values.redPlayed || [];
  yellowPlayed = values.yellowPlayed || []; whoIsPlaying = values.whoIsPlaying || "";
  count = values.count || 0; playCount = values.playCount || 0; playToken = values.playToken || [];
  score_count = values.score_count || 0; currentStartingColor = values.currentStartingColor || "red";
  startingMoveOffset = values.startingMoveOffset || 0;
  rescueTokensSpentThisGame = values.rescueTokensSpentThisGame || {red: 0, yellow: 0};
  player1 = values.player1 || localStorage.getItem("player1");
  player2 = values.player2 || localStorage.getItem("player2");
  document.getElementById("singleMulti").style.display = "none";
  document.getElementById("fade").style.display = "none";
  document.getElementById("winnerAnnouncement").style.display = "none";
  document.getElementById("saveWinner").style.display = "none";
  moveResolutionPending = false;
  boardChaosInProgress = false;
  if (boardChaosTimer != null) window.clearTimeout(boardChaosTimer);
  boardChaosTimer = null;
  startJourneyBattleWatchdog();
  sessionStorage.removeItem("finkJourneyBattleSnapshot");
  if (whoIsPlaying == "computer" && winner.length < 1) {
    scheduleComputerTurn(nextplayer);
  }
  return true;
}

if (typeof window != "undefined" && window.addEventListener) {
  window.addEventListener("pageshow", function() {
    if (sessionStorage.getItem("finkResumeAfterJourney") != "true") return;
    sessionStorage.removeItem("finkResumeAfterJourney");
    restoreJourneyBattleSnapshot();
    if (isComputerVsComputerContinuous() && winner.length < 1) resumeComputerVsComputerLoop();
  });
}

function openPostGameSettings() {
  cancelJourneyPostGameCountdown();
  settingsOpenedFromPostGame = true;
  document.getElementById("saveWinner").style.display = "none";
  document.getElementById("light").style.display = "block";
  document.getElementById("fade").style.display = "block";
}

function openPostGameScoreboard() {
  cancelJourneyPostGameCountdown();
  scoreboardOpenedFromPostGame = true;
  document.getElementById("saveWinner").style.display = "none";
  drawscores();
  document.getElementById("boards").style.display = "block";
  document.getElementById("fade").style.display = "block";
}

function closeScoreboard() {
  closeSettingsChild("boards");
  if (scoreboardOpenedFromPostGame) {
    document.getElementById("saveWinner").style.display = "block";
    scoreboardOpenedFromPostGame = false;
  }
  document.getElementById("fade").style.display = "block";
}

function winnerDisplay(winner) {
  if (typeof suspendGameAudio == "function") suspendGameAudio();
  if (typeof stopTribalPercussion == "function") stopTribalPercussion();
  var journeyState = isJourneyBattleMode(localStorage.getItem("singleMulti")) ? readJourneyState() : null;
  if (journeyState && journeyState.battle === 23) {
    if (typeof playGrandDrumroll == "function") playGrandDrumroll();
  } else {
    if (typeof playDrumrollTada == "function") playDrumrollTada();
  }
  if (winner == "red") {
    setWinner = displayRED;
  }else {
    setWinner = displayYELLOW;
  }
  $(".cells").removeClass("enabled");
  $(".id").removeAttr("nextplayer");
  document.getElementById("winner").innerHTML = setWinner;
  //document.getElementById("nextplayer").innerHTML  = "The Winner is ";
}

function readLeaderboard() {
  var storedScores = localStorage.getItem("drawscores");
  if (storedScores == null) {
    return [];
  }

  try {
    var scores = JSON.parse(storedScores);
    return Array.isArray(scores) ? scores : [];
  } catch (error) {
    return [];
  }
}

var PLAYER_PROFILE_KEY = "finkPlayerProfiles";
var RESCUE_BREAK_DELAY = 1000;
var rescueBreakInProgress = false;

function emptyPlayerProfiles() {
  return {version: 1, players: {}};
}

function readPlayerProfiles() {
  var storedProfiles = localStorage.getItem(PLAYER_PROFILE_KEY);
  if (storedProfiles == null) return emptyPlayerProfiles();
  try {
    var profiles = JSON.parse(storedProfiles);
    return profiles && profiles.version == 1 && profiles.players ? profiles : emptyPlayerProfiles();
  } catch (error) {
    return emptyPlayerProfiles();
  }
}

function writePlayerProfiles(profiles) {
  localStorage.setItem(PLAYER_PROFILE_KEY, JSON.stringify(profiles));
  return profiles;
}

function profileId(name) {
  return String(name || "Player").trim().toLowerCase();
}

function createPlayerProfile(name, mode) {
  return {
    name: name,
    lastMode: mode || "",
    wins: 0,
    losses: 0,
    draws: 0,
    gamesPlayed: 0,
    score: 0,
    tokens: 1,
    tokensEarned: 1,
    tokensSpent: 0,
    journeyWins: 0,
    journeyBonusTokensEarned: 0,
    highestContinuousLevel: 0,
    currentRunLevel: 0
  };
}

function ensurePlayerProfile(name, mode, profiles) {
  var store = profiles || readPlayerProfiles();
  var id = profileId(name);
  if (!store.players[id]) store.players[id] = createPlayerProfile(name, mode);
  if (mode) store.players[id].lastMode = mode;
  return {store: store, profile: store.players[id]};
}

function migratePlayerProfiles() {
  if (localStorage.getItem(PLAYER_PROFILE_KEY) != null) return readPlayerProfiles();
  var profiles = emptyPlayerProfiles();
  var scores = readLeaderboard();
  for (var index = 0; index < scores.length; index++) {
    var result = ensurePlayerProfile(scores[index].name, scores[index].mode, profiles);
    result.profile.wins = parseInt(scores[index].win, 10) || 0;
    result.profile.gamesPlayed = result.profile.wins;
    result.profile.score = parseInt(scores[index].score, 10) || 0;
  }
  return writePlayerProfiles(profiles);
}

function playerNameForColor(color) {
  var storedName = localStorage.getItem(color == "red" ? "player1" : "player2");
  if (storedName == "computer1") return "Computer Red";
  if (storedName == "computer2") return "Computer Yellow";
  if (!storedName || storedName == "player1") return "Player 1";
  if (storedName == "player2") return "Player 2";
  return storedName;
}

function updatePlayerProfile(name, mode, updater) {
  var profiles = readPlayerProfiles();
  var result = ensurePlayerProfile(name, mode, profiles);
  updater(result.profile);
  writePlayerProfiles(profiles);
  return result.profile;
}

function updateProfileRunProgress() {
  if (!isContinuousMode()) return;
  ["red", "yellow"].forEach(function(color) {
    updatePlayerProfile(playerNameForColor(color), color == "red" ? "Red" : "Yellow", function(profile) {
      profile.currentRunLevel = continuousPlayCount;
      profile.highestContinuousLevel = Math.max(profile.highestContinuousLevel || 0, continuousPlayCount);
    });
  });
}

function updateRescueTokenDisplay(reason) {
  if (typeof document === "undefined") return;
  var status = document.getElementById("rescue-token-status");
  if (!status) return;
  var nextDisplay = "grid";
  status.style.display = nextDisplay;
  if (typeof console != "undefined" && console.debug) {
    console.debug("[rescue-keys] refresh", {reason: reason || "unspecified", mode: localStorage.getItem("singleMulti"), display: nextDisplay});
  }
  var profiles = readPlayerProfiles();
  var red = ensurePlayerProfile(playerNameForColor("red"), "Red", profiles).profile;
  var yellow = ensurePlayerProfile(playerNameForColor("yellow"), "Yellow", profiles).profile;
  writePlayerProfiles(profiles);
  document.getElementById("rescue-red").innerHTML = red.tokens;
  document.getElementById("rescue-yellow").innerHTML = yellow.tokens;
}

function spendRescueToken(color) {
  var spent = false;
  updatePlayerProfile(playerNameForColor(color), color == "red" ? "Red" : "Yellow", function(profile) {
    if ((profile.tokens || 0) < 1) return;
    profile.tokens--;
    profile.tokensSpent = (profile.tokensSpent || 0) + 1;
    rescueTokensSpentThisGame[color] = (rescueTokensSpentThisGame[color] || 0) + 1;
    spent = true;
  });
  if (spent) updateRescueTokenDisplay("token-spent");
  return spent;
}

function rescueTokenBalance(color) {
  var profiles = readPlayerProfiles();
  return ensurePlayerProfile(playerNameForColor(color), color == "red" ? "Red" : "Yellow", profiles).profile.tokens || 0;
}

function winningRescueOpportunityRemains() {
  if (!isContinuousMode() || $(".blocked").length < 1) return false;
  var color = colorForCurrentTurn();
  var balance = rescueTokenBalance(color);
  if (balance < 1) return false;
  var blockedMoves = [];
  $(".blocked").each(function() { blockedMoves.push($(this).attr("id")); });
  return choosePlannedRescue(blockedMoves, color, parseInt(localStorage.getItem("fink"), 10), balance) != null;
}

function recordProfileResult(name, mode, result, earnedScore) {
  var profile = updatePlayerProfile(name, mode, function(profile) {
    profile.gamesPlayed = (profile.gamesPlayed || 0) + 1;
    if (result == "win") {
      profile.wins = (profile.wins || 0) + 1;
      profile.score = (profile.score || 0) + (earnedScore || 0);
      var winnerColor = mode == "Red" ? "red" : "yellow";
      var tokenReward = localStorage.getItem("singleMulti") == "single" && isNamedHumanPlayer(name) ?
        singlePlayTokenReward(localStorage.getItem("fink"), localStorage.getItem("level")) : 1;
      if ((rescueTokensSpentThisGame[winnerColor] || 0) == 0) {
        profile.tokens = (profile.tokens || 0) + tokenReward;
        profile.tokensEarned = (profile.tokensEarned || 0) + tokenReward;
      }
      if (isJourneyBattleMode(localStorage.getItem("singleMulti")) && name == localStorage.getItem(JOURNEY_ACTIVE_PLAYER_KEY)) {
        profile.journeyWins = (profile.journeyWins || 0) + 1;
      }
    } else if (result == "loss") profile.losses = (profile.losses || 0) + 1;
    else profile.draws = (profile.draws || 0) + 1;
  });
  updateRescueTokenDisplay("profile-" + result);
  return profile;
}

function isNamedHumanPlayer(name) {
  var normalized = String(name || "").trim().toLowerCase();
  return normalized != "" && normalized != "player 1" && normalized != "player 2" && normalized.indexOf("computer") != 0;
}

function singlePlayTokenReward(links, difficulty) {
  var linkTier = Math.max(1, Math.min(3, (parseInt(links, 10) || 4) - 3));
  var difficultyTier = {easy: 1, medium: 2, hard: 3, "very hard": 4}[difficulty] || 1;
  return linkTier * difficultyTier;
}

function recordOpponentLoss(winnerMode) {
  var loserColor = winnerMode == "Red" ? "yellow" : "red";
  recordProfileResult(playerNameForColor(loserColor), loserColor == "red" ? "Red" : "Yellow", "loss", 0);
}

function recordDrawProfiles() {
  recordProfileResult(playerNameForColor("red"), "Red", "draw", 0);
  recordProfileResult(playerNameForColor("yellow"), "Yellow", "draw", 0);
}

function recordLeaderboardWin(name, mode, earnedScore) {
  var scores = readLeaderboard();
  var existingPlayer = -1;

  for (var scoreIndex = 0; scoreIndex < scores.length; scoreIndex++) {
    if (scores[scoreIndex].name == name) {
      existingPlayer = scoreIndex;
      break;
    }
  }

  if (existingPlayer >= 0) {
    scores[existingPlayer].mode = mode;
    scores[existingPlayer].win = (parseInt(scores[existingPlayer].win, 10) || 0) + 1;
    scores[existingPlayer].score = (parseInt(scores[existingPlayer].score, 10) || 0) + earnedScore;
  } else {
    scores.push({mode: mode, name: name, win: 1, score: earnedScore});
  }

  localStorage.setItem("drawscores", JSON.stringify(scores));
  defaultScoreBoard = scores;
  recordProfileResult(name, mode, "win", earnedScore);
  recordOpponentLoss(mode);
  return scores;
}

function addNewPlayer() {
  test("addNewPlayer");
  finkNumLevel();
  gameTimmer = Date.now() - gameTimmer;
  scoreValue = parseInt((81 - score_count) * fink_num_level, 10);
  newname = $('#newPlayerName').val();

  var winnerMode = winner == "red" ? "Red" : "Yellow";
  recordLeaderboardWin(newname, winnerMode, scoreValue);

  if (winner == "red") {
    localStorage.setItem(newname == "Computer" ? "s_player1" : "player1", newname);
  } else {
    localStorage.setItem(newname == "Computer" ? "s_player2" : "player2", newname);
  }

  appendPlayerList();
  test("addNewPlayer");
}

function finkstore(winner) {
  test("finkstore");
  // A round can resolve through more than one winner-check path. Persist the
  // match result once, then keep both counters intact until the next round.
  if (matchScoreRecorded || (winner != "red" && winner != "yellow")) return;
  var storedRedScore = parseInt(localStorage.getItem("player_score1"), 10) || 0;
  var storedYellowScore = parseInt(localStorage.getItem("player_score2"), 10) || 0;
  if (!isFinite(storedRedScore) || storedRedScore < 0) storedRedScore = 0;
  if (!isFinite(storedYellowScore) || storedYellowScore < 0) storedYellowScore = 0;
  redWin = storedRedScore;
  yelWin = storedYellowScore;

  if (winner == "red") {
    currentWinner = $('#player1').text();
    redWin += 1;
    if (currentWinner == "Computer" && !isContinuousMode()){
        document.getElementById('compWin').style.display='block';
        document.getElementById('fade').style.display='block';
        newPlaydata = "<h2>Finkputer wins again</h2> Fink harder and try again!";
        $("#compWin").html(newPlaydata);
        setTimeout(function(){
        document.getElementById('compWin').style.display='none';
        document.getElementById('fade').style.display='none';
        },5000); 
        continuousPlayCount = 0;
        $('#s_singleMulti').val("single");
        showDefault();
    } 
    else {
     }
  } 
  else if (winner == "yellow")  {
    currentWinner = $('#player2').text();
    yelWin += 1;
    if (currentWinner == "Computer" && !isContinuousMode()){
        document.getElementById('compWin').style.display='block';
        document.getElementById('fade').style.display='block';
        newPlaydata = "<h2>Finkputer wins... Fink harder and try again!</h2>";
        $("#compWin").html(newPlaydata);
        setTimeout(function(){
        document.getElementById('compWin').style.display='none';
        document.getElementById('fade').style.display='none';
        },5000); 
        continuousPlayCount = 0;
        $('#s_singleMulti').val("single");
        showDefault();
    } 
    else {
     }
  }
  localStorage.setItem("player_score1", String(redWin));
  localStorage.setItem("player_score2", String(yelWin));
  matchScoreRecorded = true;
  recordMonetizationCompletion();
  var redScoreElement = document.getElementById("fink_player1_score");
  var yellowScoreElement = document.getElementById("fink_player2_score");
  if (redScoreElement) redScoreElement.innerHTML = String(redWin);
  if (yellowScoreElement) yellowScoreElement.innerHTML = String(yelWin);
  test("finkstore");    
}

function finkNumLevel() {
  fink_number = parseInt(localStorage.getItem("fink"));
  fink_level = localStorage.getItem("level");
  switch (fink_level) {
    case "simple" :
      fink_level = 2;
      break;
    case "easy" :
      fink_level = 3;
      break;
    case "medium" :
      fink_level = 4;
      break;
    case "hard" :
      fink_level = 5;
      break;
    case "very hard" :
      fink_level = 6;
      break;
    default: 
      fink_level = 1;
  }
  fink_num_level =  (fink_level * fink_number);
  return fink_num_level;
}

function playSingleMulti() {
  test("playSingleMulti");
  // Hide the start control before showing any delayed launch message. This
  // prevents a second click from creating a second Journey launch pipeline.
  hideGameStartControl();
  hideJourneyStartControl();
  showDefault();
  if (localStorage.getItem("continuousPlayCount_store")) {
      continuousPlayCount = parseInt(localStorage.getItem("continuousPlayCount_store"));
  } 
  else {
  }
  var playMode = localStorage.getItem("singleMulti");
  console.log(playMode);
  var journeyBattle = isJourneyBattleMode(playMode);
  if (journeyBattle) {
    // A pending launch or an already interactive board means this request is
    // a duplicate; the existing launch/recovery path owns the round.
    if (journeyLaunchInProgress || ($(".cells.enabled").length > 0 && winner.length < 1)) return false;
    journeyLaunchInProgress = true;
  }
  if (playMode == "single") {
    var journeyPractice = localStorage.getItem("journeyBattleActive") == "true";
    document.getElementById('singleMulti').style.display='block';
    document.getElementById('fade').style.display='block';
    newPlaydata = journeyPractice ?
      "<h2>Practice battle — Journey paused safely</h2><p>Win this single battle to earn Rescue Keys. Your Journey position will not change.</p>" :
      "<h2>....."+playMode+" play mode selected, get ready to fink and link!</h2>";
    $(newPlaydata).appendTo("#singleMulti");
    setTimeout(function(){
    document.getElementById('singleMulti').style.display='none';
    document.getElementById('fade').style.display='none';
    playerSetting(playMode);
    },PLAY_MESSAGE_DELAY);
  } 
  else {
    var journeyState = journeyBattle ? readJourneyState() : null;
    if (!journeyBattle) continuousPlayCount = nextContinuousPlayCount(continuousPlayCount);
    if (!journeyBattle) localStorage.setItem("continuousPlayCount_store", continuousPlayCount);
    document.getElementById('singleMulti').classList.toggle('journey_battle_message', journeyBattle);
    document.getElementById('singleMulti').style.display='block';
    document.getElementById('fade').style.display='block';
    var playModeLabel = playMode.charAt(0).toUpperCase() + playMode.slice(1);
    newPlaydata = journeyBattle ?
      "<h2 style='font-size: 2.2em; font-weight: 900; letter-spacing: 0.05em;'>Prepare for Battle <span style='color: #ffc300; font-weight: 900;'>" + (journeyState.battle + 1) + "</span> · Fink Fast, Link and Win!</h2>" +
      "<p id='journey-recovery-status'>Preparing your battle…</p>" +
      "<button id='journey-resume-battle' type='button' onclick='resumeJourneyBattle()'>Resume Battle</button>" :
      "<h2>Next level coming up: " + continuousPlayCount + ", " + playModeLabel + " play mode. Fink fast and link!</h2>";
    $(newPlaydata).appendTo("#singleMulti");
    var journeyRoundStarted = false;
    function startConfiguredRound() {
      if (journeyBattle && journeyRoundStarted) return true;
      try {
      if (journeyBattle) {
        var journeySettings = journeyBattleSettings(journeyState);
        setFinkLevel(journeySettings.links, journeySettings.difficulty);
      }
      else if (continuousPlayCount < 3) {
        setFinkLevel("4","easy");
      }
      else if (continuousPlayCount < 6) {
        setFinkLevel("4","medium");
      }
      else if (continuousPlayCount < 9) {
        setFinkLevel("5","medium");
      }
      else if (continuousPlayCount < 12) {
        setFinkLevel("4","hard");
      }
      else if (continuousPlayCount < 15) {
        setFinkLevel("5","hard");
      }
      else if (continuousPlayCount < 18) {
        setFinkLevel("4","very hard");
      }
      else if (continuousPlayCount < 22) {
        setFinkLevel("5","very hard");
      }
      else if (continuousPlayCount < 25) {
        setFinkLevel("6","very hard");
      }
      document.getElementById('singleMulti').style.display='none';
      document.getElementById('fade').style.display='none';
      playerSetting(playMode);
        if (journeyBattle && $(".cells.enabled").length < 1 && winner.length < 1) {
          throw new Error("Journey board did not become interactive");
        }
          journeyRoundStarted = true;
        if (journeyBattle) {
          journeyLaunchInProgress = false;
          traceJourneyRoundStart("gameplay-started", journeyState);
          sessionStorage.removeItem("finkJourneyAutoStart");
          if (journeyRoundRecoveryTimer != null) window.clearInterval(journeyRoundRecoveryTimer);
          journeyRoundRecoveryTimer = null;
          journeyRoundRecoveryAction = null;
          startJourneyBattleWatchdog();
        }
        return true;
      } catch (error) {
        if (journeyBattle) {
          traceJourneyRoundStart("gameplay-start-failed", journeyState, error);
          document.getElementById('singleMulti').style.display='block';
          document.getElementById('fade').style.display='block';
          var recoveryStatus = document.getElementById("journey-recovery-status");
          if (recoveryStatus) recoveryStatus.textContent = "The battle was delayed. Retrying now…";
        }
        return false;
      }
    }
    if (journeyBattle) {
      traceJourneyRoundStart("gameplay-overlay", journeyState);
      journeyRoundRecoveryAction = startConfiguredRound;
      if (journeyRoundRecoveryTimer != null) window.clearInterval(journeyRoundRecoveryTimer);
      journeyRoundRecoveryTimer = window.setInterval(startConfiguredRound, 2500);
    }
    setTimeout(startConfiguredRound, PLAY_MESSAGE_DELAY);
  }
    test("playSingleMulti");
}

function resumeJourneyBattle() {
  if (typeof journeyRoundRecoveryAction != "function") return false;
  return journeyRoundRecoveryAction();
}

function startJourneyBattleWatchdog() {
  journeyBattleLastProgressAt = Date.now();
  if (journeyBattleWatchdogTimer != null) return true;
  journeyBattleWatchdogTimer = window.setInterval(function() {
    if (!isJourneyBattleMode(localStorage.getItem("singleMulti")) || winner.length > 0) return;
    if (moveResolutionPending || rescueBreakInProgress || boardChaosInProgress) return;
    var enabledCount = $(".cells.enabled").length;
    if (enabledCount < 1) {
      if (!winningRescueOpportunityRemains()) {
        winner = "draw";
        traceJourneyRoundStart("battle-recovered-draw", readJourneyState());
        showDrawCelebration();
      }
      return;
    }
    if (whoIsPlaying != "computer" || Date.now() - journeyBattleLastProgressAt < 7000) return;
    traceJourneyRoundStart("computer-turn-recovered", readJourneyState());
    journeyBattleLastProgressAt = Date.now();
    computerPlay(colorForCurrentTurn() == "red" ? "RED's turn" : "YELLOW's turn");
  }, 2000);
  return true;
}

function traceJourneyRoundStart(stage, state, error) {
  try {
    localStorage.setItem("finkJourneyTransitionTrace", JSON.stringify({
      stage: stage,
      realm: state && state.realm,
      zone: state && state.zone,
      battle: state && state.battle,
      error: error && error.message || "",
      recordedAt: Date.now()
    }));
  } catch (storageError) {}
}

function nextContinuousPlayCount(currentCount) {
  var repeatLevel = localStorage.getItem("repeatContinuousLevelOnce") == "true";
  localStorage.removeItem("repeatContinuousLevelOnce");
  return repeatLevel ? currentCount : currentCount + 1;
}

function nextDrawLinkTarget(currentTarget) {
  var target = parseInt(currentTarget, 10);
  if (target > 4) return target - 1;
  return 4;
}

function drawAdjustedLinkTarget(scheduledTarget) {
  var scheduled = parseInt(scheduledTarget, 10);
  var override = parseInt(localStorage.getItem("drawLinkTargetOverride"), 10);
  if (isNaN(override) || override < 4 || override > 6) return String(scheduled);
  return String(Math.min(scheduled, override));
}

function setFinkLevel(fink,level) {
  test("setFinkLevel");
  //if () {$('#s_player2').val($("#computer2").val();}
  fink = drawAdjustedLinkTarget(fink);
  $('#s_fink').val(fink);
  $('#s_level').val(level);
  showDefault();
  loadDefault();
  test("setFinkLevel");
}
          
//This code is to decide on mode (1 playing with the computer or a 2 player mode.
function playerSetting(playMode){
  test("playerSetting");
  gameTimmer = Date.now();
  moveResolutionPending = false;
  rescueTokensSpentThisGame = {red: 0, yellow: 0};
  boardChaosInProgress = false;
  if (boardChaosTimer != null) window.clearTimeout(boardChaosTimer);
  boardChaosTimer = null;
  var board = document.getElementById("inserttable");
  if (board) board.classList.remove("fink_chaos_left", "fink_chaos_right", "fink_chaos_up", "fink_chaos_down");
  var i = $('#s_player1').val();
  var j = $('#s_player2').val();
  if (playMode == "simulated") {
    i = "computer1";
    j = "computer2";
    $('#s_player1').val(i);
    $('#s_player2').val(j);
  }
  playMode = requiredPlayMode(i, j, playMode);
  $('#s_singleMulti').val(playMode);
  localStorage.setItem("singleMulti", playMode);
  var k = $('#s_fink').val();
  var l = $('#s_level').val();
  localStorage.setItem("player1", i);
  localStorage.setItem("player2", j);
  localStorage.setItem("fink", k);
  localStorage.setItem("level", l);
  updateProfileRunProgress();
  updateRescueTokenDisplay("round-start");
  document.getElementById("fink_player1").innerHTML = localStorage.getItem("player1");
  document.getElementById("fink_player2").innerHTML = localStorage.getItem("player2");
  document.getElementById("fink_play").innerHTML = localStorage.getItem("fink");
  document.getElementById("fink_level").innerHTML = localStorage.getItem("level");
  prepareStartingPlayer();
  resumeRoundAudio();
  if (isJourneyBattleMode(playMode)) {
    if (typeof playMissionMonsterRoar == "function") playMissionMonsterRoar();
  }

  //$("#select1").toggle().hide();
  //$("#select2").toggle().hide();
  hideGameStartControl();
  hideJourneyStartControl();
  //$("#gamesplay").toggle().show();
  $("#fink_title").toggle().hide();
  $("#Capa_5").toggle().show();
  $("#button1").toggle().show();
  $("#button3").toggle().show();
  $("#setting").toggle().show();
  //$("#fink_play").toggle().show();
  //$("#fink_level").toggle().show();
  //$("#fink_players").toggle().show();
  //$("#fink_play_level").toggle().show();

  $(".cells").addClass("enabled");
 
  var journeyBattle = isJourneyBattleMode(playMode);
  var obstacleCount = blockerCountForMode(playMode);
  if (playMode != "single" || journeyBattle) {
    $("#reload_button").toggle().hide(); //This code will hide teh close button so the player is encoraged to keep playing until they lose or there is a draw.
    var obstacleTheme = getObstacleTheme(journeyBattle);
    var blockedCoordinates = buildBlockerCoordinates(obstacleCount);
    for (var d = 0; d < blockedCoordinates.length; d++) {
      blockCoords(blockedCoordinates[d][0], blockedCoordinates[d][1], obstacleTheme);
    }
  }
  moveplayer();
  scheduleBoardChaos();
  scheduleHeroChaosPreview(i, j);
  test("playerSetting");
}

function prepareStartingPlayer() {
  currentStartingColor = localStorage.getItem(NEXT_STARTER_KEY) == "yellow" ? "yellow" : "red";
  localStorage.setItem(NEXT_STARTER_KEY, currentStartingColor == "red" ? "yellow" : "red");
  startingMoveOffset = currentStartingColor == "yellow" ? 1 : 0;
  playerplayed = currentStartingColor == "yellow" ? 1 : 0;
  nextplayer = currentStartingColor == "red" ? "RED's turn" : "YELLOW's turn";
  document.getElementById("nextplayer").innerHTML = currentStartingColor == "red" ? displayRED : displayYELLOW;
  return currentStartingColor;
}

var OBSTACLE_THEMES = [
  {name: "hay bale", symbol: "▦"},
  {name: "fire sprite", symbol: "♨"},
  {name: "broken bridge", symbol: "≋"},
  {name: "thorn creature", symbol: "✾"},
  {name: "boulder", symbol: "●"},
  {name: "armour ghost", symbol: "♞"}
];

function getObstacleTheme(journeyBattle) {
  var index = journeyBattle ? readJourneyState().zone : Math.floor(continuousPlayCount / 4);
  return OBSTACLE_THEMES[Math.min(index, OBSTACLE_THEMES.length - 1)];
}

function wouldCompleteBlockedSquare(selected, row, column) {
  var occupied = {};
  for (var i = 0; i < selected.length; i++) occupied[selected[i][0] + "-" + selected[i][1]] = true;
  occupied[row + "-" + column] = true;
  for (var rowOffset = -1; rowOffset <= 0; rowOffset++) {
    for (var columnOffset = -1; columnOffset <= 0; columnOffset++) {
      var top = row + rowOffset;
      var left = column + columnOffset;
      if (top >= 0 && left >= 0 && top < rows - 1 && left < columns - 1 &&
          occupied[top + "-" + left] && occupied[(top + 1) + "-" + left] &&
          occupied[top + "-" + (left + 1)] && occupied[(top + 1) + "-" + (left + 1)]) return true;
    }
  }
  return false;
}

function buildBlockerCoordinates(requestedCount) {
  var candidates = [];
  var protectedCells = {"0-0": true, "0-8": true, "4-4": true, "8-0": true, "8-8": true};
  for (var row = 0; row < rows; row++) {
    for (var column = 0; column < columns; column++) {
      if (!protectedCells[row + "-" + column]) candidates.push([row, column]);
    }
  }
  for (var index = candidates.length - 1; index > 0; index--) {
    var swapIndex = Math.floor(Math.random() * (index + 1));
    var temporary = candidates[index];
    candidates[index] = candidates[swapIndex];
    candidates[swapIndex] = temporary;
  }
  var selected = [];
  for (var candidateIndex = 0; candidateIndex < candidates.length && selected.length < requestedCount; candidateIndex++) {
    if (!wouldCompleteBlockedSquare(selected, candidates[candidateIndex][0], candidates[candidateIndex][1])) selected.push(candidates[candidateIndex]);
  }
  return selected;
}

function blockCoords(m, n, theme) {
  $("#" + m + "-" + n).removeClass("enabled").addClass("blocked")
    .attr("data-obstacle", theme.name)
    .attr("data-obstacle-symbol", theme.symbol)
    .attr("aria-label", theme.name + " obstacle. Click to spend a Rescue Token");
}

function colorForCurrentTurn() {
  return (clicks + startingMoveOffset) % 2 == 0 ? "red" : "yellow";
}

function finishMoveTurn(color) {
  document.getElementById("nextplayer").innerHTML = color == "red" ? displayYELLOW : displayRED;
  if (winner.length > 0) return;
  if (isComputerVsComputerContinuous()) return;
  var nextComputer = color == "red" ? player2 == "computer2" : player1 == "computer1";
  if (nextComputer) {
    whoIsPlaying = "computer";
    var computerTurn = color == "red" ? "YELLOW's turn" : "RED's turn";
    scheduleComputerTurn(computerTurn);
  } else {
    whoIsPlaying = "human";
  }
}

function finishRescueTurn(color) {
  return finishMoveTurn(color);
}

function tryPlayRescueEffect(effect) {
  try {
    var playback = effect();
    if (playback && typeof playback.catch == "function") playback.catch(function() {});
  } catch (error) {
    return false;
  }
  return true;
}

function claimRescuedCell(cell) {
  var color = cell.attr("data-rescue-owner");
  if (color != "red" && color != "yellow") return false;
  var datax = cell.attr("data-x");
  var datay = cell.attr("data-y");
  var coord = datax + "-" + datay;
  clicks += 1;
  cell.removeClass("enabled blocked rescued_cell red yellow clicked")
    .addClass(color + " clicked")
    .attr("data-rescued", "true")
    .removeAttr("data-rescue-owner");
  markLastPlayedCell(cell);
  if (color == "red") {
    redPlayed.push(coord);
    redPlayed.sort();
  } else {
    yellowPlayed.push(coord);
    yellowPlayed.sort();
  }
  cell.removeClass("enabled");
  enableNeighbouringCells(datax, datay);
  calculateWinnerFromMove(coord, color);
  clickedVal = clicked;
  tryPlayRescueEffect(playblip);
  return true;
}

function breakBlockedCell(cellId, color, completed) {
  if (rescueBreakInProgress) return false;
  rescueBreakInProgress = true;
  stopComputerVsComputerLoop("rescue-break");
  var cell = $("#" + cellId);
  cell.attr("data-rescue-owner", color)
    .attr("aria-label", (color == "red" ? "Red" : "Yellow") + " is claiming this cleared space")
    .addClass("rescue_reserved rescue_breaking rescue_breaking_" + color);
  var claimed = claimRescuedCell(cell);
  setTimeout(function() {
    try {
      cell.removeClass("rescue_reserved rescue_breaking rescue_breaking_red rescue_breaking_yellow")
        .removeAttr("data-obstacle")
        .removeAttr("data-obstacle-symbol")
        .removeAttr("aria-label")
        .removeAttr("data-rescue-owner");
      if (claimed) finishRescueTurn(color);
      if (completed) completed();
    } finally {
      rescueBreakInProgress = false;
      if (isComputerVsComputerContinuous() && winner.length < 1) resumeComputerVsComputerLoop();
    }
  }, RESCUE_BREAK_DELAY);
  tryPlayRescueEffect(playjump);
  return claimed;
}

var pendingHumanRescueUnlock = null;

function attemptHumanRescueUnlock(cellId) {
  if (!isContinuousMode()) return false;
  if (whoIsPlaying != "human" && !isComputerVsComputerContinuous()) return false;
  var color = colorForCurrentTurn();
  var playerName = playerNameForColor(color);
  var profiles = readPlayerProfiles();
  var profile = ensurePlayerProfile(playerName, color == "red" ? "Red" : "Yellow", profiles).profile;
  writePlayerProfiles(profiles);
  if ((profile.tokens || 0) < 1) return false;
  var obstacle = $("#" + cellId).attr("data-obstacle") || "monster";
  var silverKeys = profile.tokens || 0;
  var keyLabel = silverKeys == 1 ? "silver key" : "silver keys";
  pendingHumanRescueUnlock = {cellId: cellId, color: color};
  document.getElementById("rescue-key-message").textContent =
    "You have " + silverKeys + " " + keyLabel + " remaining. Spend one to clear this " + obstacle + ". This uses your turn.";
  document.getElementById("rescue-key-confirm").hidden = false;
  document.getElementById("confirm-rescue-key").focus();
  return false;
}

function cancelHumanRescueUnlock() {
  pendingHumanRescueUnlock = null;
  document.getElementById("rescue-key-confirm").hidden = true;
  return false;
}

function confirmHumanRescueUnlock() {
  var pending = pendingHumanRescueUnlock;
  pendingHumanRescueUnlock = null;
  document.getElementById("rescue-key-confirm").hidden = true;
  if (!pending || pending.color != colorForCurrentTurn()) return false;
  var cellId = pending.cellId;
  var color = pending.color;
  if (!spendRescueToken(color)) return false;
  return breakBlockedCell(cellId, color);
}

function chooseWinningRescue(blockedMoves, color, target, classReader) {
  for (var ownIndex = 0; ownIndex < blockedMoves.length; ownIndex++) {
    if (wouldMoveCompleteLine(blockedMoves[ownIndex], color, target, classReader)) return blockedMoves[ownIndex];
  }
  return null;
}

function choosePlannedRescue(blockedMoves, color, target, tokenBalance, classReader) {
  var immediate = chooseWinningRescue(blockedMoves, color, target, classReader);
  if (immediate != null) return immediate;
  var reader = classReader || boardCellHasColor;
  var blocked = {};
  for (var blockedIndex = 0; blockedIndex < blockedMoves.length; blockedIndex++) blocked[blockedMoves[blockedIndex]] = true;
  var directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
  var best = null;

  for (var directionIndex = 0; directionIndex < directions.length; directionIndex++) {
    var rowStep = directions[directionIndex][0];
    var columnStep = directions[directionIndex][1];
    for (var startRow = 0; startRow < rows; startRow++) {
      for (var startColumn = 0; startColumn < columns; startColumn++) {
        var endRow = startRow + rowStep * (target - 1);
        var endColumn = startColumn + columnStep * (target - 1);
        if (endRow < 0 || endRow >= rows || endColumn < 0 || endColumn >= columns) continue;
        var ownCount = 0;
        var lineBlockers = [];
        var viable = true;
        for (var distance = 0; distance < target; distance++) {
          var row = startRow + rowStep * distance;
          var column = startColumn + columnStep * distance;
          var cellId = row + "-" + column;
          if (reader(row, column, color)) ownCount++;
          else if (blocked[cellId]) lineBlockers.push(cellId);
          else {
            viable = false;
            break;
          }
        }
        if (!viable || ownCount < 1 || lineBlockers.length < 1 || lineBlockers.length > tokenBalance) continue;
        if (best == null || lineBlockers.length < best.blockers.length ||
            (lineBlockers.length == best.blockers.length && ownCount > best.ownCount)) {
          best = {blockers: lineBlockers, ownCount: ownCount};
        }
      }
    }
  }
  return best == null ? null : best.blockers[0];
}

function computerRescueUnlock(nextplayer) {
  if (!isContinuousMode()) return null;
  var color = nextplayer == "RED's turn" ? "red" : "yellow";
  var profile = ensurePlayerProfile(playerNameForColor(color), color == "red" ? "Red" : "Yellow", readPlayerProfiles()).profile;
  if ((profile.tokens || 0) < 1) return null;
  var blockedMoves = [];
  $(".blocked").each(function() { blockedMoves.push($(this).attr("id")); });
  var chosen = choosePlannedRescue(blockedMoves, color, parseInt(localStorage.getItem("fink"), 10), profile.tokens || 0);
  if (chosen == null || !spendRescueToken(color)) return null;
  breakBlockedCell(chosen, color);
  return chosen;
}

function moveplayer(){
  //console.log("intomoveplayer");
  test("moveplayer");
  i             = localStorage.getItem("player1");
  j             = localStorage.getItem("player2");
  enables_array = [];
  playerset     = [i,j];
  pset1	        = ["computer1", "computer2"];
  /*pset2         = ["computer1", "player2"];
  pset3         = ["player1", "computer2"];
  pset4         = ["player1", "player2"];*/
  pset2         = ["computer1", j];
  pset3         = [i, "computer2"];
  pset4         = [i, j];

  switch(playerset.join('|')) {
  
  case pset1.join('|'):
    player1 = "computer1";
    player2 = "computer2";
    startComputerVsComputerLoop();
    break;

  case pset2.join('|'):
    player1 = "computer1";
    player2 = j;
    if (currentStartingColor == "red") comp_human();
    else humanPlay("yellow");
    break;

  case pset3.join('|'):
    player1 = i;
    player2 = "computer2";
    if (currentStartingColor == "yellow") comp_yellow_human();
    else humanPlay("red");
    break;
  
  case pset4.join('|'):
    player1 = i;
    player2 = j;
    break;
  }
  test("moveplayer");
}

function humanPlay(color)	{
  test("humanPlay");
  whoIsPlaying = "human";
  nextplayer = color == "yellow" ? "YELLOW's turn" : "RED's turn";
  test("humanPlay");
  return;
}

function comp_comp(){
  test("comp_comp");
  whoIsPlaying = "computer";
  if(winner.length < 1){
    if( (playerplayed == 0) || (playerplayed == 2) ){
      playerplayed = 1;
      whoIsPlaying = "computer";
      nextplayer = "RED's turn";
      recordSimulationTrace("turn-dispatch", {turn: "red"});
      computerPlay(nextplayer);
    }else{
      playerplayed = 2;
      whoIsPlaying = "computer";
      nextplayer = "YELLOW's turn";
      recordSimulationTrace("turn-dispatch", {turn: "yellow"});
      computerPlay(nextplayer);
    }
  }else{
    stopComputerVsComputerLoop("winner-present");
  }
  test("comp_comp");
}

function startComputerVsComputerLoop() {
  stopComputerVsComputerLoop("loop-restart");
  spectatorPaused = false;
  markSimulationProgress("loop-start");
  startSimulationWatchdog();
  updateSpectatorControl();
  resumeComputerVsComputerLoop();
}

function stopComputerVsComputerLoop(reason) {
  if (computerVsComputerTimer != null) {
    clearInterval(computerVsComputerTimer);
    computerVsComputerTimer = null;
    recordSimulationTrace("loop-stopped", {reason: reason || "unspecified"});
  }
}

function suspendComputerVsComputerLoop() {
  if (isComputerVsComputerContinuous() && !spectatorPaused) stopComputerVsComputerLoop("settings-open");
}

function resumeComputerVsComputerLoop() {
  if (!isComputerVsComputerContinuous()) {
    recordSimulationTrace("resume-blocked", {reason: "not-computer-simulation"});
    return false;
  }
  if ($(".cells.enabled").length == 0) {
    recordSimulationTrace("resume-blocked", {reason: "board-not-ready"});
    return false;
  }
  if (spectatorPaused) {
    recordSimulationTrace("resume-blocked", {reason: "paused"});
    return false;
  }
  if (winner.length > 0) {
    recordSimulationTrace("resume-blocked", {reason: "winner-present"});
    return false;
  }
  if (computerVsComputerTimer != null) {
    recordSimulationTrace("resume-blocked", {reason: "timer-already-running"});
    return false;
  }
  var settingsPanel = document.getElementById("light");
  if (settingsPanel && settingsPanel.style.display == "block") {
    recordSimulationTrace("resume-blocked", {reason: "settings-open"});
    return false;
  }
  computerVsComputerTimer = setInterval(comp_comp, computerTurnDelay());
  recordSimulationTrace("loop-resumed", {});
  comp_comp();
  return true;
}

function toggleSpectatorMode() {
  if (!isComputerVsComputerContinuous() || winner.length > 0) return;
  spectatorPaused = !spectatorPaused;
  if (spectatorPaused) stopComputerVsComputerLoop("user-paused");
  else resumeComputerVsComputerLoop();
  updateSpectatorControl();
}

function updateSpectatorControl() {
  var control = document.getElementById("spectator-toggle");
  var status = document.getElementById("simulation-status");
  var traceControl = document.getElementById("simulation-trace-control");
  if (!control || !status) return;
  var simulated = isComputerVsComputerContinuous() && localStorage.getItem("singleMulti") == "simulated";
  control.style.display = simulated ? "block" : "none";
  status.style.display = simulated ? "block" : "none";
  if (traceControl) traceControl.style.display = "none";
  status.innerHTML = "Simulation " + continuousPlayCount;
  control.innerHTML = spectatorPaused ? "Resume simulation" : "Pause simulation";
  control.setAttribute("aria-pressed", spectatorPaused ? "true" : "false");
}

function comp_human(){
  test("comp_human");
  if(winner.length < 1){
      whoIsPlaying = "computer";
      nextplayer = "RED's turn";
      scheduleComputerTurn(nextplayer);
  }else{
    clearTimeout();
  }
  test("comp_human");
}

function comp_yellow_human(){
  test("comp_yellow_human");
  if(winner.length < 1){
      whoIsPlaying = "computer";
      nextplayer = "YELLOW's turn";
      scheduleComputerTurn(nextplayer);
  }else{
    clearTimeout();
  }
  test("comp_yellow_human");
}

function human_comp(){
  test("human_comp");
  if(winner.length < 1){
      humanPlay();
  }else{
    clearTimeout();
  }
  test("human_comp");
}

function computerPlay(nextplayer) {
  test("computer_plays");
  if (whoIsPlaying != "human") {
    var rescueMove = computerRescueUnlock(nextplayer);
    if (rescueMove != null) {
      markSimulationProgress("rescue-move", {turn: nextplayer, cell: rescueMove});
      whoIsPlaying = "human";
      return rescueMove;
    }
    gameplayValue = readGameSetting("level");
    enables_array = [];
    $(".enabled").each(function() {
      enables_array.push($(this).attr("id"));
    });
    if (enables_array.length == 0) {
      recordSimulationTrace("no-legal-moves", {turn: nextplayer});
      return;
    }

    var clicksBeforeMove = clicks;
    var strategicMove = chooseFinkputerMove(
      enables_array,
      nextplayer,
      parseInt(localStorage.getItem("fink"), 10),
      gameplayValue,
      snapshotBoardColorReader(),
      Math.random
    );
    if (strategicMove != null) $("#" + strategicMove).click();
    if (clicks > clicksBeforeMove) {
      journeyBattleLastProgressAt = Date.now();
      markSimulationProgress("strategy-move", {turn: nextplayer, cell: strategicMove, level: gameplayValue, legalMoves: enables_array.length});
    } else {
      recordSimulationTrace("strategy-fallback", {turn: nextplayer, level: gameplayValue, legalMoves: enables_array.length});
      var fallbackIndex = Math.floor(Math.random() * enables_array.length);
      $("#" + enables_array[fallbackIndex]).click();
      if (clicks > clicksBeforeMove) {
        journeyBattleLastProgressAt = Date.now();
        markSimulationProgress("fallback-move", {turn: nextplayer, cell: enables_array[fallbackIndex]});
      }
      else recordSimulationTrace("move-not-made", {turn: nextplayer, level: gameplayValue, legalMoves: enables_array.length});
    }
  }
  whoIsPlaying = "human";
  test("computer_plays");
}

function simulationTraceSnapshot() {
  return {
    round: continuousPlayCount,
    winner: winner || "",
    clicks: clicks,
    playerplayed: playerplayed,
    nextplayer: nextplayer || "",
    whoIsPlaying: whoIsPlaying || "",
    enabled: $(".cells.enabled").length,
    blocked: $(".cells.blocked").length,
    timerActive: computerVsComputerTimer != null,
    paused: spectatorPaused,
    rescueInProgress: rescueBreakInProgress
  };
}

function readSimulationTrace() {
  try {
    var trace = JSON.parse(localStorage.getItem(SIMULATION_TRACE_KEY) || "[]");
    return Array.isArray(trace) ? trace : [];
  } catch (error) {
    return [];
  }
}

function recordSimulationTrace(eventName, details) {
  if (localStorage.getItem("singleMulti") != "simulated") return;
  try {
    var trace = readSimulationTrace();
    trace.push({
      time: new Date().toISOString(),
      event: eventName,
      details: details || {},
      state: simulationTraceSnapshot()
    });
    if (trace.length > SIMULATION_TRACE_LIMIT) trace = trace.slice(trace.length - SIMULATION_TRACE_LIMIT);
    localStorage.setItem(SIMULATION_TRACE_KEY, JSON.stringify(trace));
  } catch (error) {
    /* Diagnostics must never interrupt gameplay. */
  }
}

function markSimulationProgress(eventName, details) {
  simulationLastProgressAt = Date.now();
  simulationStallReported = false;
  var traceControl = document.getElementById("simulation-trace-control");
  if (traceControl) {
    traceControl.innerHTML = "Copy trace";
    traceControl.classList.remove("trace_alert");
  }
  recordSimulationTrace(eventName, details);
}

function startSimulationWatchdog() {
  if (simulationWatchdogTimer != null) return;
  simulationWatchdogTimer = setInterval(function() {
    if (localStorage.getItem("singleMulti") != "simulated" || !isComputerVsComputerContinuous()) return;
    var settingsPanel = document.getElementById("light");
    var legitimatelyWaiting = spectatorPaused || winner.length > 0 || rescueBreakInProgress ||
      (settingsPanel && settingsPanel.style.display == "block");
    if (legitimatelyWaiting || simulationLastProgressAt == 0 || Date.now() - simulationLastProgressAt < SIMULATION_STALL_DELAY) return;
    if (!simulationStallReported) {
      simulationStallReported = true;
      recordSimulationTrace("stall-detected", {millisecondsWithoutMove: Date.now() - simulationLastProgressAt});
      var traceControl = document.getElementById("simulation-trace-control");
      if (traceControl) {
        traceControl.innerHTML = "Copy stall trace";
        traceControl.classList.add("trace_alert");
      }
    }
  }, 1000);
}

function formatSimulationTrace() {
  return readSimulationTrace().map(function(entry) {
    return entry.time + " | " + entry.event + " | " + JSON.stringify(entry.details) + " | " + JSON.stringify(entry.state);
  }).join("\n");
}

function copySimulationTrace() {
  var output = formatSimulationTrace();
  if (!output) {
    window.alert("No simulation trace has been recorded yet.");
    return;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(output).then(function() {
      window.alert("Simulation trace copied. Paste it into our chat after the next stop.");
    }).catch(function() {
      window.prompt("Copy this simulation trace:", output);
    });
  } else {
    window.prompt("Copy this simulation trace:", output);
  }
}

if (typeof window != "undefined" && window.addEventListener) {
  window.addEventListener("error", function(event) {
    recordSimulationTrace("javascript-error", {
      message: event.message || "Unknown error",
      source: event.filename || "",
      line: event.lineno || 0,
      column: event.colno || 0
    });
  });

  window.addEventListener("unhandledrejection", function(event) {
    recordSimulationTrace("unhandled-rejection", {reason: String(event.reason || "Unknown rejection")});
  });
}

function boardCellHasColor(row, column, color) {
  return $("#" + row + "-" + column).hasClass(color);
}

function snapshotBoardColorReader() {
  var colors = {};
  $(".cells.red, .cells.yellow").each(function() {
    colors[this.id] = $(this).hasClass("red") ? "red" : "yellow";
  });
  return function(row, column, color) {
    return colors[row + "-" + column] == color;
  };
}

function wouldMoveCompleteLine(cellId, color, target, classReader) {
  var coordinates = cellId.split("-");
  var row = parseInt(coordinates[0], 10);
  var column = parseInt(coordinates[1], 10);
  var reader = classReader || boardCellHasColor;
  var directions = [[0, 1], [1, 0], [1, 1], [1, -1]];

  for (var directionIndex = 0; directionIndex < directions.length; directionIndex++) {
    var rowStep = directions[directionIndex][0];
    var columnStep = directions[directionIndex][1];
    var lineLength = 1;
    for (var signIndex = -1; signIndex <= 1; signIndex += 2) {
      var distance = 1;
      while (reader(row + rowStep * distance * signIndex, column + columnStep * distance * signIndex, color)) {
        lineLength++;
        distance++;
      }
    }
    if (lineLength >= target) return true;
  }
  return false;
}

function chooseTacticalMove(legalMoves, nextplayer, target, classReader) {
  var ownColor = nextplayer == "RED's turn" ? "red" : "yellow";
  var opponentColor = ownColor == "red" ? "yellow" : "red";
  for (var moveIndex = 0; moveIndex < legalMoves.length; moveIndex++) {
    if (wouldMoveCompleteLine(legalMoves[moveIndex], ownColor, target, classReader)) return legalMoves[moveIndex];
  }
  for (var blockIndex = 0; blockIndex < legalMoves.length; blockIndex++) {
    if (wouldMoveCompleteLine(legalMoves[blockIndex], opponentColor, target, classReader)) return legalMoves[blockIndex];
  }
  return null;
}

function virtualMoveReader(classReader, cellId, color) {
  var coordinates = String(cellId).split("-");
  var moveRow = parseInt(coordinates[0], 10);
  var moveColumn = parseInt(coordinates[1], 10);
  return function(row, column, requestedColor) {
    if (row == moveRow && column == moveColumn) return requestedColor == color;
    return classReader(row, column, requestedColor);
  };
}

function moveLineStrength(cellId, color, classReader) {
  var coordinates = String(cellId).split("-");
  var row = parseInt(coordinates[0], 10);
  var column = parseInt(coordinates[1], 10);
  var directions = [[0, 1], [1, 0], [1, 1], [1, -1]];
  var strongest = 1;
  var combined = 0;
  for (var directionIndex = 0; directionIndex < directions.length; directionIndex++) {
    var rowStep = directions[directionIndex][0];
    var columnStep = directions[directionIndex][1];
    var length = 1;
    for (var sign = -1; sign <= 1; sign += 2) {
      var distance = 1;
      while (classReader(row + rowStep * distance * sign, column + columnStep * distance * sign, color)) {
        length++;
        distance++;
      }
    }
    strongest = Math.max(strongest, length);
    combined += length - 1;
  }
  return {strongest: strongest, combined: combined};
}

function immediateWinningMoves(legalMoves, color, target, classReader) {
  var winners = [];
  for (var index = 0; index < legalMoves.length; index++) {
    if (wouldMoveCompleteLine(legalMoves[index], color, target, classReader)) winners.push(legalMoves[index]);
  }
  return winners;
}

function baseFinkputerMoveScore(cellId, ownColor, opponentColor, classReader) {
  var ownReader = virtualMoveReader(classReader, cellId, ownColor);
  var opponentReader = virtualMoveReader(classReader, cellId, opponentColor);
  var ownLine = moveLineStrength(cellId, ownColor, ownReader);
  var blockedLine = moveLineStrength(cellId, opponentColor, opponentReader);
  var coordinates = String(cellId).split("-");
  var row = parseInt(coordinates[0], 10);
  var column = parseInt(coordinates[1], 10);
  var centreBonus = 8 - (Math.abs(4 - row) + Math.abs(4 - column));
  return ownLine.strongest * ownLine.strongest * 24 + ownLine.combined * 7 +
    blockedLine.strongest * blockedLine.strongest * 16 + blockedLine.combined * 4 + centreBonus;
}

function scoreFinkputerCandidate(cellId, legalMoves, ownColor, opponentColor, target, difficulty, classReader) {
  var readerAfterMove = virtualMoveReader(classReader, cellId, ownColor);
  var remainingMoves = legalMoves.filter(function(move) { return move != cellId; });
  var score = baseFinkputerMoveScore(cellId, ownColor, opponentColor, classReader);
  if (difficulty == "easy") return score;

  var ownThreats = immediateWinningMoves(remainingMoves, ownColor, target, readerAfterMove).length;
  var opponentThreats = immediateWinningMoves(remainingMoves, opponentColor, target, readerAfterMove).length;
  score += ownThreats * (difficulty == "medium" ? 90 : 260);
  score -= opponentThreats * (difficulty == "medium" ? 220 : 700);
  if (difficulty == "medium") return score;

  if (ownThreats > 1) score += 420;
  if (difficulty == "hard") return score;

  var strongestOpponentReply = 0;
  for (var responseIndex = 0; responseIndex < remainingMoves.length; responseIndex++) {
    var response = remainingMoves[responseIndex];
    var responseScore = wouldMoveCompleteLine(response, opponentColor, target, readerAfterMove) ? 2500 :
      baseFinkputerMoveScore(response, opponentColor, ownColor, readerAfterMove);
    strongestOpponentReply = Math.max(strongestOpponentReply, responseScore);
  }
  return score - strongestOpponentReply * .7;
}

function chooseFinkputerMove(legalMoves, nextplayer, target, difficulty, classReader, randomFunction) {
  if (!legalMoves || legalMoves.length < 1) return null;
  var reader = classReader || boardCellHasColor;
  var random = randomFunction || Math.random;
  var ownColor = nextplayer == "RED's turn" ? "red" : "yellow";
  var opponentColor = ownColor == "red" ? "yellow" : "red";
  var normalizedDifficulty = ["easy", "medium", "hard", "very hard"].indexOf(difficulty) == -1 ? "easy" : difficulty;
  var winningMoves = immediateWinningMoves(legalMoves, ownColor, target, reader);
  if (winningMoves.length > 0) return winningMoves[0];

  var opponentWins = immediateWinningMoves(legalMoves, opponentColor, target, reader);
  var candidates = legalMoves.slice();
  var easyBlocks = normalizedDifficulty != "easy" || random() < .65;
  if (opponentWins.length > 0 && easyBlocks) candidates = opponentWins.slice();

  var ranked = candidates.map(function(cellId) {
    return {
      cellId: cellId,
      score: baseFinkputerMoveScore(cellId, ownColor, opponentColor, reader)
    };
  });
  ranked.sort(function(first, second) {
    return second.score - first.score || first.cellId.localeCompare(second.cellId);
  });
  if (normalizedDifficulty != "easy") {
    var strategicDifficulty = normalizedDifficulty == "very hard" ? "hard" : normalizedDifficulty;
    ranked = ranked.slice(0, Math.min(24, ranked.length)).map(function(candidate) {
      return {
        cellId: candidate.cellId,
        score: scoreFinkputerCandidate(candidate.cellId, legalMoves, ownColor, opponentColor, target, strategicDifficulty, reader)
      };
    });
    ranked.sort(function(first, second) {
      return second.score - first.score || first.cellId.localeCompare(second.cellId);
    });
  }
  if (normalizedDifficulty == "very hard") {
    ranked = ranked.slice(0, Math.min(8, ranked.length)).map(function(candidate) {
      return {
        cellId: candidate.cellId,
        score: scoreFinkputerCandidate(candidate.cellId, legalMoves, ownColor, opponentColor, target, "very hard", reader)
      };
    });
    ranked.sort(function(first, second) {
      return second.score - first.score || first.cellId.localeCompare(second.cellId);
    });
  }
  if (normalizedDifficulty == "medium" && ranked.length > 1 && random() >= .75) return ranked[1].cellId;
  if (normalizedDifficulty != "easy") return ranked[0].cellId;

  var easyPoolSize = Math.min(4, Math.max(1, Math.ceil(ranked.length / 5)));
  return ranked[Math.floor(random() * easyPoolSize)].cellId;
}

function computerClick(anid){
  test("computerClick");
  $(".enabled").each(function( index ) {
    poskeeper.push(pos);                //key
    position.push($(this).attr("id"));  //value
    playToken.push($(this).attr("id"));
    $("#"+position[position.indexOf(anid)]).click();
  });
  test("computerClick");
}

function getPositionValue(positionP1,valueV1,mainarrV1) {
  test("getPositionValue");
  positionP = positionP1;
  valueV    = valueV1;
  mainarrV  = mainarrV1;
  if (((positionP != "") || (positionP != undefined)) && ((valueV != "") || (valueV != undefined))) {
    mainarr[mainarrV] = {key:positionP, value: valueV};
  }
  else //if ((positionP == "temp") || (valueV == 0))
  {
    mainarr[mainarrV] = {key:"temp", value: 0};
  }
  return mainarr[mainarrV];
  test("getPositionValue");
}

function coords(p1,v1) {
  test("coords");
  p = p1;
  v = v1;
  return p,v;
  test("coords");
}

function playAnyPosition(enables_array, t, nextplayer){
  test("playAnyPosition");
  $("#"+enables_array[t]).click();
  //console.log("cells_arrayA1 = "+cells_arrayA1+" | "+"enables_array = "+enables_array+" | "+"t = "+t+" | "+"nextplayer = "+nextplayer);
  test("playAnyPosition");
}

/*******************************************************************************************/
