(() => {
  "use strict";

  const PHASES = [
    "Bílý kříž",
    "Bílé rohy",
    "Prostřední vrstva",
    "Žlutý kříž",
    "Zarovnání žlutých hran",
    "Umístění žlutých rohů",
    "Natočení žlutých rohů"
  ];
  const RECORD_KEY = "kostka-3x3-pwa-records-v1";
  const COLORS = { U:"white", D:"yellow", F:"green", B:"blue", R:"red", L:"orange" };
  const FACE_VECTOR = {
    U:[0,1,0], D:[0,-1,0], F:[0,0,1], B:[0,0,-1], R:[1,0,0], L:[-1,0,0]
  };
  const VECTOR_FACE = {
    "0,1,0":"U", "0,-1,0":"D", "0,0,1":"F", "0,0,-1":"B", "1,0,0":"R", "-1,0,0":"L"
  };
  const MOVE_DEF = {
    R:{axis:"x",layer:1,q:-1}, L:{axis:"x",layer:-1,q:1},
    U:{axis:"y",layer:1,q:-1}, D:{axis:"y",layer:-1,q:1},
    F:{axis:"z",layer:1,q:-1}, B:{axis:"z",layer:-1,q:1}
  };

  const $ = (id) => document.getElementById(id);
  const cubeEl = $("cube");
  const cubeStage = $("cubeStage");
  let cube = createSolvedCube();
  let history = [];
  let viewX = -25, viewY = -35;
  let dragging = false, dragX = 0, dragY = 0;

  function createSolvedCube() {
    const pieces = [];
    for (let x=-1;x<=1;x++) for (let y=-1;y<=1;y++) for (let z=-1;z<=1;z++) {
      const stickers = {};
      if (y===1) stickers.U = COLORS.U;
      if (y===-1) stickers.D = COLORS.D;
      if (z===1) stickers.F = COLORS.F;
      if (z===-1) stickers.B = COLORS.B;
      if (x===1) stickers.R = COLORS.R;
      if (x===-1) stickers.L = COLORS.L;
      pieces.push({x,y,z,stickers});
    }
    return pieces;
  }
  function cloneCube(source) {
    return source.map(p => ({x:p.x,y:p.y,z:p.z,stickers:{...p.stickers}}));
  }
  function rotateVector(v, axis, q) {
    const [x,y,z] = v;
    if (axis==="x") return q===1 ? [x,-z,y] : [x,z,-y];
    if (axis==="y") return q===1 ? [z,y,-x] : [-z,y,x];
    return q===1 ? [-y,x,z] : [y,-x,z];
  }
  function rotatePiece(piece, axis, q) {
    const pos = rotateVector([piece.x,piece.y,piece.z],axis,q);
    const next = {};
    for (const [face,color] of Object.entries(piece.stickers)) {
      const vec = rotateVector(FACE_VECTOR[face],axis,q);
      next[VECTOR_FACE[vec.join(",")]] = color;
    }
    piece.x=pos[0]; piece.y=pos[1]; piece.z=pos[2]; piece.stickers=next;
  }
  let simulatorBusy=false;
  function setSimulatorBusy(busy){
    simulatorBusy=busy;
    document.querySelectorAll("#moveGrid button, #scrambleBtn, #undoBtn, #resetBtn").forEach(button=>{
      button.disabled=busy;
    });
    cubeEl.classList.toggle("is-turning",busy);
  }
  function commitMove(move){
    const face=move[0].toUpperCase(),def=MOVE_DEF[face];
    if(!def)return;
    const turns=move.includes("2")?2:1;
    const q=move.includes("'")?-def.q:def.q;
    for(let t=0;t<turns;t++)for(const piece of cube){
      if(piece[def.axis]===def.layer)rotatePiece(piece,def.axis,q);
    }
  }
  function animateCubeMove(move,duration=270){
    return new Promise(resolve=>{
      const face=move[0].toUpperCase(),def=MOVE_DEF[face];
      if(!def){resolve();return;}
      const pieces=[...cubeEl.querySelectorAll(".cubie")].filter(node=>{
        const index=Number(node.dataset.pieceIndex);
        const piece=cube[index];
        return piece&&piece[def.axis]===def.layer;
      });
      if(!pieces.length){commitMove(move);renderCube();resolve();return;}
      const turns=move.includes("2")?2:1;
      const direction=move.includes("'")?-def.q:def.q;
      const angle=direction*90*turns*(def.axis==="y"?1:-1);
      const turnDuration=duration*(turns===2?1.45:1);
      const layer=document.createElement("div");
      layer.className="f2l-turn-layer simulator-turn-layer";
      layer.style.transformOrigin="84px 84px 0px";
      layer.style.transform="rotate"+def.axis.toUpperCase()+"(0deg)";
      layer.style.transitionDuration=turnDuration+"ms";
      cubeEl.appendChild(layer);
      pieces.forEach(node=>layer.appendChild(node));
      let done=false,fallback=null;
      const finish=()=>{
        if(done)return;
        done=true;clearTimeout(fallback);
        commitMove(move);
        renderCube();
        resolve();
      };
      const reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if(reduced){finish();return;}
      layer.addEventListener("transitionend",event=>{
        if(event.target===layer&&event.propertyName==="transform")finish();
      });
      fallback=setTimeout(finish,turnDuration+150);
      // Force the initial transform to be painted before triggering the transition.
      void layer.offsetWidth;
      requestAnimationFrame(()=>{layer.style.transform="rotate"+def.axis.toUpperCase()+"("+angle+"deg)";});
    });
  }
  async function runSimulatorMoves(moves,duration=270){
    if(simulatorBusy)return false;
    setSimulatorBusy(true);
    try{
      for(const move of moves)await animateCubeMove(move,duration);
      return true;
    }finally{
      setSimulatorBusy(false);
    }
  }
  function applyMove(move,save=true){
    if(simulatorBusy)return;
    if(save)history.push({state:cloneCube(cube),moves:[move]});
    runSimulatorMoves([move],270);
  }
  function renderCube(){
    cubeEl.innerHTML="";
    const step=57;
    cube.forEach((p,index)=>{
      const cubie=document.createElement("div");
      cubie.className="cubie";
      cubie.dataset.pieceIndex=String(index);
      cubie.style.transform=`translate3d(${p.x*step}px,${-p.y*step}px,${p.z*step}px)`;
      for(const [face,color] of Object.entries(p.stickers)){
        const sticker=document.createElement("div");
        sticker.className=`sticker ${face.toLowerCase()} color-${color}`;
        cubie.appendChild(sticker);
      }
      cubeEl.appendChild(cubie);
    });
    cubeEl.style.setProperty("--view-x",`${viewX}deg`);
    cubeEl.style.setProperty("--view-y",`${viewY}deg`);
  }

  document.querySelectorAll("[data-move]").forEach(button=>{
    button.addEventListener("click",()=>applyMove(button.dataset.move));
  });
  $("scrambleBtn").addEventListener("click",async()=>{
    if(simulatorBusy)return;
    let previous="";
    const faces=Object.keys(MOVE_DEF),moves=[];
    for(let i=0;i<22;i++){
      let face=faces[Math.floor(Math.random()*faces.length)];
      while(face===previous)face=faces[Math.floor(Math.random()*faces.length)];
      previous=face;
      moves.push(face+(Math.random()<0.5?"'":""));
    }
    history.push({state:cloneCube(cube),moves});
    await runSimulatorMoves(moves,145);
  });
  $("undoBtn").addEventListener("click",async()=>{
    if(simulatorBusy||!history.length)return;
    const previous=history.pop();
    const inverse=previous.moves.slice().reverse().map(move=>
      move.includes("2")?move:move.includes("'")?move.slice(0,-1):move+"'"
    );
    await runSimulatorMoves(inverse,190);
    // Restore the exact previous snapshot to avoid accumulated numerical/state drift.
    cube=cloneCube(previous.state);
    renderCube();
  });
  $("resetBtn").addEventListener("click",()=>{
    if(simulatorBusy)return;
    cube=createSolvedCube();history=[];renderCube();
  });

  cubeStage.addEventListener("pointerdown", e => {
    if(simulatorBusy)return;
    dragging=true; dragX=e.clientX; dragY=e.clientY;
    cubeStage.setPointerCapture(e.pointerId);
  });
  cubeStage.addEventListener("pointermove", e => {
    if (!dragging) return;
    const dx=e.clientX-dragX, dy=e.clientY-dragY;
    dragX=e.clientX; dragY=e.clientY;
    viewY+=dx*.65; viewX-=dy*.55;
    viewX=Math.max(-85,Math.min(85,viewX));
    renderCube();
  });
  const endDrag=()=>{dragging=false;};
  cubeStage.addEventListener("pointerup",endDrag);
  cubeStage.addEventListener("pointercancel",endDrag);

  const exerciseContent = {
    front: {
      title:"Přední stěna F / F′",
      body:`<p><strong>F</strong> znamená otočit přední stěnu po směru hodinových ručiček, když se na ni díváš zpříma.</p>
      <p><strong>F′</strong> je stejný pohyb opačným směrem.</p>
      <p>Střídej F a F′ desetkrát. Sleduj, že se otáčí pouze přední vrstva a zbytek kostky zůstává pohromadě.</p>`
    },
    middle: {
      title:"Vložení hrany do středu",
      body:`<p>Najdi v horní vrstvě hranu bez žluté barvy. Otoč horní vrstvu tak, aby barva na přední straně hrany seděla se středem přední stěny.</p>
      <p>Pokud má hrana zamířit doprava:</p><span class="algorithm">U R U′ R′ U′ F′ U F</span>
      <p>Pokud má zamířit doleva:</p><span class="algorithm">U′ L′ U L U F U′ F′</span>
      <p>Po každém vložení zkontroluj, že obě barvy hrany odpovídají sousedním středům.</p>`
    },
    f2l: {
      title:"F2L – spojení rohu a hrany",
      body:`<p>Vyber bílý roh a hranu se stejnými dvěma bočními barvami. Nejdřív si ověř, do kterého rohu spodní vrstvy patří.</p>
      <p>1. Najdi roh a odpovídající hranu v horních dvou vrstvách.<br>
      2. Pomocí tahů horní vrstvy je dostaň nad správný slot.<br>
      3. Spoj je do dvojice tak, aby bílé nálepky rohu směřovaly dolů.<br>
      4. Vlož vzniklý pár do jeho slotu.</p>
      <p>U F2L neexistuje jediná sekvence pro všechny případy. Trénuj nejprve rozpoznání dvojice a jejího cílového místa – rychlost přijde až potom.</p>`
    }
  };
  const exerciseDialog=$("exerciseDialog");
  document.querySelectorAll("[data-exercise]").forEach(button=>{
    button.addEventListener("click",()=>{
      const item=exerciseContent[button.dataset.exercise];
      $("exerciseTitle").textContent=item.title;
      $("exerciseBody").innerHTML=item.body;
      exerciseDialog.showModal();
    });
  });
  $("closeExercise").addEventListener("click",()=>exerciseDialog.close());
  $("doneExercise").addEventListener("click",()=>exerciseDialog.close());

  // Navigation
  document.querySelectorAll(".tab").forEach(tab=>{
    tab.addEventListener("click",()=>{
      document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t===tab));
      document.querySelectorAll(".page").forEach(p=>{
        const active=p.id===tab.dataset.page;
        p.hidden=!active; p.classList.toggle("active-page",active);
      });
    });
  });

  // F2L trainer: isolated teaching cube, guided examples and local mastery tracking.
  const F2L_PROGRESS_KEY = "kostka-3x3-f2l-progress-v1";
  const F2L_CASES = `
01|Bílá nahoře · hrana vlevo, přední barva nahoře|U2 R U R' U R U' R'
02|Bílá nahoře · hrana vzadu, pravá barva nahoře|F' L' U2 L F
03|Bílá nahoře · hrana vzadu, přední barva nahoře|U R U2 R' U R U' R'
04|Bílá nahoře · hrana vlevo, pravá barva nahoře|y U' L' U2 L U' L' U L
05|Bílá nahoře · hrana vpředu, přední barva nahoře|U F R' F' R U R U R'
06|Bílá nahoře · hrana vpravo, pravá barva nahoře|F U R U' R' F' R U' R'
07|Bílá nahoře · hrana vpravo, přední barva nahoře|R U2 R' U' R U R'
08|Bílá nahoře · hrana vpředu, pravá barva nahoře|y L' U2 L U L' U' L
09|Bílá vpravo · hrana vzadu, přední barva nahoře|R U R'
10|Bílá vpředu · hrana vlevo, pravá barva nahoře|y L' U' L
11|Bílá vpravo · hrana vlevo, přední barva nahoře|U' R U R' U R U R'
12|Bílá vpředu · hrana vzadu, pravá barva nahoře|y U L' U' L U' L' U' L
13|Bílá vpravo · hrana vpředu, přední barva nahoře|R' U2 R2 U R2 U R
14|Bílá vpředu · hrana vpravo, pravá barva nahoře|L U2 L2 U' L2 U' L'
15|Bílá vpravo · hrana vpravo, přední barva nahoře|U' R U' R' U R U R'
16|Bílá vpředu · hrana vpředu, pravá barva nahoře|y U L' U L U' L' U' L
17|Bílá vpravo · hrana vpředu, pravá barva nahoře|y U' L' U L
18|Bílá vpředu · hrana vpravo, přední barva nahoře|U R U' R'
19|Bílá vpravo · hrana vzadu, pravá barva nahoře|r' U2 R2 U R2 U r
20|Bílá vpředu · hrana vlevo, přední barva nahoře|U' R U2 R' U2 R U' R'
21|Bílá vpředu · hrana vzadu, přední barva nahoře|U' R U R' U2 R U' R'
22|Bílá vpravo · hrana vlevo, pravá barva nahoře|U' r U' R' U R U r'
23|Bílá vpředu · hrana vpředu, přední barva nahoře|U R U' R' U' R U' R' U R U' R'
24|Bílá vpravo · hrana vpravo, pravá barva nahoře|R U' R' y U2 L' U' L
25|Hrana ve slotu · správně orientovaná, bílá vpravo|U R U R' U2 R U R'
26|Hrana ve slotu · správně orientovaná, bílá vpředu|U' R U' R' U2 R U' R'
27|Hrana ve slotu · převrácená, bílá vpravo|U F' U' F U' R U R'
28|Hrana ve slotu · převrácená, bílá vpředu|U2 R U R' F R' F' R
29|Hrana ve slotu · správně orientovaná, bílá nahoře|U R U' R' U R U' R' U R U' R'
30|Hrana ve slotu · převrácená, bílá nahoře|R U' R' F' U2 F
31|Roh ve slotu · bílá vpravo|R U R' U' R U R'
32|Roh ve slotu · bílá vpředu|R' F R F' R' F R F'
33|Roh ve slotu · bílá vpředu, hrana vpravo|R U' R' U R U' R'
34|Roh ve slotu · bílá vpravo, hrana vpředu|y L' U L U' L' U L
35|Roh ve slotu · bílá dole, hrana vpravo|R' F' R U R U' R' F
36|Roh ve slotu · bílá dole, hrana vpředu|U R U' R' F R' F' R
37|Oba dílky ve slotu · bílá vpravo, hrana správně|R U' R' U R U2 R' U R U' R'
38|Oba dílky ve slotu · bílá vpředu, hrana správně|R U' R' U' R U R' U2 R U' R'
39|Oba dílky ve slotu · bílá vpravo, hrana převrácená|R U' R' F' L' U2 L F
40|Oba dílky ve slotu · bílá vpředu, hrana převrácená|F' L' U2 L F R U R'
41|Oba dílky ve slotu · bílá dole, hrana převrácená|R2 U2 F R2 F' U2 R' U R'
`.trim().split("\n").map(line=>{
    const [id,description,algorithm]=line.split("|");
    const number=Number(id);
    const group=number<=8?"Bílá nahoře · oba dílky nahoře":number<=24?"Bílá na boku · oba dílky nahoře":number<=30?"Hrana už je ve slotu":number<=36?"Roh už je ve slotu":"Oba dílky už jsou ve slotech";
    const moves=algorithm.split(/\s+/);
    const setup=id==="23"?"R U' R' U R U' R' U2 R U' R'".split(/\s+/):null;
    return {id,group,title:"F2L "+id+" · "+description,level:number<=24?"Oba dílky nahoře":number<=36?"Jeden dílek ve slotu":"Oba dílky ve slotu",moves,setup,algorithm,description};
  });
  const f2lCatalog = F2L_CASES;
  function inverseF2lMoves(moves){
    return [...moves].reverse().map(move=>move.endsWith("2")?move:move.endsWith("'")?move.slice(0,-1):move+"'");
  }
  let f2lActive=null,f2lStep=0,f2lProgress={};
  let f2lDemoCube=createSolvedCube(),f2lPlaybackTimer=null;
  try{f2lProgress=JSON.parse(localStorage.getItem(F2L_PROGRESS_KEY)||"{}");}catch{f2lProgress={};}
  const F2L_GROUP_HINTS={
    "Bílá nahoře · oba dílky nahoře":"Bílá nálepka rohu míří ke stropu. Všechny případy v této skupině mají oba dílky v horní vrstvě; nejprve najdi odpovídající hranu a potom je spoj.",
    "Bílá na boku · oba dílky nahoře":"Bílá nálepka rohu míří dopředu nebo doprava, nikoli ke stropu. Oba dílky jsou stále v horní vrstvě; podle orientace barevných nálepek najdi správné spojení.",
    "Hrana už je ve slotu":"Hrana už leží ve střední vrstvě. Uvolni ji z jejího slotu, spoj ji s odpovídajícím rohem a oba dílky zasuň společně.",
    "Roh už je ve slotu":"Roh už sedí dole. Vytáhni ho zpět do horní vrstvy, aniž bys zbytečně rozhodil hotový kříž, a vytvoř pár s hranou.",
    "Oba dílky už jsou ve slotech":"Roh i hrana jsou ve spodních dvou vrstvách, ale netvoří správný pár. Vytáhni je, oprav orientaci a vlož je společně."
  };
  function saveF2lProgress(){localStorage.setItem(F2L_PROGRESS_KEY,JSON.stringify(f2lProgress));}
  function renderF2lThumbnail(item){
    const preview=document.createElement("span");
    preview.className="f2l-case-preview";
    preview.setAttribute("aria-hidden","true");

    const svgNS="http://www.w3.org/2000/svg";
    const svg=document.createElementNS(svgNS,"svg");
    svg.setAttribute("class","f2l-thumb-svg");
    svg.setAttribute("viewBox","12 16 66 66");
    svg.setAttribute("role","presentation");

    const colors={
      white:"#f5f4ed",yellow:"#f3cf36",green:"#25a66a",
      blue:"#347ed1",red:"#d94843",orange:"#ed8735"
    };
    const state=makeF2lCaseCube(item);
    const pieceAt=(x,y,z)=>state.find(piece=>piece.x===x&&piece.y===y&&piece.z===z);
    const addTile=(points,color,piece,face)=>{
      const polygon=document.createElementNS(svgNS,"polygon");
      const highlighted=(piece&&F2L_TARGET_PIECE_KEYS.has(f2lPieceColorKey(piece)))||face==="F"||face==="R";
      polygon.setAttribute("points",points.map(point=>point.join(",")).join(" "));
      polygon.setAttribute("fill",highlighted?(colors[color]||"#202a3c"):"#101725");
      polygon.setAttribute("stroke",highlighted?"#111a28":"#080d16");
      polygon.setAttribute("stroke-width",highlighted?"1.35":"1.15");
      polygon.setAttribute("stroke-linejoin","round");
      svg.appendChild(polygon);
    };

    // Top face (U): each cell is a true sticker from the case's upper layer.
    for(let row=0;row<3;row++)for(let col=0;col<3;col++){
      const piece=pieceAt(col-1,1,row-1);
      const x=18+(2-row)*6+col*12,y=40-(2-row)*6;
      addTile([[x,y],[x+12,y],[x+18,y-6],[x+6,y-6]],piece?.stickers?.U,piece,"U");
    }
    // Right face (R): front-to-back columns, top-to-bottom rows.
    for(let row=0;row<3;row++)for(let col=0;col<3;col++){
      const piece=pieceAt(1,1-row,1-col);
      const x=54+col*6,y=40-col*6+row*12;
      addTile([[x,y],[x+6,y-6],[x+6,y+6],[x,y+12]],piece?.stickers?.R,piece,"R");
    }
    // Front face (F): regular square grid for easy color recognition.
    for(let row=0;row<3;row++)for(let col=0;col<3;col++){
      const piece=pieceAt(col-1,1-row,1);
      const x=18+col*12,y=40+row*12;
      addTile([[x,y],[x+12,y],[x+12,y+12],[x,y+12]],piece?.stickers?.F,piece,"F");
    }

    preview.appendChild(svg);
    return preview;
  }
  function renderF2lCatalog(){
    const root=$("f2lCatalog");if(!root)return;root.innerHTML="";
    $("f2lMastery").textContent=Object.values(f2lProgress).filter(Boolean).length+" / "+f2lCatalog.length+" zvládnuto";
    [...new Set(f2lCatalog.map(item=>item.group))].forEach(group=>{
      const section=document.createElement("section");section.className="f2l-group";
      const heading=document.createElement("h3");heading.textContent=group;section.appendChild(heading);
      const grid=document.createElement("div");grid.className="f2l-case-grid";
      f2lCatalog.filter(item=>item.group===group).forEach(item=>{
        const button=document.createElement("button");button.type="button";button.className="f2l-case"+(f2lProgress[item.id]?" mastered":"");
        const number=document.createElement("span");number.className="f2l-case-number";number.textContent=item.id;
        const preview=renderF2lThumbnail(item);
        const copy=document.createElement("span");copy.className="f2l-case-copy";
        const title=document.createElement("strong");title.textContent=item.title;
        const meta=document.createElement("small");meta.textContent=item.level+(f2lProgress[item.id]?" · Zvládnuto":" · Neprocvičeno");
        copy.append(title,meta);
        button.append(number,preview,copy);button.addEventListener("click",()=>openF2lCase(item.id));grid.appendChild(button);
      });section.appendChild(grid);root.appendChild(section);
    });
  }
  const F2L_MOVE_DEF={
    U:{axis:"y",layers:[1],q:-1},D:{axis:"y",layers:[-1],q:1},R:{axis:"x",layers:[1],q:-1},L:{axis:"x",layers:[-1],q:1},F:{axis:"z",layers:[1],q:-1},B:{axis:"z",layers:[-1],q:1},
    M:{axis:"x",layers:[0],q:1},E:{axis:"y",layers:[0],q:1},S:{axis:"z",layers:[0],q:-1},
    r:{axis:"x",layers:[1,0],q:-1},l:{axis:"x",layers:[-1,0],q:1},u:{axis:"y",layers:[1,0],q:-1},d:{axis:"y",layers:[-1,0],q:1},f:{axis:"z",layers:[1,0],q:-1},b:{axis:"z",layers:[-1,0],q:1},
    x:{axis:"x",layers:[-1,0,1],q:-1,whole:true},y:{axis:"y",layers:[-1,0,1],q:-1,whole:true},z:{axis:"z",layers:[-1,0,1],q:-1,whole:true}
  };
  function f2lPieceMovesWithTurn(piece,def){
    if(!def.layers.includes(piece[def.axis]))return false;
    // Fixed-center representation: slice and wide turns move edges/corners, not face centers.
    // Only x/y/z whole-cube rotations move the centers as well.
    return !!def.whole||Object.keys(piece.stickers).length!==1;
  }
  function rotateF2lCube(target,move){
    const base=move[0],def=F2L_MOVE_DEF[base];if(!def)throw new Error("Nepodporovaný tah F2L: "+move);
    const turns=move.includes("2")?2:1,q=move.includes("'")?-def.q:def.q;
    for(let t=0;t<turns;t++)for(const p of target)if(f2lPieceMovesWithTurn(p,def))rotatePiece(p,def.axis,q);
  }
  function createF2lSolvedCube(){
    const target=createSolvedCube();
    // Put the white face on the bottom by physically rotating the solved cube 180° around X.
    // This preserves the handedness of all six center colors.
    for(const piece of target){rotatePiece(piece,"x",1);rotatePiece(piece,"x",1);}
    return target;
  }
  function makeF2lCaseCube(item){
    const target=createF2lSolvedCube();
    (item.setup||inverseF2lMoves(item.moves)).forEach(move=>rotateF2lCube(target,move));
    return target;
  }
  function f2lPieceColorKey(piece){
    return Object.values(piece.stickers).sort().join("|");
  }
  // The target pair is the corner and edge that belong in the front-right F2L slot
  // after the teaching cube is oriented with white on the bottom.
  const F2L_TARGET_PIECE_KEYS=(()=>{
    const solved=createF2lSolvedCube();
    return new Set(solved
      .filter(piece=>(piece.x===1&&piece.y===-1&&piece.z===1)||(piece.x===1&&piece.y===0&&piece.z===1))
      .map(f2lPieceColorKey));
  })();
  let f2lAnimating=false,f2lPlaying=false,f2lPlaybackToken=0;
  function renderF2lDemo(){
    const el=$("f2lCube");el.innerHTML="";
    f2lDemoCube.forEach((p,index)=>{
      const cubie=document.createElement("div");
      const isTargetPiece=F2L_TARGET_PIECE_KEYS.has(f2lPieceColorKey(p));
      cubie.className="cubie"+(isTargetPiece?" f2l-highlight":"");
      cubie.dataset.x=String(p.x);cubie.dataset.y=String(p.y);cubie.dataset.z=String(p.z);
      cubie.dataset.pieceIndex=String(index);
      cubie.style.transform="translate3d("+(p.x*57)+"px,"+(-p.y*57)+"px,"+(p.z*57)+"px)";
      for(const [face,color] of Object.entries(p.stickers)){
        const sticker=document.createElement("div");
        const keepColor=isTargetPiece||face==="F"||face==="R";
        sticker.className="sticker "+face.toLowerCase()+" color-"+color+(keepColor?"":" f2l-dimmed-sticker");
        cubie.appendChild(sticker);
      }
      el.appendChild(cubie);
    });
    el.style.setProperty("--view-x",viewX+"deg");el.style.setProperty("--view-y",viewY+"deg");
  }
  function animateF2lMove(move){
    return new Promise(resolve=>{
      const def=F2L_MOVE_DEF[move[0]];
      if(!def){rotateF2lCube(f2lDemoCube,move);renderF2lDemo();resolve();return;}
      const el=$("f2lCube");
      const pieces=[...el.querySelectorAll(".cubie")].filter(node=>{
        const index=Number(node.dataset.pieceIndex);
        const piece=f2lDemoCube[index];
        return piece&&f2lPieceMovesWithTurn(piece,def);
      });
      if(!pieces.length){rotateF2lCube(f2lDemoCube,move);renderF2lDemo();resolve();return;}
      const turns=move.includes("2")?2:1;
      const direction=move.includes("'")?-def.q:def.q;
      const modelAngle=direction*90*turns;
      // The 3D model uses mathematical +Y upward; CSS uses screen +Y downward.
      const cssAngle=modelAngle*(def.axis==="y"?1:-1);
      const duration=turns===2?520:390;
      const layer=document.createElement("div");
      layer.className="f2l-turn-layer";
      layer.style.transformOrigin="84px 84px 0px";
      layer.style.transform="rotate"+def.axis.toUpperCase()+"(0deg)";
      layer.style.transitionDuration=duration+"ms";
      el.appendChild(layer);
      pieces.forEach(node=>layer.appendChild(node));
      f2lAnimating=true;el.classList.add("is-turning");
      let done=false,fallback=null;
      const finish=()=>{
        if(done)return;
        done=true;clearTimeout(fallback);
        rotateF2lCube(f2lDemoCube,move);
        f2lAnimating=false;el.classList.remove("is-turning");
        renderF2lDemo();
        resolve();
      };
      const reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if(reduced){finish();return;}
      layer.addEventListener("transitionend",event=>{
        if(event.target===layer&&event.propertyName==="transform")finish();
      });
      fallback=setTimeout(finish,duration+120);
      requestAnimationFrame(()=>{layer.style.transform="rotate"+def.axis.toUpperCase()+"("+cssAngle+"deg)";});
    });
  }
  function describeF2lMove(move){
    const base=move[0],def=F2L_MOVE_DEF[base],dir=move.includes("2")?"o půl otáčky":move.includes("'")?"proti směru hodinových ručiček":"po směru hodinových ručiček";
    const names={U:"horní vrstvu",D:"spodní vrstvu",R:"pravou stěnu",L:"levou stěnu",F:"přední stěnu",B:"zadní stěnu",M:"prostřední svislou vrstvu (M)",E:"prostřední vodorovnou vrstvu (E)",S:"prostřední předozadní vrstvu (S)",r:"pravou dvojitou vrstvu",l:"levou dvojitou vrstvu",u:"horní dvojitou vrstvu",d:"spodní dvojitou vrstvu",f:"přední dvojitou vrstvu",b:"zadní dvojitou vrstvu",x:"celou kostku kolem osy X",y:"celou kostku kolem osy Y",z:"celou kostku kolem osy Z"};
    return "Otoč "+(names[base]||base)+" "+dir+". Sleduj změnu polohy cílového rohu a hrany.";
  }
  function showF2lStep(){
    const total=f2lActive.moves.length;
    $("f2lStepCount").textContent=f2lStep===0?"Výchozí stav · 0 / "+total:"Tah "+f2lStep+" / "+total;
    $("f2lStepTitle").textContent=f2lStep===0?"Rozpoznej případ":"Proveď tah "+f2lActive.moves[f2lStep-1];
    $("f2lStepText").textContent=f2lStep===0?F2L_GROUP_HINTS[f2lActive.group]+" Případ je zobrazený pro přední pravý slot; bílá je dole a žlutá nahoře.":describeF2lMove(f2lActive.moves[f2lStep-1]);
    $("f2lProgressBar").style.width=(f2lStep/total*100)+"%";
    $("f2lPrev").disabled=f2lStep===0||f2lAnimating||f2lPlaying;
    $("f2lNext").disabled=f2lAnimating||f2lPlaying;
    $("f2lNext").textContent=f2lStep===total?"Znovu od začátku":"Další tah";
    $("f2lMoves").textContent=f2lActive.algorithm;
  }
  function resetF2lDemoState(){
    f2lStep=0;f2lDemoCube=makeF2lCaseCube(f2lActive);renderF2lDemo();showF2lStep();
  }
  function openF2lCase(id){
    if(f2lAnimating||f2lPlaying)return;
    clearTimeout(f2lPlaybackTimer);f2lPlaybackToken++;
    f2lActive=f2lCatalog.find(item=>item.id===id);f2lStep=0;
    $("f2lLesson").hidden=false;$("f2lCatalogWrap").hidden=true;$("f2lLessonTitle").textContent=f2lActive.title;
    $("f2lLessonGoal").textContent="Vyřeš přední pravý F2L slot. Drž bílý kříž dole a žlutou stěnu nahoře.";
    $("f2lMovesWrap").hidden=false;$("f2lPracticePanel").hidden=true;$("f2lStepCard").hidden=false;$("f2lPractice").hidden=false;$("f2lPlay").hidden=false;$("f2lReveal").hidden=true;$("f2lMarkDone").hidden=!!f2lProgress[id];
    resetF2lDemoState();
    $("f2lLesson").scrollIntoView({behavior:"smooth",block:"start"});
  }
  async function stepF2lMove(direction){
    if(f2lAnimating||f2lPlaying)return;
    if(direction>0){
      if(f2lStep>=f2lActive.moves.length){resetF2lDemoState();return;}
      await animateF2lMove(f2lActive.moves[f2lStep]);f2lStep++;
    }else{
      if(f2lStep<=0)return;
      await animateF2lMove(inverseF2lMoves([f2lActive.moves[f2lStep-1]])[0]);f2lStep--;
    }
    showF2lStep();
  }
  async function playF2lSequence(){
    if(f2lAnimating||f2lPlaying)return;
    f2lPlaybackToken++;const token=f2lPlaybackToken;
    f2lPlaying=true;$("f2lPlay").disabled=true;$("f2lPlay").textContent="Přehrávám…";
    f2lStep=0;f2lDemoCube=makeF2lCaseCube(f2lActive);renderF2lDemo();showF2lStep();
    for(const move of f2lActive.moves){
      if(token!==f2lPlaybackToken)break;
      await animateF2lMove(move);
      if(token!==f2lPlaybackToken)break;
      f2lStep++;showF2lStep();
    }
    f2lPlaying=false;$("f2lPlay").disabled=false;$("f2lPlay").textContent="Přehrát ukázku";showF2lStep();
  }
  let f2lPracticeHistory=[],f2lPracticeMoves=[];
  const practiceNotation=["U","U'","U2","R","R'","R2","L","L'","L2","F","F'","F2","D","D'","D2","B","B'","B2"];
  function addPracticeMoveButtons(moves,target){
    moves.forEach(move=>{
      const button=document.createElement("button");button.type="button";button.textContent=move.replace("'","′");
      button.addEventListener("click",()=>applyF2lPracticeMove(move));
      $(target).appendChild(button);
    });
  }
  addPracticeMoveButtons(practiceNotation,"f2lPracticeMoveGrid");
  addPracticeMoveButtons(["M","M'","r","r'","x","x'","y","y'","z","z'"],"f2lPracticeExtraGrid");
  function resetF2lPractice(){
    clearTimeout(f2lPlaybackTimer);f2lPracticeHistory=[];f2lPracticeMoves=[];
    f2lDemoCube=makeF2lCaseCube(f2lActive);renderF2lDemo();
    $("f2lPracticeStatus").className="f2l-practice-status";
    $("f2lPracticeStatus").textContent="Čekám na tvůj první tah.";
  }
  async function applyF2lPracticeMove(move){
    if(f2lAnimating||f2lPlaying)return;
    f2lPracticeHistory.push(f2lDemoCube.map(p=>({x:p.x,y:p.y,z:p.z,stickers:{...p.stickers}})));
    await animateF2lMove(move);
    f2lPracticeMoves.push(move);
    $("f2lPracticeStatus").className="f2l-practice-status";
    $("f2lPracticeStatus").textContent="Tahy: "+f2lPracticeMoves.join(" ")+" · celkem "+f2lPracticeMoves.length;
  }
  function isF2lDemoSolved(){
    const colorsByFace={U:new Set(),D:new Set(),F:new Set(),B:new Set(),R:new Set(),L:new Set()};
    for(const piece of f2lDemoCube)for(const [face,color] of Object.entries(piece.stickers))colorsByFace[face].add(color);
    return Object.values(colorsByFace).every(colors=>colors.size===1);
  }
  $("f2lPracticeUndo").addEventListener("click",async()=>{
    if(!f2lPracticeHistory.length||f2lAnimating||f2lPlaying)return;
    const previousMove=f2lPracticeMoves[f2lPracticeMoves.length-1];
    await animateF2lMove(inverseF2lMoves([previousMove])[0]);
    f2lPracticeHistory.pop();f2lPracticeMoves.pop();
    $("f2lPracticeStatus").textContent=f2lPracticeMoves.length?"Tahy: "+f2lPracticeMoves.join(" ")+" · celkem "+f2lPracticeMoves.length:"Čekám na tvůj první tah.";
    $("f2lPracticeStatus").className="f2l-practice-status";
  });
  $("f2lPracticeReset").addEventListener("click",resetF2lPractice);
  $("f2lPracticeCheck").addEventListener("click",()=>{
    if(f2lAnimating||f2lPlaying)return;
    if(isF2lDemoSolved()){
      $("f2lPracticeStatus").className="f2l-practice-status success";
      $("f2lPracticeStatus").textContent="Správně! Dvojice je vložená a kostka je zpět ve vyřešeném stavu. Označ případ jako zvládnutý.";
    }else{
      $("f2lPracticeStatus").className="f2l-practice-status error";
      $("f2lPracticeStatus").textContent="Ještě to není ono. Zkontroluj orientaci rohu a hrany i cílový slot, nebo vrať poslední tah.";
    }
  });
  let f2lDrag=false,f2lDragX=0,f2lDragY=0;
  $("f2lDemoStage").addEventListener("pointerdown",e=>{f2lDrag=true;f2lDragX=e.clientX;f2lDragY=e.clientY;$("f2lDemoStage").setPointerCapture(e.pointerId);});
  $("f2lDemoStage").addEventListener("pointermove",e=>{
    if(!f2lDrag)return;const dx=e.clientX-f2lDragX,dy=e.clientY-f2lDragY;f2lDragX=e.clientX;f2lDragY=e.clientY;
    viewY+=dx*.65;viewX=Math.max(-85,Math.min(85,viewX-dy*.55));renderF2lDemo();
  });
  const endF2lDrag=()=>{f2lDrag=false;};
  $("f2lDemoStage").addEventListener("pointerup",endF2lDrag);
  $("f2lDemoStage").addEventListener("pointercancel",endF2lDrag);
  $("f2lPrev").addEventListener("click",()=>stepF2lMove(-1));
  $("f2lNext").addEventListener("click",()=>stepF2lMove(1));
  $("f2lBack").addEventListener("click",()=>{if(f2lAnimating||f2lPlaying)return;clearTimeout(f2lPlaybackTimer);f2lPlaybackToken++;$("f2lLesson").hidden=true;$("f2lCatalogWrap").hidden=false;renderF2lCatalog();});
  $("f2lMarkDone").addEventListener("click",()=>{if(!f2lActive)return;f2lProgress[f2lActive.id]=true;saveF2lProgress();$("f2lMarkDone").hidden=true;renderF2lCatalog();});
  $("f2lPlay").addEventListener("click",playF2lSequence);
  $("f2lDemoReset").addEventListener("click",()=>{if(f2lAnimating||f2lPlaying)return;clearTimeout(f2lPlaybackTimer);if(!$("f2lPracticePanel").hidden){resetF2lPractice();}else{resetF2lDemoState();}});
  $("f2lRandom").addEventListener("click",()=>{const available=f2lCatalog.filter(item=>!f2lProgress[item.id]);const list=available.length?available:f2lCatalog;openF2lCase(list[Math.floor(Math.random()*list.length)].id);});
  $("f2lPractice").addEventListener("click",()=>{
    if(f2lAnimating||f2lPlaying)return;
    $("f2lStepCard").hidden=true;$("f2lMovesWrap").hidden=true;$("f2lPracticePanel").hidden=false;
    $("f2lPractice").hidden=true;$("f2lReveal").hidden=false;resetF2lPractice();
  });
  $("f2lReveal").addEventListener("click",()=>{
    if(f2lAnimating||f2lPlaying)return;
    $("f2lPracticePanel").hidden=true;$("f2lStepCard").hidden=false;$("f2lMovesWrap").hidden=false;
    $("f2lPractice").hidden=false;$("f2lReveal").hidden=true;f2lStep=0;showF2lStep();
  });
  $("f2lShowCatalog").addEventListener("click",()=>{if(f2lAnimating||f2lPlaying)return;clearTimeout(f2lPlaybackTimer);$("f2lLesson").hidden=true;$("f2lCatalogWrap").hidden=false;});
  renderF2lCatalog();

  // Stopwatch with seven phase splits
  let running=false, completed=false, cancelled=false, countedThisAttempt=true, startAt=0, phaseStart=0, currentPhase=0, splits=[];
  let tickHandle=null;
  let records=loadRecords();
  function loadRecords() {
    try {
      const data=JSON.parse(localStorage.getItem(RECORD_KEY)||"{}");
      return {
        bestOverall:Number.isFinite(data.bestOverall)?data.bestOverall:null,
        bestPhases:Array.isArray(data.bestPhases)?PHASES.map((_,i)=>Number.isFinite(data.bestPhases[i])?data.bestPhases[i]:null):PHASES.map(()=>null),
        lastAttempt:Array.isArray(data.lastAttempt)?data.lastAttempt:[]
      };
    } catch { return {bestOverall:null,bestPhases:PHASES.map(()=>null),lastAttempt:[]}; }
  }
  function saveRecords(){localStorage.setItem(RECORD_KEY,JSON.stringify(records));}
  function formatTime(ms) {
    if (!Number.isFinite(ms)) return "0:00.00";
    const cent=Math.floor(ms/10)%100;
    const totalSec=Math.floor(ms/1000);
    const sec=totalSec%60;
    const min=Math.floor(totalSec/60);
    return `${min}:${String(sec).padStart(2,"0")}.${String(cent).padStart(2,"0")}`;
  }
  function renderTimer(now=performance.now()) {
    const elapsed=running?now-startAt:(completed?splits.reduce((a,b)=>a+b,0):0);
    const phaseElapsed=running?now-phaseStart:0;
    $("totalTime").textContent=formatTime(elapsed);
    $("phaseTime").textContent=formatTime(phaseElapsed);
    $("phaseName").textContent=PHASES[Math.min(currentPhase,6)];
    $("phaseCounter").textContent=`${Math.min(currentPhase+1,7)} / 7`;
    $("progressFill").style.width=`${completed?100:(currentPhase/7)*100}%`;
    $("timerButton").textContent=completed?"Nový pokus":(running?"Zapsat fázi":"Start");
    $("attemptStatus").textContent=completed?(countedThisAttempt?"Pokus dokončen · započítán":"Pokus dokončen · nezapočítán"):(running?"Probíhá měření":(cancelled?"Pokus zrušen":(splits.length?"Připraveno pokračovat":"Připraveno")));
    $("cancelAttempt").hidden=!running;
    $("countRecord").disabled=completed;
  }
  function renderSplits() {
    const list=$("splitList"); list.innerHTML="";
    if (!splits.length) {
      const li=document.createElement("li"); li.className="split-empty"; li.textContent="Po spuštění se zde zobrazí časy jednotlivých fází."; list.appendChild(li); return;
    }
    splits.forEach((time,i)=>{
      const li=document.createElement("li");
      const name=document.createElement("span"); name.className="split-name"; name.textContent=`${String(i+1).padStart(2,"0")} · ${PHASES[i]}`;
      const value=document.createElement("strong"); value.className="split-time"; value.textContent=formatTime(time);
      li.append(name,value); list.appendChild(li);
    });
  }
  function renderRecords() {
    $("bestOverall").textContent=records.bestOverall===null?"—":formatTime(records.bestOverall);
    const holder=$("phaseRecords"); holder.innerHTML="";
    PHASES.forEach((name,i)=>{
      const item=document.createElement("div"); item.className="phase-record";
      const label=document.createElement("span"); label.textContent=name;
      const value=document.createElement("strong"); value.textContent=records.bestPhases[i]===null?"—":formatTime(records.bestPhases[i]);
      item.append(label,value); holder.appendChild(item);
    });
  }
  function startTimer() {
    const now=performance.now();
    running=true; completed=false; cancelled=false; countedThisAttempt=$("countRecord").checked; startAt=now; phaseStart=now; currentPhase=0; splits=[];
    $("countRecord").disabled=false;
    renderSplits(); renderTimer(now);
    clearInterval(tickHandle); tickHandle=setInterval(()=>renderTimer(performance.now()),35);
  }
  function completeAttempt(now) {
    const total=now-startAt;
    running=false; completed=true; clearInterval(tickHandle);
    countedThisAttempt=$("countRecord").checked;
    if(countedThisAttempt){
      records.lastAttempt=[...splits];
      if(records.bestOverall===null||total<records.bestOverall)records.bestOverall=total;
      splits.forEach((time,i)=>{
        if(records.bestPhases[i]===null||time<records.bestPhases[i])records.bestPhases[i]=time;
      });
      saveRecords();
      renderRecords();
    }
    renderSplits(); renderTimer(now);
    $("phaseName").textContent="Hotovo!";
    $("phaseTime").textContent="—";
    $("progressFill").style.width="100%";
  }
  function advanceTimer() {
    if(completed){startTimer();return;}
    if(!running){startTimer();return;}
    const now=performance.now();
    splits.push(now-phaseStart);
    if(currentPhase===6){completeAttempt(now);return;}
    currentPhase++; phaseStart=now;
    renderSplits(); renderTimer(now);
  }
  $("timerButton").addEventListener("click",advanceTimer);
  $("cancelAttempt").addEventListener("click",()=>{
    if(!running)return;
    running=false; completed=false; cancelled=true; clearInterval(tickHandle);
    currentPhase=0; splits=[];
    $("countRecord").disabled=false;
    renderSplits(); renderTimer(performance.now());
    $("phaseName").textContent=PHASES[0];
    $("phaseTime").textContent="0:00.00";
    $("progressFill").style.width="0%";
  });
  document.addEventListener("keydown",e=>{
    if(e.code==="Space" && !$("stopwatch").hidden && !e.repeat && !["INPUT","TEXTAREA"].includes(document.activeElement.tagName)){
      e.preventDefault(); advanceTimer(); return;
    }
    if(!$("f2l").hidden && !$("f2lPracticePanel").hidden && !["INPUT","TEXTAREA"].includes(document.activeElement.tagName)){
      const key=e.key.toUpperCase();
      if(MOVE_DEF[key]){e.preventDefault();applyF2lPracticeMove(key+(e.shiftKey?"'":""));return;}
    }
    if(!$("simulator").hidden && !simulatorBusy && !["INPUT","TEXTAREA"].includes(document.activeElement.tagName)){
      const key=e.key.toUpperCase();
      if(MOVE_DEF[key]){e.preventDefault();applyMove(key+(e.shiftKey?"'":""));}
    }
  });

  $("exportRecords").addEventListener("click",()=>{
    const blob=new Blob([JSON.stringify({app:"Kostka 3x3",version:1,records},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob); const a=document.createElement("a");
    a.href=url; a.download="kostka-3x3-rekordy.json"; a.click(); URL.revokeObjectURL(url);
  });
  $("importRecordsBtn").addEventListener("click",()=>$("importRecordsFile").click());
  $("importRecordsFile").addEventListener("change",async e=>{
    const file=e.target.files?.[0]; if(!file)return;
    try{
      const data=JSON.parse(await file.text());
      const incoming=data.records||data;
      if(!Array.isArray(incoming.bestPhases)||incoming.bestPhases.length!==7)throw new Error("Neplatný formát");
      records={
        bestOverall:Number.isFinite(incoming.bestOverall)?incoming.bestOverall:null,
        bestPhases:incoming.bestPhases.map(v=>Number.isFinite(v)?v:null),
        lastAttempt:Array.isArray(incoming.lastAttempt)?incoming.lastAttempt:[]
      };
      saveRecords();renderRecords();alert("Rekordy byly importovány.");
    }catch{alert("Soubor se nepodařilo načíst. Vyber export rekordů z této aplikace.");}
    e.target.value="";
  });

  const installDialog=$("installDialog");
  $("installHelp").addEventListener("click",()=>installDialog.showModal());
  $("closeInstall").addEventListener("click",()=>installDialog.close());
  $("doneInstall").addEventListener("click",()=>installDialog.close());

  renderCube();
  renderTimer();
  renderSplits();
  renderRecords();

  if("serviceWorker" in navigator && location.protocol.startsWith("http")){
    window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
  }
})();