/* =========================================================
   모니터 테스트
   - 불량화소 6색 / 명암비·계조 4화면 / 가독성 3화면
   - 클릭 · Space · → 로 다음, ← 로 이전, 전체화면(네이티브 + 가상 폴백)
   ========================================================= */
(function () {
  'use strict';

  var PQ = window.PQ = window.PQ || {};

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function levelsHtml(values) {
    return '<div class="levels">' + values.map(function (v) {
      return '<div class="lvl"><span class="lvl-num">' + v + '</span>' +
        '<div class="lvl-block" style="background:rgb(' + v + ',' + v + ',' + v + ')"></div></div>';
    }).join('') + '</div>';
  }

  function fontsizesHtml() {
    var sizes = [10, 12, 14, 16, 20, 24, 32];
    return '<div class="screen dark-tone" style="background:#0e1420">' +
      '<div class="screen-title">글자 크기 테스트 — 작은 글자까지 또렷하게 읽히나요?</div>' +
      '<div class="read-wrap">' + sizes.map(function (s) {
        var sample = s >= 24 ? '가나다라 ABC 0123' : (s >= 16 ? '가나다라마바사 ABC 0123456789' : '가나다라마바사 ABC abc 0123456789');
        return '<div class="read-row" style="font-size:' + s + 'px"><span class="sz">' + s + 'px</span>' +
          '<span class="sample">' + sample + '</span></div>';
      }).join('') + '</div></div>';
  }

  var contrastTextHtml =
    '<div class="screen dark-tone" style="background:#000;padding-left:0;padding-right:0;padding-top:0;gap:0">' +
      '<div class="ct-grid">' +
        '<div class="ct-half ct-dark">' +
          '<div style="color:#ffffff">흰색 · 21:1 — 또렷하게 보이나요?</div>' +
          '<div style="color:#b3b3b3">#b3b3b3 · 10:1</div>' +
          '<div style="color:#808080">#808080 · 5.3:1</div>' +
          '<div style="color:#595959">#595959 · 3.0:1</div>' +
          '<div style="color:#333333">#333333 · 1.6:1</div>' +
        '</div>' +
        '<div class="ct-half ct-light">' +
          '<div style="color:#000000">검정 · 21:1 — 또렷하게 보이나요?</div>' +
          '<div style="color:#4d4d4d">#4d4d4d · 8.5:1</div>' +
          '<div style="color:#808080">#808080 · 3.9:1</div>' +
          '<div style="color:#a6a6a6">#a6a6a6 · 2.4:1</div>' +
          '<div style="color:#cccccc">#cccccc · 1.6:1</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  var sharpnessHtml =
    '<div class="screen dark-tone" style="background:#0e1420">' +
      '<div class="screen-title">선명도 테스트 — 1px 선이 또렷하게 구분되고, 무늬에 물결(무아레)이 없나요?</div>' +
      '<div class="sharp-wrap">' +
        '<div class="sharp-item"><div class="sharp-patch p1"></div><p>1px 세로선</p></div>' +
        '<div class="sharp-item"><div class="sharp-patch p2"></div><p>2px 세로선</p></div>' +
        '<div class="sharp-item"><div class="sharp-patch p3"></div><p>1px 체커무늬</p></div>' +
      '</div>' +
    '</div>';

  var MODES = {
    pixel: {
      label: '불량화소',
      keys: ['pixel'],
      screens: [
        { id: 'black', name: '검정', bg: '#000000', tone: 'dark', hint: '밝은 점(불량화소)이나 빛샘이 보이나요?' },
        { id: 'white', name: '흰색', bg: '#ffffff', tone: 'light', hint: '어두운 점(먹은 점)이나 얼룩이 보이나요?' },
        { id: 'red', name: '빨강', bg: '#ff0000', tone: 'dark', hint: '빨강 불량화소나 세로줄이 보이나요?' },
        { id: 'green', name: '초록', bg: '#00ff00', tone: 'light', hint: '초록 불량화소나 세로줄이 보이나요?' },
        { id: 'blue', name: '파랑', bg: '#0000ff', tone: 'dark', hint: '파랑 불량화소나 세로줄이 보이나요?' },
        { id: 'gray', name: '회색', bg: '#808080', tone: 'dark', hint: '화면 밝기가 고르게 보이나요? (얼룩·빛샘 확인)' }
      ]
    },
    contrast: {
      label: '명암비',
      screens: [
        {
          id: 'blacklevel', name: '암부 계조', bg: '#000000', tone: 'dark',
          hint: '0~10/255 칸이 왼쪽부터 몇 번째까지 보이나요?',
          html: '<div class="screen dark-tone">' +
            '<div class="screen-title">암부 계조(블랙 레벨) — 어두운 회색 6단계. 왼쪽 0은 배경과 같은 검정이에요.</div>' +
            levelsHtml([0, 2, 4, 6, 8, 10]) + '</div>'
        },
        {
          id: 'whitelevel', name: '명부 계조', bg: '#ffffff', tone: 'light',
          hint: '255~245/255 칸이 왼쪽부터 몇 번째까지 구분되나요?',
          html: '<div class="screen light-tone">' +
            '<div class="screen-title">명부 계조(화이트 레벨) — 밝은 회색 6단계. 왼쪽 255는 배경과 같은 흰색이에요.</div>' +
            levelsHtml([255, 253, 251, 249, 247, 245]) + '</div>'
        },
        {
          id: 'grayscale', name: '그레이디언트', bg: '#000000', tone: 'dark',
          hint: '부드럽게 이어지면 정상, 세로 줄무늬(밴딩)가 보이나요?',
          html: '<div class="screen dark-tone">' +
            '<div class="screen-title">그레이디언트(흑→백) — 계단처럼 끊기지 않고 자연스러운가요?</div>' +
            '<div class="grad-smooth"></div>' +
            '<div class="grad-labels"><span>0% 검정</span><span>50%</span><span>100% 흰색</span></div></div>'
        },
        {
          id: 'rgbgradient', name: '색 그라데이션', bg: '#000000', tone: 'dark',
          hint: 'R·G·B 각 색이 자연스럽게 밝아지나요?',
          html: '<div class="screen dark-tone">' +
            '<div class="screen-title">색 그라데이션 — 검정에서 빨강(R)·초록(G)·파랑(B)으로. 색이 계단처럼 끊기지 않나요?</div>' +
            '<div class="grad-bands"><div class="grad-band r">R</div><div class="grad-band g">G</div><div class="grad-band b">B</div></div></div>'
        }
      ]
    },
    text: {
      label: '가독성',
      screens: [
        {
          id: 'fontsizes', name: '글자 크기', bg: '#0e1420', tone: 'dark',
          hint: '10px부터 32px까지, 작은 글자도 또렷하게 읽히나요?',
          html: fontsizesHtml()
        },
        {
          id: 'contrasttext', name: '명암(대비)', bg: '#000000', tone: 'dark',
          hint: '위(검정 배경)·아래(흰 배경) 글자가 각각 어디까지 보이나요?',
          html: contrastTextHtml
        },
        {
          id: 'sharpness', name: '선명도(1px 선)', bg: '#0e1420', tone: 'dark',
          hint: '1px 선이 또렷하게 구분되고 물결무늬(무아레)가 없나요?',
          html: sharpnessHtml
        }
      ]
    }
  };

  var MODE_ORDER = ['pixel', 'contrast', 'text'];
  var TOTAL = { pixel: MODES.pixel.screens.length, contrast: MODES.contrast.screens.length, text: MODES.text.screens.length };

  var STATE = {
    mode: 'pixel',
    step: 0,
    visited: { pixel: [], contrast: [], text: [] }
  };

  var dom = {};
  var fsKind = null;       // null | 'native' | 'pseudo'
  var fsPseudo = false;
  var initialized = false;

  function $(id) { return document.getElementById(id); }

  function focusStage() {
    try { dom.stage.focus({ preventScroll: true }); } catch (e) { dom.stage.focus(); }
  }

  function isVisited(mode, i) { return STATE.visited[mode].indexOf(i) !== -1; }
  function visitedCount(mode) { return STATE.visited[mode].length; }

  function currentScreen() { return MODES[STATE.mode].screens[STATE.step]; }

  function render() {
    var mode = STATE.mode;
    var list = MODES[mode].screens;
    if (STATE.step < 0 || STATE.step >= list.length) STATE.step = 0;
    var sc = list[STATE.step];

    dom.stage.className = 'monitor-stage ' + (sc.tone || 'dark');
    dom.stage.style.background = sc.bg || '#000';
    dom.content.innerHTML = sc.html || '';
    dom.hint.textContent = (STATE.step + 1) + '/' + list.length + ' · ' + sc.name + ' — ' + sc.hint;
    dom.stage.setAttribute('aria-label', '모니터 테스트 ' + MODES[mode].label + ' ' + (STATE.step + 1) + '/' + list.length + ', ' + sc.name + '. 누르면 다음 화면으로 넘어갑니다.');

    renderDots();
    updateUi();
    notify();
  }

  function renderDots() {
    var list = MODES[STATE.mode].screens;
    var html = '';
    for (var i = 0; i < list.length; i++) {
      var cls = 'dot';
      if (isVisited(STATE.mode, i)) cls += ' is-visited';
      if (i === STATE.step) cls += ' is-current';
      html += '<span class="' + cls + '"></span>';
    }
    dom.dots.innerHTML = html;
  }

  function updateUi() {
    MODE_ORDER.forEach(function (m) {
      var el = $('monitor-count-' + m);
      if (el) el.textContent = visitedCount(m) + '/' + TOTAL[m];
    });
    document.querySelectorAll('.mode-btn').forEach(function (btn) {
      var on = btn.getAttribute('data-mode') === STATE.mode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    var st = getStatus();
    dom.progress.textContent = '불량화소 ' + st.pixel + '/6 · 명암비 ' + st.contrast + '/4 · 가독성 ' + st.text + '/3';
    dom.badge.className = 'badge-mini ' + (st.done ? 'is-done' : (st.any ? 'is-progress' : ''));
    dom.badge.textContent = st.done ? '✓ 점검 완료' : (st.any ? '진행 중' : '대기');
  }

  function markCurrent() {
    if (!isVisited(STATE.mode, STATE.step)) STATE.visited[STATE.mode].push(STATE.step);
  }

  function next() {
    var len = MODES[STATE.mode].screens.length;
    markCurrent();
    STATE.step = (STATE.step + 1) % len;
    markCurrent();
    render();
  }

  function prev() {
    var len = MODES[STATE.mode].screens.length;
    markCurrent();
    STATE.step = (STATE.step - 1 + len) % len;
    markCurrent();
    render();
  }

  function setMode(mode) {
    if (!MODES[mode]) return;
    STATE.mode = mode;
    STATE.step = 0;
    markCurrent();
    render();
  }

  function getStatus() {
    var pixel = visitedCount('pixel');
    var contrast = visitedCount('contrast');
    var text = visitedCount('text');
    var done = pixel >= TOTAL.pixel && contrast >= TOTAL.contrast && text >= TOTAL.text;
    var any = pixel + contrast + text > 0;
    return {
      done: done, any: any,
      pixel: pixel, contrast: contrast, text: text,
      detail: '불량화소 ' + pixel + '/6 · 명암비 ' + contrast + '/4 · 가독성 ' + text + '/3'
    };
  }

  function reset() {
    STATE.visited = { pixel: [], contrast: [], text: [] };
    STATE.step = 0;
    render();
  }

  /* ---------- 전체화면 ---------- */
  function isFs() { return fsKind === 'native' || fsPseudo; }

  function setPseudo() {
    if (document.fullscreenElement === dom.fsWrap) return;
    fsPseudo = true;
    fsKind = 'pseudo';
    dom.fsWrap.classList.add('is-fs', 'is-pseudo-fs');
    document.body.classList.add('no-scroll');
  }

  function enterFs() {
    if (isFs()) return;
    var el = dom.fsWrap;
    dom.fsWrap.classList.add('is-fs');
    document.body.classList.add('no-scroll');
    fsKind = 'pending';
    fsPseudo = false;

    var p = null;
    try {
      if (el.requestFullscreen) p = el.requestFullscreen();
      else if (el.webkitRequestFullscreen) p = el.webkitRequestFullscreen();
    } catch (err) { p = null; }

    if (p && typeof p.then === 'function') {
      p.then(function () {
        if (document.fullscreenElement === el) {
          fsKind = 'native';
        } else {
          setPseudo();
        }
      }).catch(function () {
        setPseudo();
      });
    }
    // 네이티브 전체화면이 끝내 안 되면 잠시 뒤 가상 전체화면으로 전환
    window.setTimeout(function () {
      if (fsKind === 'pending' && document.fullscreenElement !== el) setPseudo();
    }, 180);

    try { dom.stage.focus({ preventScroll: true }); } catch (e2) { dom.stage.focus(); }
  }

  function cleanupFsClasses() {
    dom.fsWrap.classList.remove('is-fs', 'is-pseudo-fs');
    document.body.classList.remove('no-scroll');
    fsKind = null;
    fsPseudo = false;
  }

  function exitFs() {
    var nativeActive = document.fullscreenElement === dom.fsWrap;
    fsPseudo = false;
    fsKind = null;
    if (nativeActive && document.exitFullscreen) {
      try {
        var p = document.exitFullscreen();
        if (p && p.catch) p.catch(function () { cleanupFsClasses(); });
      } catch (e) { cleanupFsClasses(); }
    } else {
      cleanupFsClasses();
    }
  }

  function onFullscreenChange() {
    if (document.fullscreenElement === dom.fsWrap) {
      fsKind = 'native';
      fsPseudo = false;
      dom.fsWrap.classList.remove('is-pseudo-fs');
      dom.fsWrap.classList.add('is-fs');
      document.body.classList.add('no-scroll');
    } else if (document.fullscreenElement === null) {
      cleanupFsClasses();
    }
  }

  /* ---------- 키 입력 ---------- */
  function onKeyDown(e) {
    var t = e.target;
    if (fsKind === 'pseudo' && e.code === 'Escape') {
      e.preventDefault();
      exitFs();
      return;
    }
    if (t && t.id === 'fs-exit' && (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter')) {
      return; // 전체화면 종료 버튼은 버튼 자체 동작에 맡김
    }
    var interactive = t && t.closest && t.closest('button, a, input, select, textarea');
    if (interactive && !isFs()) return;

    switch (e.code) {
      case 'Space':
      case 'ArrowRight':
      case 'Enter':
      case 'NumpadEnter':
      case 'PageDown':
        e.preventDefault();
        if (!e.repeat) next();
        break;
      case 'ArrowLeft':
      case 'PageUp':
      case 'Backspace':
        e.preventDefault();
        if (!e.repeat) prev();
        break;
      default:
        break;
    }
  }

  function notify() {
    if (typeof PQ.notify === 'function') PQ.notify();
  }

  function init() {
    if (initialized) return;
    initialized = true;

    dom.fsWrap = $('monitor-fs');
    dom.stage = $('monitor-stage');
    dom.content = $('stage-content');
    dom.hint = $('stage-hint');
    dom.dots = $('stage-dots');
    dom.badge = $('monitor-badge');
    dom.progress = $('monitor-progress-text');

    dom.stage.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('#fs-exit')) return;
      next();
    });

    $('monitor-next').addEventListener('click', function () {
      next();
      if (this.blur) this.blur();
      focusStage();
    });
    $('monitor-prev').addEventListener('click', function () {
      prev();
      if (this.blur) this.blur();
      focusStage();
    });
    $('monitor-fs-btn').addEventListener('click', function () { enterFs(); });
    $('fs-exit').addEventListener('click', function (e) {
      e.stopPropagation();
      exitFs();
    });

    document.querySelectorAll('.mode-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setMode(btn.getAttribute('data-mode'));
        if (btn.blur) btn.blur();
        focusStage();
      });
    });

    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);

    render();
  }

  PQ.monitor = {
    init: init,
    next: next,
    prev: prev,
    setMode: setMode,
    reset: reset,
    render: render,
    getStatus: getStatus,
    onKeyDown: onKeyDown,
    enterFs: enterFs,
    exitFs: exitFs,
    isFs: isFs,
    focusStage: focusStage,
    _debug: function () { return { mode: STATE.mode, step: STATE.step, visited: STATE.visited, fsKind: fsKind, fsPseudo: fsPseudo }; }
  };
})();
