/* Opt-in public shell. No legacy navigation changes, external requests or tracking. */
(() => {
  "use strict";
  const pages = [
    ["home","首頁","HOME","https://www.weiweipaigu.com/"],
    ["explore","找活動","EXPLORE","https://explore.weiweipaigu.com/"],
    ["calendar","找日子","CALENDAR","https://calendar.weiweipaigu.com/"],
    ["shopping","撒野好物","SHOPPING","https://shopping.weiweipaigu.com/"],
    ["about","瑋瑋老師","ABOUT","https://about.weiweipaigu.com/"]
  ];
  const legal = [
    ["shopping","撒野好物","https://shopping.weiweipaigu.com/"],
    ["privacy","隱私權政策","https://privacy.weiweipaigu.com/"],
    ["terms","服務條款","https://terms.weiweipaigu.com/"]
  ];
  function currentPage() {
    const host = location.hostname;
    if (host === "weiweipaigu.com" || host === "www.weiweipaigu.com") return "home";
    return host.endsWith(".weiweipaigu.com") ? host.split(".")[0] : "";
  }
  function make(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  }
  for (const header of document.querySelectorAll(".ww-header[data-ww-page]")) {
    const menu = header.querySelector(".ww-nav");
    if (!menu) continue;
    const page = header.dataset.wwPage || currentPage();
    const existing = new Map(Array.from(menu.querySelectorAll("a[data-ww-link]"), a => [a.dataset.wwLink,a]));
    const fragment = document.createDocumentFragment();
    for (const [key, zh, en, href] of pages) {
      if (key === "shopping" && page === "home") continue;
      const a = existing.get(key) || document.createElement("a");
      a.dataset.wwLink = key;
      // Preserve existing CMS-managed Home labels, hrefs and event handlers.
      if (!a.hasAttribute("data-site-link")) a.href = href;
      let label = a.querySelector("span");
      let english = a.querySelector("small");
      if (!label) { label = make("span",zh); a.replaceChildren(label); english = null; }
      if (!label.hasAttribute("data-site-text")) label.textContent = zh;
      if (!english) { english = make("small",en); a.appendChild(english); }
      else english.textContent = en;
      if (page === key) a.setAttribute("aria-current","page");
      else a.removeAttribute("aria-current");
      fragment.appendChild(a);
    }
    menu.replaceChildren(fragment);
  }
  for (const footer of document.querySelectorAll(".ww-footer[data-ww-page]")) {
    const menu = footer.querySelector("[data-ww-footer-links]");
    if (!menu) continue;
    const page = footer.dataset.wwPage || currentPage();
    const fragment = document.createDocumentFragment();
    for (const [key,label,href] of legal) {
      if (key === "shopping" && page !== "home") continue;
      const anchor = make("a",label);
      anchor.href = href;
      if (page === key) anchor.setAttribute("aria-current","page");
      fragment.appendChild(anchor);
    }
    menu.replaceChildren(fragment);
  }
  const root = document.documentElement;
  const controls = [...document.querySelectorAll("select[data-ww-theme-control]")];
  // A page with no opt-in keeps its original theme; Home's scene is independent.
  if (!root.hasAttribute("data-ww-theme-page") && controls.length === 0) return;
  const storageKey = "ww-brand-theme-v1";
  const modes = ["auto","day","night"];
  let mode = "auto";
  try {
    const saved = sessionStorage.getItem(storageKey);
    if (modes.includes(saved)) mode = saved;
  } catch {}
  const clock = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Taipei",hour:"2-digit",hourCycle:"h23"});
  function refresh() {
    const hour = Number(clock.format(new Date()));
    root.dataset.wwTheme = mode === "auto" ? (hour >= 6 && hour < 18 ? "day" : "night") : mode;
    for (const control of controls) control.value = mode;
  }
  for (const control of controls) {
    control.disabled = false;
    control.addEventListener("change",() => {
      if (!modes.includes(control.value)) return;
      mode = control.value;
      try { sessionStorage.setItem(storageKey, mode); } catch {}
      refresh();
    });
  }
  refresh();
  setInterval(refresh,60000);
  document.addEventListener("visibilitychange",() => { if (!document.hidden) refresh(); });
})();
