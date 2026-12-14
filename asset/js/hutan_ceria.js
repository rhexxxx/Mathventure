/* ==========================================================
   Alur kuis Mathventure: Hutan Ceria (5 soal) - HTML, CSS, JS, jQuery
   ========================================================== */
$(function () {
  'use strict';

  /* ---------- Pengaturan ---------- */
  var CFG = {
    worldKey: 'hutan_ceria',
    worldName: 'Hutan Ceria',
    topic: 'Penjumlahan',
    defaultName: 'Boro',          // dipakai jika nama maskot belum terbaca
    lives: 3,
    feedbackMs: 2200,             // lama tampilan "benar/salah" sebelum lanjut otomatis
    endOnZeroLives: true,         // true: nyawa habis = kuis berhenti
    passCorrect: 3,               // minimal benar agar level dianggap selesai
    storageKey: 'mathventure-progress',
    nameKey: 'mathventure-player-name',  // sama dengan persiapan.js
    imageBase: './asset/kuis/soal/Hutan Ajaib/',  // folder gambar soal
    imageExt: '.jpeg',
    pointsCorrect: 1000,                 // poin dasar tiap jawaban benar
    pointsSpeedMax: 600,                 // bonus kecepatan maksimal per soal
    speedFullSec: 4,                     // dijawab <= 4 detik = bonus penuh
    speedZeroSec: 24,                    // dijawab >= 24 detik = tanpa bonus
    pointsPerLife: 150,                  // bonus tiap nyawa tersisa saat semua soal selesai
    afterOnWrong: false                  // true: gambar "after" tampil juga saat jawaban salah
  };

  /* ---------- Bank soal (isi sendiri) ----------
     answer = indeks jawaban benar (0 = A, 1 = B, 2 = C)
     {nama} otomatis diganti nama maskot/pemain */
  var QUESTIONS = [
    { scene: 'Gerbang Semak Duri',
      title: 'Gerbang terkunci oleh dua akar ajaib.',
      story: 'Kumpulkan 4 buah beri merah dan 3 buah beri biru untuk membuka gerbang akar! Berapa total buah beri yang kamu kumpulkan?',
      nums: [4, 3], op: '+', options: [6, 7, 8], answer: 1 },
    { scene: 'Jembatan Kayu Rapuh',
      title: 'Jembatan kurang beberapa bilah papan.',
      story: 'Di ujung jembatan sudah ada 6 papan kayu. Kamu membawa 5 papan tambahan dari tasmu. Berapa jumlah semua papan kayu sekarang?',
      nums: [6, 5], op: '+', options: [9, 10, 11], answer: 2 },
    { scene: 'Jamur Bercahaya',
      title: 'Jalan menuju gua sangat gelap, butuh lentera jamur.',
      story: 'Kamu memetik 7 jamur kuning dan 9 jamur hijau untuk membuat obor. Berapa jumlah semua jamur di tasmu?',
      nums: [7, 9], op: '+', options: [16, 17, 18], answer: 0 },
    { scene: 'Ramuan Peri Hutan',
      title: 'Peri meminta bantuan meracik obat penyembuh.',
      story: 'Masukkan 6 tetes embun pagi, 5 tetes madu, dan 4 tetes air sungai ke kuali. Berapa total ramuan di dalamnya?',
      nums: [6, 5, 4], op: '+', options: [14, 15, 16], answer: 1 },
    { scene: 'Boss: Golem Kayu Raksasa', boss: true,
      title: 'Golem menjaga portal menuju dunia berikutnya.',
      story: 'Kumpulkan energi untuk menyerang Golem! Seranganmu butuh 7 energi daun, 8 energi batu, dan 5 energi cahaya. Berapa total energi seranganmu?',
      nums: [7, 8, 5], op: '+', options: [18, 19, 20], answer: 2 }
  ];
  // Pengecekan otomatis: jawaban harus sama dengan hasil penjumlahan (cek di Console)
  $.each(QUESTIONS, function (k, q) {
    var sum = 0; $.each(q.nums, function (_, n) { sum += n; });
    if (q.options[q.answer] !== sum) console.warn('Soal ' + (k + 1) + ': kunci jawaban tidak cocok dengan hasil ' + sum);
  });
  var TOTAL = QUESTIONS.length;
  var HEART_SVG = '<svg class="heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6 5c2 0 3.4 1.1 4.2 2.4h.1C11.1 6.1 12.5 5 14.5 5c3.3 0 5.1 3.4 3.6 6.8C19.5 16.4 12 21 12 21z"/></svg>';

  /* ---------- Status ---------- */
  var state = {};

  function resetState() {
    state = { i: 0, lives: CFG.lives, correct: 0, results: [], locked: false, paused: false,
              finished: false, noAfter: {}, score: 0, qStart: 0, seconds: 0, timerId: null, nextId: null };
  }

  /* ---------- Util ---------- */
  function playerName() {
    var saved = '';
    try { saved = (localStorage.getItem(CFG.nameKey) || '').trim(); } catch (e) { /* abaikan */ }
    if (saved) return saved;                                   // nama dari halaman persiapan
    var n = $('.companion-text strong').first().text().trim().split(' ')[0];
    return n || CFG.defaultName;
  }
  function fmt(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  // soal1-before.jpeg / soal1-after.jpeg, dst. (spasi pada nama folder otomatis di-encode)
  function imgSrc(i, kind) { return encodeURI(CFG.imageBase + 'soal' + (i + 1) + '-' + kind + CFG.imageExt); }
  function preloadImages() {
    $.each(QUESTIONS, function (i) {
      var b = new Image(); b.src = imgSrc(i, 'before');
      var a = new Image(); a.onerror = function () { state.noAfter[i] = true; }; a.src = imgSrc(i, 'after');
    });
  }
  function showAfter(i) {
    if (state.noAfter[i]) return;                 // gambar after tidak ada: tetap pakai before
    var $img = $('#qImg');
    $img.css('opacity', 0);
    setTimeout(function () {
      if (state.i !== i) return;                  // pemain sudah pindah soal
      $img.attr('src', imgSrc(i, 'after')).css('opacity', 1);
    }, 220);
  }
  function sfx(name) { /* hook efek suara, mis. new Audio('./asset/sfx/' + name + '.mp3').play() */ }

  /* ---------- Timer ---------- */
  function startTimer() {
    stopTimer();
    state.timerId = setInterval(function () {
      state.seconds++;
      $('#timer').text(fmt(state.seconds));
    }, 1000);
  }
  function stopTimer() { clearInterval(state.timerId); state.timerId = null; }

  /* ---------- Tampilan: progres & nyawa ---------- */
  function renderProgress() {
    var html = '';
    for (var k = 0; k < TOTAL; k++) {
      var cls = 'seg';
      if (state.results[k] === true) cls += ' ok';
      else if (state.results[k] === false) cls += ' miss';
      else if (k === state.i) cls += ' current';
      html += '<span class="' + cls + '"></span>';
    }
    $('#progress').html(html).attr('aria-valuenow', state.results.length);
  }
  function renderHearts(popIndex) {
    var html = '';
    for (var k = 0; k < CFG.lives; k++) html += HEART_SVG;
    var $h = $('#hearts').html(html).attr('aria-label', 'Nyawa tersisa ' + state.lives);
    $h.find('.heart').each(function (k) {
      if (k >= state.lives) $(this).addClass('lost');
      if (k === popIndex) $(this).addClass('pop');
    });
  }

  /* ---------- Tampilan: soal ---------- */
  function renderQuestion() {
    var q = QUESTIONS[state.i], name = playerName();
    state.locked = false;
    state.qStart = state.seconds;

    $('#qCard').removeClass('is-correct is-wrong');
    $('#qFeedback').prop('hidden', true);
    $('#qBody').prop('hidden', false);

    $('#qTag').text('Tantangan untuk ' + name);
    $('#qTitle').text(q.title);
    $('#qStory').text(q.story.replace(/\{nama\}/g, name));
    var eq = '';
    $.each(q.nums, function (k, n) {
      eq += (k ? '<span class="eq-op">' + q.op + '</span>' : '') + '<span class="eq-box">' + n + '</span>';
    });
    $('#equation').html(eq + '<span class="eq-op">=</span><span class="eq-box eq-blank" id="eqAns">?</span>');
    $('#scene').text(q.scene).toggleClass('boss', !!q.boss);
    $('#levelLabel').text('Level ' + (state.i + 1));

    $('#qImg').off('error').on('error', function () { $(this).hide(); })
              .css('opacity', 1).attr('src', imgSrc(state.i, 'before')).attr('alt', q.title).show();

    $('.ans').each(function (k) {
      $(this).removeClass('dim picked right wrong locked').attr('aria-disabled', 'false')
             .find('.val').text(q.options[k]);
    });
    renderProgress();
  }

  /* ---------- Menjawab ---------- */
  function answer(idx) {
    if (state.locked || state.paused || state.finished) return;
    state.locked = true;

    var q = QUESTIONS[state.i], ok = (idx === q.answer), correctVal = q.options[q.answer];
    state.results[state.i] = ok;
    var points = 0;
    if (ok) {
      var took = state.seconds - state.qStart;
      var f = Math.max(0, Math.min(1, (CFG.speedZeroSec - took) / (CFG.speedZeroSec - CFG.speedFullSec)));
      points = CFG.pointsCorrect + Math.round(CFG.pointsSpeedMax * f);
      state.score += points; state.correct++;
    } else { state.lives--; }

    $('.ans').addClass('locked').attr('aria-disabled', 'true').each(function (k) {
      var $b = $(this);
      if (k === idx) { $b.addClass('picked'); if (!ok) $b.addClass('wrong'); }
      else { $b.addClass('dim'); }
      if (!ok && k === q.answer) $b.removeClass('dim').addClass('right');
    });

    $('#eqAns').text(correctVal).addClass('filled');
    $('#qBody').prop('hidden', true);
    $('#qCard').addClass(ok ? 'is-correct' : 'is-wrong');
    $('#fbTitle').text(ok ? 'Jawaban Mu Benar' : 'Jawaban Mu Belum Tepat');
    $('#fbNum').text(correctVal);
    $('#fbHint').text(ok ? '+' + points.toLocaleString('id-ID') + ' poin' : 'Jawaban yang benar: ' + q.nums.join(' ' + q.op + ' ') + ' = ' + correctVal);
    $('#qFeedback').prop('hidden', false);

    renderProgress();
    if (!ok) renderHearts(state.lives);
    if (ok || CFG.afterOnWrong) showAfter(state.i);
    sfx(ok ? 'benar' : 'salah');

    state.nextId = setTimeout(next, CFG.feedbackMs);
  }

  function next() {
    clearTimeout(state.nextId);
    if (state.finished || state.paused) return;
    state.i++;
    if (state.lives <= 0 && CFG.endOnZeroLives) return finish();
    if (state.i >= TOTAL) return finish();
    renderQuestion();
  }

  /* ---------- Hasil akhir ---------- */
  function saveProgress(stars, passed) {
    try {
      var all = JSON.parse(localStorage.getItem(CFG.storageKey) || '{}');
      var w = all[CFG.worldKey] || { completed: false, stars: 0, bestTime: 0, bestScore: 0 };
      if (passed) w.completed = true;
      w.stars = Math.max(w.stars || 0, stars);
      w.bestScore = Math.max(w.bestScore || 0, state.score);
      if (passed && (!w.bestTime || state.seconds < w.bestTime)) w.bestTime = state.seconds;
      all[CFG.worldKey] = w;
      localStorage.setItem(CFG.storageKey, JSON.stringify(all));
    } catch (e) { /* penyimpanan tidak tersedia: abaikan */ }
  }
  function confetti() {
    var colors = ['#ffd23d', '#ff6fb1', '#5fe3ff', '#b79bff', '#ff9a5a', '#ffffff'], html = '';
    for (var k = 0; k < 36; k++) {
      html += '<span style="--x:' + (Math.random() * 100).toFixed(1) + '%;--c:' + colors[k % colors.length] +
              ';--d:' + (5 + Math.random() * 5).toFixed(1) + 's;--delay:-' + (Math.random() * 8).toFixed(1) +
              's;--rot:' + Math.round(360 + Math.random() * 720) + 'deg"></span>';
    }
    $('#confetti').html(html);
  }
  function finish() {
    state.finished = true;
    stopTimer(); clearTimeout(state.nextId);

    var allDone = state.i >= TOTAL, name = playerName();
    var passed = (state.lives > 0 || !CFG.endOnZeroLives) && state.correct >= CFG.passCorrect;
    if (allDone && state.lives > 0) state.score += state.lives * CFG.pointsPerLife;
    var stars = state.correct;                     // 1 bintang untuk tiap jawaban benar (maks. 5)
    saveProgress(stars, passed);

    var title, sub;
    if (!passed) {
      title = 'Ayo coba lagi, ' + name + '!';
      sub = state.lives <= 0 ? 'Nyawamu habis di tengah jalan. Jangan menyerah ya!' : 'Sedikit lagi! Pelajari soalnya lalu coba sekali lagi.';
    } else if (state.correct === TOTAL) {
      title = 'Luar biasa, ' + name + '!';
      sub = 'Kamu berhasil menyelesaikan ' + CFG.worldName + ' tanpa satu pun jawaban salah.';
    } else if (state.correct === TOTAL - 1) {
      title = 'Hebat sekali, ' + name + '!';
      sub = 'Kamu berhasil menyelesaikan ' + CFG.worldName + ' dengan nilai yang bagus.';
    } else {
      title = 'Kerja bagus, ' + name + '!';
      sub = 'Kamu menyelesaikan ' + CFG.worldName + '. Coba lagi untuk mendapat lebih banyak bintang.';
    }
    $('.finish-card').toggleClass('fail', !passed);
    $('#resEyebrow').text(passed ? 'Petualangan Selesai' : 'Belum Berhasil');
    $('#resTitle').text(title);
    $('#resSub').text(sub);

    var st = '';
    for (var k = 1; k <= TOTAL; k++) {
      st += '<span class="star' + (k <= stars ? ' on' : '') + '" style="animation-delay:' + (0.25 + k * 0.12).toFixed(2) + 's">&#9733;</span>';
    }
    $('#resStars').html(st).attr('aria-label', stars + ' dari ' + TOTAL + ' bintang');

    $('#resCompanion').empty().append($('.game-top .companion').first().clone());
    $('#resCorrect').text(state.correct + '/' + TOTAL);
    $('#resTime').text(fmt(state.seconds));

    var $sc = $('#resScore').text('0');
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $sc.text(state.score.toLocaleString('id-ID'));
    } else {
      $({ v: 0 }).animate({ v: state.score }, { duration: 1100, easing: 'swing',
        step: function (v) { $sc.text(Math.round(v).toLocaleString('id-ID')); },
        complete: function () { $sc.text(state.score.toLocaleString('id-ID')); } });
    }

    if (passed) confetti(); else $('#confetti').empty();
    $('body').addClass('is-finished');
    $('#result').prop('hidden', false);
    $('#btnRetry').trigger('focus');
  }

  /* ---------- Mulai / ulang ---------- */
  function start() {
    resetState();
    $('#result').prop('hidden', true);
    $('#confetti').empty();
    $('body').removeClass('is-finished');
    $('#timer').text('00:00');
    $('#worldLabel').text(CFG.worldName + ' · ' + CFG.topic);
    renderHearts(-1);
    preloadImages();
    renderQuestion();
    startTimer();
  }

  /* ---------- Jeda (konfirmasi keluar / tab disembunyikan) ---------- */
  function pause() {
    if (state.finished || state.paused) return;
    state.paused = true; stopTimer(); clearTimeout(state.nextId);
  }
  function resume() {
    if (state.finished || !state.paused) return;
    state.paused = false; startTimer();
    if (state.locked) state.nextId = setTimeout(next, 900);
  }

  /* ---------- Event ---------- */
  $('#answers').on('click', '.ans', function () { answer(Number($(this).data('i'))); });
  $('#qFeedback').on('click', function () { if (state.locked) next(); });

  $('#btnExit').on('click', function () { pause(); $('#modalExit').prop('hidden', false); $('#btnStay').trigger('focus'); });
  $('#btnStay').on('click', function () { $('#modalExit').prop('hidden', true); resume(); });
  $('#btnRetry').on('click', start);

  $(document).on('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!$('#modalExit').prop('hidden')) { $('#btnStay').trigger('click'); }
      else if (!state.finished) { $('#btnExit').trigger('click'); }
      return;
    }
    if (state.paused || state.finished) return;
    var map = { a: 0, b: 1, c: 2, '1': 0, '2': 1, '3': 2 }, k = String(e.key).toLowerCase();
    if (k in map) { answer(map[k]); }
    else if ((e.key === 'Enter' || e.key === ' ') && state.locked) { e.preventDefault(); next(); }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pause();
    else if ($('#modalExit').prop('hidden')) resume();
  });

  start();
});


/* ==========================================================
   Alur kuis Mathventure: Hutan Ceria (5 soal) - HTML, CSS, JS, jQuery
   ========================================================== */
$(function () {
  'use strict';

  /* ---------- Identitas dunia (dibaca dari halaman) ---------- */
  var BODY = document.body;
  var pageName = (location.pathname.split('/').pop() || '').replace(/\.html?$/i, '').replace(/^(kuis|game)_/, '');
  var WORLD_KEY = BODY.getAttribute('data-world') || pageName || 'hutan_ceria';
  function titleCase(k) { return k.replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); }); }

  /* ---------- Pengaturan ---------- */
  var CFG = {
    // Kunci dunia diambil dari nama halaman: kuis_laut_ajaib.html -> "laut_ajaib".
    // Bisa ditimpa lewat atribut di <body>: data-world, data-world-name, data-topic, data-images
    worldKey: WORLD_KEY,
    worldName: BODY.getAttribute('data-world-name') || titleCase(WORLD_KEY),
    topic: BODY.getAttribute('data-topic') || 'Penjumlahan',
    defaultName: 'Boro',          // dipakai jika nama maskot belum terbaca
    lives: 3,
    feedbackMs: 2200,             // lama tampilan "benar/salah" sebelum lanjut otomatis
    endOnZeroLives: true,         // true: nyawa habis = kuis berhenti
    passCorrect: 3,               // minimal benar agar level dianggap selesai
    storageKey: 'mathventure-progress',
    nameKey: 'mathventure-player-name',  // sama dengan persiapan.js
    imageBase: BODY.getAttribute('data-images') || './asset/kuis/soal/Hutan Ajaib/',  // folder gambar soal (ganti per dunia)
    imageExt: '.jpeg',
    pointsCorrect: 1000,                 // poin dasar tiap jawaban benar
    pointsSpeedMax: 600,                 // bonus kecepatan maksimal per soal
    speedFullSec: 4,                     // dijawab <= 4 detik = bonus penuh
    speedZeroSec: 24,                    // dijawab >= 24 detik = tanpa bonus
    pointsPerLife: 150,                  // bonus tiap nyawa tersisa saat semua soal selesai
    afterOnWrong: false                  // true: gambar "after" tampil juga saat jawaban salah
  };

  /* ---------- Bank soal (isi sendiri) ----------
     answer = indeks jawaban benar (0 = A, 1 = B, 2 = C)
     {nama} otomatis diganti nama maskot/pemain */
  var QUESTIONS = [
    { scene: 'Gerbang Semak Duri',
      title: 'Gerbang terkunci oleh dua akar ajaib.',
      story: 'Kumpulkan 4 buah beri merah dan 3 buah beri biru untuk membuka gerbang akar! Berapa total buah beri yang kamu kumpulkan?',
      nums: [4, 3], op: '+', options: [6, 7, 8], answer: 1 },
    { scene: 'Jembatan Kayu Rapuh',
      title: 'Jembatan kurang beberapa bilah papan.',
      story: 'Di ujung jembatan sudah ada 6 papan kayu. Kamu membawa 5 papan tambahan dari tasmu. Berapa jumlah semua papan kayu sekarang?',
      nums: [6, 5], op: '+', options: [9, 10, 11], answer: 2 },
    { scene: 'Jamur Bercahaya',
      title: 'Jalan menuju gua sangat gelap, butuh lentera jamur.',
      story: 'Kamu memetik 7 jamur kuning dan 9 jamur hijau untuk membuat obor. Berapa jumlah semua jamur di tasmu?',
      nums: [7, 9], op: '+', options: [16, 17, 18], answer: 0 },
    { scene: 'Ramuan Peri Hutan',
      title: 'Peri meminta bantuan meracik obat penyembuh.',
      story: 'Masukkan 6 tetes embun pagi, 5 tetes madu, dan 4 tetes air sungai ke kuali. Berapa total ramuan di dalamnya?',
      nums: [6, 5, 4], op: '+', options: [14, 15, 16], answer: 1 },
    { scene: 'Boss: Golem Kayu Raksasa', boss: true,
      title: 'Golem menjaga portal menuju dunia berikutnya.',
      story: 'Kumpulkan energi untuk menyerang Golem! Seranganmu butuh 7 energi daun, 8 energi batu, dan 5 energi cahaya. Berapa total energi seranganmu?',
      nums: [7, 8, 5], op: '+', options: [18, 19, 20], answer: 2 }
  ];
  // Pengecekan otomatis: jawaban harus sama dengan hasil penjumlahan (cek di Console)
  $.each(QUESTIONS, function (k, q) {
    var sum = 0; $.each(q.nums, function (_, n) { sum += n; });
    if (q.options[q.answer] !== sum) console.warn('Soal ' + (k + 1) + ': kunci jawaban tidak cocok dengan hasil ' + sum);
  });
  var TOTAL = QUESTIONS.length;
  var HEART_SVG = '<svg class="heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6 5c2 0 3.4 1.1 4.2 2.4h.1C11.1 6.1 12.5 5 14.5 5c3.3 0 5.1 3.4 3.6 6.8C19.5 16.4 12 21 12 21z"/></svg>';

  /* ---------- Status ---------- */
  var state = {};

  function resetState() {
    state = { i: 0, lives: CFG.lives, correct: 0, results: [], locked: false, paused: false,
              finished: false, noAfter: {}, score: 0, qStart: 0, seconds: 0, timerId: null, nextId: null };
  }

  /* ---------- Util ---------- */
  function playerName() {
    var saved = '';
    try { saved = (localStorage.getItem(CFG.nameKey) || '').trim(); } catch (e) { /* abaikan */ }
    if (saved) return saved;                                   // nama dari halaman persiapan
    var n = $('.companion-text strong').first().text().trim().split(' ')[0];
    return n || CFG.defaultName;
  }
  function fmt(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  // soal1-before.jpeg / soal1-after.jpeg, dst. (spasi pada nama folder otomatis di-encode)
  function imgSrc(i, kind) { return encodeURI(CFG.imageBase + 'soal' + (i + 1) + '-' + kind + CFG.imageExt); }
  function preloadImages() {
    $.each(QUESTIONS, function (i) {
      var b = new Image(); b.src = imgSrc(i, 'before');
      var a = new Image(); a.onerror = function () { state.noAfter[i] = true; }; a.src = imgSrc(i, 'after');
    });
  }
  function showAfter(i) {
    if (state.noAfter[i]) return;                 // gambar after tidak ada: tetap pakai before
    var $img = $('#qImg');
    $img.css('opacity', 0);
    setTimeout(function () {
      if (state.i !== i) return;                  // pemain sudah pindah soal
      $img.attr('src', imgSrc(i, 'after')).css('opacity', 1);
    }, 220);
  }
  function sfx(name) { /* hook efek suara, mis. new Audio('./asset/sfx/' + name + '.mp3').play() */ }

  /* ---------- Timer ---------- */
  function startTimer() {
    stopTimer();
    state.timerId = setInterval(function () {
      state.seconds++;
      $('#timer').text(fmt(state.seconds));
    }, 1000);
  }
  function stopTimer() { clearInterval(state.timerId); state.timerId = null; }

  /* ---------- Tampilan: progres & nyawa ---------- */
  function renderProgress() {
    var html = '';
    for (var k = 0; k < TOTAL; k++) {
      var cls = 'seg';
      if (state.results[k] === true) cls += ' ok';
      else if (state.results[k] === false) cls += ' miss';
      else if (k === state.i) cls += ' current';
      html += '<span class="' + cls + '"></span>';
    }
    $('#progress').html(html).attr('aria-valuenow', state.results.length);
  }
  function renderHearts(popIndex) {
    var html = '';
    for (var k = 0; k < CFG.lives; k++) html += HEART_SVG;
    var $h = $('#hearts').html(html).attr('aria-label', 'Nyawa tersisa ' + state.lives);
    $h.find('.heart').each(function (k) {
      if (k >= state.lives) $(this).addClass('lost');
      if (k === popIndex) $(this).addClass('pop');
    });
  }

  /* ---------- Tampilan: soal ---------- */
  function renderQuestion() {
    var q = QUESTIONS[state.i], name = playerName();
    state.locked = false;
    state.qStart = state.seconds;

    $('#qCard').removeClass('is-correct is-wrong');
    $('#qFeedback').prop('hidden', true);
    $('#qBody').prop('hidden', false);

    $('#qTag').text('Tantangan untuk ' + name);
    $('#qTitle').text(q.title);
    $('#qStory').text(q.story.replace(/\{nama\}/g, name));
    var eq = '';
    $.each(q.nums, function (k, n) {
      eq += (k ? '<span class="eq-op">' + q.op + '</span>' : '') + '<span class="eq-box">' + n + '</span>';
    });
    $('#equation').html(eq + '<span class="eq-op">=</span><span class="eq-box eq-blank" id="eqAns">?</span>');
    $('#scene').text(q.scene).toggleClass('boss', !!q.boss);
    $('#levelLabel').text('Level ' + (state.i + 1));

    $('#qImg').off('error').on('error', function () { $(this).hide(); })
              .css('opacity', 1).attr('src', imgSrc(state.i, 'before')).attr('alt', q.title).show();

    $('.ans').each(function (k) {
      $(this).removeClass('dim picked right wrong locked').attr('aria-disabled', 'false')
             .find('.val').text(q.options[k]);
    });
    renderProgress();
  }

  /* ---------- Menjawab ---------- */
  function answer(idx) {
    if (state.locked || state.paused || state.finished) return;
    state.locked = true;

    var q = QUESTIONS[state.i], ok = (idx === q.answer), correctVal = q.options[q.answer];
    state.results[state.i] = ok;
    var points = 0;
    if (ok) {
      var took = state.seconds - state.qStart;
      var f = Math.max(0, Math.min(1, (CFG.speedZeroSec - took) / (CFG.speedZeroSec - CFG.speedFullSec)));
      points = CFG.pointsCorrect + Math.round(CFG.pointsSpeedMax * f);
      state.score += points; state.correct++;
    } else { state.lives--; }
    saveProgress(state.correct, false);            // progres percobaan ini tercatat meski pemain keluar di tengah kuis

    $('.ans').addClass('locked').attr('aria-disabled', 'true').each(function (k) {
      var $b = $(this);
      if (k === idx) { $b.addClass('picked'); if (!ok) $b.addClass('wrong'); }
      else { $b.addClass('dim'); }
      if (!ok && k === q.answer) $b.removeClass('dim').addClass('right');
    });

    $('#eqAns').text(correctVal).addClass('filled');
    $('#qBody').prop('hidden', true);
    $('#qCard').addClass(ok ? 'is-correct' : 'is-wrong');
    $('#fbTitle').text(ok ? 'Jawaban Mu Benar' : 'Jawaban Mu Belum Tepat');
    $('#fbNum').text(correctVal);
    $('#fbHint').text(ok ? '+' + points.toLocaleString('id-ID') + ' poin' : 'Jawaban yang benar: ' + q.nums.join(' ' + q.op + ' ') + ' = ' + correctVal);
    $('#qFeedback').prop('hidden', false);

    renderProgress();
    if (!ok) renderHearts(state.lives);
    if (ok || CFG.afterOnWrong) showAfter(state.i);
    sfx(ok ? 'benar' : 'salah');

    state.nextId = setTimeout(next, CFG.feedbackMs);
  }

  function next() {
    clearTimeout(state.nextId);
    if (state.finished || state.paused) return;
    state.i++;
    if (state.lives <= 0 && CFG.endOnZeroLives) return finish();
    if (state.i >= TOTAL) return finish();
    renderQuestion();
  }

  /* ---------- Hasil akhir ---------- */
  function saveProgress(stars, passed) {
    try {
      var all = JSON.parse(localStorage.getItem(CFG.storageKey) || '{}');
      var w = all[CFG.worldKey] || { completed: false, stars: 0, bestTime: 0, bestScore: 0 };
      w.total = TOTAL;                             // jumlah level dunia ini (dipakai kartu di beranda)
      w.run = state.correct;                       // progres percobaan terakhir (dipakai kartu di beranda)
      if (passed) w.completed = true;
      w.stars = Math.max(w.stars || 0, stars);
      w.bestScore = Math.max(w.bestScore || 0, state.score);
      if (passed && (!w.bestTime || state.seconds < w.bestTime)) w.bestTime = state.seconds;
      all[CFG.worldKey] = w;
      localStorage.setItem(CFG.storageKey, JSON.stringify(all));
    } catch (e) { /* penyimpanan tidak tersedia: abaikan */ }
  }
  function confetti() {
    var colors = ['#ffd23d', '#ff6fb1', '#5fe3ff', '#b79bff', '#ff9a5a', '#ffffff'], html = '';
    for (var k = 0; k < 36; k++) {
      html += '<span style="--x:' + (Math.random() * 100).toFixed(1) + '%;--c:' + colors[k % colors.length] +
              ';--d:' + (5 + Math.random() * 5).toFixed(1) + 's;--delay:-' + (Math.random() * 8).toFixed(1) +
              's;--rot:' + Math.round(360 + Math.random() * 720) + 'deg"></span>';
    }
    $('#confetti').html(html);
  }
  function finish() {
    state.finished = true;
    stopTimer(); clearTimeout(state.nextId);

    var allDone = state.i >= TOTAL, name = playerName();
    var passed = (state.lives > 0 || !CFG.endOnZeroLives) && state.correct >= CFG.passCorrect;
    if (allDone && state.lives > 0) state.score += state.lives * CFG.pointsPerLife;
    var stars = state.correct;                     // 1 bintang untuk tiap jawaban benar (maks. 5)
    saveProgress(stars, passed);

    var title, sub;
    if (!passed) {
      title = 'Ayo coba lagi, ' + name + '!';
      sub = state.lives <= 0 ? 'Nyawamu habis di tengah jalan. Jangan menyerah ya!' : 'Sedikit lagi! Pelajari soalnya lalu coba sekali lagi.';
    } else if (state.correct === TOTAL) {
      title = 'Luar biasa, ' + name + '!';
      sub = 'Kamu berhasil menyelesaikan ' + CFG.worldName + ' tanpa satu pun jawaban salah.';
    } else if (state.correct === TOTAL - 1) {
      title = 'Hebat sekali, ' + name + '!';
      sub = 'Kamu berhasil menyelesaikan ' + CFG.worldName + ' dengan nilai yang bagus.';
    } else {
      title = 'Kerja bagus, ' + name + '!';
      sub = 'Kamu menyelesaikan ' + CFG.worldName + '. Coba lagi untuk mendapat lebih banyak bintang.';
    }
    $('.finish-card').toggleClass('fail', !passed);
    $('#resEyebrow').text(passed ? 'Petualangan Selesai' : 'Belum Berhasil');
    $('#resTitle').text(title);
    $('#resSub').text(sub);

    var st = '';
    for (var k = 1; k <= TOTAL; k++) {
      st += '<span class="star' + (k <= stars ? ' on' : '') + '" style="animation-delay:' + (0.25 + k * 0.12).toFixed(2) + 's">&#9733;</span>';
    }
    $('#resStars').html(st).attr('aria-label', stars + ' dari ' + TOTAL + ' bintang');

    $('#resCompanion').empty().append($('.game-top .companion').first().clone());
    $('#resCorrect').text(state.correct + '/' + TOTAL);
    $('#resTime').text(fmt(state.seconds));

    var $sc = $('#resScore').text('0');
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $sc.text(state.score.toLocaleString('id-ID'));
    } else {
      $({ v: 0 }).animate({ v: state.score }, { duration: 1100, easing: 'swing',
        step: function (v) { $sc.text(Math.round(v).toLocaleString('id-ID')); },
        complete: function () { $sc.text(state.score.toLocaleString('id-ID')); } });
    }

    if (passed) confetti(); else $('#confetti').empty();
    $('body').addClass('is-finished');
    $('#result').prop('hidden', false);
    $('#btnRetry').trigger('focus');
  }

  /* ---------- Mulai / ulang ---------- */
  function start() {
    resetState();
    $('#result').prop('hidden', true);
    $('#confetti').empty();
    $('body').removeClass('is-finished');
    $('#timer').text('00:00');
    $('#worldLabel').text(CFG.worldName + ' · ' + CFG.topic);
    renderHearts(-1);
    preloadImages();
    renderQuestion();
    startTimer();
  }

  /* ---------- Jeda (konfirmasi keluar / tab disembunyikan) ---------- */
  function pause() {
    if (state.finished || state.paused) return;
    state.paused = true; stopTimer(); clearTimeout(state.nextId);
  }
  function resume() {
    if (state.finished || !state.paused) return;
    state.paused = false; startTimer();
    if (state.locked) state.nextId = setTimeout(next, 900);
  }

  /* ---------- Event ---------- */
  $('#answers').on('click', '.ans', function () { answer(Number($(this).data('i'))); });
  $('#qFeedback').on('click', function () { if (state.locked) next(); });

  $('#btnExit').on('click', function () { pause(); $('#modalExit').prop('hidden', false); $('#btnStay').trigger('focus'); });
  $('#btnStay').on('click', function () { $('#modalExit').prop('hidden', true); resume(); });
  $('#btnRetry').on('click', start);

  $(document).on('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!$('#modalExit').prop('hidden')) { $('#btnStay').trigger('click'); }
      else if (!state.finished) { $('#btnExit').trigger('click'); }
      return;
    }
    if (state.paused || state.finished) return;
    var map = { a: 0, b: 1, c: 2, '1': 0, '2': 1, '3': 2 }, k = String(e.key).toLowerCase();
    if (k in map) { answer(map[k]); }
    else if ((e.key === 'Enter' || e.key === ' ') && state.locked) { e.preventDefault(); next(); }
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pause();
    else if ($('#modalExit').prop('hidden')) resume();
  });

  start();
});