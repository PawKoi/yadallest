// Lab shell: tabs, hash routing (#password, #jwt, #hash, #headers) and lazy loading.
const TOOLS = {
  password: () => import("./password.js"),
  jwt: () => import("./jwt.js"),
  hash: () => import("./hash.js"),
  headers: () => import("./headers.js")
};

const panel = document.getElementById("panel");
const tabs = [...document.querySelectorAll("[data-tool]")];

async function show(name) {
  if (!TOOLS[name]) name = "password";
  tabs.forEach((tab) => {
    const active = tab.dataset.tool === name;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  panel.setAttribute("aria-labelledby", `tab-${name}`);
  panel.replaceChildren();
  try {
    const mod = await TOOLS[name]();
    mod.mount(panel);
  } catch (err) {
    console.error(err);
    panel.textContent = "This tool failed to load. Refresh the page and try again.";
  }
}

tabs.forEach((tab) =>
  tab.addEventListener("click", () => {
    location.hash = tab.dataset.tool;
  })
);

window.addEventListener("hashchange", () => show(location.hash.slice(1)));
show(location.hash.slice(1));
