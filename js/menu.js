/* Menu reveal: halaman mengecil ke kanan, hover link untuk preview, klik untuk membuka.
   Juga mengatur portrait formal/santai dan animasi angka. */
document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const page = document.querySelector(".page");
  const button = document.querySelector(".menu-button");
  const drawer = document.querySelector(".drawer");
  const topbar = document.querySelector(".topbar");
  const links = [...drawer.querySelectorAll("a")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let savedY = 0;
  let open = false;

  const topOf = id => {
    const el = document.getElementById(id);
    return el.offsetTop - page.firstElementChild.offsetTop; // offsetTop tidak terpengaruh scale
  };

  drawer.inert = true;

  const openMenu = () => {
    savedY = window.scrollY;
    open = true;
    root.classList.add("menu-open");
    page.inert = true;
    drawer.inert = false;
    page.scrollTop = savedY;
    button.textContent = "Tutup";
    button.setAttribute("aria-expanded", "true");
    topbar.classList.remove("is-hidden");
  };

  const closeMenu = (targetY = savedY) => {
    open = false;
    root.classList.remove("menu-open");
    page.inert = false;
    drawer.inert = true;
    page.scrollTop = 0;
    window.scrollTo({ top: targetY, behavior: "instant" });
    button.textContent = "Menu";
    button.setAttribute("aria-expanded", "false");
  };

  const preview = y => page.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });

  button.addEventListener("click", () => (open ? closeMenu() : openMenu()));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && open) { closeMenu(); button.focus(); }
  });

  links.forEach(link => {
    const id = link.hash.slice(1);
    link.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") preview(topOf(id)); });
    link.addEventListener("focus", () => preview(topOf(id)));
    link.addEventListener("click", e => {
      e.preventDefault();
      const y = topOf(id);
      closeMenu(y);
      history.replaceState(null, "", `#${id}`);
    });
  });
  drawer.addEventListener("pointerleave", () => { if (open) preview(savedY); });

  /* Navbar reveal: sembunyi saat scroll turun, muncul saat scroll naik */
  let last = window.scrollY;
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    if (!open) topbar.classList.toggle("is-hidden", y > last && y > 120);
    topbar.classList.toggle("is-solid", y > 40);
    last = y;
  }, { passive: true });

  /* Foto: kartu dibalik. Seluruh bingkai jadi area pemicu.
     Mouse: masuk = balik ke santai, keluar = balik ke formal. HP: usap atau ketuk. */
  const portrait = document.querySelector(".portrait");
  const flipper = portrait.querySelector(".flipper");
  const casual = portrait.querySelector(".casual");
  const photos = [1, 2, 3].map(n => `/assets/images/santai-${n}.jpg`);
  photos.forEach(src => { new Image().src = src; });   // muat lebih dulu
  let next = 0, angle = 0, flipped = false, startX = null;

  function flip(show, direction) {
    if (show === flipped) return;
    flipped = show;
    if (flipped) casual.src = photos[next++ % photos.length];   // tiap dibalik, ganti foto
    angle += direction * 180;
    flipper.style.transform = `rotateY(${angle}deg)`;
    portrait.setAttribute("aria-pressed", String(flipped));
  }

  portrait.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") flip(true, 1); });
  portrait.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") flip(false, -1); });
  portrait.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") startX = e.clientX; });
  portrait.addEventListener("pointercancel", () => { startX = null; });   // sedang scroll
  portrait.addEventListener("pointerup", e => {
    if (e.pointerType === "mouse" || startX === null) return;
    flip(!flipped, e.clientX - startX < -10 ? -1 : 1);   // berputar mengikuti arah usapan
    startX = null;
  });
  // Keyboard (Enter/Spasi)
  portrait.addEventListener("click", e => { if (e.detail === 0) flip(!flipped, 1); });

  /* Angka menghitung naik sekali saat halaman dibuka */
  if (!reduced) {
    document.querySelectorAll("[data-count]").forEach(el => {
      const end = Number(el.dataset.count);
      const start = performance.now();
      const tick = now => {
        const t = Math.max(0, Math.min(1, (now - start) / 900));
        el.textContent = Math.round(end * t);
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }
});
