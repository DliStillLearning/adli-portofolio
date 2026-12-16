/* Kursor kotak menggantikan kursor bawaan (hanya perangkat dengan mouse). */
document.addEventListener("DOMContentLoaded", () => {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  document.body.insertAdjacentHTML("beforeend",
    '<div class="pointer" popover="manual" aria-hidden="true"></div>');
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
    pointer.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  }, { passive: true });
  addEventListener("pointerover", e => {
    pointer.classList.toggle("link", !!e.target.closest("a, button, .showcase-card, .strip"));
  });
  document.documentElement.addEventListener("pointerleave", () => pointer.classList.remove("on"));
});
