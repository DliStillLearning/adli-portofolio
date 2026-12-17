/* Animasi: gelombang suara, carousel bahasa, huruf nama, progres scroll, kursor, kartu 3D. */
document.addEventListener("DOMContentLoaded", () => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover)").matches;
  const mouse = { x: -999, y: -999 };
  addEventListener("pointermove", e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  let lastY = scrollY, boost = 0;

  /* Gelombang suara di belakang bagian tertentu */
  const waves = ["home", "journey", "skills", "contact"].map(id => {
    const section = document.getElementById(id);
    const canvas = Object.assign(document.createElement("canvas"), { className: "waves" });
    canvas.setAttribute("aria-hidden", "true");
    section.prepend(canvas);
    return { canvas, ctx: canvas.getContext("2d"), dark: id !== "home", visible: false };
  });
  const seen = new IntersectionObserver(list => list.forEach(entry => {
    waves.find(w => w.canvas === entry.target).visible = entry.isIntersecting;
  }));
  waves.forEach(w => seen.observe(w.canvas));

  function drawWave({ canvas, ctx, dark }, t) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const box = canvas.getBoundingClientRect();
    const mx = mouse.x - box.left, my = mouse.y - box.top;

    // hero: terowongan bingkai yang maju ke arah penonton, pusatnya mengikuti kursor
    if (!dark) {
      const inside = my > 0 && my < height;
      const cx = width / 2 + (inside ? (mx - width / 2) * 0.18 : 0);
      const cy = height * 0.45 + (inside ? (my - height * 0.45) * 0.18 : 0);
      for (let n = 0; n < 12; n++) {
        const depth = ((n + t * 0.9) % 12) / 12;
        const scale = depth * depth * 1.5 + 0.04;
        const w = width * scale, h = height * scale;
        ctx.beginPath();
        ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 12);
        ctx.strokeStyle = n % 4 === 0 ? `rgba(0,150,99,${depth * 0.9})` : `rgba(0,0,0,${depth * 0.34})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // garis-garis gelombang, membesar di dekat kursor
    for (let line = 0; line < 9; line++) {
      ctx.beginPath();
      for (let x = 0; x <= width + 44; x += 44) {
        const near = Math.exp(-(((x - mx) / 180) ** 2)) * (my > 0 && my < height ? 1 : 0);
        const amp = 22 + line * 4 + boost * 1.4 + near * 80;
        const y = height * (dark ? 0.87 : 0.7) + (line - 4) * 13
          + Math.sin(x * 0.008 + t * 1.6 + line * 0.45) * amp * Math.sin(x * 0.0022 - t * 0.5 + line * 0.1);
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = line % 4 === 0
        ? `rgba(20,217,144,${dark ? 0.55 : 0.75})`
        : dark ? "rgba(255,255,255,.2)" : "rgba(0,0,0,.16)";
      ctx.lineWidth = line % 4 === 0 ? 3 : 1.5;
      ctx.lineJoin = "miter";
      ctx.stroke();
    }

    // batang equalizer di tepi bawah
    ctx.fillStyle = dark ? "rgba(20,217,144,.3)" : "rgba(20,217,144,.45)";
    for (let x = 4; x < width; x += 14) {
      const near = Math.exp(-(((x - mx) / 90) ** 2));
      const h = 6 + Math.abs(Math.sin(x * 0.07 + t * 3) * Math.sin(x * 0.013 - t * 1.7)) * (34 + boost * 2) + near * 46;
      ctx.fillRect(x, height - h, 5, h);
    }
  }

  /* Carousel bahasa: jalan terus; tahan = berhenti, lempar = meluncur cepat lalu melambat */
  const strip = document.createElement("div");
  strip.className = "strip";
  const set = [["HTML","html5-plain"],["CSS","css3-plain"],["JavaScript","javascript-plain"],["PHP","php-plain"],["Java","java-plain"],["Dart","dart-plain"],["Python","python-plain"],["Django","django-plain"],["C#","csharp-plain"],["Laravel","laravel-original"],["Flutter","flutter-plain"],["MySQL","mysql-original"],["SQL Server","microsoftsqlserver-plain"],["Git","git-plain"]]
    .map(([name, icon]) => `<li><i class="devicon-${icon}" aria-hidden="true"></i>${name}</li>`).join("");
  strip.innerHTML = `<div class="strip-track"><ul aria-label="Bahasa dan teknologi">${set}</ul>`
    + `<ul aria-hidden="true">${set}</ul>`.repeat(3) + `</div>`;
  document.getElementById("home").after(strip);
  const track = strip.firstElementChild;
  // Hover tidak berpengaruh. Hanya klik-tahan / jari menahan yang menghentikan.
  const BASE = 1, MAX = 60;                      // piksel per frame (60 fps)
  let offset = 0, direction = 1, speed = BASE, dragging = false, samples = [], lastFrame = 0;
  const clampSpeed = v => Math.max(-MAX, Math.min(MAX, v));
  strip.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    dragging = true;
    speed = 0;
    samples = [{ x: e.clientX, t: e.timeStamp }];
    strip.setPointerCapture(e.pointerId);
  });
  strip.addEventListener("pointermove", e => {
    if (!dragging) return;
    offset += e.clientX - samples[samples.length - 1].x;
    samples.push({ x: e.clientX, t: e.timeStamp });
    while (samples.length > 2 && e.timeStamp - samples[0].t > 100) samples.shift();
  });
  const release = e => {
    if (!dragging) return;
    dragging = false;
    const first = samples[0], end = samples[samples.length - 1];
    // Jari/kursor diam dulu sebelum dilepas = tidak ada lemparan.
    const fling = e.timeStamp - end.t < 80 && end.t > first.t
      ? (end.x - first.x) / (end.t - first.t) * 16.7 : 0;
    if (Math.abs(fling) > 2) { direction = Math.sign(fling); speed = clampSpeed(fling * 1.4); }
  };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => strip.addEventListener(type, release));
  // Geser dua jari di touchpad juga melempar.
  strip.addEventListener("wheel", e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;    // scroll halaman biasa
    e.preventDefault();
    speed = clampSpeed(speed - e.deltaX * 0.15);
    direction = Math.sign(speed) || direction;
  }, { passive: false });

  /* Nama jatuh per huruf */
  const title = document.querySelector(".hero-copy h1");
  title.setAttribute("aria-label", "Muhamad Adli Irawan");
  let i = 0;
  title.innerHTML = ["Muhamad", "Adli Irawan"].map(row => row.split(" ").map(word =>
    `<span class="word" aria-hidden="true">${[...word].map(c => `<span class="char" style="--i:${i++}">${c}</span>`).join("")}</span>`
  ).join(" ")).join("<br>");

  /* Judul muncul saat masuk layar, tersusun dari karakter acak */
  function decode(heading) {
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const parts = [];
    while (walker.nextNode()) parts.push([walker.currentNode, walker.currentNode.textContent]);
    heading.setAttribute("aria-label", heading.textContent.replace(/\s+/g, " ").trim());
    const start = performance.now();
    (function step(now) {
      const done = Math.min(1, (now - start) / 800);
      parts.forEach(([node, text]) => {
        node.textContent = [...text].map((c, k) =>
          c === " " || k < done * text.length ? c : "<>/{}[]#01"[Math.random() * 11 | 0]).join("");
      });
      if (done < 1) requestAnimationFrame(step);
    })(start);
  }
  if (!still) {
    document.body.classList.add("anim");
    const headings = new IntersectionObserver(list => list.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); headings.unobserve(e.target); decode(e.target); }
    }), { threshold: 0.2 });
    document.querySelectorAll("main h2").forEach(h => headings.observe(h));
  }

  /* Progres scroll */
  const bar = Object.assign(document.createElement("div"), { className: "progress" });
  document.body.append(bar);

  /* Kartu 3D dan tombol magnet (khusus mouse) */
  if (fine && !still) {
    const follow = (selector, move, reset) => document.querySelectorAll(selector).forEach(el => {
      el.addEventListener("pointermove", e => {
        const r = el.getBoundingClientRect();
        move(el, (e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
      });
      el.addEventListener("pointerleave", () => reset.forEach(name => el.style.removeProperty(name)));
    });
    follow(".showcase-card", (el, x, y) => {
      el.style.setProperty("--rx", `${-y * 10}deg`);
      el.style.setProperty("--ry", `${x * 12}deg`);
    }, ["--rx", "--ry"]);
    follow(".button", (el, x, y) => {
      el.style.setProperty("--mx", `${x * 14}px`);
      el.style.setProperty("--my", `${y * 12}px`);
    }, ["--mx", "--my"]);
  }

  function frame(now) {
    const t = still ? 0 : now / 1000;
    boost = boost * 0.92 + Math.min(Math.abs(scrollY - lastY), 60) * 0.08;
    lastY = scrollY;
    waves.forEach(w => { if (w.visible) drawWave(w, t); });
    const max = document.documentElement.scrollHeight - innerHeight;
    if (!document.documentElement.classList.contains("menu-open")) bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    if (!still) {
      const width = track.firstElementChild.offsetWidth || 1;
      const step = Math.min(3, (now - lastFrame) / 16.7 || 1);
      lastFrame = now;
      if (!dragging) {
        // tenaga habis pelan-pelan sampai kembali ke kecepatan awal
        speed += (direction * BASE - speed) * (1 - Math.pow(0.975, step));
        offset += speed * step;
      }
      offset = ((offset % width) + width) % width;
      track.style.transform = `translateX(${offset - width}px)`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
});
