/* Read-only view of the official-calendar snapshot created by GitHub Actions. */
(() => {
  const root = document.getElementById("endurance-events");
  const note = document.getElementById("endurance-event-note");
  if (!root) return;

  const formatDate = (iso, options = { day: "numeric", month: "short" }) => {
    const date = new Date(iso + "T12:00:00Z");
    return new Intl.DateTimeFormat("de-DE", { ...options, timeZone: "UTC" }).format(date);
  };
  const node = (tag, className, value) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value) el.textContent = value;
    return el;
  };
  const empty = (message) => {
    root.replaceChildren(node("div", "e-event-empty", message));
  };

  fetch("/data/endurance-events.json", { cache: "no-cache" })
    .then((response) => {
      if (!response.ok) throw new Error("Kalender nicht erreichbar");
      return response.json();
    })
    .then((data) => {
      if (!Array.isArray(data.events)) throw new Error("Ungültige Kalenderdaten");
      const today = new Date();
      const cutoff = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
      const events = data.events
        .filter((event) => /^\d{4}-\d{2}-\d{2}$/.test(event.end_date) &&
          new Date(event.end_date + "T23:59:59Z") >= cutoff)
        .sort((a, b) => a.start_date.localeCompare(b.start_date));

      if (!events.length) {
        empty("Aktuell sind keine weiteren Special Events veröffentlicht. Neue Termine werden hier ergänzt, sobald sie offiziell angekündigt sind.");
      } else {
        const cards = events.map((event) => {
          const card = node("article", "e-event-card");
          const date = node("div", "e-event-date");
          date.append(node("span", "e-event-day", formatDate(event.start_date, { day: "2-digit" })));
          date.append(node("span", "e-event-month", formatDate(event.start_date, { month: "short", year: "numeric" })));
          const content = node("div", "e-event-content");
          content.append(node("span", "e-event-kicker", "LMU · Special Event"));
          content.append(node("h3", "", event.title));
          content.append(node("p", "e-event-window",
            "Geplantes Wochenende: " + formatDate(event.start_date) + " – " + formatDate(event.end_date)));
          const classes = node("div", "e-event-classes");
          (event.classes || []).forEach((item) => classes.append(node("span", "", item)));
          content.append(classes);
          content.append(node("p", "e-event-unconfirmed", "Genaue Renntage und Startzeiten folgen offiziell."));
          const link = node("a", "e-event-link", "Eventdetails ↗");
          link.href = typeof event.source === "string" && event.source.startsWith("https://lemansultimate.com/")
            ? event.source
            : "https://lemansultimate.com/";
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          content.append(link);
          card.append(date, content);
          return card;
        });
        root.replaceChildren(...cards);
      }
      if (note) note.textContent = "Die Termine sind aus dem offiziellen Kalender abgeleitete Wochenend-Fenster (Freitag–Sonntag), keine bestätigten Rennstarts. Bitte die exakten Startzeiten vor der Anmeldung bei Le Mans Ultimate / RaceControl prüfen.";
    })
    .catch(() => {
      empty("Die automatischen Eventdaten sind gerade nicht verfügbar. Bitte prüfe die aktuellen Termine direkt im verlinkten offiziellen Kalender.");
      if (note) note.textContent = "Es wurden keine veralteten Termine als bestätigt angezeigt.";
    });
})();
