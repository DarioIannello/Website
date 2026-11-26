/* Calendar-only collection views and manual puzzle workspaces. No answer keys. */
(() => {
  "use strict";
  const store=window.KRLHunt,ui=window.KRLAdventUI;
  if(!store||!ui)return;
  const {node,art}=ui;
  const readItem=id=>store.loadItem(id).catch(()=>null);
  const groupItems=day=>store.catalog.items.filter(item=>item.day===day);
  const foundItems=day=>groupItems(day).filter(item=>store.isFound(item.id));
  const label=meta=>ui.names[meta.type]||"Hinweis";

  function collection(entry,parent) {
    const box=node("section","puzzle-collection");box.setAttribute("aria-label","Suchfortschritt");parent.append(box);
    let alive=true,version=0;
    async function render() {
      const current=++version,group=groupItems(entry.day),found=foundItems(entry.day);
      box.replaceChildren(ui.progress(found.length,group.length,entry.day===6?`${found.length} von 7 Weihnachtskugeln gefunden`:`${found.length} von ${group.length} Hinweisen gefunden`));
      if(entry.day===10)return;
      const cards=node("div","puzzle-mini-items");box.append(cards);
      const ordered=entry.day===10?store.order().map(id=>group.find(item=>item.id===id)):group;
      for(const meta of ordered) {
        const known=store.isFound(meta.id),card=node(known?"button":"div",`puzzle-mini-item${known?" is-known":" is-unknown"}`);
        if(known) {
          const payload=await readItem(meta.id);
          if(!alive||current!==version)return;
          card.type="button";card.append(art(meta.type,payload),node("span","",payload?.content?.name||label(meta)));
          card.addEventListener("click",()=>ui.openItem(meta.id,card));
        } else {
          card.append(art(meta.type),node("span","","?"));card.setAttribute("aria-label",`${label(meta)} noch nicht gefunden`);
        }
        cards.append(card);
      }
      if(found.length===group.length)box.append(node("p","hunt-small","Alle Gegenstände dieses Türchens sind gesammelt. Die Rätsellösung bestimmst du selbst."));
      else box.append(node("p","hunt-small","Erkunde die KRL-Webseite. Fundorte und noch nicht entdeckte Inhalte werden hier nicht verraten."));
    }
    const unsubscribe=store.subscribe(event=>{if(event.detail.reason!=="order")render();});
    render();return()=>{alive=false;unsubscribe();};
  }

  function strategy(parent) {
    const box=node("section","strategy-workbench");
    box.append(node("h3","","Dein Strategieplan"),node("p","hunt-small","Verschiebe gefundene Blätter per Ziehen oder wähle ein Blatt und danach einen Platz. Alternativ funktionieren die Pfeiltasten nach Auswahl eines Blattes. Es gibt keine automatische Auswertung."));
    const board=node("div","strategy-board");const status=node("p","hunt-small");status.setAttribute("role","status");
    box.append(board,status);parent.append(box);
    let selected=null,alive=true;
    function move(id,index) {
      if(!store.isFound(id))return;
      store.move(id,index);selected=id;
      render().then(()=>board.querySelector(`[data-fragment="${id}"]`)?.focus());
      status.textContent=`Blatt auf Platz ${index+1} verschoben. Lies die Zeilen selbst.`;
    }
    async function render() {
      const order=store.order();board.replaceChildren();
      for(let index=0;index<order.length;index++) {
        const id=order[index],known=store.isFound(id),slot=node("div","strategy-slot");
        slot.dataset.position=String(index);slot.append(node("span","hunt-small",`Platz ${index+1}`));
        const sheet=node("button",`strategy-sheet${known?"":" is-missing"}`);sheet.type="button";sheet.dataset.fragment=id;
        sheet.setAttribute("aria-pressed",String(selected===id));
        if(known) {
          const payload=await readItem(id);if(!alive)return;
          sheet.setAttribute("aria-label",`Blatt auf Platz ${index+1} auswählen`);sheet.draggable=true;
          if(!payload){sheet.disabled=true;sheet.append(node("small","","Hinweis gerade nicht ladbar. Türchen erneut öffnen."));}
          else payload.content.letters.forEach(letter=>sheet.append(node("span","",letter)));
          sheet.addEventListener("dragstart",event=>{event.dataTransfer.setData("text/plain",id);event.dataTransfer.effectAllowed="move";});
          sheet.addEventListener("click",()=>{selected=id;board.querySelectorAll(".strategy-sheet").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.fragment===id)));status.textContent="Blatt ausgewählt. Wähle einen Zielplatz oder nutze die Pfeiltasten.";});
          sheet.addEventListener("keydown",event=>{
            if(event.key!=="ArrowLeft"&&event.key!=="ArrowRight")return;
            event.preventDefault();move(id,(index+(event.key==="ArrowLeft"?2:1))%3);
          });
        } else {sheet.disabled=true;sheet.append(node("span","","?"),node("small","","Noch nicht gefunden"));}
        const place=node("button","strategy-place",`Hier ablegen · ${index+1}`);place.type="button";
        place.addEventListener("click",()=>{if(selected)move(selected,index);else status.textContent="Wähle zuerst ein gefundenes Blatt aus.";});
        slot.addEventListener("dragover",event=>event.preventDefault());
        slot.addEventListener("drop",event=>{event.preventDefault();const id=event.dataTransfer.getData("text/plain");if(order.includes(id)&&store.isFound(id))move(id,index);});
        slot.append(sheet,place);board.append(slot);
      }
    }
    const unsubscribe=store.subscribe(event=>{if(event.detail.reason==="found"||event.detail.reason==="storage")render();});
    render();return()=>{alive=false;unsubscribe();};
  }

  function cipher(entry,parent) {
    const box=node("section","puzzle-monitor");parent.append(box);let alive=true;
    async function render() {
      box.replaceChildren(node("h3","",entry.day===18?"Beschädigte Telemetrie":"Boxenfunk-Konsole"));
      const meta=groupItems(entry.day)[0];
      if(!store.isFound(meta.id)){box.append(node("p","hunt-small",entry.day===18?"Das Datenpaket bleibt verborgen, bis du den USB-Stick gefunden hast.":"Die Nachricht bleibt verborgen, bis du das Funkgerät gefunden hast."));return;}
      const payload=await readItem(meta.id);if(!alive)return;
      if(!payload){box.append(node("p","hunt-small","Der gesammelte Hinweis ist gerade nicht ladbar. Öffne das Türchen später erneut."));return;}
      box.append(node("code","hunt-cipher",payload.content.cipher));
      const help=node("details","cipher-help");help.append(node("summary","",entry.day===18?"Caesar-Hilfe öffnen":"Vigenère-Tabelle öffnen"));
      if(entry.day===18) {
        help.append(node("p","hunt-small","Bei einer Caesar-Verschiebung werden die Buchstaben im Alphabet versetzt. Bewege die zweite Reihe und vergleiche Zeichen einzeln. Die Nachricht wird hier nicht automatisch entschlüsselt."));
        const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ";let shift=0;
        const line=node("code","alphabet-row",alphabet),rotated=node("code","alphabet-row",alphabet),value=node("span","hunt-small","Verschiebung: 0");
        for(const [row,name] of [[line,"Ausgangsalphabet"],[rotated,"Verschobenes Alphabet"]]){row.tabIndex=0;row.setAttribute("role","region");row.setAttribute("aria-label",`${name}, horizontal scrollbar`);}
        const controls=node("div","cipher-controls");
        for(const [text,step] of [["← Alphabet verschieben",-1],["Alphabet verschieben →",1]]) {
          const button=node("button","hunt-button",text);button.type="button";
          button.addEventListener("click",()=>{shift=(shift+step+26)%26;rotated.textContent=alphabet.slice(shift)+alphabet.slice(0,shift);value.textContent=`Verschiebung: ${shift}`;});controls.append(button);
        }
        help.append(line,rotated,controls,value);
      } else {
        help.append(node("p","hunt-small","Wiederhole dein Schlüsselwort unter der Nachricht. Wähle für jedes Zeichen die Zeile seines Schlüsselbuchstabens, suche dort den Nachrichtenbuchstaben und lies den ursprünglichen Buchstaben im Spaltenkopf. Diese Tabelle wertet keine Antwort aus."));
        const wrapper=node("div","vigenere-scroll");wrapper.tabIndex=0;wrapper.setAttribute("role","region");wrapper.setAttribute("aria-label","Vigenère-Tabelle, horizontal scrollbar");
        const table=node("table","vigenere-table");table.append(node("caption","","Manuelle Buchstabentabelle"));
        const abc="ABCDEFGHIJKLMNOPQRSTUVWXYZ",thead=node("thead"),head=node("tr");head.append(node("th","","↘"));
        [...abc].forEach(c=>{const th=node("th","",c);th.scope="col";head.append(th);});thead.append(head);table.append(thead);
        const tbody=node("tbody");
        [...abc].forEach((c,i)=>{const row=node("tr"),th=node("th","",c);th.scope="row";row.append(th);[...abc].forEach((_,j)=>row.append(node("td","",abc[(i+j)%26])));tbody.append(row);});
        table.append(tbody);wrapper.append(table);help.append(wrapper);
      }
      box.append(help);
    }
    const unsubscribe=store.subscribe(event=>{if(event.detail.reason!=="order")render();});render();
    return()=>{alive=false;unsubscribe();};
  }

  function mount(entry,parent) {
    const cleanups=[];
    const cover=node("div",`puzzle-cover puzzle-cover--${entry.design}`);cover.setAttribute("aria-hidden","true");
    cover.append(art(entry.design),node("span","puzzle-cover-label",entry.day===10?"CONFIDENTIAL · STRATEGIEAKTE":entry.day===5?"TELEMETRIE · FAHRER VERDECKT":entry.day===13?"RENNLEITUNG · NORDPOL":entry.itemIds.length?"KRL · AUF SPURENSUCHE":"KRL · MOTORSPORTAKTE"));
    if(entry.day===8||entry.day===24)cover.append(art("gift"));
    if(entry.day===2)cover.append(art("historic-cup"));
    parent.append(cover,node("p","advent-question-text",entry.question));
    if(entry.hints?.length) {
      const hint=node("details","puzzle-hint");hint.append(node("summary","","Hinweis anzeigen"));
      entry.hints.forEach(text=>hint.append(node("p","hunt-small",text)));parent.append(hint);
    }
    if([8,13,19,24].includes(entry.day)) {
      const rules=node("a","hunt-text-link","Im F1-Regelwerk recherchieren →");rules.href="/f1/regelwerk";parent.append(rules);
    }
    if(entry.itemIds.length)cleanups.push(collection(entry,parent));
    if(entry.type==="strategy")cleanups.push(strategy(parent));
    if(entry.type==="caesar"||entry.type==="vigenere")cleanups.push(cipher(entry,parent));
    const footer=node("div","puzzle-answer");const url=window.KRLAdvent.answerFormUrl(entry.formUrl);
    if(url) {
      const link=node("a","advent-answer-link","Antwort einreichen");link.href=url;link.target="_blank";link.rel="noopener noreferrer";footer.append(link);
      footer.append(node("p","hunt-small","Öffnet das zugehörige Google-Formular in einem neuen Tab. Hier werden keine Antworten übermittelt oder bewertet."));
    } else {
      const button=node("button","advent-answer-link","Antwort einreichen");button.type="button";button.disabled=true;button.setAttribute("aria-describedby","advent-form-status");
      const text=node("p","hunt-small","Die Antwortabgabe ist noch nicht verfügbar.");text.id="advent-form-status";footer.append(button,text);
    }
    parent.append(footer);return()=>cleanups.forEach(fn=>fn());
  }

  function inventory() {
    const root=document.getElementById("weihnachtsinventar");if(!root)return;
    const status=document.getElementById("inventory-status"),filter=document.getElementById("inventory-filter"),groups=document.getElementById("inventory-groups");
    let version=0;
    async function render() {
      const current=++version,available=store.available(),count=available.filter(item=>store.isFound(item.id)).length;
      status.replaceChildren(ui.progress(count,available.length,`${count} von ${available.length} verfügbaren Gegenständen gefunden`),node("span","hunt-small",`Insgesamt ${store.catalog.items.length} Gegenstände im Adventskalender`));
      groups.replaceChildren();
      if(!available.length){groups.append(node("p","hunt-small","Dein Inventar wartet auf den Dezember. Zukünftige Gegenstände werden noch nicht angezeigt."));return;}
      for(const day of [...new Set(available.map(item=>item.day))]) {
        const all=available.filter(item=>item.day===day),selected=all.filter(item=>filter.value==="all"||(filter.value==="found"?store.isFound(item.id):!store.isFound(item.id)));
        if(!selected.length)continue;
        const section=node("section","inventory-group"),heading=node("div","inventory-group-heading");
        heading.append(node("h3","",`Türchen ${day} · ${all.filter(i=>store.isFound(i.id)).length}/${all.length}`));
        const open=node("button","hunt-text-button","Rätsel ansehen");open.type="button";open.addEventListener("click",()=>window.dispatchEvent(new CustomEvent("advent:open",{detail:{day,invoker:open}})));heading.append(open);section.append(heading);
        const list=node("div","inventory-cards");section.append(list);groups.append(section);
        const ordered=day===10?store.order().map(id=>selected.find(i=>i.id===id)).filter(Boolean):selected;
        for(const meta of ordered) {
          const known=store.isFound(meta.id),card=node(known?"button":"div",`inventory-card${known?" is-known":" is-unknown"}`);card.dataset.inventoryItem=meta.id;
          if(known) {
            const payload=await readItem(meta.id);if(current!==version)return;
            card.type="button";card.append(art(meta.type,payload),node("strong","",payload?.content?.name||label(meta)),node("span","hunt-small","Gefunden · Hinweis ansehen"));
            card.addEventListener("click",()=>ui.openItem(meta.id,card));
          } else {card.append(art(meta.type),node("strong","","?"),node("span","hunt-small",`${label(meta)} · noch nicht gefunden`));}
          list.append(card);
        }
      }
      if(!groups.children.length)groups.append(node("p","hunt-small","Für diesen Filter gibt es noch keine Gegenstände."));
    }
    filter.addEventListener("change",render);store.subscribe(event=>{if(event.detail.reason!=="order")render();});render();
  }
  window.KRLAdventPuzzles=Object.freeze({mount});inventory();
})();
