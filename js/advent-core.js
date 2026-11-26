/* Date/content rules shared by the browser and dependency-free tests. */
((root, factory) => {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.KRLAdvent = api;
})(globalThis, () => {
  "use strict";
  function calendarState(now, year, timeZone = "Europe/Berlin", unlockAll = false) {
    if (!Number.isInteger(year) || year < 2000 || year > 9999) throw new RangeError("Invalid advent year");
    const parts = new Intl.DateTimeFormat("en-GB", {timeZone, year:"numeric", month:"2-digit", day:"2-digit"}).formatToParts(now);
    const get = name => Number(parts.find(part => part.type === name).value);
    const currentYear=get("year"), month=get("month"), day=get("day");
    const unlocked = unlockAll === true ? 24 : currentYear > year ? 24 : currentYear < year || month < 12 ? 0 : Math.min(day,24);
    return Object.freeze({unlocked,year:currentYear,month,day,stamp:currentYear+"-"+month+"-"+day});
  }
  function huntActive(state, year, unlockAll = false) { return unlockAll === true || (state.year === year && state.month === 12 && state.day <= 24); }
  function readOpened(raw) {
    try { const a=JSON.parse(raw); return new Set(Array.isArray(a) ? a.filter(d=>Number.isInteger(d)&&d>=1&&d<=24) : []); }
    catch { return new Set(); }
  }
  function readFound(raw, items) {
    try { const a=JSON.parse(raw), valid=new Set(items.map(i=>i.id)); return new Set(Array.isArray(a) ? a.filter(id=>typeof id==="string"&&valid.has(id)) : []); }
    catch { return new Set(); }
  }
  function readOrder(raw, ids) {
    try { const a=JSON.parse(raw); if (Array.isArray(a)&&a.length===ids.length&&new Set(a).size===ids.length&&a.every(id=>ids.includes(id))) return a; }
    catch { /* Optional UI state. */ }
    return ids.length === 3 ? [ids[2],ids[0],ids[1]] : [...ids].reverse();
  }
  function answerFormUrl(value) {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
      const u=new URL(value.trim());
      const google = (u.hostname === "forms.gle" && u.pathname.length>1) ||
        (u.hostname === "docs.google.com" && /^\/forms\//.test(u.pathname));
      return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&google ? u.href : "";
    } catch { return ""; }
  }
  function questionFor(questions, day) {
    const e=Array.isArray(questions)?questions.find(q=>q?.day===day):null;
    const question=typeof e?.question==="string"?e.question.trim():"";
    return {question,ready:Boolean(question)};
  }
  return Object.freeze({calendarState,huntActive,readOpened,readFound,readOrder,answerFormUrl,questionFor});
});
