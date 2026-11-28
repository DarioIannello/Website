/* Central KRL season settings, including the optional Advent demo mode. */
(() => {
  const CHRISTMAS_ENABLED = true;
  const ADVENT_YEAR = 2026;
  const ADVENT_UNLOCK_ALL = false; // true = Demo: alle Türchen und Fundobjekte; false = Freigabe nach Datum
  globalThis.KRL_CONFIG = Object.freeze({
    christmasEnabled: CHRISTMAS_ENABLED,
    adventYear: ADVENT_YEAR,
    adventUnlockAll: ADVENT_UNLOCK_ALL,
    adventTimeZone: "Europe/Berlin",
  });
  if (typeof document !== "undefined") {
    document.documentElement.classList.add("js");
    if (CHRISTMAS_ENABLED)
      document.documentElement.classList.add("christmas-on");
  }
})();
