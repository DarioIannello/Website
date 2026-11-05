/* F1 Manager: Saison- und Aufstellungsdaten hier zentral pflegen.
   Leere Team-/Fahrerfelder bleiben bewusst als "noch offen" gekennzeichnet.
   Trage nach Bestätigung die echten Namen in die jeweiligen Datensätze ein. */
(() => {
  "use strict";
  // Team- und Fahrernamen aus der bereitgestellten Designvorlage.
  // Alle Angaben inklusive Nummern können hier direkt geändert werden.
  const teams = [
    { team: "McLaren", color: "#ef8d35", logo: "/resources/pictures/general/f1teams/MCLAREN_NEW.png", drivers: [{ name: "Pascal Eifel", number: "43" }, { name: "Max Koopmann", number: "80" }] },
    { team: "Audi", color: "#e33b30", logo: "/resources/pictures/general/f1teams/AUDI.png", drivers: [{ name: "Dominik Vlembo", number: "41" }, { name: "Jan Odermatt", number: "26" }] },
    { team: "Aston Martin", color: "#398b83", logo: "/resources/pictures/general/f1teams/ASTON%20MARTIN%20TRANSPARENT.png", drivers: [{ name: "Andre Snizek", number: "1" }, { name: "Paul Alaric", number: "34" }] },
    { team: "Mercedes", color: "#49c5bc", logo: "/resources/pictures/general/f1teams/MERCEDESTRANSPARENTNEW.png", drivers: [{ name: "Luis Klein", number: "95" }, { name: "Fabian Schuster", number: "11" }] },
    { team: "Red Bull", color: "#4064a7", logo: "/resources/pictures/general/f1teams/RED%20BULL_NEW.png", drivers: [{ name: "Mexx Müller", number: "19" }, { name: "Marvin Mietzner", number: "27" }] },
    { team: "Ferrari", color: "#c93438", logo: "/resources/pictures/general/f1teams/FERRARI.png", drivers: [{ name: "Andreas Lehmann", number: "93" }, { name: "Jannik Bauer", number: "33" }] },
    { team: "Haas", color: "#aeb7c2", logo: "/resources/pictures/general/f1teams/HAAS.png", drivers: [{ name: "Jan Kling", number: "67" }, { name: "Max Dittmaier", number: "99" }] },
    { team: "Porsche", color: "#876ba4", logo: "/resources/pictures/general/f1teams/Porsche-Logo.png", drivers: [{ name: "Lino Hermann", number: "12" }, { name: "Justin Juracai", number: "16" }] },
    { team: "Renault", color: "#d1b44a", logo: "/resources/pictures/general/f1teams/renault.png", drivers: [{ name: "Bjarne Schnepel", number: "84" }, { name: "Pascal Sonnenberg", number: "97" }] },
    { team: "Williams", color: "#4c80c9", logo: "/resources/pictures/general/f1teams/WILLIAMS_NEW.png", drivers: [{ name: "Noah Stark", number: "29" }, { name: "Maik Lehmberg", number: "4" }] },
    { team: "BOD", color: "#b6a64c", logo: "/resources/pictures/general/f1teams/byd-logo.png", drivers: [{ name: "Lewis Hamilton", number: "44" }, { name: "Max Verstappen", number: "56" }] },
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
    const cards = teams.map((team) => {
      const card = element("article", "manager-team-card");
      card.style.setProperty("--team-color", team.color);
      const brand = element("div", "manager-team-brand");
      if (team.logo) {
        const logo = element("img");
        logo.src = team.logo;
        logo.alt = "";
        logo.width = 84;
        logo.height = 56;
        logo.loading = "lazy";
        logo.decoding = "async";
        brand.append(logo);
      }
      brand.append(element("h3", "", team.team));
      const drivers = element("ol", "manager-drivers");
      team.drivers.forEach((driver) => {
        const name = (driver.name || "").trim();
        const parts = name.split(/\s+/).filter(Boolean);
        const surname = parts.pop() || "OFFEN";
        const first = parts.join(" ") || "Fahrer";
        const item = element("li", name ? "" : "is-pending");
        item.append(
          element("span", "manager-driver-first", first),
          element("strong", "manager-driver-last", surname.toLocaleUpperCase("de")),
          element("b", "manager-driver-number", driver.number || "—")
        );
        drivers.append(item);
      });
      card.append(brand, drivers);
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
