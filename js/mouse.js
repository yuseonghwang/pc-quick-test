/* =========================================================
   마우스 테스트
   - 좌(0)·휠(1)·우(2)·뒤로(3)·앞으로(4) 버튼 클릭 카운터
   - 더블클릭 불량 / 채터링 자동 감지 (50ms 안 같은 버튼 재입력, 놓기 전 재입력)
   - 폴링레이트(Hz) 측정 (getCoalescedEvents 포함) · 휠 방향 확인
   ========================================================= */
(function () {
  'use strict';

  var PQ = window.PQ = window.PQ || {};

  var CHATTER_MS = 50;
  var DOUBLE_MS = 500;
  var FLASH_CLASS = ['flash-left', 'flash-middle', 'flash-right', 'flash-back', 'flash-forward'];

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  var S = {
    counts: [0, 0, 0, 0, 0],
    downState: [false, false, false, false, false],
    lastDown: {},
    minGap: null,
    doubleIntent: 0,
    chatter: 0,
    log: [],
    wheel: { up: 0, down: 0, left: 0, right: 0, last: '—' },
    hz: 0,
    hzMax: 0,
    gapMs: null,
    samples: 0
  };

  var moveTimes = [];
  var rafPending = false;
  var flashTimer = null;
  var mcTimers = {};
  var wdTimers = {};
  var initialized = false;
  var dom = {};

  function $(id) { return document.getElementById(id); }

  function hhmmss() {
    var d = new Date();
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  function addLog(text, cls) {
    S.log.unshift({ text: text, cls: cls || '' });
    if (S.log.length > 6) S.log.length = 6;
  }

  function padFlash(btn) {
    var cls = btn === 0 ? FLASH_CLASS[0] : (btn === 1 ? FLASH_CLASS[1] : (btn === 2 ? FLASH_CLASS[2] : (btn === 3 ? FLASH_CLASS[3] : FLASH_CLASS[4])));
    dom.flash.className = 'pad-flash ' + cls;
    if (flashTimer) window.clearTimeout(flashTimer);
    flashTimer = window.setTimeout(function () { dom.flash.className = 'pad-flash'; }, 150);
  }

  function badge(el, text, cls) {
    el.textContent = text;
    el.className = 'badge-mini' + (cls ? ' ' + cls : '');
  }

  function gradeOf(hz) {
    if (hz <= 0) return { label: '측정 전', cls: '' };
    if (hz >= 500) return { label: '고성능 (500Hz↑)', cls: 'is-done' };
    if (hz >= 200) return { label: '게이밍급 (200Hz↑)', cls: 'is-done' };
    if (hz >= 90) return { label: '사무용 (125Hz급)', cls: 'is-progress' };
    return { label: '낮음 (측정 환경 한계 가능)', cls: '' };
  }

  function countText(n) { return String(n); }

  function render() {
    // 버튼 카운터
    for (var b = 0; b <= 4; b++) {
      var n = $('cnt-' + b);
      if (n) n.textContent = countText(S.counts[b]);
      var mc = dom.buttonBox ? dom.buttonBox.querySelector('.mc[data-btn="' + b + '"]') : null;
      if (mc) {
        var ok = (b === 0 && S.counts[0] >= 3) || (b === 1 && S.counts[1] >= 1) || (b === 2 && S.counts[2] >= 1) ||
                 ((b === 3 || b === 4) && S.counts[b] >= 1);
        mc.classList.toggle('is-done', ok);
      }
    }

    // 더블클릭·채터링
    dom.chatter.textContent = String(S.chatter);
    dom.minGap.textContent = S.minGap === null ? '—' : S.minGap.toFixed(1) + ' ms';
    dom.double.textContent = String(S.doubleIntent);
    dom.cardDouble.classList.toggle('is-chatter', S.chatter > 0);
    if (S.chatter > 0) badge(dom.chatterBadge, '의심 ' + S.chatter + '건', 'is-warn');
    else if (S.counts.some(function (c) { return c > 0; })) badge(dom.chatterBadge, '이상 없음', 'is-done');
    else badge(dom.chatterBadge, '대기', '');

    // 폴링레이트
    dom.hz.textContent = String(S.hz);
    dom.hzMax.textContent = String(S.hzMax);
    dom.gap.textContent = S.gapMs === null ? '—' : (S.gapMs < 10 ? S.gapMs.toFixed(2) : S.gapMs.toFixed(1)) + ' ms';
    dom.samples.textContent = String(S.samples);
    var g = gradeOf(Math.max(S.hz, S.hzMax));
    dom.hzGrade.textContent = g.label;
    dom.hzGrade.className = 'badge-mini' + (g.cls ? ' ' + g.cls : '');
    dom.padLive.textContent = '표본 ' + S.samples + ' · 최근 간격 ' + (S.gapMs === null ? '—' : S.gapMs.toFixed(1) + ' ms');

    // 휠
    dom.wUp.textContent = String(S.wheel.up);
    dom.wDown.textContent = String(S.wheel.down);
    dom.wLeft.textContent = String(S.wheel.left);
    dom.wRight.textContent = String(S.wheel.right);
    dom.wheelLast.textContent = S.wheel.last;
    dom.wdUp.classList.toggle('is-done', S.wheel.up > 0);
    dom.wdDown.classList.toggle('is-done', S.wheel.down > 0);
    dom.wdLeft.classList.toggle('is-done', S.wheel.left > 0);
    dom.wdRight.classList.toggle('is-done', S.wheel.right > 0);
    if (S.wheel.up > 0 && S.wheel.down > 0) badge(dom.wheelBadge, '위·아래 정상', 'is-done');
    else if (S.wheel.up + S.wheel.down + S.wheel.left + S.wheel.right > 0) badge(dom.wheelBadge, '일부 감지', 'is-progress');
    else badge(dom.wheelBadge, '대기', '');

    // 로그
    if (S.log.length === 0) {
      dom.log.innerHTML = '<li class="log-empty">더블클릭 의심이 감지되면 여기에 표시돼요.</li>';
    } else {
      dom.log.innerHTML = S.log.map(function (it) {
        return '<li class="' + it.cls + '"><code>' + esc(it.text) + '</code></li>';
      }).join('');
    }

    notify();
  }

  function notify() {
    if (typeof PQ.notify === 'function') PQ.notify();
  }

  function scheduleRender() {
    if (rafPending) return;
    rafPending = true;
    window.requestAnimationFrame(function () {
      rafPending = false;
      render();
    });
  }

  /* ---------- 버튼 ---------- */
  function onPointerDown(e) {
    e.preventDefault();
    var b = e.button;
    if (b < 0 || b > 4) return;
    var now = performance.now();
    var wasDown = S.downState[b];

    if (wasDown) {
      S.chatter++;
      addLog(hhmmss() + '  채터링 의심: button ' + b + ' — 떼기 전에 다시 눌림', 'log-warn');
    } else {
      var prev = S.lastDown[b];
      if (prev !== undefined) {
        var gap = now - prev;
        if (gap < CHATTER_MS) {
          S.chatter++;
          addLog(hhmmss() + '  채터링 의심: button ' + b + ' — ' + gap.toFixed(1) + 'ms 만에 다시 눌림', 'log-warn');
        } else if (b === 0 && gap < DOUBLE_MS) {
          S.doubleIntent++;
        }
        if (gap < 1000 && (S.minGap === null || gap < S.minGap)) S.minGap = gap;
      }
    }

    S.downState[b] = true;
    S.lastDown[b] = now;
    S.counts[b]++;
    padFlash(b);

    var mc = dom.buttonBox ? dom.buttonBox.querySelector('.mc[data-btn="' + b + '"]') : null;
    if (mc) {
      mc.classList.add('is-hit');
      if (mcTimers[b]) window.clearTimeout(mcTimers[b]);
      mcTimers[b] = window.setTimeout(function () { mc.classList.remove('is-hit'); }, 220);
    }
    render();
  }

  function onPointerUp(e) {
    if (typeof e.button === 'number' && e.button >= 0 && e.button <= 4) {
      S.downState[e.button] = false;
    }
  }

  function releaseAll() {
    S.downState = [false, false, false, false, false];
  }

  /* ---------- 폴링레이트 ---------- */
  function onPointerMove(e) {
    if (e.pointerType === 'touch') return;
    var evs = null;
    try {
      if (typeof e.getCoalescedEvents === 'function') evs = e.getCoalescedEvents();
    } catch (err) { evs = null; }
    if (!evs || !evs.length) evs = [e];

    var lastT = e.timeStamp;
    for (var i = 0; i < evs.length; i++) {
      var t = evs[i].timeStamp || lastT;
      if (t > lastT) t = lastT;
      moveTimes.push(t);
    }
    if (moveTimes.length > 3000) moveTimes.splice(0, moveTimes.length - 3000);
    while (moveTimes.length && moveTimes[0] < lastT - 1000) moveTimes.shift();

    var n = moveTimes.length;
    var span = n >= 2 ? lastT - moveTimes[0] : 0;
    if (n >= 5 && span >= 120) {
      var hz = Math.round((n - 1) * 1000 / span);
      if (hz > 0 && hz <= 8000) {
        S.hz = hz;
        S.samples = n;
        if (span >= 250 && hz > S.hzMax) S.hzMax = hz;
        var k = Math.min(20, n - 1);
        var gaps = [];
        for (var j = n - k; j < n; j++) gaps.push(moveTimes[j] - moveTimes[j - 1]);
        gaps.sort(function (a, b) { return a - b; });
        var med = gaps[Math.floor(gaps.length / 2)];
        if (med > 0) S.gapMs = med;
      }
    }
    scheduleRender();
  }

  /* ---------- 휠 ---------- */
  function flashWd(dir) {
    var el = dir === 'up' ? dom.wdUp : (dir === 'down' ? dom.wdDown : (dir === 'left' ? dom.wdLeft : dom.wdRight));
    if (!el) return;
    el.classList.add('is-hit');
    if (wdTimers[dir]) window.clearTimeout(wdTimers[dir]);
    wdTimers[dir] = window.setTimeout(function () { el.classList.remove('is-hit'); }, 200);
  }

  function onWheel(e) {
    e.preventDefault();
    var dx = e.deltaX || 0;
    var dy = e.deltaY || 0;
    var flashed = false;
    if (dy < 0) { S.wheel.up++; flashWd('up'); flashed = true; }
    else if (dy > 0) { S.wheel.down++; flashWd('down'); flashed = true; }
    if (dx < 0) { S.wheel.left++; flashWd('left'); flashed = true; }
    else if (dx > 0) { S.wheel.right++; flashWd('right'); flashed = true; }
    S.wheel.last = 'ΔX ' + Math.round(dx) + ' · ΔY ' + Math.round(dy) + (flashed ? '' : ' (0)');
    render();
  }

  function reset() {
    S.counts = [0, 0, 0, 0, 0];
    S.downState = [false, false, false, false, false];
    S.lastDown = {};
    S.minGap = null;
    S.doubleIntent = 0;
    S.chatter = 0;
    S.log = [];
    S.wheel = { up: 0, down: 0, left: 0, right: 0, last: '—' };
    S.hz = 0;
    S.hzMax = 0;
    S.gapMs = null;
    S.samples = 0;
    moveTimes = [];
    render();
  }

  function getStatus() {
    var c = S.counts;
    var done = c[0] >= 3 && S.wheel.up >= 1 && S.wheel.down >= 1;
    var any = c[0] + c[1] + c[2] + c[3] + c[4] + S.wheel.up + S.wheel.down + S.wheel.left + S.wheel.right > 0;
    return {
      done: done,
      any: any,
      counts: c.slice(),
      side: c[3] + c[4],
      chatter: S.chatter,
      hz: S.hz,
      hzMax: S.hzMax,
      wheel: { up: S.wheel.up, down: S.wheel.down, left: S.wheel.left, right: S.wheel.right },
      detail: '좌 ' + c[0] + ' · 우 ' + c[2] + ' · 휠 ' + c[1] + ' · 사이드 ' + (c[3] + c[4]) +
        ' · 더블클릭 의심 ' + S.chatter + '건 · 최고 ' + S.hzMax + ' Hz'
    };
  }

  function init() {
    if (initialized) return;
    initialized = true;

    dom.pad = $('mouse-pad');
    dom.flash = $('pad-flash');
    dom.padLive = $('pad-live');
    dom.buttonBox = $('mouse-buttons');
    dom.chatter = $('mouse-chatter');
    dom.minGap = $('mouse-min-gap');
    dom.double = $('mouse-double');
    dom.chatterBadge = $('mouse-chatter-badge');
    dom.cardDouble = $('card-double');
    dom.hz = $('mouse-hz');
    dom.hzMax = $('mouse-hz-max');
    dom.gap = $('mouse-gap');
    dom.samples = $('mouse-samples');
    dom.hzGrade = $('mouse-poll-grade');
    dom.wUp = $('wheel-up');
    dom.wDown = $('wheel-down');
    dom.wLeft = $('wheel-left');
    dom.wRight = $('wheel-right');
    dom.wheelLast = $('wheel-last');
    dom.wheelBadge = $('mouse-wheel-badge');
    dom.wdUp = dom.pad.closest('.mouse-layout').querySelector('.wd[data-dir="up"]');
    dom.wdDown = dom.pad.closest('.mouse-layout').querySelector('.wd[data-dir="down"]');
    dom.wdLeft = dom.pad.closest('.mouse-layout').querySelector('.wd[data-dir="left"]');
    dom.wdRight = dom.pad.closest('.mouse-layout').querySelector('.wd[data-dir="right"]');
    dom.log = $('mouse-log');

    dom.pad.addEventListener('pointerdown', onPointerDown);
    dom.pad.addEventListener('pointermove', onPointerMove);
    dom.pad.addEventListener('pointerleave', releaseAll);
    dom.pad.addEventListener('pointercancel', releaseAll);
    dom.pad.addEventListener('wheel', onWheel, { passive: false });
    dom.pad.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    dom.pad.addEventListener('auxclick', function (e) { e.preventDefault(); });
    dom.pad.addEventListener('mousedown', function (e) { e.preventDefault(); });
    dom.pad.addEventListener('dragstart', function (e) { e.preventDefault(); });

    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', releaseAll);

    $('mouse-reset').addEventListener('click', function () {
      reset();
      if (this.blur) this.blur();
    });

    render();
  }

  PQ.mouse = {
    init: init,
    reset: reset,
    getStatus: getStatus,
    _debug: function () { return S; }
  };
})();
