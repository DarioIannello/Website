/* One persistent inventory shared by calendar, puzzles and every hunt route. */
(() => {
  "use strict";
  const core=window.KRLAdvent, catalog=window.ADVENT_CATALOG, config=window.KRL_CONFIG;
  if (!core || !catalog || !config) return;
  const year=config.adventYear, zone=config.adventTimeZone;
  const inventoryKey=`krl:advent:${year}:inventory`, orderKey=`krl:advent:${year}:strategy`;
  const events=new EventTarget(), items=new Map(catalog.items.map(i=>[i.id,i]));
  const cache=new Map();
  const read=key=>{try{return localStorage.getItem(key);}catch{return null;}};
  const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
  let found=core.readFound(read(inventoryKey),catalog.items), timer, previous="";
  const state=()=>core.calendarState(new Date(),year,zone,config.adventUnlockAll);
  const available=()=>catalog.items.filter(i=>i.day<=state().unlocked);
  const active=()=>config.christmasEnabled&&core.huntActive(state(),year,config.adventUnlockAll);
  const emit=reason=>events.dispatchEvent(new CustomEvent("change",{detail:{reason}}));
  const isFound=id=>items.has(id)&&items.get(id).day<=state().unlocked&&found.has(id);
  function json(path) {
    if (!cache.has(path)) cache.set(path,fetch(path,{cache:"no-cache"}).then(r=>{
      if(!r.ok)throw new Error("Dieser Hinweis ist gerade nicht erreichbar. Bitte versuche es später erneut.");
      return r.json();
    }).catch(error=>{cache.delete(path);throw error;}));
    return cache.get(path);
  }
  async function loadDay(day) {
    if(!Number.isInteger(day)||day<1||day>state().unlocked)throw new Error("Dieses Türchen ist noch gesperrt.");
    const entry=await json(`/data/advent/days/d${String(day).padStart(2,"0")}.json`);
    if(day>state().unlocked||entry.day!==day||entry.id!==`d${String(day).padStart(2,"0")}`)throw new Error("Dieses Türchen ist noch gesperrt.");
    return entry;
  }
  async function loadItem(id) {
    const meta=items.get(id);
    if(!meta||meta.day>state().unlocked||(!active()&&!isFound(id)))throw new Error("Dieser Hinweis ist derzeit nicht verfügbar.");
    const entry=await json(`/data/advent/items/${id}.json`);
    if(entry.id!==id||entry.day!==meta.day||meta.day>state().unlocked)throw new Error("Dieser Hinweis ist derzeit nicht verfügbar.");
    return entry;
  }
  async function discover(id) {
    if(!active())throw new Error("Die Suche läuft vom 1. bis einschließlich 24. Dezember.");
    const entry=await loadItem(id);
    if(!active())throw new Error("Die Suche ist für dieses Jahr beendet.");
    const fresh=!isFound(id);
    found=new Set([...found,...core.readFound(read(inventoryKey),catalog.items),id]);
    const persisted=write(inventoryKey,[...found]);
    emit("found");
    return {entry,fresh,persisted};
  }
  function order() {
    // These are workbench columns, not collectible inventory items.
    const ids=["col1","col2","col3"], legacy=["i11","i12","i13"];
    let raw=read(orderKey);
    try {
      const saved=JSON.parse(raw);
      if(Array.isArray(saved)&&saved.length===3&&new Set(saved).size===3&&saved.every(id=>legacy.includes(id)))
        raw=JSON.stringify(saved.map(id=>ids[legacy.indexOf(id)]));
    } catch { /* Existing invalid order uses the unsorted default. */ }
    return core.readOrder(raw,ids);
  }
  let memoryOrder=order();
  function move(id,position) {
    const key=catalog.doors.find(d=>d.day===10).itemIds[0];
    if(!isFound(key)||!Number.isInteger(position)||position<0||position>=memoryOrder.length)return;
    const from=memoryOrder.indexOf(id);
    if(from<0)return;
    [memoryOrder[from],memoryOrder[position]]=[memoryOrder[position],memoryOrder[from]];
    write(orderKey,memoryOrder);emit("order");
  }
  function refresh() {
    const s=state(), signature=s.stamp+":"+active();
    if(previous!==signature){previous=signature;emit("clock");}
    clearTimeout(timer);
    if(!document.hidden)timer=setTimeout(refresh,60000-Date.now()%60000);
  }
  document.addEventListener("visibilitychange",refresh);
  window.addEventListener("focus",refresh);
  window.addEventListener("pageshow",refresh);
  window.addEventListener("pagehide",()=>clearTimeout(timer));
  window.addEventListener("storage",event=>{
    if(event.key===inventoryKey||event.key===null){found=core.readFound(read(inventoryKey),catalog.items);emit("storage");}
    if(event.key===orderKey||event.key===null){memoryOrder=order();emit("order");}
  });
  window.KRLHunt=Object.freeze({
    catalog,year,state,available,active,isFound,loadDay,loadItem,discover,
    order:()=>[...memoryOrder],move,refresh,
    subscribe(fn){events.addEventListener("change",fn);return()=>events.removeEventListener("change",fn);},
  });
  refresh();
})();
