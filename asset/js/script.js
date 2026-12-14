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
    });
  });

  renderSound();
})();


// Teman petualang: pilihan disimpan, lalu dipakai di navbar semua halaman
(function () {
  var STORAGE_KEY = 'mathventure-mascot';      // id maskot terpilih
  var IMG_KEY = 'mathventure-mascot-img';      // path gambar maskot terpilih
  var DEFAULT_ID = 'momo';

  /* Nama tiap maskot (dipakai di navbar).
     `img` opsional: isi bila ingin menetapkan gambar dari sini.
     Jika dikosongkan, gambar diambil dari <img src="..."> kartu/slot
     di HTML, lalu disimpan agar tampil di navbar halaman lain. */
  var MASCOTS = {
    momo: { name: 'Momo si Naga',      img: '' },
    bibo: { name: 'Bibo si Robot',     img: '' },
    kiki: { name: 'Kiki si Kelinci',   img: '' },
    pip:  { name: 'Pip si Kucing',     img: '' },
    tobi: { name: 'Tobi si Kura-Kura', img: '' },
    lala: { name: 'Lala si Penyihir',  img: '' }
  };

  function read(key) {
    try { return localStorage.getItem(key) || ''; } catch (err) { return ''; }
  }
  function write(key, val) {
    try { localStorage.setItem(key, val); } catch (err) {}
  }

  function getSelected() {
    var id = read(STORAGE_KEY) || DEFAULT_ID;
    return MASCOTS[id] ? id : DEFAULT_ID;
  }

  /* Path gambar di halaman ini (kartu / slot) untuk maskot tertentu */
  function pageImg(id) {
    var el = document.querySelector('[data-mascot="' + id + '"] img');
    return el ? (el.getAttribute('src') || '') : '';
  }

  /* Urutan: data di atas -> gambar di halaman ini -> gambar tersimpan */
  function getImg(id) {
    return MASCOTS[id].img || pageImg(id) || read(IMG_KEY);
  }

  /* Isi avatar; jika belum ada gambar tampilkan huruf pertama nama */
  function setAvatar(avatar, name, src) {
    if (!avatar) return;
    var img = avatar.querySelector('img');
    avatar.setAttribute('data-initial', name.charAt(0));
    if (img) img.alt = name;
    if (src) {
      if (img && img.getAttribute('src') !== src) img.src = src;
      avatar.classList.add('has-img');
    } else {
      if (img) img.removeAttribute('src');
      avatar.classList.remove('has-img');
    }
  }

  /* Profil di navbar (topbar desktop + menu hamburger) */
  function renderProfile(id) {
    var m = MASCOTS[id];
    var src = getImg(id);
    document.querySelectorAll('.companion, .mm-profile').forEach(function (box) {
      var name = box.querySelector('.companion-text strong');
      if (name) name.textContent = m.name;
      setAvatar(box.querySelector('.companion-avatar'), m.name, src);
    });
  }

  /* Gambar kartu / slot diisi dari data di atas (jika ada) */
  function renderImages() {
    document.querySelectorAll('[data-mascot]').forEach(function (el) {
      var m = MASCOTS[el.getAttribute('data-mascot')];
      var img = el.querySelector('img');
      if (m && img && m.img) img.src = m.img;
    });
  }

  /* Halaman Maskot: kartu + tombol Pakai */
  function renderCards(id) {
    document.querySelectorAll('.mascot-card[data-mascot]').forEach(function (card) {
      var active = card.getAttribute('data-mascot') === id;
      var btn = card.querySelector('.btn-mascot');
      card.classList.toggle('is-selected', active);
      if (!btn) return;
      btn.classList.toggle('btn-current', active);
      btn.classList.toggle('btn-use', !active);
      btn.disabled = active;
      btn.textContent = active ? 'Sedang dipakai' : 'Pakai';
    });
  }

  /* Beranda: slot "Pilih maskotmu" */
  function renderSlots(id) {
    document.querySelectorAll('.slot[data-mascot]').forEach(function (slot) {
      var active = slot.getAttribute('data-mascot') === id;
      slot.classList.toggle('selected', active);
      slot.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function render() {
    var id = getSelected();
    // simpan gambar terbaru agar halaman lain bisa memakainya
    var src = MASCOTS[id].img || pageImg(id);
    if (src) write(IMG_KEY, src);
    renderProfile(id);
    renderCards(id);
    renderSlots(id);
  }

  function select(id) {
    if (!MASCOTS[id]) return;
    write(STORAGE_KEY, id);
    write(IMG_KEY, MASCOTS[id].img || pageImg(id));   // kosong jika belum ada gambar
    render();
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.mascot-card[data-mascot] .btn-use');
    if (btn) { select(btn.closest('.mascot-card').getAttribute('data-mascot')); return; }
    var slot = e.target.closest('.slot[data-mascot]');
    if (slot) select(slot.getAttribute('data-mascot'));
  });

  // Ikut berubah jika maskot diganti di tab lain
  window.addEventListener('storage', function (e) {
    if (e.key === STORAGE_KEY || e.key === IMG_KEY) render();
  });

  renderImages();
  render();
})();


// Musik latar (semua halaman utama), mengikuti tombol Suara
(function () {
  var DEFAULT_SRC = './asset/music/Math_Adventure_Loop.mp3';
  var SRC = document.body.getAttribute('data-music') || DEFAULT_SRC;
  var VOLUME = parseFloat(document.body.getAttribute('data-music-volume')) || 0.35;
  var MUTE_KEY = 'mathventure-muted';
  var POS_KEY = 'mathventure-music-pos:' + SRC;   // posisi disimpan per lagu

  var audio = new Audio(SRC);
  audio.loop = true;
  audio.volume = VOLUME;
  audio.preload = 'auto';

  function isMuted() {
    try { return localStorage.getItem(MUTE_KEY) === '1'; } catch (err) { return false; }
  }

  function savePos() {
    try { sessionStorage.setItem(POS_KEY, String(audio.currentTime || 0)); } catch (err) {}
  }

  // Lanjutkan dari posisi terakhir agar terasa menyambung antar halaman
  audio.addEventListener('loadedmetadata', function () {
    var pos = 0;
    try { pos = parseFloat(sessionStorage.getItem(POS_KEY)) || 0; } catch (err) {}
    if (pos > 0 && pos < audio.duration) audio.currentTime = pos;
  });

  function play() {
    if (isMuted() || document.hidden) return;
    var p = audio.play();
    if (p && p.catch) p.catch(function () { /* diblokir browser: tunggu interaksi pertama */ });
  }

  function sync() {
    if (isMuted()) audio.pause(); else play();
  }

  // Browser mengizinkan suara hanya setelah pengguna berinteraksi
  function unlock() {
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
      document.removeEventListener(ev, unlock, true);
    });
    sync();
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
    document.addEventListener(ev, unlock, true);
  });

  // Tombol Suara (listener ini jalan setelah yang mengubah status nyala/mati)
  document.querySelectorAll('[data-sound-toggle]').forEach(function (btn) {
    btn.addEventListener('click', sync);
  });

  // Sinkron jika status suara diubah di tab lain
  window.addEventListener('storage', function (e) {
    if (e.key === MUTE_KEY) sync();
  });

  // Jeda saat tab disembunyikan, lanjut saat kembali
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { audio.pause(); savePos(); } else { sync(); }
  });

  window.addEventListener('pagehide', savePos);
  setInterval(function () { if (!audio.paused) savePos(); }, 1000);

  play(); // coba langsung; jika diblokir, akan mulai saat interaksi pertama
})();

/* Halaman persiapan: validasi nama pemain, simpan, lalu pindah ke kuis */
(function () {
  'use strict';

  var NAME_KEY = 'mathventure-player-name';
  var MAX_LEN = 20;

  var form = document.querySelector('.prep-form');
  if (!form) return;

  var input = form.querySelector('#nama-petualang');
  var box = form.querySelector('.prep-input');
  var hint = form.querySelector('.prep-hint');
  var defaultHint = hint ? hint.textContent : '';

  // Ambil halaman kuis tujuan dari atribut HTML
  var NEXT_PAGE = form.dataset.nextPage;

  // Rapikan nama pemain
  function clean(v) {
    return v.replace(/[<>]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, MAX_LEN);
  }

  // Tampilkan pesan kesalahan
  function showError(msg) {
    if (hint) {
      hint.textContent = msg;
      hint.classList.add('is-error');
    }

    if (box) box.classList.add('is-error');

    input.setAttribute('aria-invalid', 'true');
    input.focus();
  }

  // Hapus pesan kesalahan
  function clearError() {
    if (hint) {
      hint.textContent = defaultHint;
      hint.classList.remove('is-error');
    }

    if (box) box.classList.remove('is-error');

    input.removeAttribute('aria-invalid');
  }

  // Isi otomatis nama pemain yang pernah disimpan
  try {
    var saved = localStorage.getItem(NAME_KEY);
    if (saved) input.value = saved;
  } catch (e) {
    // Penyimpanan tidak tersedia
  }

  input.addEventListener('input', clearError);

  // Proses ketika tombol diklik atau Enter ditekan
  form.addEventListener('submit', function (e) {
    e.preventDefault();

    var name = clean(input.value);

    if (!name) {
      showError('Ketik namamu dulu ya, petualang!');
      return;
    }

    if (!NEXT_PAGE) {
      showError('Halaman kuis belum ditentukan.');
      return;
    }

    input.value = name;

    try {
      localStorage.setItem(NAME_KEY, name);
    } catch (err) {
      // Tetap lanjut bermain
    }

    window.location.href = NEXT_PAGE;
  });

})();

/* ==========================================================
   Progres kartu dunia (beranda / jelajah)
   Tempel di bagian paling bawah script.js. Tidak perlu mengubah HTML.
   Tiap kartu hanya membaca data dunianya sendiri:
     href "persiapan_laut_ajaib.html"  ->  kunci "laut_ajaib"
   ========================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'mathventure-progress';
  var DEFAULT_TOTAL = 5;

  // Dunia yang kuisnya SUDAH jadi: kartunya selalu mengikuti progres nyata
  // (sebelum dimainkan tampil "Belum dimulai"). Kartu dunia lain tetap memakai
  // angka bawaan HTML sampai ada data kuisnya. Tambahkan kunci baru di sini.
  var AKTIF = ['hutan_ceria'];

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function readAll() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }

  function worldKeyOf(card) {
    var m = (card.getAttribute('href') || '').match(/persiapan_([a-z0-9_]+)\.html?$/i);
    return m ? m[1] : null;
  }

  function paint(card, done, total) {
    var pct = Math.round(done / total * 100);
    var info = card.querySelectorAll('.progress-info span');
    var bar = card.querySelector('.bar');
    var fill = bar && bar.querySelector('span');

    if (info[0]) info[0].textContent = done === 0 ? 'Belum dimulai' : (done === total ? 'Selesai' : 'Level ' + done + ' dari ' + total);
    if (info[1]) info[1].textContent = pct + '%';

    if (bar) {
      bar.setAttribute('role', 'progressbar');
      bar.setAttribute('aria-valuemin', '0');
      bar.setAttribute('aria-valuemax', String(total));
      bar.setAttribute('aria-valuenow', String(done));
    }
    if (fill) {
      if (!reduceMotion) fill.style.transition = 'width .6s ease';
      fill.style.width = pct + '%';
    }
  }

  function render() {
    var all = readAll();
    var cards = document.querySelectorAll('a.card[href*="persiapan_"]');
    Array.prototype.forEach.call(cards, function (card) {
      var key = worldKeyOf(card);
      if (!key) return;
      var data = all[key];
      if (!data && AKTIF.indexOf(key) === -1) return;          // belum ada kuisnya: biarkan

      var total = data && data.total > 0 ? Math.floor(data.total) : DEFAULT_TOTAL;
      var run = data && typeof data.run === 'number' ? Math.floor(data.run) : 0;
      paint(card, Math.max(0, Math.min(total, run)), total);
    });
  }

  render();
  window.addEventListener('pageshow', render);              // kembali lewat tombol Back
  window.addEventListener('storage', function (e) {         // progres berubah di tab lain
    if (e.key === STORAGE_KEY) render();
  });
})();