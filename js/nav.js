// Shared navigation behaviour for every page: mobile menu toggle,
// marking the current page's link, and closing the menu on
// navigation or resize so it never gets stuck open.

export function initNav() {
  const nav = document.querySelector(".site-nav");
  if (!nav) return;

  const toggle = nav.querySelector(".site-nav__toggle");
  const links = nav.querySelectorAll(".site-nav__links a");
  const currentPath = normalizePath(window.location.pathname);

  links.forEach((link) => {
    const linkPath = normalizePath(new URL(link.href, window.location.href).pathname);
    if (linkPath === currentPath) {
      link.setAttribute("aria-current", "page");
    }
    link.addEventListener("click", () => setOpen(false));
  });

  if (toggle) {
    toggle.addEventListener("click", () => {
      const isOpen = nav.getAttribute("data-open") === "true";
      setOpen(!isOpen);
    });
  }

  window.addEventListener("resize", () => {
    if (window.innerWidth > 640) setOpen(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setOpen(false);
  });

  function setOpen(open) {
    nav.setAttribute("data-open", String(open));
    if (toggle) toggle.setAttribute("aria-expanded", String(open));
  }

  function normalizePath(path) {
    if (path.endsWith("/index.html")) path = path.slice(0, -("index.html".length));
    if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
    return path || "/";
  }
}

document.addEventListener("DOMContentLoaded", initNav);
