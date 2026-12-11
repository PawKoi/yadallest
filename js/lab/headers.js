import { h, field } from "./util.js";

// Grades pasted response headers (for example from: curl -sI https://example.com).
// Runs fully in the browser, so no server code is needed.
const CHECKS = [
  { name: "content-security-policy", label: "Content-Security-Policy", weight: 25, tip: "Limits where scripts, styles and frames load from. The strongest defence against XSS." },
  { name: "strict-transport-security", label: "Strict-Transport-Security", weight: 20, tip: "Forces HTTPS. Use a max-age of at least 15552000." },
  { name: "x-content-type-options", label: "X-Content-Type-Options", weight: 10, tip: "Set to nosniff so browsers do not guess file types." },
  { name: "x-frame-options", label: "X-Frame-Options", weight: 10, tip: "Blocks clickjacking. A CSP frame-ancestors rule also counts." },
  { name: "referrer-policy", label: "Referrer-Policy", weight: 10, tip: "Controls how much URL data leaks to other sites." },
  { name: "permissions-policy", label: "Permissions-Policy", weight: 10, tip: "Turns off browser features the site does not use." },
  { name: "cross-origin-opener-policy", label: "Cross-Origin-Opener-Policy", weight: 10, tip: "same-origin isolates the page from windows other sites open." },
  { name: "cross-origin-resource-policy", label: "Cross-Origin-Resource-Policy", weight: 5, tip: "Stops other sites from embedding your resources." }
];
const LEAKY = ["server", "x-powered-by", "x-aspnet-version", "x-generator"];

function parse(raw) {
  const map = new Map();
  for (const line of raw.split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i < 1 || /^HTTP\//i.test(line)) continue;
    map.set(line.slice(0, i).trim().toLowerCase(), line.slice(i + 1).trim());
  }
  return map;
}

function evaluate(map) {
  const csp = map.get("content-security-policy") || "";
  return CHECKS.map((c) => {
    const value = map.get(c.name) || null;
    let status = value ? "pass" : "missing";
    let earned = value ? c.weight : 0;
    if (c.name === "x-frame-options" && !value && /frame-ancestors/i.test(csp)) { status = "pass"; earned = c.weight; }
    if (c.name === "x-content-type-options" && value && value.toLowerCase() !== "nosniff") { status = "weak"; earned = 0; }
    if (c.name === "strict-transport-security" && value) {
      const age = Number((value.match(/max-age=(\d+)/i) || [])[1] || 0);
      if (age < 15552000) { status = "weak"; earned = c.weight / 2; }
    }
    if (c.name === "content-security-policy" && value && /unsafe-inline|unsafe-eval/i.test(value)) { status = "weak"; earned = c.weight / 2; }
    return { ...c, value, status, earned };
  });
}

const gradeOf = (s) => (s >= 90 ? "A" : s >= 75 ? "B" : s >= 60 ? "C" : s >= 40 ? "D" : "F");

function render(out, map) {
  const results = evaluate(map);
  const score = Math.round(results.reduce((s, r) => s + r.earned, 0));
  out.replaceChildren(
    h("div", { class: "grade" }, h("span", { class: "grade__letter" }, gradeOf(score)), h("span", { class: "grade__score" }, `${score} out of 100`))
  );
  const rows = h("div", { class: "rows" });
  for (const r of results) {
    rows.append(h("div", { class: "row" },
      h("div", {}, r.label),
      h("div", {}, h("span", { class: `status status--${r.status}` }, r.status)),
      h("div", {}, r.value ? h("span", { class: "mono" }, r.value) : "Not set", h("small", {}, r.tip))
    ));
  }
  out.append(rows);
  const leaks = LEAKY.filter((n) => map.has(n));
  if (leaks.length) out.append(h("h3", {}, "Headers that reveal software"), h("ul", { class: "list" }, leaks.map((n) => h("li", {}, `${n}: ${map.get(n)}`))));
}

export function mount(root) {
  const input = h("textarea", { spellcheck: "false", placeholder: "HTTP/2 200\ncontent-type: text/html\nstrict-transport-security: max-age=31536000" });
  const out = h("div", { class: "result", hidden: "" });
  input.addEventListener("input", () => {
    const map = parse(input.value);
    out.hidden = map.size === 0;
    if (!out.hidden) render(out, map);
  });
  root.append(
    h("h2", {}, "Header grader"),
    h("p", { class: "hint" }, "Run curl -sI https://your-site.com on a site you own, paste the output, and get a grade. Nothing is uploaded."),
    field("Response headers", input, "hdr-input"),
    out
  );
}
