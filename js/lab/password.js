import { h, field, toHex } from "./util.js";

// Rough entropy estimate from character pool size. It is an upper bound:
// real attackers use word lists, so common patterns are far weaker than this.
function estimate(pw) {
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/\d/.test(pw)) pool += 10;
  if (/[^A-Za-z0-9]/.test(pw)) pool += 33;
  const bits = pool ? Math.log2(pool) * pw.length : 0;
  const repeats = /(.)\1{2,}/.test(pw) || /(?:012|123|234|abc|qwe|asd)/i.test(pw);
  return { bits: repeats ? bits * 0.6 : bits, repeats };
}

function label(bits) {
  if (bits < 40) return ["Weak", "var(--pigment-vermilion)", 20];
  if (bits < 60) return ["Fair", "var(--pigment-ochre)", 50];
  if (bits < 80) return ["Good", "var(--pigment-cobalt)", 75];
  return ["Strong", "var(--pigment-viridian)", 100];
}

async function breachCount(pw) {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(pw));
  const hash = toHex(digest).toUpperCase();
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);
  const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, { headers: { "Add-Padding": "true" } });
  if (!res.ok) throw new Error("range lookup failed");
  const text = await res.text();
  for (const line of text.split("\n")) {
    const [s, count] = line.trim().split(":");
    if (s === suffix) return Number(count);
  }
  return 0;
}

export function mount(root) {
  const input = h("input", { type: "password", autocomplete: "off", spellcheck: "false" });
  const bar = h("div", { class: "meter__bar" });
  const verdict = h("p", { class: "mono" });
  const breach = h("p");
  const result = h("div", { class: "result", hidden: "" }, h("h3", {}, "Result"), h("div", { class: "meter" }, bar), verdict, breach);

  const run = async () => {
    const pw = input.value;
    if (!pw) { result.hidden = true; return; }
    result.hidden = false;
    const { bits, repeats } = estimate(pw);
    const [name, color, pct] = label(bits);
    bar.style.width = pct + "%";
    bar.style.background = color;
    verdict.textContent = `${name}. About ${Math.round(bits)} bits of entropy${repeats ? " (reduced for repeated or sequential patterns)" : ""}.`;
    breach.textContent = "Checking breach data...";
    try {
      const n = await breachCount(pw);
      if (input.value !== pw) return;
      breach.textContent = n
        ? `Found in known breaches ${n.toLocaleString()} times. Do not use this password anywhere.`
        : "Not found in known breaches. That does not make it safe, only not known to be leaked.";
    } catch {
      breach.textContent = "The breach lookup is unavailable right now. The strength estimate above still applies.";
    }
  };

  let timer;
  input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 400); });

  root.append(
    h("h2", {}, "Password check"),
    h("p", { class: "hint" }, "Your password never leaves this page. Only a five character hash prefix is sent for the breach lookup."),
    field("Password to check", input, "pw-input"),
    result
  );
}
