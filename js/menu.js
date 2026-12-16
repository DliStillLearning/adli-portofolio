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

  /* Foto: garis geser setinggi bingkai. Kiri garis = foto santai, kanan = formal.
     Geser sampai tepi kanan untuk mengganti seluruh bingkai. */
  const portrait = document.querySelector(".portrait");
  const canvas = portrait.querySelector(".face-layer");
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const faces = [1, 2, 3].map(n => Object.assign(new Image(), { src: `/assets/images/santai-${n}.jpg` }));
  let index = 0, shown = 0, goal = 0, timer = 0, frame = 0;

  function draw() {
    frame = 0;
    shown += (goal - shown) * 0.3;
    if (Math.abs(goal - shown) < 0.004) shown = goal;
    ctx.clearRect(0, 0, W, H);
    const x = Math.round(W * shown);
    const face = faces[index];
    if (x > 0 && face.complete && face.naturalWidth) {
      ctx.drawImage(face, 0, 0, face.naturalWidth * shown, face.naturalHeight, 0, 0, x, H);
      if (shown < 1) {
        ctx.fillStyle = "#14d990";
        ctx.fillRect(x - 5, 0, 10, H);
      }
    }
    if (shown !== goal) render();
    else if (goal === 0 && portrait.dataset.used) {
      delete portrait.dataset.used;
      index = (index + 1) % faces.length;   // giliran foto berikutnya
    }
  }
  function render() { if (!frame) frame = requestAnimationFrame(draw); }
  function slideTo(value) {
    goal = value;
    if (value > 0) portrait.dataset.used = "1";
    render();
  }
  function follow(e) {
    clearTimeout(timer);
    const box = canvas.getBoundingClientRect();
    const ratio = (e.clientX - box.left) / box.width;
    slideTo(Math.min(1, Math.max(0, (ratio - 0.08) / 0.84)));   // tepi sedikit dilonggarkan
  }
  const back = delay => { clearTimeout(timer); timer = setTimeout(() => slideTo(0), delay); };

  portrait.addEventListener("pointermove", follow);
  portrait.addEventListener("pointerdown", e => {
    if (e.pointerType !== "mouse") portrait.setPointerCapture(e.pointerId);
    follow(e);
  });
  // Di HP: setelah jari diangkat, selesaikan geserannya lalu kembali.
  portrait.addEventListener("pointerup", e => {
    if (e.pointerType === "mouse") return;
    slideTo(goal > 0.35 ? 1 : 0);
    back(2500);
  });
  portrait.addEventListener("pointercancel", () => back(300));
  portrait.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") back(400); });
  // Keyboard (Enter/Spasi): tampilkan atau sembunyikan foto santai penuh.
  portrait.addEventListener("click", e => {
    if (e.detail !== 0) return;
    const open = goal !== 1;
    portrait.setAttribute("aria-pressed", String(open));
    slideTo(open ? 1 : 0);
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
