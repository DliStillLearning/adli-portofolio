/* Kursor panah buatan menggantikan kursor bawaan (hanya perangkat dengan mouse). */
document.addEventListener("DOMContentLoaded", () => {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  document.body.insertAdjacentHTML("beforeend",
    '<div class="pointer" popover="manual" aria-hidden="true"><svg width="26" height="30" viewBox="0 0 26 30"><path d="M2 2v23l6-5.5 4 8.5 5-2.3-4-8.2h9z"/></svg></div>');
  const pointer = document.body.lastElementChild;
  // popover = lapisan teratas, supaya tetap terlihat di atas jendela sertifikat
  const raise = () => {
    if (!pointer.showPopover) return;
    if (pointer.matches(":popover-open")) pointer.hidePopover();
    pointer.showPopover();
  };
  raise();
  document.querySelectorAll("dialog").forEach(dialog =>
    new MutationObserver(raise).observe(dialog, { attributes: true, attributeFilter: ["open"] }));

  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    document.documentElement.classList.add("has-cursor");
    pointer.classList.add("on");
    pointer.style.transform = `translate(${e.clientX - 2}px, ${e.clientY - 2}px)`;
  }, { passive: true });
  addEventListener("pointerover", e => {
    pointer.classList.toggle("link", !!e.target.closest("a, button, .showcase-card, .strip"));
  });
  document.documentElement.addEventListener("pointerleave", () => pointer.classList.remove("on"));
});
