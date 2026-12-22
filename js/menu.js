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

  let zoomTimer = 0;
  let pointerType = "mouse";

  drawer.inert = true;

  // Hanya satu tulisan menu yang menyala.
  const light = id => links.forEach(a => a.classList.toggle("is-active", a.hash === `#${id}`));
  const currentId = () => {
    const passed = links.map(a => a.hash.slice(1)).filter(id => topOf(id) <= savedY + innerHeight * 0.4);
    return passed.pop() || "home";
  };
  const cancelZoom = () => {
    clearTimeout(zoomTimer);
    root.classList.remove("menu-zoom");
  };

  const openMenu = () => {
    savedY = window.scrollY;
    open = true;
    root.classList.add("menu-open");
    page.inert = true;
    drawer.inert = false;
    page.scrollTop = savedY;
    button.textContent = "Tutup";
    button.setAttribute("aria-expanded", "true");
    light(currentId());
    overlay.open(() => closeMenu());
  };

  const closeMenu = (targetY = savedY, hash = "") => {
    if (!open) return;
    cancelZoom();
    open = false;
    root.classList.remove("menu-open");
    page.inert = false;
    drawer.inert = true;
    page.scrollTop = 0;
    window.scrollTo({ top: targetY, behavior: "instant" });
    button.textContent = "Menu";
    button.setAttribute("aria-expanded", "false");
    overlay.done(hash ? () => history.replaceState(history.state, "", hash) : null);
  };

  const preview = y => page.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });

  // Tutup lewat tombol atau Escape: halaman membesar pelan seperti saat memilih menu.
  const closeWithZoom = () => {
    if (!open || root.classList.contains("menu-zoom")) return;
    if (reduced) return closeMenu();
    clearTimeout(zoomTimer);
    page.scrollTo({ top: savedY, behavior: "instant" });
    root.classList.add("menu-zoom");
    zoomTimer = setTimeout(() => closeMenu(), 500);
  };

  button.addEventListener("click", () => (open ? closeWithZoom() : openMenu()));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && open) { closeWithZoom(); button.focus(); }
  });

  links.forEach(link => {
    const id = link.hash.slice(1);
    const peek = () => { cancelZoom(); light(id); preview(topOf(id)); };
    link.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") peek(); });
    link.addEventListener("pointerdown", e => { pointerType = e.pointerType; });
    link.addEventListener("focus", () => { if (link.matches(":focus-visible")) peek(); });
    link.addEventListener("click", e => {
      e.preventDefault();
      const y = topOf(id);
      const touch = e.detail !== 0 && pointerType !== "mouse";
      // Di HP loncat dekat ke tujuan dulu, supaya preview sampai sebelum jeda habis.
      if (touch && !reduced) page.scrollTo({ top: Math.max(0, y - 220), behavior: "instant" });
      peek();
      if (reduced) return closeMenu(y, `#${id}`);
      // Di layar sentuh: tahan sebentar supaya preview terlihat, lalu halaman membesar.
      const wait = touch ? 700 : 0;
      zoomTimer = setTimeout(() => {
        page.scrollTo({ top: y, behavior: "instant" });
        root.classList.add("menu-zoom");
        zoomTimer = setTimeout(() => closeMenu(y, `#${id}`), 500);
      }, wait);
    });
  });
  drawer.addEventListener("pointerleave", e => {
    if (e.pointerType !== "mouse" || !open || root.classList.contains("menu-zoom")) return;
    light(currentId());
    preview(savedY);
  });

  /* Navbar selalu terlihat (efek kaca di css/site.css) */

  /* Foto baling-baling: setiap usapan memutar kartu SEARAH usapan (kiri atau kanan),
     dari sisi mana pun masuknya. Usapan cepat memutar lebih banyak. */
  const portrait = document.querySelector(".portrait");
  const flipper = portrait.querySelector(".flipper");
  const casual = portrait.querySelector(".casual");
  const photos = ["/assets/images/santai-2.jpg"];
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
