/* Small shared DOM/illustration primitives. Payloads are always treated as text. */
(() => {
  "use strict";
  const store=window.KRLHunt;
  if(!store)return;
  const names={gift:"Weihnachtsgeschenk",ornament:"Weihnachtskugel",pedal:"Bremspedal",paper:"Strategiefragment",letter:"Weihnachtsbrief",microphone:"Goldenes Mikrofon",usb:"Telemetriepaket",radio:"Funkgerät","historic-cup":"Historischer Siegerpokal",finale:"Goldenes Weihnachtsgeschenk"};
  function node(tag,className="",text="") {
    const el=document.createElement(tag);if(className)el.className=className;if(text)el.textContent=text;return el;
  }
  function art(kind,entry=null) {
    if(kind==="finale"&&entry)kind="gold-gift";
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 160 120");svg.setAttribute("class","hunt-art");
    svg.setAttribute("aria-hidden","true");svg.setAttribute("focusable","false");
    const use=document.createElementNS(svg.namespaceURI,"use");
    use.setAttribute("href",`/resources/illustrations/advent-hunt.svg#${/^[a-z0-9-]+$/.test(kind)?kind:"gift"}`);svg.append(use);
    if(entry?.color&&/^#[0-9a-f]{6}$/i.test(entry.color))svg.style.setProperty("--item-color",entry.color);
    if(kind==="ornament"&&entry?.content?.name) {
      const plate=document.createElementNS(svg.namespaceURI,"rect");
      for(const [k,v] of Object.entries({x:37,y:58,width:86,height:25,rx:6,fill:"#142c34"}))plate.setAttribute(k,String(v));
      const name=document.createElementNS(svg.namespaceURI,"text");
      for(const [k,v] of Object.entries({x:80,y:75,"text-anchor":"middle","font-family":"sans-serif","font-weight":700,"font-size":entry.content.name.length>10?10:12,fill:"#fff1d1"}))name.setAttribute(k,String(v));
      name.textContent=entry.content.name;svg.append(plate,name);
      // Three restrained patterns distinguish similarly sized finds.
      if(entry.pattern==="star"){
        const star=document.createElementNS(svg.namespaceURI,"path");star.setAttribute("d","m80 32 2 5 6 1-4 3 1 6-5-3-5 3 1-6-4-3 6-1Z");star.setAttribute("fill","#f1deb3");svg.append(star);
      }
      if(entry.pattern==="snow"){
        const snow=document.createElementNS(svg.namespaceURI,"path");snow.setAttribute("d","M80 32v17m-7-13 14 9m0-9-14 9");snow.setAttribute("stroke","#f1deb3");snow.setAttribute("stroke-width","2");svg.append(snow);
      }
    }
    return svg;
  }
  function progress(found,total,label) {
    const wrap=node("div","hunt-progress");const value=node("progress");
    value.max=Math.max(total,1);value.value=found;value.setAttribute("aria-label",label);
    wrap.append(value,node("span","",label));return wrap;
  }
  const dialog=node("dialog","hunt-detail-dialog");dialog.id="hunt-detail-dialog";
  dialog.setAttribute("aria-labelledby","hunt-detail-title");
  const close=node("button","hunt-close","×");close.type="button";close.setAttribute("aria-label","Hinweis schließen");
  const heading=node("h2","","Gefundener Hinweis");heading.id="hunt-detail-title";heading.tabIndex=-1;
  const body=node("div","hunt-detail-body");
  dialog.append(close,heading,body);document.body.append(dialog);
  let invoker,toastTimer;
  close.addEventListener("click",()=>dialog.close());
  dialog.addEventListener("close",()=>{
    const fallback=document.getElementById("inventory-title")||document.querySelector("main");
    const target=invoker?.isConnected?invoker:fallback;
    ([...document.querySelectorAll("dialog[open]")].at(-1)||document.body).append(toast);
    if(target){if(!target.hasAttribute("tabindex")&&target===fallback)target.tabIndex=-1;target.focus({preventScroll:true});}
  });
  dialog.addEventListener("click",event=>{
    const r=dialog.getBoundingClientRect();
    if(event.target===dialog&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))dialog.close();
  });
  const toast=node("div","hunt-toast");toast.setAttribute("role","status");toast.setAttribute("aria-live","polite");toast.hidden=true;document.body.append(toast);
  function notify(text,kind="gift") {
    clearTimeout(toastTimer);toast.replaceChildren(art(kind),node("span","",text));([...document.querySelectorAll("dialog[open]")].at(-1)||document.body).append(toast);toast.hidden=false;
    toastTimer=setTimeout(()=>{toast.hidden=true;},6000);
  }
  function describeItem(entry,target) {
    target.append(art(entry.type,entry));
    const content=entry.content||{};
    if(content.name)target.append(node("p","hunt-item-name",content.name));
    if(content.outline&&["map01","map02"].includes(content.outline)) {
      const figure=node("figure","hunt-outline");const image=art(content.outline);
      image.removeAttribute("aria-hidden");image.setAttribute("role","img");image.setAttribute("aria-label","Unbeschrifteter Streckenumriss");
      figure.append(image,node("figcaption","","Gefundener Streckenumriss – ohne Namen und Länderflagge."));target.append(figure);
    }
    if(Array.isArray(content.letters)){
      const letters=node("div","hunt-letter-column");letters.setAttribute("aria-label","Buchstaben des Fragments");
      content.letters.forEach(letter=>letters.append(node("span","",letter)));target.append(letters);
    }
    if(content.cipher)target.append(node("code","hunt-cipher",content.cipher));
    if(content.label)target.append(node("p","hunt-stamp",content.label));
    if(content.text)target.append(node("p","hunt-clue-text",content.text));
  }
  async function openItem(id,from) {
    if(!store.isFound(id))return;
    try {
      const entry=await store.loadItem(id);invoker=from;heading.textContent=names[entry.type]||"Gefundener Hinweis";dialog.dataset.kind=entry.type;
      body.replaceChildren();describeItem(entry,body);
      const group=store.catalog.items.filter(i=>i.day===entry.day), count=group.filter(i=>store.isFound(i.id)).length;
      body.append(node("p","hunt-small",`Türchen ${entry.day} · ${count} von ${group.length} Gegenständen gesammelt`));
      const link=node("a","hunt-text-link","Dein Weihnachtsinventar ansehen →");link.href="/weihnachtskalender#weihnachtsinventar";body.append(link);
      if(!dialog.open)dialog.showModal();if(!toast.hidden)dialog.append(toast);heading.focus();
    } catch(error){notify(error.message);}
  }
  window.KRLAdventUI=Object.freeze({node,art,names,progress,notify,describeItem,openItem});
})();
