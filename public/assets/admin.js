/* Native details navigation stays available without JavaScript. */
const adminMenu = document.querySelector(".admin-navigation");
if (adminMenu) {
  const compact = matchMedia("(max-width: 900px)");
  const syncMenu = () => { adminMenu.open = !compact.matches; };
  syncMenu();
  compact.addEventListener("change", syncMenu);
}
