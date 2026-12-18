/* ==========================================================
   Alur kuis Mathventure: Gunung Hebat (5 soal, perkalian) - HTML, CSS, JS, jQuery
   ========================================================== */
$(function () {
  'use strict';

  /* ---------- Identitas dunia (dibaca dari halaman) ---------- */
  var BODY = document.body;
  var pageName = (location.pathname.split('/').pop() || '').replace(/\.html?$/i, '').replace(/^(kuis|game)_/, '');
  var WORLD_KEY = BODY.getAttribute('data-world') || pageName || 'hutan_ceria';
  function titleCase(k) { return k.replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); }); }

  // Tema warna otomatis mengikuti dunia (bisa ditimpa dengan data-theme di <body>)
  var THEME_BY_WORLD = { hutan_ceria: 'hutan', laut_ajaib: 'laut', gunung_hebat: 'gunung', luar_angkasa: 'angkasa' };
  if (!BODY.getAttribute('data-theme')) BODY.setAttribute('data-theme', THEME_BY_WORLD[WORLD_KEY] || 'hutan');

  /* ---------- Pengaturan ---------- */
  var CFG = {
    // Kunci dunia diambil dari nama halaman: kuis_laut_ajaib.html -> "laut_ajaib".
    // Bisa ditimpa lewat atribut di <body>: data-world, data-world-name, data-topic, data-images
    worldKey: WORLD_KEY,
    worldName: BODY.getAttribute('data-world-name') || titleCase(WORLD_KEY),
    topic: BODY.getAttribute('data-topic') || 'Perkalian',
    defaultName: 'Boro',          // dipakai jika nama maskot belum terbaca
    lives: 3,
    feedbackMs: 2200,             // lama tampilan "benar/salah" sebelum lanjut otomatis
    endOnZeroLives: true,         // true: nyawa habis = kuis berhenti
    passCorrect: 3,               // minimal benar agar level dianggap selesai
    storageKey: 'mathventure-progress',
    nameKey: 'mathventure-player-name',  // sama dengan persiapan.js
    // Folder gambar otomatis mengikuti kunci dunia: hutan_ceria -> ./asset/kuis/soal/hutan_ceria/
    imageBase: BODY.getAttribute('data-images') || './asset/kuis/soal/' + WORLD_KEY + '/',
    imageExt: '.jpeg',
    pointsCorrect: 1000,                 // poin dasar tiap jawaban benar
    pointsSpeedMax: 600,                 // bonus kecepatan maksimal per soal
    speedFullSec: 4,                     // dijawab <= 4 detik = bonus penuh
    speedZeroSec: 24,                    // dijawab >= 24 detik = tanpa bonus
    pointsPerLife: 150,                  // bonus tiap nyawa tersisa saat semua soal selesai
    afterOnWrong: false,                 // true: gambar "after" tampil juga saat jawaban salah
    soundBase: BODY.getAttribute('data-sounds') || './asset/music/sound/',   // folder efek suara
    sfxVolume: 0.8,
    muteKey: 'mathventure-muted',        // sama dengan tombol suara di halaman lain ('1' = senyap)
    countdownFrom: 3,                    // hitung mundur sebelum kuis dimulai (0 = tanpa hitung mundur)
    countdownStepMs: 1000,               // jeda tiap angka
    countdownGoMs: 700                   // lama tulisan "Mulai!"
  };

  /* ---------- Bank soal (isi sendiri) ----------
     Soal biasa : nums + op, mis. nums: [3, 2], op: '*'  ->  3 x 2
     Soal campur: parts, mis. [30, '-', '(', 5, '*', 5, ')']  ->  30 - (5 x 5)
     op/operator: '+' | '-' | '*' (kali, atau 'x') | '/' (bagi)
     answer     : indeks jawaban benar (0 = A, 1 = B, 2 = C)
     {nama} otomatis diganti nama maskot/pemain */
  var QUESTIONS = [
    { scene: 'Kaki Gunung Berbatu',
      title: 'Kamu menyusun batu pijakan untuk mulai mendaki.',
      story: 'Ada 3 tumpukan batu di jalur pendakian. Setiap tumpukan berisi 2 batu besar. Berapa jumlah semua batu itu?',
      nums: [3, 2], op: '*', options: [5, 6, 8], answer: 1 },
    { scene: 'Kambing Gunung Lapar',
      title: 'Kambing gunung menghalangi jalan setapak yang sempit.',
      story: 'Kamu bertemu 4 ekor kambing gunung. Setiap kambing minta diberi 3 ikat rumput segar. Berapa ikat rumput yang kamu butuhkan?',
      nums: [4, 3], op: '*', options: [7, 10, 12], answer: 2 },
    { scene: 'Elang Pembawa Kunci',
      title: 'Sarang elang berada di tebing tinggi.',
      story: 'Ada 5 sarang elang di puncak tebing. Di setiap sarang terdapat 3 butir telur emas. Berapa total telur emas semuanya?',
      nums: [5, 3], op: '*', options: [15, 18, 20], answer: 0 },
    { scene: 'Api Unggun Perkemahan',
      title: 'Suhu gunung sangat dingin, kamu menyalakan api unggun.',
      story: 'Ada 4 tungku api di pos perkemahan. Setiap tungku butuh 5 batang kayu bakar agar menyala hangat. Berapa batang kayu yang diperlukan?',
      nums: [4, 5], op: '*', options: [16, 20, 25], answer: 1 },
    { scene: 'Boss: Naga Puncak Awan', boss: true,
      title: 'Naga penjaga puncak menguji kekuatanmu sebelum menuju luar angkasa.',
      story: 'Naga memiliki 30 poin pelindung! Kamu menembakkan 5 bola cahaya, dan setiap bola mengurangi 5 poin pelindung. Berapa sisa pelindung Naga?',
      parts: [30, '-', '(', 5, '*', 5, ')'], options: [5, 20, 25], answer: 0 }
  ];
  // Susunan persamaan: soal biasa dari nums + op, soal campur dari parts
  function partsOf(q) {
    if (q.parts) return q.parts;
    var p = [];
    $.each(q.nums, function (k, n) { if (k) p.push(q.op); p.push(n); });
    return p;
  }
  function isOp(t) { return t === '+' || t === '-' || t === '*' || t === 'x' || t === '/'; }
  // Hitung dengan urutan operasi (kali/bagi lebih dulu) dan tanda kurung
  function calc(q) {
    var t = partsOf(q), pos = 0;
    function factor() {
      var x = t[pos++];
      if (x === '(') { var v = expr(); pos++; return v; }
      return x;
    }
    function term() {
      var v = factor();
      while (t[pos] === '*' || t[pos] === 'x' || t[pos] === '/') {
        var o = t[pos++], r = factor();
        v = (o === '/') ? v / r : v * r;
      }
      return v;
    }
    function expr() {
      var v = term();
      while (t[pos] === '+' || t[pos] === '-') {
        var o = t[pos++], r = term();
        v = (o === '+') ? v + r : v - r;
      }
      return v;
    }
    return expr();
  }
  // Simbol yang tampil di layar
  var OP_SYMBOL = { '+': '+', '-': '\u2212', '*': '\u00d7', 'x': '\u00d7', '/': '\u00f7' };
  function opSym(op) { return OP_SYMBOL[op] || op; }
  function eqText(q) {
    return $.map(partsOf(q), function (t) { return isOp(t) ? opSym(t) : String(t); }).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')');
  }
  // Pengecekan otomatis: kunci jawaban harus sama dengan hasil hitung (lihat Console)
  $.each(QUESTIONS, function (k, q) {
    if (q.options[q.answer] !== calc(q)) console.warn('Soal ' + (k + 1) + ': kunci jawaban tidak cocok dengan hasil ' + calc(q));
  });
  var TOTAL = QUESTIONS.length;
  var HEART_SVG = '<svg class="heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6 5c2 0 3.4 1.1 4.2 2.4h.1C11.1 6.1 12.5 5 14.5 5c3.3 0 5.1 3.4 3.6 6.8C19.5 16.4 12 21 12 21z"/></svg>';

  /* ---------- Status ---------- */
  var state = {};

  function resetState() {
    state = { i: 0, lives: CFG.lives, correct: 0, results: [], locked: false, paused: false,
              finished: false, counting: false, cdN: 0, cdId: null, noAfter: {}, score: 0, qStart: 0, seconds: 0, timerId: null, nextId: null };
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
  /* ---------- Efek suara ---------- */
  var SFX_FILES = { benar: 'true.mp3', salah: 'fail.mp3', menang: 'win.mp3', kalah: 'lose.mp3', hitung: 'count.mp3', mulai: 'go.mp3' };
  var sfxCache = {};
  function sfxMuted() {
    try { return localStorage.getItem(CFG.muteKey) === '1'; } catch (e) { return false; }
  }
  function sfxGet(name) {
    if (!sfxCache[name] && SFX_FILES[name]) {
      var a = new Audio(encodeURI(CFG.soundBase + SFX_FILES[name]));
      a.preload = 'auto'; a.volume = CFG.sfxVolume;
      sfxCache[name] = a;
    }
    return sfxCache[name];
  }
  function preloadSfx() { $.each(SFX_FILES, function (name) { sfxGet(name); }); }
  function stopSfx(except) {
    $.each(sfxCache, function (name, a) {
      if (name === except) return;
      a.pause();
      try { a.currentTime = 0; } catch (e) { /* abaikan */ }
    });
  }
  // name: 'benar' | 'salah' | 'menang' | 'kalah' | 'hitung' | 'mulai' (satu efek pada satu waktu)
  function sfx(name) {
    if (sfxMuted()) return;
    var a = sfxGet(name);
    if (!a) return;
    stopSfx(name);
    try { a.currentTime = 0; } catch (e) { /* abaikan */ }
    var p = a.play();
    if (p && p.catch) p.catch(function () { /* diblokir browser atau file tidak ada: lewati */ });
  }

  /* ---------- Hitung mundur 3-2-1 ---------- */
  function showCount(text, isGo) {
    var $n = $('#cdNum').text(text).toggleClass('go', !!isGo);
    $n.removeClass('tick');
    void $n[0].offsetWidth;                         // paksa animasi berulang tiap angka
    $n.addClass('tick');
    $('#cdLabel').text(isGo ? '' : 'Bersiaplah!');
  }
  function countdownTick() {
    if (state.cdN > 0) {
      showCount(state.cdN, false);
      sfx('hitung');
      state.cdN--;
      state.cdId = setTimeout(countdownTick, CFG.countdownStepMs);
    } else {
      showCount('Mulai!', true);
      sfx('mulai');
      state.cdId = setTimeout(endCountdown, CFG.countdownGoMs);
    }
  }
  function endCountdown() {
    state.counting = false;
    $('#countdown').prop('hidden', true);
    startTimer();                                   // waktu bermain baru berjalan setelah hitung mundur
  }
  function beginCountdown() {
    if (!CFG.countdownFrom) { startTimer(); return; }
    state.counting = true;
    state.cdN = CFG.countdownFrom;
    $('#countdown').prop('hidden', false);
    countdownTick();
  }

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
    $.each(partsOf(q), function (k, t) {
      if (t === '(' || t === ')') eq += '<span class="eq-paren">' + t + '</span>';
      else if (isOp(t)) eq += '<span class="eq-op">' + opSym(t) + '</span>';
      else eq += '<span class="eq-box">' + t + '</span>';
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
    if (state.locked || state.paused || state.finished || state.counting) return;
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
    $('#fbHint').text(ok ? '+' + points.toLocaleString('id-ID') + ' poin' : 'Jawaban yang benar: ' + eqText(q) + ' = ' + correctVal);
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
    sfx(passed ? 'menang' : 'kalah');
    $('body').addClass('is-finished');
    $('#result').prop('hidden', false);
    $('#btnRetry').trigger('focus');
  }

  /* ---------- Mulai / ulang ---------- */
  function start() {
    if (state.cdId) clearTimeout(state.cdId);
    resetState();
    stopSfx();
    preloadSfx();
    $('#result').prop('hidden', true);
    $('#confetti').empty();
    $('body').removeClass('is-finished');
    $('#timer').text('00:00');
    $('#worldLabel').text(CFG.worldName + ' · ' + CFG.topic);
    renderHearts(-1);
    preloadImages();
    renderQuestion();
    $('#countdown').prop('hidden', true);
    beginCountdown();
  }

  /* ---------- Jeda (konfirmasi keluar / tab disembunyikan) ---------- */
  function pause() {
    if (state.finished || state.paused) return;
    state.paused = true; stopTimer(); clearTimeout(state.nextId); clearTimeout(state.cdId); stopSfx();
  }
  function resume() {
    if (state.finished || !state.paused) return;
    state.paused = false;
    if (state.counting) { countdownTick(); return; }   // lanjutkan hitung mundur
    startTimer();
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