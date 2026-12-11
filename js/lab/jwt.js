import { h, field, b64urlDecode } from "./util.js";

function when(ts) {
  return typeof ts === "number" ? new Date(ts * 1000).toUTCString() : null;
}

function render(out, token) {
  out.replaceChildren();
  const parts = token.trim().split(".");
  if (parts.length !== 3) { out.append(h("p", {}, "A JWT has three parts separated by dots.")); return; }

  let header, payload;
  try {
    header = JSON.parse(b64urlDecode(parts[0]));
    payload = JSON.parse(b64urlDecode(parts[1]));
  } catch {
    out.append(h("p", {}, "Could not decode this token. Check that it was copied in full."));
    return;
  }

  const warnings = [];
  if (String(header.alg).toLowerCase() === "none") warnings.push("The algorithm is none, so this token has no signature.");
  if (!parts[2]) warnings.push("The signature part is empty.");
  if (typeof payload.exp === "number" && payload.exp * 1000 < Date.now()) warnings.push("This token has expired.");
  if (payload.exp === undefined) warnings.push("There is no expiry (exp) claim.");

  out.append(
    h("h3", {}, "Header"), h("pre", { class: "pre" }, JSON.stringify(header, null, 2)),
    h("h3", {}, "Payload"), h("pre", { class: "pre" }, JSON.stringify(payload, null, 2))
  );
  for (const key of ["iat", "nbf", "exp"]) {
    const d = when(payload[key]);
    if (d) out.append(h("p", {}, `${key}: ${d}`));
  }
  if (warnings.length) out.append(h("h3", {}, "Things to check"), h("ul", { class: "list" }, warnings.map((w) => h("li", {}, w))));
  out.append(h("p", { class: "hint" }, "This tool decodes only. It does not verify the signature, so never trust a token because it decodes."));
}

export function mount(root) {
  const input = h("textarea", { spellcheck: "false", placeholder: "eyJhbGciOi..." });
  const out = h("div", { class: "result", hidden: "" });
  input.addEventListener("input", () => {
    out.hidden = !input.value.trim();
    if (!out.hidden) render(out, input.value);
  });
  root.append(
    h("h2", {}, "JWT decoder"),
    h("p", { class: "hint" }, "Paste a token to read its claims. Decoding happens locally."),
    field("Token", input, "jwt-input"),
    out
  );
}
