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
  function applyMove(move, save=true) {
    const face = move[0].toUpperCase();
    const def = MOVE_DEF[face];
    if (!def) return;
    if (save) history.push(cloneCube(cube));
    const turns = move.includes("2") ? 2 : 1;
    const q = move.includes("'") ? -def.q : def.q;
    for (let t=0;t<turns;t++) {
      for (const piece of cube) {
        if (piece[def.axis]===def.layer) rotatePiece(piece,def.axis,q);
      }
    }
    renderCube();
  }
  function renderCube() {
    cubeEl.innerHTML = "";
    const step = 57;
    const offset = 27;
    for (const p of cube) {
      const cubie = document.createElement("div");
      cubie.className = "cubie";
      cubie.style.transform = `translate3d(${p.x*step}px,${-p.y*step}px,${p.z*step}px)`;
      for (const [face,color] of Object.entries(p.stickers)) {
        const sticker = document.createElement("div");
        sticker.className = `sticker ${face.toLowerCase()} color-${color}`;
        cubie.appendChild(sticker);
      }
      cubeEl.appendChild(cubie);
    }
    cubeEl.style.setProperty("--view-x",`${viewX}deg`);
    cubeEl.style.setProperty("--view-y",`${viewY}deg`);
  }

  document.querySelectorAll("[data-move]").forEach(button => {
    button.addEventListener("click", () => applyMove(button.dataset.move));
  });
  $("scrambleBtn").addEventListener("click", () => {
    history.push(cloneCube(cube));
    let previous = "";
    const faces = Object.keys(MOVE_DEF);
    for (let i=0;i<22;i++) {
      let face = faces[Math.floor(Math.random()*faces.length)];
      while (face===previous) face=faces[Math.floor(Math.random()*faces.length)];
      previous=face;
      applyMove(face+(Math.random()<0.5?"'":""),false);
    }
  });
  $("undoBtn").addEventListener("click", () => {
    if (!history.length) return;
    cube=history.pop();
    renderCube();
  });
  $("resetBtn").addEventListener("click", () => {
    cube=createSolvedCube(); history=[]; renderCube();
  });

  cubeStage.addEventListener("pointerdown", e => {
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
  const f2lCatalog = [
    {id:"01",group:"Oddělené dílky",title:"Roh a hrana jsou oddělené",level:"Základ",goal:"Najdi správnou dvojici a připrav ji nad cílový slot.",moves:["U","R","U′","R′"],steps:[["Najdi správnou dvojici","Bílý roh poznáš podle bílé nálepky a dvou bočních barev. Hrana musí mít právě tyto dvě boční barvy."],["Urči cílový slot","Boční barvy obou dílků určují, mezi které středy patří. Slot nech dole vpředu."],["Srovnej dílky","Otoč horní vrstvu tak, aby oba dílky byly dobře přístupné. Sleduj orientaci bílé nálepky."],["Zkontroluj výsledek","Dvojice je připravená, když barvy hranice rohu a hrany navazují. Teprve potom ji zasouvej."]],movesNote:"Sekvence slouží pouze k ukázce pohybu na cvičné kostce. Není univerzálním řešením všech stavů této kategorie."},
    {id:"02",group:"Oddělené dílky",title:"Roh a hrana nad sebou",level:"Základ",goal:"Rozpoznat orientaci a připravit dílky ke spojení.",moves:["U","R","U′","R′"],steps:[["Urči dvojici","Najdi roh a hranu se stejnými dvěma bočními barvami."],["Zkontroluj orientaci rohu","Bílá nálepka může mířit nahoru nebo do boku. To mění vhodný způsob spojení."],["Uvolni horní vrstvu","Otoč U tak, aby se hrana dostala vedle rohu, nikoli do nesprávné pozice nad ním."],["Naplánuj spojení","Zvol způsob spojení, který zachová hotové páry a skončí párem nad jeho cílovým slotem."]],movesNote:"Výsledná sekvence závisí na orientaci obou dílků."},
    {id:"03",group:"Spojené dílky",title:"Pár správně spojený – pravý slot",level:"Základ",goal:"Zasunutí hotového páru do pravého slotu.",moves:["U","R","U′","R′"],steps:[["Najdi správný pár","Roh a hrana už tvoří pár. Ověř jejich společné dvě boční barvy."],["Natoč pár nad slot","Otoč U tak, aby barvy páru odpovídaly přednímu a pravému středu."],["Otevři slot","Pravým tahem R uvolni cestu pro pár."],["Vlož pár","Proveď U′ a R′. Zkontroluj, že roh i hrana sedí a spodní vrstva zůstala zachovaná."]],movesNote:"Krátká sekvence demonstruje princip pravého vložení po správném nastavení páru."},
    {id:"04",group:"Spojené dílky",title:"Pár správně spojený – levý slot",level:"Základ",goal:"Zrcadlové vložení do levého slotu.",moves:["U′","L′","U","L"],steps:[["Najdi správný pár","Přiřaď roh a hranu podle jejich bočních barev."],["Natoč ho nad levý slot","Pár musí být nad místem mezi předním a levým středem."],["Otevři levou stranu","Tahem L′ uvolni cestu pro pár."],["Vlož pár","Proveď U a L. Ověř, že spodní dvě vrstvy barevně navazují."]],movesNote:"Zrcadlový princip pravého vložení."},
    {id:"05",group:"Špatně orientované dílky",title:"Bílá nálepka rohu míří nahoru",level:"Střední",goal:"Připravit roh do orientace vhodné pro spojení.",moves:["R","U","R′"],steps:[["Rozpoznej orientaci","Bílá nálepka na horní stěně znamená, že roh není připravený na přímé vložení."],["Zkontroluj cílové místo","Podle dvou bočních barev rohu urči správný slot."],["Vytvoř prostor","Zvol pravé nebo levé otevření podle umístění cílového slotu."],["Připrav spojení","Vrať dílek do horní vrstvy v poloze, kde lze roh spojit s odpovídající hranou."]],movesNote:"Ukázka principu. Přesná sekvence se volí podle polohy rohu a hrany."},
    {id:"06",group:"Špatně orientované dílky",title:"Hrana je otočená",level:"Střední",goal:"Připravit obrácenou hranu ke správnému párování.",moves:["U","R","U′","R′"],steps:[["Identifikuj hranu","Boční barvy odpovídají cílovému slotu, ale hrana je otočená."],["Nezasouvej ji přímo","Přímé vložení by vytvořilo chybnou orientaci ve střední vrstvě."],["Vytvoř prostor","Použij horní vrstvu a otevři pracovní sloupec."],["Znovu zkontroluj barvy","Hledej polohu, ve které se barvy hrany a rohu mohou potkat správně."]],movesNote:"Jde o výukový rozbor situace, nikoli univerzální sekvenci."},
    {id:"07",group:"Dílky ve slotu",title:"Roh dole, hrana nahoře",level:"Střední",goal:"Vytáhnout roh ven, spárovat dílky a vložit je společně.",moves:["R","U","R′"],steps:[["Zkontroluj roh ve slotu","Pokud je roh správný, ale jeho hrana je nahoře, nesnaž se hranu vložit samostatně."],["Vytáhni roh do horní vrstvy","Otevři příslušný slot krátkým pravým nebo levým tahem."],["Spoj oba dílky nahoře","Natoč horní vrstvu tak, aby se daly spojit ve správné orientaci."],["Vrať hotový pár","Vlož dvojici společně do slotu a zkontroluj obě barvy."]],movesNote:"Přesná varianta závisí na orientaci rohu a jeho slotu."},
    {id:"08",group:"Dílky ve slotu",title:"Hrana ve slotu, roh nahoře",level:"Střední",goal:"Dostat hranu ven a vytvořit správný pár.",moves:["R","U","R′"],steps:[["Najdi odpovídající roh","Podle dvou barev hrany urči, jaké barvy musí mít cílový roh."],["Otevři slot","Krátkým tahem vytáhni hranu do horní vrstvy."],["Připrav orientaci","Srovnej roh a hranu nad cílovým slotem."],["Spoj a vlož","Dvojici vlož společně. Zkontroluj, že hrana není otočená."]],movesNote:"Přesný algoritmus se volí podle orientace hrany a polohy rohu."}
  ];
  let f2lActive=null,f2lStep=0,f2lProgress={};
  try{f2lProgress=JSON.parse(localStorage.getItem(F2L_PROGRESS_KEY)||"{}");}catch{f2lProgress={};}
  function saveF2lProgress(){localStorage.setItem(F2L_PROGRESS_KEY,JSON.stringify(f2lProgress));}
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
        const title=document.createElement("strong");title.textContent=item.title;
        const meta=document.createElement("small");meta.textContent=item.level+(f2lProgress[item.id]?" · Zvládnuto":" · Neprocvičeno");
        button.append(number,title,meta);button.addEventListener("click",()=>openF2lCase(item.id));grid.appendChild(button);
      });section.appendChild(grid);root.appendChild(section);
    });
  }
  let f2lDemoCube=createSolvedCube(),f2lDemoHistory=[];
  function renderF2lDemo(){
    const el=$("f2lCube");el.innerHTML="";
    for(const p of f2lDemoCube){const cubie=document.createElement("div");cubie.className="cubie";cubie.style.transform=`translate3d(${p.x*57}px,${-p.y*57}px,${p.z*57}px)`;
      for(const [face,color] of Object.entries(p.stickers)){const sticker=document.createElement("div");sticker.className=`sticker ${face.toLowerCase()} color-${color}`;cubie.appendChild(sticker);}el.appendChild(cubie);
    }el.style.setProperty("--view-x",`${viewX}deg`);el.style.setProperty("--view-y",`${viewY}deg`);
  }
  function resetF2lDemo(){f2lDemoCube=createSolvedCube();f2lDemoHistory=[];renderF2lDemo();}
  function applyF2lDemoMove(move){const face=move[0],def=MOVE_DEF[face];if(!def)return;f2lDemoHistory.push(cloneCube(f2lDemoCube));const turns=move.includes("2")?2:1,q=(move.includes("′")||move.includes("'"))?-def.q:def.q;for(let t=0;t<turns;t++)for(const p of f2lDemoCube)if(p[def.axis]===def.layer)rotatePiece(p,def.axis,q);renderF2lDemo();}
  function openF2lCase(id){f2lActive=f2lCatalog.find(item=>item.id===id);f2lStep=0;$("f2lLesson").hidden=false;$("f2lCatalogWrap").hidden=true;$("f2lLessonTitle").textContent=f2lActive.title;$("f2lLessonGoal").textContent=f2lActive.goal;$("f2lMoves").textContent=f2lActive.moves.join("   ");$("f2lNote").textContent=f2lActive.movesNote;$("f2lMovesWrap").hidden=false;$("f2lStepCount").textContent="Krok 1 / "+f2lActive.steps.length;$("f2lStepTitle").textContent=f2lActive.steps[0][0];$("f2lStepText").textContent=f2lActive.steps[0][1];$("f2lProgressBar").style.width=(100/f2lActive.steps.length)+"%";$("f2lPrev").disabled=true;$("f2lNext").textContent="Další krok";$("f2lMarkDone").hidden=!!f2lProgress[id];resetF2lDemo();$("f2lLesson").scrollIntoView({behavior:"smooth",block:"start"});}
  function showF2lStep(){const steps=f2lActive.steps;$("f2lStepCount").textContent="Krok "+(f2lStep+1)+" / "+steps.length;$("f2lStepTitle").textContent=steps[f2lStep][0];$("f2lStepText").textContent=steps[f2lStep][1];$("f2lProgressBar").style.width=((f2lStep+1)/steps.length*100)+"%";$("f2lPrev").disabled=f2lStep===0;$("f2lNext").textContent=f2lStep===steps.length-1?"Znovu od začátku":"Další krok";}
  function playF2lSequence(){resetF2lDemo();let i=0;const moves=f2lActive.moves;const run=()=>{if(i>=moves.length)return;applyF2lDemoMove(moves[i++]);setTimeout(run,420);};run();}
  $("f2lPrev").addEventListener("click",()=>{if(f2lStep>0){f2lStep--;showF2lStep();}});
  $("f2lNext").addEventListener("click",()=>{f2lStep=f2lStep===f2lActive.steps.length-1?0:f2lStep+1;showF2lStep();});
  $("f2lBack").addEventListener("click",()=>{$("f2lLesson").hidden=true;$("f2lCatalogWrap").hidden=false;renderF2lCatalog();});
  $("f2lMarkDone").addEventListener("click",()=>{if(!f2lActive)return;f2lProgress[f2lActive.id]=true;saveF2lProgress();$("f2lMarkDone").hidden=true;renderF2lCatalog();});
  $("f2lPlay").addEventListener("click",playF2lSequence);
  $("f2lDemoReset").addEventListener("click",resetF2lDemo);
  $("f2lRandom").addEventListener("click",()=>{const available=f2lCatalog.filter(item=>!f2lProgress[item.id]);const list=available.length?available:f2lCatalog;openF2lCase(list[Math.floor(Math.random()*list.length)].id);});
  $("f2lPractice").addEventListener("click",()=>{$("f2lMovesWrap").hidden=true;$("f2lReveal").hidden=false;});
  $("f2lReveal").addEventListener("click",()=>{$("f2lMovesWrap").hidden=false;$("f2lReveal").hidden=true;});
  $("f2lShowCatalog").addEventListener("click",()=>{$("f2lLesson").hidden=true;$("f2lCatalogWrap").hidden=false;});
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
    if(!$("simulator").hidden && !["INPUT","TEXTAREA"].includes(document.activeElement.tagName)){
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