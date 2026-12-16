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

  /* Foto baling-baling: setiap usapan memutar kartu SEARAH usapan (kiri atau kanan),
     dari sisi mana pun masuknya. Usapan cepat memutar lebih banyak. */
  const portrait = document.querySelector(".portrait");
  const flipper = portrait.querySelector(".flipper");
  const casual = portrait.querySelector(".casual");
  const photos = [1, 2, 3].map(n => `/assets/images/santai-${n}.jpg`);
  photos.forEach(src => { new Image().src = src; });   // muat lebih dulu
  let next = 0, angle = 0, flipped = false, timer = 0;
  let lastX = null, lastTime = 0, travel = 0, stroke = 0;

  function spin(direction, turns = 1) {   // turns ganjil = sisi foto berganti
    flipped = !flipped;
    if (flipped) casual.src = photos[next++ % photos.length];
    angle += direction * 180 * turns;
    flipper.style.transitionDuration = turns > 1 ? "1.1s" : ".6s";
    flipper.style.transform = `rotateY(${angle}deg)`;
    portrait.setAttribute("aria-pressed", String(flipped));
  }

  const start = e => { clearTimeout(timer); lastX = e.clientX; lastTime = e.timeStamp; travel = 0; stroke = 0; };
  portrait.addEventListener("pointerenter", start);
  portrait.addEventListener("pointerdown", start);
  portrait.addEventListener("pointermove", e => {
    if (lastX === null) return start(e);
    const dx = e.clientX - lastX;
    const speed = Math.abs(dx) / Math.max(8, e.timeStamp - lastTime);   // px per milidetik
    lastX = e.clientX;
    lastTime = e.timeStamp;
    if (!dx) return;
    travel = Math.sign(dx) === Math.sign(travel) ? travel + dx : dx;
    const direction = Math.sign(travel);
    // satu putaran per usapan; berbalik arah dihitung usapan baru
    if (Math.abs(travel) > 24 && direction !== stroke) {
      stroke = direction;
      spin(direction, speed > 1.5 ? 3 : 1);
    }
  });
  portrait.addEventListener("pointerup", e => {
    // Di HP, ketukan tanpa usapan juga membalik.
    if (e.pointerType !== "mouse" && !stroke) spin(1);
    if (e.pointerType !== "mouse") lastX = null;
  });
  portrait.addEventListener("pointercancel", () => { lastX = null; });   // sedang scroll
  portrait.addEventListener("pointerleave", e => {
    const last = stroke || -1;
    lastX = null;
    // Ditinggal sebentar: putar kembali ke foto formal.
    if (e.pointerType === "mouse") timer = setTimeout(() => { if (flipped) spin(last); }, 1200);
  });
  // Keyboard (Enter/Spasi)
  portrait.addEventListener("click", e => { if (e.detail === 0) spin(1); });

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
