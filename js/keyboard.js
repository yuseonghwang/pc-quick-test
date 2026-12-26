/* =========================================================
   키보드 테스트
   - 104키 풀배열 실시간 눌림 하이라이트
   - 동시입력(N-Key Rollover) 최대 키 수 카운터
   - 채터링 / 중복입력 감지 (같은 keydown 이 keyup 없이 반복, 또는 50ms 안 재입력)
   - 한/영(Lang1·HangulMode), 한자(Lang2·HanjaMode) 키 확인
   ========================================================= */
(function () {
  'use strict';

  var PQ = window.PQ = window.PQ || {};
  var LAYOUT = window.PQ_LAYOUT;
  var CHATTER_MS = 50;
  var DONE_KEYS = 10;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  var elMap = {};
  var active = {};      // 지금 눌려 있는 키
  var seen = {};        // 레이아웃(104키) 중 한 번이라도 누른 키
  var extraSeen = {};   // 레이아웃에 없는 키 (한/영 등)
  var lastUp = {};
  var maxNro = 0;
  var chatter = 0;
  var hangul = false;
  var hanja = false;
  var lastDesc = '—';
  var logItems = [];    // { text, cls }
  var initialized = false;
  var dom = {};

  function canonical(e) {
    var raw = e.code || ('Key_' + (e.key || ''));
    return LAYOUT.aliases[raw] || raw;
  }

  function hhmmss() {
    var d = new Date();
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
  }

  function addLog(text, cls) {
    logItems.unshift({ text: text, cls: cls || '' });
    if (logItems.length > 6) logItems.length = 6;
  }

  function addChatter(code, why) {
    chatter++;
    addLog('채터링 의심: ' + code + ' — ' + why, 'log-warn');
    var el = elMap[code];
    if (el) {
      el.classList.add('is-chatter');
      window.setTimeout(function () { el.classList.remove('is-chatter'); }, 700);
    }
  }

  function build() {
    var root = document.getElementById('keyboard');
    root.innerHTML = '';
    elMap = {};
    LAYOUT.blocks.forEach(function (block) {
      var b = document.createElement('div');
      b.className = 'kb-block kb-' + block.name;
      b.setAttribute('data-block', block.name);
      b.style.gridTemplateColumns = 'repeat(' + block.cols + ', 1fr)';
      b.style.flexGrow = String(block.cols);
      block.keys.forEach(function (k) {
        if (k.gap) {
          var g = document.createElement('span');
          g.className = 'kb-gap';
          g.style.gridRow = String(k.row + 1);
          g.style.gridColumn = 'span ' + Math.round(k.gap * 4);
          b.appendChild(g);
          return;
        }
        var el = document.createElement('div');
        el.className = 'key' + (k.h > 1 ? ' key-tall' : '');
        el.setAttribute('data-code', k.code);
        el.style.gridRow = (k.row + 1) + ' / span ' + (k.h || 1);
        el.style.gridColumn = 'span ' + Math.round(k.u * 4);
        el.title = k.code;
        var html = '';
        if (k.sub) html += '<span class="key-sub">' + esc(k.sub) + '</span>';
        html += '<span class="key-main">' + esc(k.label) + '</span>';
        el.innerHTML = html;
        b.appendChild(el);
        elMap[k.code] = el;
      });
      root.appendChild(b);
    });
    dom.total.textContent = String(LAYOUT.totalKeys);
  }

  function render() {
    var unique = Object.keys(seen).length;
    var cur = Object.keys(active).length;
    dom.unique.textContent = String(unique);
    dom.current.textContent = String(cur);
    dom.max.textContent = String(maxNro);
    dom.chatter.textContent = String(chatter);
    dom.statChatter.classList.toggle('is-warn', chatter > 0);

    dom.hangul.textContent = hangul ? '감지됨' : '대기';
    dom.hanja.textContent = hanja ? '감지됨' : '대기';
    dom.hangulBadge.classList.toggle('is-active', hangul);
    dom.hanjaBadge.classList.toggle('is-active', hanja);
    dom.last.textContent = lastDesc;

    if (logItems.length === 0) {
      dom.log.innerHTML = '<li class="log-empty">키를 누르면 최근 입력이 여기에 표시돼요.</li>';
    } else {
      dom.log.innerHTML = logItems.map(function (it) {
        return '<li class="' + it.cls + '"><code>' + esc(it.text) + '</code></li>';
      }).join('');
    }

    notify();
  }

  function notify() {
    if (typeof PQ.notify === 'function') PQ.notify();
  }

  function onKeyDown(e) {
    var t = e.target;
    var isEnter = e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space';
    if (t && t.closest && t.closest('button, a, input, select, textarea') && isEnter) {
      // 포커스가 버튼/링크에 있을 때 Space·Enter 는 버튼 동작을 살려 둠
      return;
    }
    if (!e.code && !e.key) return;
    e.preventDefault();
    if (e.repeat) return; // 누르고 있을 때 자동 반복은 채터링이 아님

    var code = canonical(e);
    var now = performance.now();
    var dupDown = !!active[code];

    if (dupDown) {
      addChatter(code, '떼기 전에 다시 눌림(중복 keydown)');
    } else if (lastUp[code] !== undefined && (now - lastUp[code]) < CHATTER_MS) {
      addChatter(code, Math.round(now - lastUp[code]) + 'ms 만에 다시 눌림');
    }

    if (!dupDown) {
      active[code] = true;
      if (LAYOUT.keySet[code]) seen[code] = true;
      else extraSeen[code] = true;
      var el = elMap[code];
      if (el) { el.classList.add('pressed'); el.classList.add('is-seen'); }
    }

    var cur = Object.keys(active).length;
    if (cur > maxNro) maxNro = cur;

    var key = e.key || '';
    if (code === 'Lang1' || code === 'HangulMode' || key === 'HangulMode' || key === 'Hangul') hangul = true;
    if (code === 'Lang2' || code === 'HanjaMode' || key === 'HanjaMode' || key === 'Hanja') hanja = true;

    lastDesc = code + ' · key "' + key + '" (' + (e.keyCode || 0) + ')';
    if (!dupDown) addLog(hhmmss() + '  ' + code + '  key "' + key + '"', '');

    render();
  }

  function onKeyUp(e) {
    if (!e.code && !e.key) return;
    var code = canonical(e);
    if (active[code]) {
      delete active[code];
      var el = elMap[code];
      if (el) el.classList.remove('pressed');
      lastUp[code] = performance.now();
      render();
    }
  }

  function clearActive() {
    var changed = false;
    Object.keys(active).forEach(function (code) {
      var el = elMap[code];
      if (el) el.classList.remove('pressed');
      changed = true;
    });
    active = {};
    if (changed) render();
  }

  function reset() {
    active = {};
    seen = {};
    extraSeen = {};
    lastUp = {};
    maxNro = 0;
    chatter = 0;
    hangul = false;
    hanja = false;
    lastDesc = '—';
    logItems = [];
    Object.keys(elMap).forEach(function (code) {
      elMap[code].classList.remove('pressed', 'is-seen', 'is-chatter');
    });
    render();
  }

  function getStatus() {
    var keys = Object.keys(seen).length;
    return {
      keys: keys,
      total: LAYOUT.totalKeys,
      maxNro: maxNro,
      chatter: chatter,
      done: keys >= DONE_KEYS,
      any: keys > 0 || Object.keys(extraSeen).length > 0,
      detail: '눌러본 키 ' + keys + '/' + LAYOUT.totalKeys + ' · 최대 동시입력 ' + maxNro + '키 · 채터링 ' + chatter + '건'
    };
  }

  function init() {
    if (initialized) return;
    initialized = true;
    dom = {
      unique: document.getElementById('kb-unique'),
      total: document.getElementById('kb-total'),
      current: document.getElementById('kb-current'),
      max: document.getElementById('kb-max'),
      chatter: document.getElementById('kb-chatter'),
      statChatter: document.getElementById('stat-chatter'),
      hangul: document.getElementById('kb-hangul'),
      hanja: document.getElementById('kb-hanja'),
      hangulBadge: document.getElementById('kb-hangul-badge'),
      hanjaBadge: document.getElementById('kb-hanja-badge'),
      last: document.getElementById('kb-last'),
      log: document.getElementById('kb-log')
    };
    build();
    document.getElementById('kb-reset').addEventListener('click', function () {
      reset();
      if (this.blur) this.blur();
    });
    window.addEventListener('blur', clearActive);
    render();
  }

  PQ.keyboard = {
    init: init,
    reset: reset,
    onKeyDown: onKeyDown,
    onKeyUp: onKeyUp,
    clearActive: clearActive,
    getStatus: getStatus,
    _debug: function () {
      return { active: Object.keys(active), seen: Object.keys(seen), maxNro: maxNro, chatter: chatter, hangul: hangul, hanja: hanja };
    }
  };
})();
