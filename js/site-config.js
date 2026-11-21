/* KRL: Saison- und Kalender-Einstellungen an einer Stelle. */
(() => {
  const CHRISTMAS_ENABLED = true; // false = keine weihnachtliche Gestaltung, keine Adventskalender-Funktionalität
  const ADVENT_YEAR = 2026;
  const ADVENT_UNLOCK_ALL = false; // false = täglich ab dem 1. Dezember freischalten
  const ADVENT_ANSWER_FORM_URL = ""; // Später vollständigen HTTPS-Link zu Google Forms eintragen

  globalThis.KRL_CONFIG = Object.freeze({
    christmasEnabled: CHRISTMAS_ENABLED,
    adventYear: ADVENT_YEAR,
    adventTimeZone: "Europe/Berlin",
    adventUnlockAll: ADVENT_UNLOCK_ALL,
    adventAnswerFormUrl: ADVENT_ANSWER_FORM_URL,
  });
  if (typeof document !== "undefined") document.documentElement.classList.add("js");
  // Runs in the head, before paint. No seasonal class is left in normal mode.
  if (CHRISTMAS_ENABLED && typeof document !== "undefined") {
    document.documentElement.classList.add("christmas-on");
  }
})();
