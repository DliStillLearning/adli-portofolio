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

  /* Foto: kursor atau jari yang lewat di wajah membuka wajah santai.
     eyes = titik tengah kedua mata, dist = jarak mata, angle = kemiringan kepala.
     Kalau foto diganti, cukup ubah angka ini. */
  const portrait = document.querySelector(".portrait");
  const canvas = portrait.querySelector(".face-layer");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const target = { x: 453, y: 306, dist: 163 };          // foto formal
  const photos = [
    { src: "/assets/images/santai-1.jpg", x: 565, y: 580, dist: 292, angle: 0.218 },
    { src: "/assets/images/santai-2.jpg", x: 618, y: 492, dist: 284, angle: 0.014 }
  ];
  const makeCanvas = () => Object.assign(document.createElement("canvas"), { width: W, height: H });

  // Siapkan lapisan wajah: foto santai disejajarkan, lalu dipotong oval lembut.
  const faces = photos.map(p => {
    const layer = makeCanvas(), img = new Image();
    img.onload = () => {
      const c = layer.getContext("2d");
      c.translate(target.x, target.y);
      c.rotate(-p.angle);
      c.scale(target.dist / p.dist, target.dist / p.dist);
      c.drawImage(img, -p.x, -p.y);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = "destination-in";
      c.translate(453, 370);
      c.scale(1, 1.32);
      const g = c.createRadialGradient(0, 0, 140, 0, 0, 200);
      g.addColorStop(0, "#000");
      g.addColorStop(1, "transparent");
      c.fillStyle = g;
      c.fillRect(-W, -H, W * 2, H * 2);
    };
    img.src = p.src;
    return layer;
  });

  const mask = makeCanvas(), m = mask.getContext("2d");
  let dots = [], prev = null, index = 0, locked = false, frame = 0;
  const LIFE = 1100, R = 135;

  function draw(now) {
    dots = dots.filter(d => now - d.t < LIFE);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
    if (locked) {
      ctx.drawImage(faces[index], 0, 0);
    } else if (dots.length) {
      m.clearRect(0, 0, W, H);
      dots.forEach(d => {
        const life = 1 - Math.max(0, now - d.t) / LIFE;
        const r = R * (0.55 + 0.45 * life);
        const g = m.createRadialGradient(d.x, d.y, r * 0.55, d.x, d.y, r);
        g.addColorStop(0, `rgba(0,0,0,${Math.min(1, life * 2)})`);
        g.addColorStop(1, "transparent");
        m.fillStyle = g;
        m.fillRect(d.x - r, d.y - r, r * 2, r * 2);
      });
      ctx.drawImage(mask, 0, 0);
      ctx.globalCompositeOperation = "source-in";
      ctx.drawImage(faces[index], 0, 0);
    }
    frame = dots.length && !locked ? requestAnimationFrame(draw) : 0;
  }
  const render = () => { if (!frame) frame = requestAnimationFrame(draw); };

  function trace(e) {
    const box = canvas.getBoundingClientRect();
    const x = (e.clientX - box.left) * W / box.width;
    const y = (e.clientY - box.top) * H / box.height;
    const t = performance.now();
    const from = prev || { x, y };
    const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / 40));
    for (let i = 1; i <= steps; i++) {
      dots.push({ x: from.x + (x - from.x) * i / steps, y: from.y + (y - from.y) * i / steps, t });
    }
    prev = { x, y };
    render();
  }
  const lift = () => { prev = null; };

  portrait.addEventListener("pointermove", trace);
  portrait.addEventListener("pointerdown", trace);
  portrait.addEventListener("pointerup", lift);
  portrait.addEventListener("pointercancel", lift);
  portrait.addEventListener("pointerleave", () => {
    lift();
    setTimeout(() => { if (!dots.length && !locked) index = (index + 1) % faces.length; }, LIFE + 100);
  });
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
