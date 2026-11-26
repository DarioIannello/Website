/* Existing 24-door shell; content, dates and inventory live in shared modules. */
(() => {
  "use strict";
  const grid=document.getElementById("advent-grid"),store=window.KRLHunt,ui=window.KRLAdventUI;
  if(!grid||!store||!ui||!window.KRLAdventPuzzles)return;
  const year=store.year,storageKey=`krl:advent:${year}:opened`;
  const demo=window.KRL_CONFIG.adventUnlockAll===true;
  const status=document.getElementById("advent-status"),progress=document.getElementById("advent-progress");
  const dialog=document.getElementById("advent-dialog"),title=document.getElementById("advent-dialog-title");
  const content=document.getElementById("advent-question"),date=document.getElementById("advent-dialog-date");
  let opened=new Set(),opening,invoker,stamp,currentDay=0,version=0,cleanup=()=>{};
  try{opened=window.KRLAdvent.readOpened(localStorage.getItem(storageKey));}catch{/* Optional. */}
  document.querySelectorAll("[data-advent-year]").forEach(el=>el.textContent=String(year));
  const note=document.getElementById("advent-unlock-note");
  if(note)note.textContent=demo?"Demo-Modus: Alle Türchen und Fundstücke sind zum Ausprobieren verfügbar.":"Ab Mitternacht deutscher Zeit öffnet sich täglich ein Türchen. Die Suche läuft bis einschließlich 24. Dezember; deine Funde bleiben danach erhalten.";
  function clearContent(){cleanup();cleanup=()=>{};content.replaceChildren();}
  async function showQuestion(day) {
    if(day>store.state().unlocked)return;
    const request=++version;currentDay=day;clearContent();
    title.textContent=`Türchen ${day}`;date.textContent=`${day}. Dezember ${year} · KRL Community`;
    content.setAttribute("aria-busy","true");content.append(ui.node("p","hunt-small","Die Motorsportakte wird geöffnet …"));
    if(!dialog.open)dialog.showModal();title.focus();
    try {
      const entry=await store.loadDay(day);
      if(request!==version||!dialog.open||day>store.state().unlocked)return;
      clearContent();title.textContent=entry.title;content.removeAttribute("aria-busy");
      cleanup=window.KRLAdventPuzzles.mount(entry,content);
    } catch(error) {
      if(request!==version||!dialog.open)return;
      clearContent();content.removeAttribute("aria-busy");
      content.append(ui.node("p","hunt-small",error.message));
      const retry=ui.node("button","hunt-button","Erneut laden");retry.type="button";retry.addEventListener("click",()=>showQuestion(day));content.append(retry);
    }
  }
  function open(day,from) {
    if(!Number.isInteger(day)||day<1||day>24)return;
    update();
    if(day>store.state().unlocked){status.textContent=`Dieses Türchen öffnet sich erst am ${day}. Dezember ${year}!`;return;}
    if(opening)return;
    invoker=from||doors[day-1];opened.add(day);
    try{localStorage.setItem(storageKey,JSON.stringify([...opened].sort((a,b)=>a-b)));}catch{/* Continue without storage. */}
    update();
    opening=setTimeout(()=>{opening=null;showQuestion(day);},matchMedia("(prefers-reduced-motion: reduce)").matches?0:400);
  }
  const doors=Array.from({length:24},(_,index)=>{
    const day=index+1,button=ui.node("button",`advent-door advent-door--${day%4}`);
    button.type="button";button.dataset.day=String(day);button.setAttribute("aria-haspopup","dialog");button.setAttribute("aria-controls","advent-dialog");
    const reveal=ui.node("span","advent-reveal");reveal.setAttribute("aria-hidden","true");
    const logo=ui.node("img");logo.src="/resources/optimized/KRL_Community4-160.webp";logo.alt="";logo.width=64;logo.height=64;logo.loading="lazy";
    reveal.append(ui.node("span","advent-reveal-day",String(day).padStart(2,"0")),logo,ui.node("span","","FÜR DICH"));
    const face=ui.node("span","advent-door-face");face.setAttribute("aria-hidden","true");
    face.append(ui.node("span","advent-door-kicker",day===24?"DAS FINALE":"DEZEMBER"),ui.node("span","advent-door-number",String(day)),ui.art(day===24?"finale":"gift"));
    const label=ui.node("span","advent-door-state");button.append(reveal,face,label);button.addEventListener("click",()=>open(day,button));grid.append(button);return button;
  });
  function update() {
    const state=store.state();
    doors.forEach((door,index)=>{
      const day=index+1,locked=day>state.unlocked,visited=!locked&&opened.has(day);
      door.classList.toggle("is-locked",locked);door.classList.toggle("is-opened",visited);
      door.setAttribute("aria-disabled",String(locked));
      door.setAttribute("aria-label",`${day}. Dezember ${year} – ${locked?"noch gesperrt":visited?"bereits geöffnet, erneut ansehen":"Türchen öffnen"}`);
      door.querySelector(".advent-door-state").textContent=locked?`Gesperrt · ${day}.12.`:visited?"Erneut ansehen":"Öffnen";
    });
    progress.textContent=`${state.unlocked} von 24 verfügbar · ${[...opened].filter(day=>day<=state.unlocked).length} geöffnet`;
    if(stamp!==state.stamp) {
      stamp=state.stamp;
      status.textContent=demo?"Demo-Modus: Alle 24 Türchen sind freigeschaltet.":state.unlocked===0?`Am 1. Dezember ${year} geht es los.`:state.unlocked===24?"Alle 24 Türchen sind verfügbar. Deine Funde bleiben in deinem Inventar.":`Heute ist der ${state.day}. Dezember. Türchen 1 bis ${state.unlocked} warten auf dich.`;
    }
    if(dialog.open&&currentDay>state.unlocked)dialog.close();
  }
  dialog.querySelector(".advent-close").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("click",event=>{
    const r=dialog.getBoundingClientRect();
    if(event.target===dialog&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))dialog.close();
  });
  dialog.addEventListener("close",()=>{version++;clearContent();const target=invoker?.isConnected?invoker:doors[currentDay-1];target?.focus({preventScroll:true});});
  store.subscribe(event=>{if(event.detail.reason!=="order")update();});
  window.addEventListener("advent:open",event=>open(event.detail?.day,event.detail?.invoker));
  window.addEventListener("pagehide",()=>clearTimeout(opening));
  update();
})();
