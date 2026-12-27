//This code is to check the winner.
function compWinMoveVeryHard(enables_array, t, nextplayer){
  test("compWinMoveVeryHard");
  enabled         = "cells enabled";
  redBrick        = "cells red clicked";
  yellowBrick     = "cells yellow clicked";
  //playToken       = [];

  if (localStorage.getItem("fink")) {
    fink_number   = localStorage.getItem("fink");
  } else {
    fink_number   = "4";
  }
  if (playCount   < 1)
  {
    $("#"+enables_array[t]).click();
    playCount     = playCount + 1;
  }
  else if (playCount >= 1)
    {
    mainarr    = [{key:"temp", value: 0}, {key:"temp", value: 0},{key:"temp", value: 0},{key:"temp", value: 0}];    
    LeftRightDiagonalEasy(enables_array, t, nextplayer);    //0
    RightLeftDiagonalEasy(enables_array, t, nextplayer);    //1
    horizontalCheckEasy(enables_array, t, nextplayer);      //2
    virticalCheckEasy(enables_array, t, nextplayer);        //3
    mainarr.sort(function(a,b){return(a.value < b.value)});

    if ((mainarr[0].key != "temp") || (mainarr[0].value != 0))
    {
      computerClick(mainarr[0].key);
    } 
    else 
    {
      playAnyPosition(enables_array, t, nextplayer);
    }    
  }  
  test("compWinMoveVeryHard");
}

function horizontalCheckVHard(enables_array, t, nextplayer){
  p = "temp";
  v = 0;
  for(x=0; x<rows; x++)	{
    for(y=0; y<columns; y++)	{
      a         = y+1;
      b         = a+1;
      c         = b+1;
      d         = c+1;
      e         = d+1;
      theclass  = $("#"+x+"-"+y).attr("class");
      theclassA = $("#"+x+"-"+a).attr("class");
      theclassB = $("#"+x+"-"+b).attr("class");
      theclassC = $("#"+x+"-"+c).attr("class");
      theclassD = $("#"+x+"-"+d).attr("class");
      theclassE = $("#"+x+"-"+e).attr("class");

      theidH    = $("#"+x+"-"+y).attr("id");
      theidA    = $("#"+x+"-"+a).attr("id");
      theidB    = $("#"+x+"-"+b).attr("id");
      theidC    = $("#"+x+"-"+c).attr("id");
      theidD    = $("#"+x+"-"+d).attr("id");
      theidE    = $("#"+x+"-"+e).attr("id");

      switch (fink_number){
        case "4":
            switch (nextplayer)
            {
              case "YELLOW's turn":
              position = [];
              if ((theclass == redBrick) && (theclassA == enabled) && (theclassB == redBrick)
              || (theclass == enabled) && (theclassA == theclassB) && (theclassB == redBrick)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled)
              || (theclass == enabled) && (theclassA == theclassB) && (theclassB == yellowBrick))
              {
                if ((theclass == redBrick) && (theclassA == enabled) && (theclassB == redBrick))
                {
                  coords(theidA,4);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
                }
                else if ((theclass == enabled) && (theclassA == theclassB) && (theclassB == redBrick))
                {
                  coords(theidH,2);
                }
                else if ((theclass == enabled) && (theclassA == theclassB) && (theclassB == yellowBrick))
                {
                  coords(theidH,2);
                }
              }
              else
              {
                playToken = [];
              }
              break;
              case "RED's turn":
              position = [];
              //console.log("whot turn is it to Play2: "+nextplayer)

              if ((theclass == yellowBrick) && (theclassA == enabled) && (theclass == yellowBrick)
              || (theclass == enabled) && (theclassA == theclassB) && (theclass == yellowBrick)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled)
              || (theclass == enabled) && (theclassA == theclassB) && (theclassB == redBrick))
              {
                if ((theclass == yellowBrick) && (theclassA == enabled) && (theclass == yellowBrick))
                {
                  coords(theidA,4);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
                }
                else if ((theclass == enabled) && (theclassA == theclassB) && (theclass == yellowBrick))
                {
                  coords(theidH,2);
                }
                else if ((theclass == enabled) && (theclassA == theclassB) && (theclassB == redBrick))
                {
                  coords(theidH,2);
                }
              }
              else
              {
                playToken = [];
              }
            }
        break;
        case "5":
            switch (nextplayer)
            {
              case "YELLOW's turn":
              position = [];
              if ((theclass == redBrick) && (theclassA == enabled) && (theclassB == redBrick)
              || (theclass == enabled) && (theclassA == theclassB) && (theclassB == redBrick)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled)//)
              || (theclass == enabled) && (theclassA == theclassB) && (theclassB == yellowBrick))
              {
                if ((theclass == redBrick) && (theclassA == enabled) && (theclassB == redBrick))
                {
                  coords(theidA,4);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
                }
                else if ((theclass == enabled) && (theclassA == theclassB) && (theclassB == redBrick))
                {
                  coords(theidH,2);
                }
                else if ((theclass == enabled) && (theclassA == theclassB) && (theclassB == yellowBrick))
                {
                  coords(theidH,2);
                }
              }
              else
              {
                playToken = [];
              }
              break;
              case "RED's turn":
              position = [];
              //console.log("whot turn is it to Play2: "+nextplayer)

              if ((theclass == yellowBrick) && (theclassA == enabled) && (theclass == yellowBrick)
              || (theclass == enabled) && (theclassA == theclassB) && (theclass == yellowBrick)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled)//)
              || (theclass == enabled) && (theclassA == theclassB) && (theclassB == redBrick))
              {
                if ((theclass == yellowBrick) && (theclassA == enabled) && (theclass == yellowBrick))
                {
                  coords(theidA,4);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
                }
                else if ((theclass == enabled) && (theclassA == theclassB) && (theclass == yellowBrick))
                {
                  coords(theidH,2);
                }
                else if ((theclass == enabled) && (theclassA == theclassB) && (theclassB == redBrick))
                {
                  coords(theidH,2);
                }
              }
              else
              {
                playToken = [];
              }
            }
        break;
        case "6":
            switch (nextplayer)
            {
              case "YELLOW's turn":
              position = [];
              if ((theclass == redBrick) && (theclassA == enabled) && (theclassB == redBrick)
              || (theclass == enabled) && (theclassA == theclassB) && (theclassB == redBrick)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled)//)
              || (theclass == enabled) && (theclassA == theclassB) && (theclassB == yellowBrick))
              {
                if ((theclass == redBrick) && (theclassA == enabled) && (theclassB == redBrick))
                {
                  coords(theidA,4);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
                }
                else if ((theclass == enabled) && (theclassA == theclassB) && (theclassB == redBrick))
                {
                  coords(theidH,2);
                }
                else if ((theclass == enabled) && (theclassA == theclassB) && (theclassB == yellowBrick))
                {
                  coords(theidH,2);
                }
              }
              else
              {
                playToken = [];
              }
              break;
              case "RED's turn":
              position = [];
              //console.log("whot turn is it to Play2: "+nextplayer)

              if ((theclass == yellowBrick) && (theclassA == enabled) && (theclass == yellowBrick)
              || (theclass == enabled) && (theclassA == theclassB) && (theclass == yellowBrick)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled)//)
              || (theclass == enabled) && (theclassA == theclassB) && (theclassB == redBrick))
              {
                if ((theclass == yellowBrick) && (theclassA == enabled) && (theclass == yellowBrick))
                {
                  coords(theidA,4);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
                }
                else if ((theclass == enabled) && (theclassA == theclassB) && (theclass == yellowBrick))
                {
                  coords(theidH,2);
                }
                else if ((theclass == enabled) && (theclassA == theclassB) && (theclassB == redBrick))
                {
                  coords(theidH,2);
                }
              }
              else
              {
                playToken = [];
              }
            }
        break;
        }
    }
  }
  getPositionValue(p,v,2);
}

function virticalCheckVHard(enables_array, t, nextplayer){
  p = "temp";
  v = 0;
  for(x=0; x<rows; x++)	{
    for(y=0; y<columns; y++){
        f=x+1;
        g=f+1;
        h=g+1;
        i=h+1;
        j=i+1;
        theclass  = $("#"+x+"-"+y).attr("class");
        theclassF = $("#"+f+"-"+y).attr("class");
        theclassG = $("#"+g+"-"+y).attr("class");
        theclassH = $("#"+h+"-"+y).attr("class");
        theclassI = $("#"+i+"-"+y).attr("class");
        theclassJ = $("#"+j+"-"+y).attr("class");

        theidV    = $("#"+x+"-"+y).attr("id");
        theidF    = $("#"+f+"-"+y).attr("id");
        theidG    = $("#"+g+"-"+y).attr("id");
        theidH    = $("#"+h+"-"+y).attr("id");
        theidI    = $("#"+i+"-"+y).attr("id");
        theidJ    = $("#"+j+"-"+y).attr("id");

        switch (fink_number){
        case "4":
          switch (nextplayer)
            {
              case "YELLOW's turn":
              position = [];
              if ((theclass == redBrick) && (theclassF == enabled) && (theclassG == redBrick)
              ||  (theclass == enabled) && (theclassF == theclassG) && (theclassG == redBrick)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled)
              || (theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick))
              {
                if ((theclass == redBrick) && (theclassF == enabled) && (theclassG == redBrick))
                {
                  coords(theidF,4);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
                }
                else if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == redBrick))
                {
                  coords(theidV,2);
                }
                else if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick))
                {
                  coords(theidV,2);
                }
              }
              else
              {
                playToken = [];
              }
              break;
              case "RED's turn":
              position = [];
              if ((theclass == yellowBrick) && (theclassF == enabled) && (theclassG == yellowBrick)
              ||  (theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled)
              || (theclass == enabled) && (theclassF == theclassG) && (theclassG == redBrick))
              {
                if ((theclass == yellowBrick) && (theclassF == enabled) && (theclassG == yellowBrick))
                {
                  coords(theidF,4);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
                }
                else if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick))
                {
                  coords(theidV,2);
                }
                else if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == redBrick))
                {
                  coords(theidV,2);
                }
              }
              else
              {
                playToken = [];
              }
            }
        break;
        case "5":
          switch (nextplayer)
            {
              case "YELLOW's turn":
              position = [];
              if ((theclass == redBrick) && (theclassF == enabled) && (theclassG == redBrick)
              ||  (theclass == enabled) && (theclassF == theclassG) && (theclassG == redBrick)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled)//)
              || (theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick))
              {
                if ((theclass == redBrick) && (theclassF == enabled) && (theclassG == redBrick))
                {
                  coords(theidF,4);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
                }
                else if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == redBrick))
                {
                  coords(theidV,2);
                }
                else if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick))
                {
                  coords(theidV,2);
                }
              }
              else
              {
                playToken = [];
              }
              break;
              case "RED's turn":
              position = [];
              if ((theclass == yellowBrick) && (theclassF == enabled) && (theclassG == yellowBrick)
              ||  (theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled)//)
              || (theclass == enabled) && (theclassF == theclassG) && (theclassG == redBrick))
              {
                if ((theclass == yellowBrick) && (theclassF == enabled) && (theclassG == yellowBrick))
                {
                  coords(theidF,4);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
                }
                else if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick))
                {
                  coords(theidV,2);
                }
                else if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == redBrick))
                {
                  coords(theidV,2);
                }
              }
              else
              {
                playToken = [];
              }
            }
        break;
        case "6":
          switch (nextplayer)
            {
              case "YELLOW's turn":
              position = [];
              if ((theclass == redBrick) && (theclassF == enabled) && (theclassG == redBrick)
              ||  (theclass == enabled) && (theclassF == theclassG) && (theclassG == redBrick)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled)//)
              || (theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick))
              {
                if ((theclass == redBrick) && (theclassF == enabled) && (theclassG == redBrick))
                {
                  coords(theidF,4);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
                }
                else if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == redBrick))
                {
                  coords(theidV,2);
                }
                else if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick))
                {
                  coords(theidV,2);
                }
              }
              else
              {
                playToken = [];
              }
              break;
              case "RED's turn":
              position = [];
              if ((theclass == yellowBrick) && (theclassF == enabled) && (theclassG == yellowBrick)
              ||  (theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled)//)
              || (theclass == enabled) && (theclassF == theclassG) && (theclassG == redBrick))
              {
                if ((theclass == yellowBrick) && (theclassF == enabled) && (theclassG == yellowBrick))
                {
                  coords(theidF,4);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
                }
                else if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick))
                {
                  coords(theidV,2);
                }
                else if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == redBrick))
                {
                  coords(theidV,2);
                }
              }
              else
              {
                playToken = [];
              }
            }
        break;
        }
    }
  }
  getPositionValue(p,v,3);
}

function LeftRightDiagonalVHard(enables_array, t, nextplayer){
  p = "temp";
  v = 0;
  for(x=0; x<rows; x++){
    for(y=0; y<columns; y++)	{
        //This code is to check LeftRightDiagonal column
        theclassLR = $("#"+x+"-"+y).attr("class");
        theidLR = $("#"+x+"-"+y).attr("id");
        xyCellDownLeftK	= [x+1, y-1];	//LR
        xyCellDownLeftL	= [x+2, y-2];	//LR
        xyCellDownLeftM	= [x+3, y-3];	//LR
        xyCellDownLeftN	= [x+4, y-4];	//LR
        xyCellDownLeftO	= [x+5, y-5];	//LR
        theclassLRK = "";
        theidLRK = "";
        theclassLRL = "";
        theidLRL = "";
        theclassLRM = "";
        theidLRM = "";
        theclassLRN = "";
        theidLRN = "";
        theclassLRO = "";
        theidLRO = "";
        if( (xyCellDownLeftK[0] < 0) || (xyCellDownLeftK[0] >= rows) || (xyCellDownLeftK[1] < 0) || (xyCellDownLeftK[1] >= columns) ){
        }else{
          theclassLRK = $("#"+xyCellDownLeftK[0]+"-"+xyCellDownLeftK[1]).attr("class");
          theidLRK = $("#"+xyCellDownLeftK[0]+"-"+xyCellDownLeftK[1]).attr("id");
        }
        if( (xyCellDownLeftL[0] < 0) || (xyCellDownLeftL[0] >= rows) || (xyCellDownLeftL[1] < 0) || (xyCellDownLeftL[1] >= columns) ){
        }else{
          theclassLRL = $("#"+xyCellDownLeftL[0]+"-"+xyCellDownLeftL[1]).attr("class");
          theidLRL = $("#"+xyCellDownLeftL[0]+"-"+xyCellDownLeftL[1]).attr("id");
        }
        if( (xyCellDownLeftM[0] < 0) || (xyCellDownLeftM[0] >= rows) || (xyCellDownLeftM[1] < 0) || (xyCellDownLeftM[1] >= columns) ){
        }else{
          theclassLRM = $("#"+xyCellDownLeftM[0]+"-"+xyCellDownLeftM[1]).attr("class");
          theidLRM = $("#"+xyCellDownLeftM[0]+"-"+xyCellDownLeftM[1]).attr("id");
        }
        if( (xyCellDownLeftN[0] < 0) || (xyCellDownLeftN[0] >= rows) || (xyCellDownLeftN[1] < 0) || (xyCellDownLeftN[1] >= columns) ){
        }else{
          theclassLRN = $("#"+xyCellDownLeftN[0]+"-"+xyCellDownLeftN[1]).attr("class");
          theidLRN = $("#"+xyCellDownLeftN[0]+"-"+xyCellDownLeftN[1]).attr("id");
        }
        if( (xyCellDownLeftO[0] < 0) || (xyCellDownLeftO[0] >= rows) || (xyCellDownLeftO[1] < 0) || (xyCellDownLeftO[1] >= columns) ){
        }else{
          theclassLRO = $("#"+xyCellDownLeftO[0]+"-"+xyCellDownLeftO[1]).attr("class");
          theidLRO = $("#"+xyCellDownLeftO[0]+"-"+xyCellDownLeftO[1]).attr("id");
        }

          switch (fink_number){
          case "4":
              switch (nextplayer)
                {
                  case "YELLOW's turn":
                  position = [];
                  if ((theclassLR == redBrick) && (theclassLRK == enabled) && (theclassLRL == redBrick)
                  ||  (theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled)//)
                  || (theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick))
                  {
                    if ((theclassLR == redBrick) && (theclassLRK == enabled) && (theclassLRL == redBrick))
                    {
                      coords(theidLRK,4);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
                    }
                    else if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick))
                    {
                      coords(theidLR,2);
                    }
                    else if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick))
                    {
                      coords(theidLR,2);
                    }
                  }
                  else
                  {
                    playToken = [];
                  }
                  break;
                  case "RED's turn":
                  position = [];
                  if ((theclassLR == yellowBrick) && (theclassLRK == enabled) && (theclassLRL == yellowBrick)
                  ||  (theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled)//)
                  || (theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick))
                  {
                    if ((theclassLR == yellowBrick) && (theclassLRK == enabled) && (theclassLRL == yellowBrick))
                    {
                      coords(theidLRK,4);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
                    }
                    else if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick))
                    {
                      coords(theidLR,2);
                    }
                    else if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick))
                    {
                      coords(theidLR,2);
                    }
                  }
                  else
                  {
                    playToken = [];
                  }
                }
          break;
          case "5":
              switch (nextplayer)
                {
                  case "YELLOW's turn":
                  position = [];
                  if ((theclassLR == redBrick) && (theclassLRK == enabled) && (theclassLRL == redBrick)
                  ||  (theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled)//)
                  || (theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick))
                  {
                    if ((theclassLR == redBrick) && (theclassLRK == enabled) && (theclassLRL == redBrick))
                    {
                      coords(theidLRK,4);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
                    }
                    else if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick))
                    {
                      coords(theidLR,2);
                    }
                    else if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick))
                    {
                      coords(theidLR,2);
                    }
                  }
                  else
                  {
                    playToken = [];
                  }
                  break;
                  case "RED's turn":
                  position = [];
                  if ((theclassLR == yellowBrick) && (theclassLRK == enabled) && (theclassLRL == yellowBrick)
                  ||  (theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled)//)
                  || (theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick))
                  {
                    if ((theclassLR == yellowBrick) && (theclassLRK == enabled) && (theclassLRL == yellowBrick))
                    {
                      coords(theidLRK,4);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
                    }
                    else if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick))
                    {
                      coords(theidLR,2);
                    }
                    else if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick))
                    {
                      coords(theidLR,2);
                    }
                  }
                  else
                  {
                    playToken = [];
                  }
                }
          break;
          case "6":
              switch (nextplayer)
                {
                  case "YELLOW's turn":
                  position = [];
                  if ((theclassLR == redBrick) && (theclassLRK == enabled) && (theclassLRL == redBrick)
                  ||  (theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled)//)
                  || (theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick))
                  {
                    if ((theclassLR == redBrick) && (theclassLRK == enabled) && (theclassLRL == redBrick))
                    {
                      coords(theidLRK,4);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
                    }
                    else if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick))
                    {
                      coords(theidLR,2);
                    }
                    else if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick))
                    {
                      coords(theidLR,2);
                    }
                  }
                  else
                  {
                    playToken = [];
                  }
                  break;
                  case "RED's turn":
                  position = [];
                  if ((theclassLR == yellowBrick) && (theclassLRK == enabled) && (theclassLRL == yellowBrick)
                  ||  (theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled)//)
                  || (theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick))
                  {
                    if ((theclassLR == yellowBrick) && (theclassLRK == enabled) && (theclassLRL == yellowBrick))
                    {
                      coords(theidLRK,4);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
                    }
                    else if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick))
                    {
                      coords(theidLR,2);
                    }
                    else if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick))
                    {
                      coords(theidLR,2);
                    }
                  }
                  else
                  {
                    playToken = [];
                  }
                }
          break;
          }
    }
  }
getPositionValue(p,v,0);
}

function RightLeftDiagonalVHard(enables_array, t, nextplayer){
  //console.log("cells_arrayA1 = "+cells_arrayA1+" | "+"enables_array = "+enables_array+" | "+"t = "+t+" | "+"nextplayer = "+nextplayer);
  p = "temp";
  v = 0;
  for(x=0; x<rows; x++) {
    for(y=0; y<columns; y++)  {
        //This code is to check RightLeftDiagonal column
        theclassRL = $("#"+x+"-"+y).attr("class");
        theidRL = $("#"+x+"-"+y).attr("id");
        xyCellDownRightN = [x+1,	y+1];	//RL
        xyCellDownRightO = [x+2,	y+2];	//RL
        xyCellDownRightP = [x+3,	y+3];	//RL
        xyCellDownRightQ = [x+4,	y+4];	//RL
        xyCellDownRightR = [x+5,	y+5];	//RL
        theclassRLN = "";
        theidRLN = "";
        theclassRLO = "";
        theidRLO = "";
        theclassRLP = "";
        theidRLP = "";
        theclassRLQ = "";
        theidRLQ = "";
        theclassRLR = "";
        theidRLR = "";
        if ((xyCellDownRightN[0] < 0) || (xyCellDownRightN[0] >= rows) || (xyCellDownRightN[1] < 0) || (xyCellDownRightN[1] >= columns)) {
        }else{
          theclassRLN = $("#"+xyCellDownRightN[0]+"-"+xyCellDownRightN[1]).attr("class");
          theidRLN = $("#"+xyCellDownRightN[0]+"-"+xyCellDownRightN[1]).attr("id");
        }
        if ((xyCellDownRightO[0] < 0) || (xyCellDownRightO[0] >= rows) || (xyCellDownRightO[1] < 0) || (xyCellDownRightO[1] >= columns)) {
        }else{
          theclassRLO = $("#"+xyCellDownRightO[0]+"-"+xyCellDownRightO[1]).attr("class");
          theidRLO = $("#"+xyCellDownRightO[0]+"-"+xyCellDownRightO[1]).attr("id");
        }
        if ((xyCellDownRightP[0] < 0) || (xyCellDownRightP[0] >= rows) || (xyCellDownRightP[1] < 0) || (xyCellDownRightP[1] >= columns)) {
        }else{
          theclassRLP = $("#"+xyCellDownRightP[0]+"-"+xyCellDownRightP[1]).attr("class");
          theidRLP = $("#"+xyCellDownRightP[0]+"-"+xyCellDownRightP[1]).attr("id");
        }
        if ((xyCellDownRightQ[0] < 0) || (xyCellDownRightQ[0] >= rows) || (xyCellDownRightQ[1] < 0) || (xyCellDownRightQ[1] >= columns)) {
        }else{
          theclassRLQ = $("#"+xyCellDownRightQ[0]+"-"+xyCellDownRightQ[1]).attr("class");
          theidRLQ = $("#"+xyCellDownRightQ[0]+"-"+xyCellDownRightQ[1]).attr("id");
        }
        if ((xyCellDownRightR[0] < 0) || (xyCellDownRightR[0] >= rows) || (xyCellDownRightR[1] < 0) || (xyCellDownRightR[1] >= columns)) {
        }else{
          theclassRLR = $("#"+xyCellDownRightR[0]+"-"+xyCellDownRightR[1]).attr("class");
          theidRLR = $("#"+xyCellDownRightR[0]+"-"+xyCellDownRightR[1]).attr("id");
        }
        switch (fink_number)
        {
          case "4":
              switch (nextplayer)
                {
                  case "YELLOW's turn":
                  position = [];
                  if ((theclassRL == redBrick) && (theclassRLN == enabled) && (theclassRLO == redBrick)
                  ||  (theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled)//)
                  || (theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick))
                  {
                    if ((theclassRL == redBrick) && (theclassRLN == enabled) && (theclassRLO == redBrick))
                    {
                      coords(theidRLN,4);
                    }
                    else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled))
                    {
                      coords(theidRLP,3);
                    }
                    else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled))
                    {
                      coords(theidRLP,3);
                    }
                    else if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick))
                    {
                      coords(theidRL,2);
                    }
                    else if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick))
                    {
                      coords(theidRL,2);
                    }
                  }
                  else
                  {
                    playToken = [];
                  }
                  break;
                  case "RED's turn":
                  position = [];
                  if ((theclassRL == yellowBrick) && (theclassRLN == enabled) && (theclassRLO == yellowBrick)
                  || (theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled)//)
                  || (theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick))
                  {
                    if ((theclassRL == yellowBrick) && (theclassRLN == enabled) && (theclassRLO == yellowBrick))
                    {
                      coords(theidRLN,4);
                    }
                    else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled))
                    {
                      coords(theidRLP,3);
                    }
                    else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled))
                    {
                      coords(theidRLP,3);
                    }
                    else if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick))
                    {
                      coords(theidRL,2);
                    }
                    else if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick))
                    {
                      coords(theidRL,2);
                    }
                  }
                    else
                    {
                      playToken = [];
                    }
                  }
          break;
          case "5":
              switch (nextplayer)
                {
                  case "YELLOW's turn":
                  position = [];
                  if ((theclassRL == redBrick) && (theclassRLN == enabled) && (theclassRLO == redBrick)
                  ||  (theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled)//)
                  || (theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick))
                  {
                    if ((theclassRL == redBrick) && (theclassRLN == enabled) && (theclassRLO == redBrick))
                    {
                      coords(theidRLN,4);
                    }
                    else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled))
                    {
                      coords(theidRLP,3);
                    }
                    else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled))
                    {
                      coords(theidRLP,3);
                    }
                    else if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick))
                    {
                      coords(theidRL,2);
                    }
                    else if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick))
                    {
                      coords(theidRL,2);
                    }
                  }
                  else
                  {
                    playToken = [];
                  }
                  break;
                  case "RED's turn":
                  position = [];
                  if ((theclassRL == yellowBrick) && (theclassRLN == enabled) && (theclassRLO == yellowBrick)
                  || (theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled)//)
                  || (theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick))
                  {
                    if ((theclassRL == yellowBrick) && (theclassRLN == enabled) && (theclassRLO == yellowBrick))
                    {
                      coords(theidRLN,4);
                    }
                    else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled))
                    {
                      coords(theidRLP,3);
                    }
                    else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled))
                    {
                      coords(theidRLP,3);
                    }
                    else if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick))
                    {
                      coords(theidRL,2);
                    }
                    else if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick))
                    {
                      coords(theidRL,2);
                    }
                  }
                    else
                    {
                      playToken = [];
                    }
                  }
          break;
          case "6":
              switch (nextplayer)
                {
                  case "YELLOW's turn":
                  position = [];
                  if ((theclassRL == redBrick) && (theclassRLN == enabled) && (theclassRLO == redBrick)
                  ||  (theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled)//)
                  || (theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick))
                  {
                    if ((theclassRL == redBrick) && (theclassRLN == enabled) && (theclassRLO == redBrick))
                    {
                      coords(theidRLN,4);
                    }
                    else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled))
                    {
                      coords(theidRLP,3);
                    }
                    else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled))
                    {
                      coords(theidRLP,3);
                    }
                    else if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick))
                    {
                      coords(theidRL,2);
                    }
                    else if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick))
                    {
                      coords(theidRL,2);
                    }
                  }
                  else
                  {
                    playToken = [];
                  }
                  break;
                  case "RED's turn":
                  position = [];
                  if ((theclassRL == yellowBrick) && (theclassRLN == enabled) && (theclassRLO == yellowBrick)
                  || (theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled)//)
                  || (theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick))
                  {
                    if ((theclassRL == yellowBrick) && (theclassRLN == enabled) && (theclassRLO == yellowBrick))
                    {
                      coords(theidRLN,4);
                    }
                    else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled))
                    {
                      coords(theidRLP,3);
                    }
                    else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled))
                    {
                      coords(theidRLP,3);
                    }
                    else if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick))
                    {
                      coords(theidRL,2);
                    }
                    else if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick))
                    {
                      coords(theidRL,2);
                    }
                  }
                    else
                    {
                      playToken = [];
                    }
                  }
          break;
        }
    }
  }
  getPositionValue(p,v,1);
}
