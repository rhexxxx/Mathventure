// Hamburger menu + tombol suara (dipakai semua halaman)
(function () {
  var toggle = document.querySelector('.menu-toggle');
  var menu = document.getElementById('mobile-menu');
  var soundBtns = document.querySelectorAll('[data-sound-toggle]');
  var MOBILE = window.matchMedia('(max-width: 600px)');

  /* ---- Buka / tutup menu ---- */
  function setMenu(open) {
    if (!toggle || !menu) return;
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
  }

  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      setMenu(!menu.classList.contains('open'));
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { setMenu(false); toggle.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.topbar')) setMenu(false);
    });
    MOBILE.addEventListener('change', function (e) {
      if (!e.matches) setMenu(false);
    });
  }

  /* ---- Suara nyala / mati (tersimpan antar halaman) ---- */
  var muted = false;
  try { muted = localStorage.getItem('mathventure-muted') === '1'; } catch (err) {}

  function renderSound() {
    soundBtns.forEach(function (btn) {
      btn.classList.toggle('is-muted', muted);
      btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
      var state = btn.querySelector('.mm-state');
      if (state) state.textContent = muted ? 'Mati' : 'Nyala';
    });
  }

  soundBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      muted = !muted;
      try { localStorage.setItem('mathventure-muted', muted ? '1' : '0'); } catch (err) {}
      renderSound();
      // Di sini kamu bisa menambah kode untuk benar-benar mematikan audio game
    });
  });

  renderSound();
})();