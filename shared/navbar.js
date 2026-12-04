/* Shared public navigation. Static HTML remains as a fallback. */
(() => {
  "use strict";
  const links = [
    ["Home", "https://www.weiweipaigu.com/"],
    ["Explore", "https://explore.weiweipaigu.com/"],
    ["Calendar", "https://calendar.weiweipaigu.com/"],
    ["Shopping", "https://shopping.weiweipaigu.com/"],
    ["About", "https://about.weiweipaigu.com/"]
  ];
  document.querySelectorAll("[data-shared-navbar]").forEach(menu => {
    const fragment = document.createDocumentFragment();
    for (const [label, href] of links) {
      const a = document.createElement("a");
      a.href = href;
      a.textContent = label;
      if (location.hostname === new URL(href).hostname ||
          (label === "Home" && location.hostname === "weiweipaigu.com")) {
        a.setAttribute("aria-current", "page");
      }
      fragment.appendChild(a);
    }
    menu.replaceChildren(fragment);
  });
})();
