/* Route-local placement only; no global location map is sent to the browser. */
(() => {
  "use strict";
  const store=window.KRLHunt, ui=window.KRLAdventUI, token=document.body.dataset.adventPlace;
  if(!store||!ui||!/^p\d{2}$/.test(token||""))return;
  let placesPromise, generation=0;
  const inserted=new Map();
  function places() {
    if(!placesPromise)placesPromise=fetch(`/data/advent/places/${token}.json`,{cache:"no-cache"}).then(r=>{if(!r.ok)throw new Error("Fundorte nicht erreichbar");return r.json();}).catch(error=>{placesPromise=null;throw error;});
    return placesPromise;
  }
  async function render() {
    const version=++generation;
    if(!store.active()) {inserted.forEach(el=>el.remove());inserted.clear();return;}
    try {
      const definitions=await places();
      for(const meta of definitions) {
        if(version!==generation||!store.active())return;
        if(meta.day>store.state().unlocked)continue;
        const existing=inserted.get(meta.id);
        if(existing){existing.querySelector("button").classList.toggle("is-found",store.isFound(meta.id));continue;}
        const anchor=document.querySelector(meta.anchor);
        if(!anchor)continue; // A changed page never breaks the original content.
        const entry=await store.loadItem(meta.id);
        if(version!==generation||!store.active()||meta.day>store.state().unlocked)return;
        const slot=ui.node("div","hunt-slot");slot.dataset.huntItem=meta.id;
        const button=ui.node("button","hunt-find");button.type="button";
        button.setAttribute("aria-label",`${ui.names[meta.type]||"Weihnachtsfund"}${entry.content?.name?` ${entry.content.name}`:""} entdecken`);
        button.setAttribute("aria-haspopup","dialog");button.setAttribute("aria-controls","hunt-detail-dialog");
        button.append(ui.art(meta.type,entry));button.classList.toggle("is-found",store.isFound(meta.id));
        button.addEventListener("click",async()=>{
          if(button.disabled)return;
          button.disabled=true;
          try {
            const result=await store.discover(meta.id);
            button.classList.add("is-found");
            if(result.fresh){
              const group=store.catalog.items.filter(i=>i.day===meta.day),count=group.filter(i=>store.isFound(i.id)).length;
              let message=meta.day===6&&count===7?"Du hast alle sieben Weihnachtskugeln gefunden!":`${ui.names[meta.type]} gefunden! Deinem Weihnachtsinventar hinzugefügt.`;
              if(!result.persisted)message+=" Dieser Browser erlaubt kein dauerhaftes Speichern; der Fund bleibt für diesen Seitenbesuch erhalten.";
              ui.notify(message,meta.type);
            }
            await ui.openItem(meta.id,button);
          } catch(error){ui.notify(error.message,meta.type);}
          finally{button.disabled=false;}
        });
        slot.append(button);
        if(meta.position==="append")anchor.append(slot);
        else anchor[meta.position](slot);
        inserted.set(meta.id,slot);
      }
    } catch { /* Optional game never blocks navigation, rules or results. */ }
  }
  store.subscribe(event=>{if(event.detail.reason!=="order")render();});
  render();
})();
