"use strict";

// ===== Light o Dark mode (tinatandaan sa browser mo) =====
const pref = (k) => {
  try {
    return localStorage.getItem("vra." + k);
  } catch (e) {
    return null;
  }
};
const setPref = (k, v) => {
  try {
    localStorage.setItem("vra." + k, v);
  } catch (e) {
    /* storage blocked */
  }
};
let theme = pref("theme") === "dark" ? "dark" : "light";
function look() {
  document.documentElement.dataset.theme = theme;
}
look();
