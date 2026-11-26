/* Central KRL season settings. Test dates belong only in the developer tools. */
(() => {
  const CHRISTMAS_ENABLED = true;
  const ADVENT_YEAR = 2026;
  globalThis.KRL_CONFIG = Object.freeze({
    christmasEnabled: CHRISTMAS_ENABLED,
    adventYear: ADVENT_YEAR,
    adventTimeZone: "Europe/Berlin",
  });
  if (typeof document !== "undefined") {
    document.documentElement.classList.add("js");
    if (CHRISTMAS_ENABLED) document.documentElement.classList.add("christmas-on");
  }
})();
