// Copy-to-clipboard buttons: <button data-copy="text">Label</button>
document.querySelectorAll("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      const note = document.createElement("span");
      note.className = "copied";
      note.textContent = "Copied";
      btn.after(note);
      setTimeout(() => note.remove(), 1800);
    } catch {
      btn.textContent = btn.dataset.copy;
    }
  });
});
