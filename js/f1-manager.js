/* F1 Manager: Saison- und Aufstellungsdaten hier zentral pflegen.
   Leere Team-/Fahrerfelder bleiben bewusst als "noch offen" gekennzeichnet.
   Trage nach Bestätigung die echten Namen in die jeweiligen Datensätze ein. */
(() => {
  "use strict";
  const teams = [
    { name: "", drivers: ["", ""] },
    { name: "", drivers: ["", ""] },
    { name: "", drivers: ["", ""] },
    { name: "", drivers: ["", ""] },
    { name: "", drivers: ["", ""] },
    { name: "", drivers: ["", ""] },
    { name: "", drivers: ["", ""] },
    { name: "", drivers: ["", ""] },
    { name: "", drivers: ["", ""] },
    { name: "", drivers: ["", ""] },
    { name: "", drivers: ["", ""] },
  ];

  // 7 Events à 2 Rennen = 14 Rennen. Weitere Strecken/Daten folgen.
  const events = [
    { location: "Australien", date: "" },
    { location: "Japan", date: "" },
    { location: "", date: "" },
    { location: "", date: "" },
    { location: "", date: "" },
    { location: "", date: "" },
    { location: "", date: "" },
  ];

  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const lineup = document.getElementById("manager-lineup");
  if (lineup) {
    const cards = teams.map((team, index) => {
      const card = element("article", "manager-team-card");
      const top = element("div", "manager-team-top");
      top.append(element("span", "manager-slot", `GRID / ${String(index + 1).padStart(2, "0")}`));
      top.append(element("span", "manager-status", team.name ? "Bestätigt" : "Noch offen"));
      const title = element("h3", "", team.name || `Teamplatz ${String(index + 1).padStart(2, "0")}`);
      const drivers = element("ol", "manager-drivers");
      (team.drivers || []).forEach((name, driverIndex) => {
        const item = element("li", name ? "" : "is-pending");
        item.append(element("span", "manager-driver-number", String(driverIndex + 1).padStart(2, "0")));
        item.append(element("span", "", name || "Fahrer wird bekanntgegeben"));
        drivers.append(item);
      });
      card.append(top, title, drivers);
      return card;
    });
    lineup.replaceChildren(...cards);
  }

  const calendar = document.getElementById("manager-calendar");
  if (calendar) {
    const cards = events.map((event, index) => {
      const card = element("article", "manager-event-card");
      const top = element("div", "manager-event-top");
      top.append(element("span", "", `EVENT ${String(index + 1).padStart(2, "0")}`));
      top.append(element("span", "", event.date || "TERMIN FOLGT"));
      card.append(top, element("h3", "", event.location || "Strecke folgt"));
      const races = element("div", "manager-races");
      races.append(element("span", "", `Rennen ${index * 2 + 1}`));
      races.append(element("span", "", `Rennen ${index * 2 + 2}`));
      card.append(races);
      return card;
    });
    calendar.replaceChildren(...cards);
  }
})();
