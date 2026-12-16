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

  /* Foto: kursor atau jari yang lewat membuka foto santai, memenuhi seluruh bingkai.
     Foto santai-*.jpg sudah dipotong 900x1200, jadi tinggal ditumpuk. */
  const portrait = document.querySelector(".portrait");
  const canvas = portrait.querySelector(".face-layer");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const makeCanvas = () => Object.assign(document.createElement("canvas"), { width: W, height: H });
  const faces = [1, 2, 3].map(n => Object.assign(new Image(), { src: `/assets/images/santai-${n}.jpg` }));

  const mask = makeCanvas(), m = mask.getContext("2d");
  let prev = null, index = 0, locked = false, fading = false, used = false, timer = 0, frame = 0;
  let R = 230;              // di layar sentuh kuasnya lebih besar

  // Area yang sudah diusap tetap terbuka sampai kursor/jari pergi, lalu memudar.
  function draw() {
    frame = 0;
    if (fading) {
      m.globalCompositeOperation = "destination-out";
      m.fillStyle = "rgba(0,0,0,.07)";
      m.fillRect(0, 0, W, H);
      m.globalCompositeOperation = "source-over";
    }
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
    if (locked) {
      ctx.drawImage(faces[index], 0, 0, W, H);
    } else if (used) {
      ctx.drawImage(mask, 0, 0);
      ctx.globalCompositeOperation = "source-in";
      ctx.drawImage(faces[index], 0, 0, W, H);
    }
    if (fading && --fading === 0) {
      m.clearRect(0, 0, W, H);
      ctx.clearRect(0, 0, W, H);
      used = false;
      index = (index + 1) % faces.length;   // giliran foto berikutnya
    } else if (fading) render();
  }
  function render() { if (!frame) frame = requestAnimationFrame(draw); }

  function stamp(x, y) {
    const g = m.createRadialGradient(x, y, R * 0.6, x, y, R);
    g.addColorStop(0, "#000");
    g.addColorStop(1, "transparent");
    m.fillStyle = g;
    m.fillRect(x - R, y - R, R * 2, R * 2);
  }

  function trace(e) {
    clearTimeout(timer);
    fading = false;
    used = true;
    R = e.pointerType === "touch" ? 420 : 230;
    const box = canvas.getBoundingClientRect();
    const x = (e.clientX - box.left) * W / box.width;
    const y = (e.clientY - box.top) * H / box.height;
    const from = prev || { x, y };
    const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / 50));
    for (let i = 1; i <= steps; i++) stamp(from.x + (x - from.x) * i / steps, from.y + (y - from.y) * i / steps);
    prev = { x, y };
    render();
  }
  function release(delay) {
    prev = null;
    clearTimeout(timer);
    if (used) timer = setTimeout(() => { fading = 60; render(); }, delay);
  }

  portrait.addEventListener("pointermove", trace);
  portrait.addEventListener("pointerdown", trace);
  portrait.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") release(1500); });
  portrait.addEventListener("pointercancel", () => release(1500));
  portrait.addEventListener("pointerleave", e => release(e.pointerType === "mouse" ? 300 : 1500));
  // Keyboard (Enter/Spasi): tampilkan atau sembunyikan wajah santai penuh.
  portrait.addEventListener("click", e => {
    if (e.detail !== 0) return;
    locked = !locked;
    portrait.setAttribute("aria-pressed", String(locked));
    render();
  });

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
