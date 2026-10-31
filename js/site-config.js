/* KRL: zentraler Saison-Schalter und Adventsjahr. Nur diese Werte ändern. */
(() => {
  const CHRISTMAS_ENABLED = true;
  const ADVENT_YEAR = 2026;

  globalThis.KRL_CONFIG = Object.freeze({
    christmasEnabled: CHRISTMAS_ENABLED,
    adventYear: ADVENT_YEAR,
    adventTimeZone: "Europe/Berlin",
  });
  if (typeof document !== "undefined") document.documentElement.classList.add("js");
  // Runs in the head, before paint. No seasonal class is left in normal mode.
  if (CHRISTMAS_ENABLED && typeof document !== "undefined") {
    document.documentElement.classList.add("christmas-on");
  }
})();
