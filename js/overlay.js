/* Swipe/tombol back:
   - menu atau sertifikat terbuka  -> ditutup dulu
   - sedang di bawah halaman       -> naik ke Beranda
   - sudah di Beranda              -> keluar
   Riwayat browser hanya ditambah SATU entri penjaga, dan klik di halaman tidak pernah
   memundurkan riwayat (itu penyebab bug "klik menu malah ke Beranda"). */
(() => {
  const TOP = 120;                 // di bawah ini masih dianggap di Beranda
  let closer = null;
  let goingHome = false;
  history.scrollRestoration = "manual";   // posisi scroll diatur sendiri

  const guarded = () => history.state?.guard;
  const guard = () => { if (!guarded()) history.pushState({ guard: true }, ""); };
  const arm = () => { if (!goingHome && scrollY > TOP) guard(); };

  window.overlay = {
    open(close) { closer = close; guard(); },
    done(then) { closer = null; then?.(); arm(); }
  };

  addEventListener("scroll", () => {
    if (goingHome) { if (scrollY <= TOP) goingHome = false; return; }
    if (!closer) arm();
  }, { passive: true });
  // Chrome hanya menghormati entri riwayat setelah halaman pernah diketuk/diklik.
  addEventListener("pointerup", () => { if (!closer) arm(); });
  ["touchstart", "wheel"].forEach(type => addEventListener(type, () => { goingHome = false; }, { passive: true }));

  addEventListener("popstate", () => {
    if (guarded()) return;                 // maju lagi
    if (closer) {
      const close = closer;
      closer = null;
      close();
      arm();
    } else if (scrollY > TOP) {
      goingHome = true;
      history.replaceState(null, "", location.pathname + location.search);
      scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    } else {
      history.back();                      // sudah di Beranda: langsung keluar
    }
  });

  // Link #bagian di dalam halaman tidak menambah riwayat.
  addEventListener("click", e => {
    const link = e.target.closest?.('a[href^="#"]');
    const id = link?.getAttribute("href").slice(1);
    const target = id && document.getElementById(id);
    if (!target || e.defaultPrevented) return;
    e.preventDefault();
    goingHome = false;
    history.replaceState(history.state, "", `#${id}`);
    target.scrollIntoView();
  });
})();
