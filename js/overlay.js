/* Swipe/tombol back: tutup dulu yang sedang terbuka (menu atau sertifikat), baru keluar.
   Juga membuat tombol "kembali" di halaman detail benar-benar mundur, bukan menambah riwayat. */
(() => {
  let closer = null, after = null;
  if (history.state?.overlay) history.replaceState(null, "");   // sisa dari muat ulang

  window.overlay = {
    // Panggil saat sesuatu terbuka; close() dijalankan kalau pengguna menekan back.
    open(close) {
      closer = close;
      if (history.state?.overlay) return;
      history.scrollRestoration = "manual";
      history.pushState({ overlay: true }, "");
    },
    // Panggil setelah ditutup lewat tombol/klik, supaya riwayatnya ikut dibuang.
    done(then) {
      closer = null;
      if (!history.state?.overlay) return then?.();
      after = then || null;
      history.back();
    }
  };

  addEventListener("popstate", () => {
    if (history.state?.overlay) return;
    const close = closer, then = after;
    closer = after = null;
    history.scrollRestoration = "auto";
    close?.();
    then?.();
  });

  addEventListener("click", e => {
    const back = e.target.closest?.(".back-link");
    if (!back || !document.referrer) return;
    const from = new URL(document.referrer);
    if (from.origin !== location.origin || !["/", "/index.html"].includes(from.pathname) || history.length < 2) return;
    e.preventDefault();
    history.back();
  });
})();
