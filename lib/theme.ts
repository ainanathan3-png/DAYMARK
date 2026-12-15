import { STORAGE_KEY } from "./tracker.ts";

// Runs in <head> before first paint so a saved dark theme never flashes light.
// Unreadable storage falls through to the default; the app reports that error after it loads.
export const themeScript = `(function () {
  var theme = "system";
  try {
    theme = JSON.parse(localStorage.getItem("${STORAGE_KEY}")).settings.theme;
  } catch (error) {}
  var dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
})();`;
