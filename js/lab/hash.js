import { h, field, toHex } from "./util.js";

const ALGOS = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"];

async function hashAll(bytes) {
  const out = [];
  for (const algo of ALGOS) out.push([algo, toHex(await crypto.subtle.digest(algo, bytes))]);
  return out;
}

export function mount(root) {
  const text = h("textarea", { spellcheck: "false" });
  const file = h("input", { type: "file" });
  const expected = h("input", { type: "text", spellcheck: "false", placeholder: "Paste a published hash to compare" });
  const list = h("div", { class: "result", hidden: "" });
  let current = [];

  const draw = () => {
    list.replaceChildren(h("h3", {}, "Digests"));
    const want = expected.value.trim().toLowerCase();
    for (const [algo, hex] of current) {
      const match = want && hex === want;
      list.append(
        h("p", {}, algo, " ", match ? h("span", { class: "status status--good" }, "matches") : ""),
        h("p", { class: "mono" }, hex)
      );
    }
    if (want && !current.some(([, hex]) => hex === want)) {
      list.append(h("p", {}, h("span", { class: "status status--bad" }, "no match"), " The pasted hash does not match any digest above."));
    }
  };

  const compute = async (bytes) => { current = await hashAll(bytes); list.hidden = false; draw(); };

  text.addEventListener("input", () => { file.value = ""; compute(new TextEncoder().encode(text.value)); });
  file.addEventListener("change", async () => {
    const f = file.files[0];
    if (!f) return;
    if (f.size > 200 * 1024 * 1024) { list.hidden = false; list.replaceChildren(h("p", {}, "That file is over 200 MB. Use a command line tool such as sha256sum.")); return; }
    text.value = "";
    compute(await f.arrayBuffer());
  });
  expected.addEventListener("input", () => current.length && draw());

  root.append(
    h("h2", {}, "Hash generator"),
    h("p", { class: "hint" }, "Hash text or a file, then compare against a published checksum. MD5 is left out on purpose."),
    field("Text", text, "hash-text"),
    field("Or choose a file", file, "hash-file"),
    field("Expected hash (optional)", expected, "hash-expected"),
    list
  );
}
