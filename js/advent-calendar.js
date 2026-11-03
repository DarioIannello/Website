/* Accessible UI; dates and public question configuration live separately. */
(() => {
  "use strict";
  const grid = document.getElementById("advent-grid");
  if (!grid || !window.KRLAdvent || !window.KRL_CONFIG) return;
  const { calendarState, readOpened, questionFor, answerFormUrl } = window.KRLAdvent;
  const { adventYear: year, adventTimeZone: timeZone } = window.KRL_CONFIG;
  const getCalendarState = () => calendarState(new Date(), year, timeZone,

///IMPORTANT: The following code is part of the advent calendar feature and is designed to be accessible and user-friendly. It manages the state of the advent calendar, including which doors are unlocked based on the current date and user interactions. The code also handles displaying questions for each day and managing local storage for opened doors.


    window.KRL_CONFIG.adventUnlockAll === false);

  const formUrl = answerFormUrl(window.KRL_CONFIG.adventAnswerFormUrl);
  document.querySelectorAll("[data-advent-year]").forEach((el) => { el.textContent = String(year); });
  const unlockNote = document.getElementById("advent-unlock-note");
  if (unlockNote) unlockNote.textContent = window.KRL_CONFIG.adventUnlockAll
    ? "Alle 24 Türchen sind aktuell freigeschaltet. Du kannst jede Frage ansehen."
    : "Jeden Tag ab Mitternacht deutscher Zeit wird ein weiteres Türchen verfügbar.";
  const status = document.getElementById("advent-status");
  const progress = document.getElementById("advent-progress");
  const dialog = document.getElementById("advent-dialog");
  const title = document.getElementById("advent-dialog-title");
  const content = document.getElementById("advent-question");
  const date = document.getElementById("advent-dialog-date");
  const close = dialog.querySelector(".advent-close");
  const storageKey = `krl:advent:${year}:opened`;
  let opened = new Set();
  let timer;
  let opening;
  let invoker;
  let stamp;
  try { opened = readOpened(localStorage.getItem(storageKey)); } catch { /* Storage is optional. */ }

  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  };
  const icon = (id) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(svg.namespaceURI, "use");
    use.setAttribute("href", `/resources/illustrations/ui-icons.svg#${id}`);
    svg.append(use);
    return svg;
  };

  function showQuestion(day) {
    // Recheck real date before showing content, including after a clock change.
    if (day > getCalendarState().unlocked) return;
    const entry = questionFor(window.ADVENT_QUESTIONS, day);
    title.textContent = `Dein ${day}. Türchen`;
    date.textContent = `${day}. Dezember ${year} · KRL Community`;
    content.replaceChildren();
    if (!entry.ready) {
      content.append(node("p", "advent-placeholder", "Die Überraschung für dieses Türchen wird noch vorbereitet."));
      content.append(node("p", "advent-muted", "Schau später noch einmal vorbei. Schön, dass du dabei bist!"));
    } else {
      // Only the question is public. Answers belong in a separate service.
      content.append(node("p", "advent-question-text", entry.question));
      if (formUrl) {
        const link = node("a", "advent-answer-link", "Antwort im externen Formular abgeben ↗");
        link.href = formUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        content.append(link);
        content.append(node("p", "advent-muted",
          "Die Antwort wird außerhalb dieser Webseite abgegeben. Hier werden keine Antworten gespeichert."));
      } else {
        content.append(node("p", "advent-muted",
          "Die Antwortabgabe erfolgt separat. Der Link zum Formular wird hier ergänzt, sobald er bereitsteht."));
      }
    }
    if (!dialog.open) dialog.showModal();
    title.focus();
  }

  const doors = Array.from({ length: 24 }, (_, index) => {
    const day = index + 1;
    const button = node("button", `advent-door advent-door--${day % 4}`);
    button.type = "button";
    button.dataset.day = String(day);
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-controls", "advent-dialog");
    const reveal = node("span", "advent-reveal");
    reveal.setAttribute("aria-hidden", "true");
    const logo = node("img");
    logo.src = "/resources/optimized/KRL_Community4-160.webp";
    logo.alt = "";
    logo.width = 64;
    logo.height = 64;
    logo.loading = "lazy";
    reveal.append(node("span", "advent-reveal-day", String(day).padStart(2, "0")), logo, node("span", "", "FÜR DICH"));
    const face = node("span", "advent-door-face");
    face.setAttribute("aria-hidden", "true");
    face.append(node("span", "advent-door-kicker", day === 24 ? "DAS FINALE" : "DEZEMBER"),
      node("span", "advent-door-number", String(day)), icon(day === 24 ? "star" : "gift"));
    const label = node("span", "advent-door-state");
    button.append(reveal, face, label);
    button.addEventListener("click", () => {
      const state = getCalendarState();
      update();
      if (day > state.unlocked) {
        status.textContent = `Vorfreude gehört dazu: Dieses Türchen öffnet sich erst am ${day}. Dezember ${year}!`;
        return;
      }
      if (dialog.open || opening) return;
      invoker = button;
      button.classList.add("is-opened");
      opened.add(day);
      try { localStorage.setItem(storageKey, JSON.stringify([...opened].sort((a, b) => a - b))); } catch { /* Continue without storage. */ }
      update();
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      opening = setTimeout(() => { opening = null; showQuestion(day); }, reduced ? 0 : 400);
    });
    grid.append(button);
    return button;
  });

  function update() {
    const state = getCalendarState();
    doors.forEach((door, index) => {
      const day = index + 1;
      const locked = day > state.unlocked;
      const visited = !locked && opened.has(day);
      door.classList.toggle("is-locked", locked);
      door.classList.toggle("is-opened", visited);
      door.setAttribute("aria-disabled", String(locked));
      door.setAttribute("aria-label", `${day}. Dezember ${year} – ${locked ? "noch gesperrt" : visited ? "bereits geöffnet, erneut ansehen" : "Türchen öffnen"}`);
      const label = door.querySelector(".advent-door-state");
      label.replaceChildren(icon(locked ? "lock" : visited ? "check" : "key"),
        document.createTextNode(locked ? `Ab ${day}.12.` : visited ? "Erneut ansehen" : "Öffnen"));
    });
    const visited = [...opened].filter((day) => day <= state.unlocked).length;
    progress.textContent = `${state.unlocked} von 24 verfügbar · ${visited} geöffnet`;
    if (stamp !== state.stamp) {
      stamp = state.stamp;
      status.textContent = state.unlocked === 0 ? `Die Vorfreude läuft. Am 1. Dezember ${year} geht es los!` :
        state.unlocked === 24 ? "Alle 24 Türchen sind für dich geöffnet. Viel Freude beim Entdecken!" :
          `Heute ist der ${state.day}. Dezember. Die Türchen 1 bis ${state.unlocked} warten auf dich.`;
    }
  }

  function schedule() {
    clearTimeout(timer);
    update();
    // Align with the next minute, including Berlin midnight; no busy polling.
    timer = setTimeout(schedule, 60000 - Date.now() % 60000);
  }
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  dialog.addEventListener("close", () => invoker?.focus({ preventScroll: true }));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearTimeout(timer);
    else schedule();
  });
  window.addEventListener("focus", schedule);
  window.addEventListener("pagehide", () => { clearTimeout(timer); clearTimeout(opening); });
  window.addEventListener("pageshow", schedule);
  schedule();
})();
