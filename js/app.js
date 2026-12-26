/* =========================================================
   공통: 탭 전환 · 테마(다크/라이트) · 10초 점검 요약 · 복사 · 초기화
   ========================================================= */
(function () {
  'use strict';

  var PQ = window.PQ;
  var TABS = ['monitor', 'keyboard', 'mouse'];
  var tab = 'monitor';
  var toastTimer = null;
  var summary = {};

  function $(id) { return document.getElementById(id); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- 테마 ---------- */
  function applyTheme(theme) {
    var isLight = theme === 'light';
    document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');
    var btn = $('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
      btn.setAttribute('aria-label', isLight ? '다크 모드로 바꾸기' : '라이트 모드로 바꾸기');
    }
    var icon = $('theme-icon');
    var label = $('theme-label');
    if (icon) icon.textContent = isLight ? '🌙' : '☀️';
    if (label) label.textContent = isLight ? '다크 모드' : '라이트 모드';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isLight ? '#f2f5fb' : '#0b1220');
    try { localStorage.setItem('pq-theme', isLight ? 'light' : 'dark'); } catch (e) { /* 저장 차단 환경 무시 */ }
  }

  function loadTheme() {
    var t = 'dark';
    try { t = localStorage.getItem('pq-theme') || 'dark'; } catch (e) { t = 'dark'; }
    if (t !== 'light' && t !== 'dark') t = 'dark';
    applyTheme(t);
  }

  function toggleTheme() {
    var cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'light' ? 'dark' : 'light');
  }

  /* ---------- 탭 ---------- */
  function activateTab(name, opts) {
    if (TABS.indexOf(name) === -1) return;
    opts = opts || {};
    if (tab === 'keyboard' && name !== 'keyboard' && PQ.keyboard) PQ.keyboard.clearActive();
    if (tab === 'monitor' && name !== 'monitor' && PQ.monitor) PQ.monitor.exitFs();
    tab = name;

    qsa('.tab').forEach(function (btn) {
      var on = btn.getAttribute('data-tab') === name;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
    });
    qsa('.panel').forEach(function (p) {
      p.hidden = p.getAttribute('data-panel') !== name;
    });

    if (opts.focus !== false) {
      if (name === 'monitor' && PQ.monitor) {
        PQ.monitor.focusStage();
      } else {
        var panel = document.querySelector('.panel[data-panel="' + name + '"]');
        if (panel) {
          try { panel.focus({ preventScroll: true }); } catch (e) { panel.focus(); }
        }
      }
    }
  }

  /* ---------- 요약 ---------- */
  function setSumItem(name, st, stateText) {
    var item = document.querySelector('.sum-item[data-sum="' + name + '"]');
    var stateEl = $('sum-' + name + '-state');
    var detailEl = $('sum-' + name + '-detail');
    if (item) {
      item.classList.toggle('is-done', !!st.done);
      item.classList.toggle('is-progress', !st.done && !!st.any);
    }
    if (stateEl) stateEl.textContent = stateText;
    if (detailEl) detailEl.textContent = st.detail;
    var chip = document.querySelector('.tab-chip[data-chip="' + name + '"]');
    if (chip) {
      chip.textContent = stateText;
      chip.classList.toggle('is-done', !!st.done);
      chip.classList.toggle('is-progress', !st.done && !!st.any);
    }
  }

  function updateSummary() {
    if (!PQ.monitor || !PQ.keyboard || !PQ.mouse) return;
    var m = PQ.monitor.getStatus();
    var k = PQ.keyboard.getStatus();
    var mo = PQ.mouse.getStatus();

    function label(st) { return st.done ? '완료' : (st.any ? '진행 중' : '대기'); }
    setSumItem('monitor', m, label(m));
    setSumItem('keyboard', k, label(k));
    setSumItem('mouse', mo, label(mo));

    var doneCount = (m.done ? 1 : 0) + (k.done ? 1 : 0) + (mo.done ? 1 : 0);
    var started = m.any || k.any || mo.any;
    var badge = $('summary-badge');
    var card = $('summary');
    if (badge) {
      badge.classList.remove('is-done', 'is-progress');
      if (doneCount === 3) {
        badge.textContent = '✅ 모니터/키보드/마우스 점검 완료';
        badge.classList.add('is-done');
      } else if (started) {
        badge.textContent = '점검 진행 중 (' + doneCount + '/3)';
        badge.classList.add('is-progress');
      } else {
        badge.textContent = '점검 전';
      }
    }
    if (card) card.classList.toggle('is-complete', doneCount === 3);

    summary.m = m; summary.k = k; summary.mo = mo;
  }

  function buildSummaryText() {
    var m = PQ.monitor.getStatus();
    var k = PQ.keyboard.getStatus();
    var mo = PQ.mouse.getStatus();
    function res(st) { return st.done ? '통과' : (st.any ? '진행 중' : '미점검'); }
    var lines = [
      'PC 주변기기 10초 점검 결과',
      '• 모니터: ' + m.detail + ' — ' + res(m),
      '• 키보드: ' + k.detail + ' — ' + res(k),
      '• 마우스: ' + mo.detail + ' — ' + res(mo)
    ];
    var doneCount = (m.done ? 1 : 0) + (k.done ? 1 : 0) + (mo.done ? 1 : 0);
    lines.push(doneCount === 3 ? '결과: 모니터/키보드/마우스 점검 완료' : '결과: 점검 진행 중 (' + doneCount + '/3)');
    return lines.join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function toast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { el.classList.remove('is-show'); }, 2200);
  }

  function resetAll() {
    PQ.monitor.reset();
    PQ.keyboard.reset();
    PQ.mouse.reset();
    updateSummary();
    toast('모든 기록을 지웠어요.');
  }

  /* ---------- 초기화 ---------- */
  function init() {
    loadTheme();

    qsa('.panel').forEach(function (p) { p.setAttribute('tabindex', '-1'); });

    PQ.monitor.init();
    PQ.keyboard.init();
    PQ.mouse.init();
    PQ.notify = updateSummary;

    qsa('.tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activateTab(btn.getAttribute('data-tab'));
      });
    });

    $('theme-toggle').addEventListener('click', toggleTheme);

    $('copy-summary').addEventListener('click', function () {
      copyText(buildSummaryText()).then(function (ok) {
        toast(ok ? '점검 결과를 복사했어요.' : '복사가 막혔어요. 화면의 결과를 직접 선택해 복사해 주세요.');
      });
    });

    $('reset-all').addEventListener('click', function () {
      resetAll();
      if (this.blur) this.blur();
    });

    // 전역 키 라우팅
    window.addEventListener('keydown', function (e) {
      if (tab === 'keyboard' && PQ.keyboard) PQ.keyboard.onKeyDown(e);
      else if (tab === 'monitor' && PQ.monitor) PQ.monitor.onKeyDown(e);
    });
    window.addEventListener('keyup', function (e) {
      if (tab === 'keyboard' && PQ.keyboard) PQ.keyboard.onKeyUp(e);
    });

    // 주소 해시로 탭/요약 바로 열기 (#keyboard, #mouse, #summary)
    var initial = 'monitor';
    var hash = (location.hash || '').replace('#', '');
    if (hash === 'keyboard' || hash === 'mouse') initial = hash;
    activateTab(initial, { focus: false });
    updateSummary();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  PQ.app = {
    activateTab: activateTab,
    updateSummary: updateSummary,
    buildSummaryText: buildSummaryText,
    toast: toast,
    getTab: function () { return tab; }
  };
})();
