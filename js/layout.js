/* =========================================================
   키보드 풀배열(104키) 레이아웃 데이터
   - grid 단위: 1u = 4칸(quarter). 각 블록은 6행 고정.
   - code: KeyboardEvent.code (배열 독립적 물리 키 코드)
   ========================================================= */
(function () {
  'use strict';

  function K(code, label, sub, row, u, h) {
    return { code: code, label: label, sub: sub || '', row: row, u: u || 1, h: h || 1 };
  }
  function G(row, u) {
    return { gap: u, row: row };
  }

  var mainKeys = [];
  function add(k) { mainKeys.push(k); }

  /* --- row 0: Esc + F1~F12 --- */
  add(K('Escape', 'Esc', '', 0));
  add(G(0, 0.5));
  for (var f = 1; f <= 4; f++) add(K('F' + f, 'F' + f, '', 0));
  add(G(0, 0.25));
  for (var f2 = 5; f2 <= 8; f2++) add(K('F' + f2, 'F' + f2, '', 0));
  add(G(0, 0.25));
  for (var f3 = 9; f3 <= 12; f3++) add(K('F' + f3, 'F' + f3, '', 0));
  add(G(0, 1));

  /* --- row 1: 숫자 줄 --- */
  add(K('Backquote', '`', '~', 1));
  var digitSub = ['!', '@', '#', '$', '%', '^', '&', '*', '(', ')'];
  for (var d = 1; d <= 10; d++) {
    add(K('Digit' + (d % 10), String(d % 10), digitSub[d - 1], 1));
  }
  add(K('Minus', '-', '_', 1));
  add(K('Equal', '=', '+', 1));
  add(K('Backspace', '⌫', 'Back', 1, 2));

  /* --- row 2: QWERTY --- */
  add(K('Tab', 'Tab', '⇥', 2, 1.5));
  var qRow = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
  qRow.forEach(function (ch) { add(K('Key' + ch, ch, '', 2)); });
  add(K('BracketLeft', '[', '{', 2));
  add(K('BracketRight', ']', '}', 2));
  add(K('Backslash', '\\', '|', 2, 1.5));

  /* --- row 3: 홈 줄 --- */
  add(K('CapsLock', 'Caps', 'Lock', 3, 1.75));
  var aRow = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'];
  aRow.forEach(function (ch) { add(K('Key' + ch, ch, '', 3)); });
  add(K('Semicolon', ';', ':', 3));
  add(K('Quote', "'", '"', 3));
  add(K('Enter', 'Enter', '↵', 3, 2.25));

  /* --- row 4: Shift 줄 --- */
  add(K('ShiftLeft', 'Shift', '⇧', 4, 2.25));
  var zRow = ['Z', 'X', 'C', 'V', 'B', 'N', 'M'];
  zRow.forEach(function (ch) { add(K('Key' + ch, ch, '', 4)); });
  add(K('Comma', ',', '<', 4));
  add(K('Period', '.', '>', 4));
  add(K('Slash', '/', '?', 4));
  add(K('ShiftRight', 'Shift', '⇧', 4, 2.75));

  /* --- row 5: 바닥 줄 --- */
  add(K('ControlLeft', 'Ctrl', '', 5, 1.25));
  add(K('MetaLeft', 'Win', '', 5, 1.25));
  add(K('AltLeft', 'Alt', '', 5, 1.25));
  add(K('Space', 'Space', '', 5, 6.25));
  add(K('AltRight', 'Alt', '한/영', 5, 1.25));
  add(K('MetaRight', 'Win', '', 5, 1.25));
  add(K('ContextMenu', '메뉴', '', 5, 1.25));
  add(K('ControlRight', 'Ctrl', '', 5, 1.25));

  /* --- 네비게이션 블록 (3열 × 3행) --- */
  var navKeys = [
    K('PrintScreen', 'PrtSc', '', 0), K('ScrollLock', 'ScrLk', '', 0), K('Pause', 'Pause', '', 0),
    K('Insert', 'Ins', '', 1), K('Home', 'Home', '', 1), K('PageUp', 'PgUp', '', 1),
    K('Delete', 'Del', '', 2), K('End', 'End', '', 2), K('PageDown', 'PgDn', '', 2)
  ];

  /* --- 방향키 블록 --- */
  var arrowKeys = [
    G(4, 1), K('ArrowUp', '↑', '', 4), G(4, 1),
    K('ArrowLeft', '←', '', 5), K('ArrowDown', '↓', '', 5), K('ArrowRight', '→', '', 5)
  ];

  /* --- 넘버패드 블록 (4열 × 5행, + 와 Enter 는 2행) --- */
  var numpadKeys = [
    K('NumLock', 'Num', '', 1), K('NumpadDivide', '/', '', 1), K('NumpadMultiply', '×', '', 1), K('NumpadSubtract', '−', '', 1),
    K('Numpad7', '7', '', 2), K('Numpad8', '8', '', 2), K('Numpad9', '9', '', 2), K('NumpadAdd', '+', '', 2, 1, 2),
    K('Numpad4', '4', '', 3), K('Numpad5', '5', '', 3), K('Numpad6', '6', '', 3),
    K('Numpad1', '1', '', 4), K('Numpad2', '2', '', 4), K('Numpad3', '3', '', 4), K('NumpadEnter', 'Enter', '', 4, 1, 2),
    K('Numpad0', '0', '', 5, 2), K('NumpadDecimal', '.', '', 5)
  ];

  var blocks = [
    { name: 'main', cols: 60, keys: mainKeys },
    { name: 'nav', cols: 12, keys: navKeys },
    { name: 'arrows', cols: 12, keys: arrowKeys },
    { name: 'numpad', cols: 16, keys: numpadKeys }
  ];

  /* 코드 별칭 (브라우저/OS에 따라 다르게 오는 코드) */
  var aliases = {
    OSLeft: 'MetaLeft',
    OSRight: 'MetaRight',
    NumpadEqual: 'NumpadEqual'
  };

  var keySet = {};
  var total = 0;
  blocks.forEach(function (b) {
    b.keys.forEach(function (k) {
      if (k.code) { keySet[k.code] = true; total++; }
    });
  });

  window.PQ_LAYOUT = {
    blocks: blocks,
    aliases: aliases,
    keySet: keySet,
    totalKeys: total
  };
})();
