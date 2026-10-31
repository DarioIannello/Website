/* Pure calendar rules, shared by the browser and dependency-free Node tests. */
((root, factory) => {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.KRLAdvent = api;
})(globalThis, () => {
  "use strict";

  function calendarState(now, year, timeZone = "Europe/Berlin") {
    if (!Number.isInteger(year) || year < 2000 || year > 9999) {
      throw new RangeError("Invalid advent year");
    }
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(now);
    const get = (name) => Number(parts.find((part) => part.type === name).value);
    const currentYear = get("year");
    const month = get("month");
    const day = get("day");
    const unlocked = currentYear > year ? 24 :
      currentYear < year || month < 12 ? 0 : Math.min(day, 24);
    return Object.freeze({ unlocked, year: currentYear, month, day,
      stamp: `${currentYear}-${month}-${day}` });
  }

  function readOpened(raw) {
    try {
      const values = JSON.parse(raw);
      return new Set(Array.isArray(values) ? values.filter((day) =>
        Number.isInteger(day) && day >= 1 && day <= 24) : []);
    } catch {
      return new Set();
    }
  }

  function questionFor(questions, day) {
    const entry = Array.isArray(questions) ? questions.find((item) => item?.day === day) : null;
    const question = typeof entry?.question === "string" ? entry.question.trim() : "";
    const options = Array.isArray(entry?.options) ? entry.options.filter((option) =>
      typeof option === "string" && option.trim()).map((option) => option.trim()) : [];
    const type = entry?.type === "free-text" ? "free-text" : "multiple-choice";
    return { question, options, type,
      ready: Boolean(question && (type === "free-text" || options.length >= 2)) };
  }

  return Object.freeze({ calendarState, readOpened, questionFor });
});
