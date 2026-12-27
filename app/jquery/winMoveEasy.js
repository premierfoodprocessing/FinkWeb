//This code is to check the winner.

function compWinMoveEasy(enables_array, t, nextplayer){
  test("compWinMoveEasy");
  enabled                   = "cells enabled";
  redBrick                  = "cells red clicked";
  yellowBrick               = "cells yellow clicked";
  //playToken                    = [];

  if (localStorage.getItem("fink")) {
    fink_number   = localStorage.getItem("fink");
  } else {
    fink_number   = "4";
  }
  //console.log("whot turn is it to Play: "+nextplayer)
  if (playCount   < 1)
  {
    $("#"+enables_array[t]).click();
    playCount     = playCount + 1;
  }
  else if (playCount >= 1)

//Solution is to create a global array that stores the result of each method call and then acts on the best of the four.
/*  {
    playToken   = [];
    //console.log("playT1: "+playToken);
    if (playToken[0] == null)
    {
      //console.log("playT2: "+playToken);
      // To play horizontal result
      LeftRightDiagonalEasy(enables_array, t, nextplayer);
      if (playToken[0] == null)
      {
        //console.log("playT3: "+playToken);
        // To play virtical result
        RightLeftDiagonalEasy(enables_array, t, nextplayer);
        if (playToken[0] == null)
        {
          //console.log("playT4: "+playToken);
          //This code is to play LeftRightDiagonal column
          horizontalCheckEasy(enables_array, t, nextplayer);
          if (playToken[0] == null)
          {
          //console.log("playT5: "+playToken);
          //This code is to play RightLeftDiagonal column
          virticalCheckEasy(enables_array, t, nextplayer);
          if (playToken[0] == null)
          {
            //console.log("playT6: "+playToken);
            playAnyPosition(enables_array, t, nextplayer);
          }
          }
        }
      }
    }
  }
*/  
  {
    mainarr    = [{key:"temp", value: 0}, {key:"temp", value: 0},{key:"temp", value: 0},{key:"temp", value: 0}];    

    LeftRightDiagonalEasy(enables_array, t, nextplayer);    //0
    RightLeftDiagonalEasy(enables_array, t, nextplayer);    //1
    horizontalCheckEasy(enables_array, t, nextplayer);      //2
    virticalCheckEasy(enables_array, t, nextplayer);        //3
    //console.log(mainarr);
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
  test("compWinMoveEasy");
}

function horizontalCheckEasy(enables_array, t, nextplayer){
  test("horizontalCheckEasy");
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

      theidH     = $("#"+x+"-"+y).attr("id");
      theidA    = $("#"+x+"-"+a).attr("id");
      theidB    = $("#"+x+"-"+b).attr("id");
      theidC    = $("#"+x+"-"+c).attr("id");
      theidD    = $("#"+x+"-"+d).attr("id");
      theidE    = $("#"+x+"-"+e).attr("id");

      switch (fink_number) {
        case "4":
            switch (nextplayer)
            {
              case "YELLOW's turn":
              position = [];
              if ((theclass == enabled) && (theclassA == theclassB) && (theclassB == redBrick)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled))
              {
                if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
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
              break;
              case "RED's turn":
              position = [];
              if ((theclass == enabled) && (theclassA == theclassB) && (theclass == yellowBrick)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled))
              {
                if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
                }
                else if ((theclass == enabled) && (theclassA == theclassB) && (theclass == yellowBrick))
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
              if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == redBrick) && (theclassD == enabled)              
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled)
              || (theclass == enabled) && (theclassA == theclassB) && (theclassB == redBrick))
              {
                if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == redBrick) && (theclassD == enabled))
                {
                  coords(theidD,4);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled))
                {                                  
                  coords(theidC,3);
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
              break;
              case "RED's turn":
                position = [];
              if ((theclass == enabled) && (theclassA == theclassB) && (theclass == yellowBrick)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == yellowBrick) && (theclassD == enabled))
              {
                if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == yellowBrick) && (theclassD == enabled))
                {
                  coords(theidD,4);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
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
            }
            break;
        case "6":
            switch (nextplayer)
            {
              case "YELLOW's turn":
                position = [];
              if ((theclass == enabled) && (theclassA == theclassB) && (theclassB == redBrick)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == redBrick) && (theclassD == enabled)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == theclassD) && (theclassD == redBrick) &&(theclassE == enabled))
              {
                if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == theclassD) && (theclassD == redBrick) &&(theclassE == enabled))
                {
                  coords(theidE,5);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == redBrick) && (theclassD == enabled))
                {
                  coords(theidD,4);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == redBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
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
              break;
              case "RED's turn":
                position = [];
              if ((theclass == enabled) && (theclassA == theclassB) && (theclass == yellowBrick)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == yellowBrick) && (theclassD == enabled)
              || (theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == theclassD) && (theclassD == yellowBrick) &&(theclassE == enabled))
              {
                if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == theclassD) && (theclassD == yellowBrick) &&(theclassE == enabled))
                {
                  coords(theidE,5);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == theclassC) && (theclassC == yellowBrick) && (theclassD == enabled))
                {
                  coords(theidD,4);
                }
                else if ((theclass == theclassA) && (theclassA == theclassB) && (theclassB == yellowBrick) && (theclassC == enabled))
                {
                  coords(theidC,3);
                }
                else if ((theclass == enabled) && (theclassA == theclassB) && (theclass == yellowBrick))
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
  getPositionValue(p, v, 2);
  test("horizontalCheckEasy");
}

function virticalCheckEasy(enables_array, t, nextplayer){
  test("virticalCheckEasy");
  p = "temp";
  v = 0;
  for(x=0; x<rows; x++)	{
    for(y=0; y<columns; y++){
        f         = x+1;
        g         = f+1;
        h         = g+1;
        i         = h+1;
        j         = i+1;
        theclass  = $("#"+x+"-"+y).attr("class");
        theclassF = $("#"+f+"-"+y).attr("class");
        theclassG = $("#"+g+"-"+y).attr("class");
        theclassH = $("#"+h+"-"+y).attr("class");
        theclassI = $("#"+i+"-"+y).attr("class");
        theclassJ = $("#"+j+"-"+y).attr("class");

        theidV     = $("#"+x+"-"+y).attr("id");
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
                //positionV = [];
              if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == redBrick)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled))
              //|| (theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled))
              //|| (theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick))
              {
                if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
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
              break;
              case "RED's turn":
                position = [];
                //positionV = [];
              if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled))
              //|| (theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled))
              //|| (theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick))
              {
                if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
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
            }
            break;
        case "5":
          switch (nextplayer)
            {
              case "YELLOW's turn":
                position = [];
                //positionV = [];
              if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == redBrick)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == redBrick) && (theclassI == enabled))
              {
                if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == redBrick) && (theclassI == enabled))
                {
                  coords(theidI,4);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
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
              break;
              case "RED's turn":
                position = [];
                //positionV = [];
              if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == redBrick) && (theclassI == enabled))
              {
              if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == redBrick) && (theclassI == enabled))
              {
                coords(theiId,4);
              }
              else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled))
              {
                coords(theidH,3);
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
            }
            break;
        case "6":
          switch (nextplayer)
            {
              case "YELLOW's turn":
                position = [];
                //positionV = [];
              if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == redBrick)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == redBrick) && (theclassI == enabled)
              || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == theclassI) && (theclassI == redBrick) && (theclassJ == enabled))
              {
                if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == theclassI) && (theclassI == redBrick) && (theclassJ == enabled))
                {
                  coords(theidJ,5);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == redBrick) && (theclassI == enabled))
                {
                  coords(theidI,4);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == redBrick) && (theclassH == enabled))
                {
                  coords(theidH,3);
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
              break;
              case "RED's turn":
                position = [];
                //positionV = [];
              if ((theclass == enabled) && (theclassF == theclassG) && (theclassG == yellowBrick)
               || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled)
               || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == yellowBrick) && (theclassI == enabled)
               || (theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == theclassI) && (theclassI == yellowBrick) && (theclassJ == enabled))
              {
                if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == theclassI) && (theclassI == yellowBrick) && (theclassJ == enabled))
                {
                  coords(theidJ,5);
                  
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == theclassH) && (theclassH == yellowBrick) && (theclassI == enabled))
                {
                  coords(theidI,4);
                }
                else if ((theclass == theclassF) && (theclassF == theclassG) && (theclassG == yellowBrick) && (theclassH == enabled))
              {
                coords(theidH,3);
                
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
            }
            break;
        }
    }
  }
  getPositionValue(p, v, 3);
  test("virticalCheckEasy");
}

function LeftRightDiagonalEasy(enables_array, t, nextplayer) {
  test("LeftRightDiagonalEasy");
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
          theidLRK    = $("#"+xyCellDownLeftK[0]+"-"+xyCellDownLeftK[1]).attr("id");
        }
        if( (xyCellDownLeftL[0] < 0) || (xyCellDownLeftL[0] >= rows) || (xyCellDownLeftL[1] < 0) || (xyCellDownLeftL[1] >= columns) ){
        }else{
          theclassLRL = $("#"+xyCellDownLeftL[0]+"-"+xyCellDownLeftL[1]).attr("class");
          theidLRL    = $("#"+xyCellDownLeftL[0]+"-"+xyCellDownLeftL[1]).attr("id");
        }
        if( (xyCellDownLeftM[0] < 0) || (xyCellDownLeftM[0] >= rows) || (xyCellDownLeftM[1] < 0) || (xyCellDownLeftM[1] >= columns) ){
        }else{
          theclassLRM = $("#"+xyCellDownLeftM[0]+"-"+xyCellDownLeftM[1]).attr("class");
          theidLRM    = $("#"+xyCellDownLeftM[0]+"-"+xyCellDownLeftM[1]).attr("id");
        }
        if( (xyCellDownLeftN[0] < 0) || (xyCellDownLeftN[0] >= rows) || (xyCellDownLeftN[1] < 0) || (xyCellDownLeftN[1] >= columns) ){
        }else{
          theclassLRN = $("#"+xyCellDownLeftN[0]+"-"+xyCellDownLeftN[1]).attr("class");
          theidLRN    = $("#"+xyCellDownLeftN[0]+"-"+xyCellDownLeftN[1]).attr("id");
        }
        if( (xyCellDownLeftO[0] < 0) || (xyCellDownLeftO[0] >= rows) || (xyCellDownLeftO[1] < 0) || (xyCellDownLeftO[1] >= columns) ){
        }else{
          theclassLRO = $("#"+xyCellDownLeftO[0]+"-"+xyCellDownLeftO[1]).attr("class");
          theidLRO    = $("#"+xyCellDownLeftO[0]+"-"+xyCellDownLeftO[1]).attr("id");
        }

          switch (fink_number){
          case "4":
              switch (nextplayer)
                {
                  case "YELLOW's turn":
                    position = [];
                  if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick)
                   || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled))
                  {
                    if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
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
                  break;
                  case "RED's turn":
                    position = [];
                    //positionLR = [];
                  if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled))
                  {
                    if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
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
                }
                  break;
          case "5":
              switch (nextplayer)
                {
                  case "YELLOW's turn":
                    position = [];
                    //positionLR = [];
                  if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == redBrick) && (theclassLRN == enabled))
                  {
                  if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == redBrick) && (theclassLRN == enabled))
                    {
                      coords(theidLRN,4);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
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
                  break;
                  case "RED's turn":
                    position = [];
                    //positionLR = [];
                  if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled)
                  || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == yellowBrick) && (theclassLRN == enabled))
                  //|| (theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick))
                  {
                    if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == yellowBrick) && (theclassLRN == enabled))
                    {
                      coords(theidLRN,4);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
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
                }
                  break;
          case "6":
              switch (nextplayer)
                {
                  case "YELLOW's turn":
                    position = [];
                    //positionLR = [];
                    if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick)
                      || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled)
                      || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == redBrick) && (theclassLRN == enabled)
                      || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == theclassLRN) && (theclassLRN == redBrick) && (theclassLRO == enabled))
                    {
                    if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == theclassLRN) && (theclassLRN == redBrick) && (theclassLRO == enabled))
                    {
                      coords(theidLRO,5);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == redBrick) && (theclassLRN == enabled))
                    {
                      coords(theidLRN,4);
                    }
                    else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == redBrick) && (theclassLRM == enabled))
                    {
                      coords(theidLRM,3);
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
                  break;
                  case "RED's turn":
                    position = [];
                  if ((theclassLR == enabled) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick)
                      || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled)
                      || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == yellowBrick) && (theclassLRN == enabled)
                      || (theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == theclassLRN) && (theclassLRN == yellowBrick) && (theclassLRO == enabled))
                    {
                      if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == theclassLRN) && (theclassLRN == yellowBrick) && (theclassLRO == enabled))
                      {
                        coords(theidLRO,5);
                      }
                      else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == theclassLRM) && (theclassLRM == yellowBrick) && (theclassLRN == enabled))
                      {
                        coords(theidLRN,4);
                      }
                      else if ((theclassLR == theclassLRK) && (theclassLRK == theclassLRL) && (theclassLRL == yellowBrick) && (theclassLRM == enabled))
                      {
                        coords(theidLRM,3);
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
                }
                  break;
          }
    }
  }
  getPositionValue(p,v,0);
  test("LeftRightDiagonalEasy");
}

function RightLeftDiagonalEasy(enables_array, t, nextplayer) {
  //console.log("cells_arrayA1 = "+cells_arrayA1+" | "+"enables_array = "+enables_array+" | "+"t = "+t+" | "+"nextplayer = "+nextplayer);
  test("RightLeftDiagonalEasy");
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
          theidRLN    = $("#"+xyCellDownRightN[0]+"-"+xyCellDownRightN[1]).attr("id");
        }
        if ((xyCellDownRightO[0] < 0) || (xyCellDownRightO[0] >= rows) || (xyCellDownRightO[1] < 0) || (xyCellDownRightO[1] >= columns)) {
        }else{
          theclassRLO = $("#"+xyCellDownRightO[0]+"-"+xyCellDownRightO[1]).attr("class");
          theidRLO    = $("#"+xyCellDownRightO[0]+"-"+xyCellDownRightO[1]).attr("id");
        }
        if ((xyCellDownRightP[0] < 0) || (xyCellDownRightP[0] >= rows) || (xyCellDownRightP[1] < 0) || (xyCellDownRightP[1] >= columns)) {
        }else{
          theclassRLP = $("#"+xyCellDownRightP[0]+"-"+xyCellDownRightP[1]).attr("class");
          theidRLP    = $("#"+xyCellDownRightP[0]+"-"+xyCellDownRightP[1]).attr("id");
        }
        if ((xyCellDownRightQ[0] < 0) || (xyCellDownRightQ[0] >= rows) || (xyCellDownRightQ[1] < 0) || (xyCellDownRightQ[1] >= columns)) {
        }else{
          theclassRLQ = $("#"+xyCellDownRightQ[0]+"-"+xyCellDownRightQ[1]).attr("class");
          theidRLQ    = $("#"+xyCellDownRightQ[0]+"-"+xyCellDownRightQ[1]).attr("id");
        }
        if ((xyCellDownRightR[0] < 0) || (xyCellDownRightR[0] >= rows) || (xyCellDownRightR[1] < 0) || (xyCellDownRightR[1] >= columns)) {
        }else{
          theclassRLR = $("#"+xyCellDownRightR[0]+"-"+xyCellDownRightR[1]).attr("class");
          theidRLR    = $("#"+xyCellDownRightR[0]+"-"+xyCellDownRightR[1]).attr("id");
        }
        switch (fink_number)
        {
          case "4":
              switch (nextplayer)
                {
                  case "YELLOW's turn":
                    position = [];
                    // positionRL = [];
                  if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled))
                  {
                    if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled))
                    {
                      coords(theidRLP,3);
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
                    //positionRL = [];
                    if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick)
                   || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled))
                    {
                      if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled))
                      {
                        coords(theidRLP,3);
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
                    //positionRL = [];
                    if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == redBrick) && (theclassRLQ == enabled))
                  {
                    if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == redBrick) && (theclassRLQ == enabled))
                    {
                      coords(theidRLQ,4);
                    }
                    else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled))
                    {
                      coords(theidRLP,3);
                    }
                    else if (theclassRL == enabled)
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
                    //positionRL = [];
                    if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled)
                  || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == yellowBrick) && (theclassRLQ == enabled))
                    {
                      if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == yellowBrick) && (theclassRLQ == enabled))
                      {
                        coords(theidRLQ,4);
                      }
                      else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled))
                      {
                        coords(theidRLP,3);
                      }
                      else if (theclassRL == enabled)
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
                    //positionRL = [];
                    if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick)
                     || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled)
                     || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == redBrick) && (theclassRLQ == enabled)
                     || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == theclassRLQ) && (theclassRLQ == redBrick) && (theclassRLR == enabled))
                 {
                   if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == theclassRLQ) && (theclassRLQ == theclassRLR) && (theclassRLR == enabled))
                   {
                     coords(theidRLR,5);
                   }
                   else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == redBrick) && (theclassRLQ == enabled))
                   {
                     coords(theidRLQ,4);
                   }
                   else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == redBrick) && (theclassRLP == enabled))
                   {
                     coords(theidRLP,3);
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
                    //positionRL = [];
                    if ((theclassRL == enabled) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick)
                   || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled)
                   || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == yellowBrick) && (theclassRLQ == enabled)
                   || (theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == theclassRLQ) && (theclassRLQ == yellowBrick) && (theclassRLR == enabled))
                    {
                      if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == theclassRLQ) && (theclassRLQ == yellowBrick) && (theclassRLR == enabled))
                      {
                        coords(theidRLR,5);
                      }
                      else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == theclassRLP) && (theclassRLP == yellowBrick) && (theclassRLQ == enabled))
                      {
                        coords(theidRLQ,4);
                      }
                      else if ((theclassRL == theclassRLN) && (theclassRLN == theclassRLO) && (theclassRLO == yellowBrick) && (theclassRLP == enabled))
                      {
                        coords(theidRLP,3);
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
  getPositionValue(p, v, 1);
  test("RightLeftDiagonalEasy");
}