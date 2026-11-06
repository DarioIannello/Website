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

  // Saison 2: sieben Dienstagstermine mit jeweils zwei Rennen.
  // Sonderformate werden zusammen mit dem jeweiligen Rennen gepflegt.
  // image = Streckenbild, flagImage = Flaggenbild; beide Pfade je Rennen austauschbar.
  // flag bleibt als Emoji-Fallback erhalten, falls flagImage entfernt wird.
  const events = [
    { date: "10.11.2026", isoDate: "2026-11-10", races: [
      { location: "Barcelona", scene: "desert", flag: "🇪🇸", image: "/resources/pictures/f1-manager/tracks/barcelona.webp", flagImage: "/resources/pictures/f1-manager/flags/es.webp" },
      { location: "China", scene: "city", flag: "🇨🇳", image: "/resources/pictures/f1-manager/tracks/china.webp", flagImage: "/resources/pictures/f1-manager/flags/cn.webp", special: "Sprint" },
    ] },
    { date: "17.11.2026", isoDate: "2026-11-17", races: [
      { location: "Jeddah", scene: "night", flag: "🇸🇦", image: "/resources/pictures/f1-manager/tracks/jeddah.webp", flagImage: "/resources/pictures/f1-manager/flags/sa.webp" },
      { location: "Ungarn", scene: "green", flag: "🇭🇺", image: "/resources/pictures/f1-manager/tracks/ungarn.webp", flagImage: "/resources/pictures/f1-manager/flags/hu.webp" },
    ] },
    { date: "24.11.2026", isoDate: "2026-11-24", races: [
      { location: "Bahrain", scene: "night", flag: "🇧🇭", image: "/resources/pictures/f1-manager/tracks/bahrain.webp", flagImage: "/resources/pictures/f1-manager/flags/bh.webp", special: "Sprint" },
      { location: "Bahrain Outdoor", scene: "night", flag: "🇧🇭", image: "/resources/pictures/f1-manager/tracks/bahrain-outdoor.webp", flagImage: "/resources/pictures/f1-manager/flags/bh.webp" },
    ] },
    { date: "01.12.2026", isoDate: "2026-12-01", races: [
      { location: "Imola", scene: "green", flag: "🇮🇹", image: "/resources/pictures/f1-manager/tracks/imola.webp", flagImage: "/resources/pictures/f1-manager/flags/it.webp" },
      { location: "Monza", scene: "city", flag: "🇮🇹", image: "/resources/pictures/f1-manager/tracks/monza.webp", flagImage: "/resources/pictures/f1-manager/flags/it.webp", special: "Sprint" },
    ] },
    { date: "08.12.2026", isoDate: "2026-12-08", races: [
      { location: "Texas", scene: "desert", flag: "🇺🇸", image: "/resources/pictures/f1-manager/tracks/texas.webp", flagImage: "/resources/pictures/f1-manager/flags/us.webp" },
      { location: "Mexiko", scene: "green", flag: "🇲🇽", image: "/resources/pictures/f1-manager/tracks/mexiko.webp", flagImage: "/resources/pictures/f1-manager/flags/mx.webp" },
    ] },
    { date: "15.12.2026", isoDate: "2026-12-15", races: [
      { location: "Kalinago Circuit", scene: "sunset", flag: "🇩🇲", image: "/resources/pictures/f1-manager/tracks/kalinago.webp", flagImage: "/resources/pictures/f1-manager/flags/dm.webp" },
      { location: "Abu Dhabi", scene: "night", flag: "🇦🇪", image: "/resources/pictures/f1-manager/tracks/abu-dhabi.webp", flagImage: "/resources/pictures/f1-manager/flags/ae.webp", special: "Sprint" },
    ] },
    { date: "22.12.2026", isoDate: "2026-12-22", races: [
      { location: "Frankreich", scene: "green", flag: "🇫🇷", image: "/resources/pictures/f1-manager/tracks/frankreich.webp", flagImage: "/resources/pictures/f1-manager/flags/fr.webp" },
      { location: "Brasilien", scene: "finale", flag: "🇧🇷", image: "/resources/pictures/f1-manager/tracks/brasilien.webp", flagImage: "/resources/pictures/f1-manager/flags/br.webp", special: "Doppelte Punkte" },
    ] },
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
    const cards = events.flatMap((event, eventIndex) => event.races.map((race, raceIndex) => {
      const card = element("article", "manager-race-card manager-race-card--" + race.scene);
      const scene = element("div", "manager-race-scene");
      scene.setAttribute("aria-hidden", "true");
      if (race.image) {
        const photo = element("img", "manager-race-photo");
        photo.src = race.image;
        photo.alt = "";
        photo.width = 320;
        photo.height = 180;
        photo.loading = "lazy";
        photo.decoding = "async";
        scene.append(photo);
      }

      const number = element("span", "manager-race-number", String(eventIndex * 2 + raceIndex + 1));
      const flag = element("span", "manager-race-flag");
      flag.setAttribute("aria-hidden", "true");
      if (race.flagImage) {
        const flagPhoto = element("img", "manager-race-flag-image");
        flagPhoto.src = race.flagImage;
        flagPhoto.alt = "";
        flagPhoto.width = 48;
        flagPhoto.height = 29;
        flag.append(flagPhoto);
      } else {
        flag.textContent = race.flag || "";
      }

      const date = element("time", "manager-race-date", event.date.slice(0, 5).replace(/^0/, ""));
      date.dateTime = event.isoDate;

      const name = element("h3", "manager-race-name", race.location);
      card.append(scene, number, flag, date, name);

      if (race.special === "Sprint") {
        card.append(element("span", "manager-race-sprint", "SPRINT"));
      } else if (race.special === "Doppelte Punkte") {
        card.append(element("span", "manager-race-finale-label", "🏆 DOPPELTE PUNKTE 🏆"));
      }
      return card;
    }));

    const finish = element("div", "manager-calendar-finish");
    finish.setAttribute("aria-hidden", "true");
    finish.append(element("span", "", "KRL F1 Manager"), element("strong", "", "SEASON 2"));
    calendar.replaceChildren(...cards, finish);
  }
})();
