// ==UserScript==
// @name         Rosetta Stone - easy typing
// @namespace    local.rosetta-no-keyboard
// @version      7.0.2
// @description  Bottom strip keyboard & input methods; Tab to play/pause.
// @match        https://totale.rosettastone.com/*
// @run-at       document-idle
// @noframes
// @grant        none
// ==/UserScript==

// English
//	`1234567890-=	~!@#$%^&*()_+
//	 qwertyuiop[]\	 QWERTYUIOP{}|
//	 asdfghjkl;'	 ASDFGHJKL:"
//	 zxcvbnm,./	 ZXCVBNM<>?

// French 2 dead keys ^¨ CIRCUMFLEX DIAERESIS
//	ù1234567890-=	œ!@#$%?&*()_+
//	 qwertyuiop^çà	 QWERTYUIOP¨ÇÀ
//	 asdfghjkl;è	 ASDFGHJKL:È
//	 zxcvbnm,.é	 ZXCVBNM'"É

// Greek 3 dead keys ῀΄¨ PERISPOMENI TONOS DIALYTIKA
//	`1234567890-=	~!@#$%^&*()_+
//	 ;ςερτυθιοπ[]\	 :῀ΕΡΤΥΘΙΟΠ{}|
//	 ασδφγηξκλ΄»	 ΑΣΔΦΓΗΞΚΛ¨«
//	 ζχψωβνμ,./	 ΖΧΨΩΒΝΜ<>?

// Pinyin 4 dead keys, 2 special keys
//	Character	Key	Formal       	Everyday
//	-        	ˉ  	阴平 yīnpíng   	第一声 dì-yī shēng
//	[        	ˊ  	阳平 yángpíng  	第二声 dì-èr shēng
//	=        	ˇ  	上声 shǎngshēng	第三声 dì-sān shēng
//	]        	ˋ  	去声 qùshēng   	第四声 dì-sì shēng
//	v        	ü  	迂 yū       	u上两点 u shàng liǎng diǎn
//	\        	、  	顿号 dùnhào

// Select a typing lesson keyboard style with this button appears on the bottom strip:
//   Screen	Original screen keyboard
//   Digit	Type a digit after the syllable: ma3 mǎ, hao3 hǎo (5 or 0 for no mark)
//   Chord	Hold a key from the table below and tap 1 2 3 4 5 6 7 8 9 0
//		    or the other hand's home row (index middle ring pinky), i.e.,
//			Qwerty left (F D S A) or right (J K L ;)
//			Dvorak left (U E O A) or right (H T N S)
//		    E.g., hold E, tap 1 2 3 4 in any order (ē é ě è),
//		    tap Space for plain e; release when it looks ok.
//   Repeat	Tap again for the next variation: e ē é ě è e ...
// A keyboard button beside it shows or hides the screen keyboard in any mode - cards grow to fill the space.
// With the keyboard showing, highlights accented letters and accent dead keys.
// Tab plays the current card, like its play button in the upper right.

// TO DO
// Investigate whether Hold-Tap ligatures are desirable
// Rosetta Stone has VIQR and MS-Windows-Vietnamese; maybe add VNI and/or Telex

(function () {
  'use strict';

  // ================== SETTINGS: change these to suit your keyboard ==================
  // Keys and entries are characters as the browser receives them, after Dvorak, kmonad
  // and so on. An entry can be several letters. Shift gives capitals as usual.
  // Each language is found by its code in the lesson's address: /course/SK-CHI-...
  const LANGUAGES = {
    CHI: {
      a: ['a', 'ā', 'á', 'ǎ', 'à'],
      o: ['o', 'ō', 'ó', 'ǒ', 'ò'],
      e: ['e', 'ē', 'é', 'ě', 'è'],
      u: ['u', 'ū', 'ú', 'ǔ', 'ù'],
      i: ['i', 'ī', 'í', 'ǐ', 'ì'],
      v: ['ü', 'ǖ', 'ǘ', 'ǚ', 'ǜ']
    },
    // Portuguese diacritics by keystroke repetition
    // My intuition confirmed at https://STTMedia.com/characterfrequency-portuguese
    //   ´ 1.39 %   ~ 0.87 %   ^ 0.40 %   Ç 0.40 %   À 0.04 %
    POR: {
      a: ['a', 'á', 'ã', 'â', 'à'],
      e: ['e', 'é', 'ê', 'ê'],
      i: ['i', 'í'],
      o: ['o', 'ó', 'õ', 'ô', 'ôo', 'oo'],
      u: ['u', 'ú', 'ü'],
      c: ['c', 'ç', 'cç']
    },
    // French, commonest accent first. The screen keyboard has these keys of its own:
    //   key     `   [          ]   \   '   /     6   ,   .
    //   plain   ù   ^ (dead)   ç   à   è   é     6   ,   .
    //   Shift   œ   ¨ (dead)   Ç   À   È   É     ?   '   "
    FRA: {
      e: ['e', 'é', 'è', 'ê', 'ë'],
      a: ['a', 'à', 'â'],
      u: ['u', 'ù', 'û', 'ü'],
      i: ['i', 'î', 'ï'],
      o: ['o', 'ô', 'œ', 'oo'],
      c: ['c', 'ç']
    }
  };
  // Chord: while one hand holds a key from the table, the home row of the other hand picks
  // its 1st, 2nd ... accent, index finger first. Home-row keys are given by position, named
  // after the US QWERTY key there, so they stay put when the Mac or kmonad switches layout;
  // on Dvorak the right home row is h t n s. Either hand: Space for the plain letter,
  // 1 to 9 for the 1st to 9th accent and 0 for the 10th.
  const CHORD_KEYS = {
    both:  [[' '], ['1'], ['2'], ['3'], ['4'], ['5'], ['6'], ['7'], ['8'], ['9'], ['0']],
    right: [[], ['KeyJ'], ['KeyK'], ['KeyL'], ['Semicolon']], // left hand holding
    left:  [[], ['KeyF'], ['KeyD'], ['KeyS'], ['KeyA']]        // right hand holding
  };
  // Keys under the left hand, by position; all others count as right-hand keys.
  const LEFT_HAND = ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5',
		     'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT',
		     'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG',
		     'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB'];
  // Ligatures, offered last in the tables made from the keyboard (Repeat: o o o ... œ), if it has them.
  const LIGATURES = { oe: 'œ', ae: 'æ' };
  // A course with no table above gets one made from its screen keyboard: each letter, then
  // its accented forms, those with a key of their own first, then on Shift, then behind a
  // dead key, then behind a dead key with Shift; ligatures last. Ties: fewer marks first, then this order of
  // accents, the same for every letter: acute, grave, circumflex, diaeresis, tilde, cedilla.
  const ACCENT_ORDER = '\u0301\u0300\u0302\u0308\u0303\u0327';
  // Letters that Unicode doesn't treat as an accented form of their plain letter.
  const RELATED = { d: 'đð', i: 'ı', l: 'ł', o: 'ø', s: 'ß', t: 'þ', 'σ': 'ς' };
  const HINT_DELAY = 400;      // ms holding a key in Chord mode before its choices are shown
  const PLAY_KEYS = ['Tab'];   // press the current card's play button (again to pause)
  const FIRST_MODE = 'chords'; // until a mode is picked: 'keyboard', 'digit', 'chords' or 'repeat'
  // ==================================================================================

  const VERSION = '7.0.2';
  const BUTTON = 'rs-keyboard-mode-button';
  const STORE = 'rs-keyboard-mode';
  const HIDE_STORE = 'rs-keyboard-hidden';
  const KEYBOARD = '[data-qa^="keyboard-wrapper"]';
  const root = document.documentElement;

  const running = document.getElementById(BUTTON);
  if (running) { // already started; reload the page to start a different version
    running.style.outline = '3px solid orange';
    setTimeout(() => { running.style.outline = ''; }, 1500);
    return;
  }

  // ---------------------------------------------------------------- the button
  const MODES = ['keyboard', 'digit', 'chords', 'repeat'];
  const NAMES = { keyboard: 'Screen', digit: 'Digit', chords: 'Chord', repeat: 'Repeat' };
  let mode = FIRST_MODE;
  try { if (MODES.includes(localStorage.getItem(STORE))) mode = localStorage.getItem(STORE); } catch (e) { /* default */ }
  let hidden = true;
  try { const h = localStorage.getItem(HIDE_STORE); if (h !== null) hidden = h === 'true'; } catch (e) { /* default */ }
  let problem = '';

  // Two controls on the bottom strip, each showing how things are now and opening a menu:
  // the mode (Screen, Digit, Chord, Repeat), and to its left the screen keyboard (shown or hidden).
  const SVG = 'http://www.w3.org/2000/svg';
  function makeButton(id) {
    const b = document.createElement('div'); // a div, so that it never takes the typing focus
    b.id = id;
    Object.assign(b.style, {
      position: 'fixed', zIndex: '2147483000', display: 'none', alignItems: 'center', gap: '7px',
      boxSizing: 'border-box', height: '36px', padding: '0 10px', borderRadius: '18px',
      border: '2px solid', font: '600 14px/1 sans-serif', whiteSpace: 'nowrap', userSelect: 'none'
    });
    b.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); }); // keep the typing focus
    root.append(b);
    return b;
  }
  function keyboardIcon(barred) {
    const icon = document.createElementNS(SVG, 'svg');
    icon.setAttribute('width', '22');
    icon.setAttribute('height', '16');
    icon.setAttribute('viewBox', '0 0 22 16');
    const shape = (name, attrs) => {
      const el = document.createElementNS(SVG, name);
      for (const a in attrs) el.setAttribute(a, attrs[a]);
      icon.append(el);
    };
    shape('rect', { x: 1, y: 1, width: 20, height: 14, rx: 2.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6 });
    for (const x of [4, 7.5, 11, 14.5]) shape('rect', { x, y: 4, width: 2.4, height: 2.2, fill: 'currentColor' });
    for (const x of [5.8, 9.3, 12.8]) shape('rect', { x, y: 7.3, width: 2.4, height: 2.2, fill: 'currentColor' });
    shape('rect', { x: 6, y: 10.8, width: 10, height: 1.8, fill: 'currentColor' });
    if (barred) { // bar sinister: from the upper left to the lower right
      shape('line', { x1: 0.5, y1: -1, x2: 21.5, y2: 17, stroke: '#fff', 'stroke-width': 4.2 });
      shape('line', { x1: 0.5, y1: -1, x2: 21.5, y2: 17, stroke: 'currentColor', 'stroke-width': 1.8 });
    }
    return icon;
  }
  const button = makeButton(BUTTON);
  button.style.padding = '0 12px 0 14px';
  const label = document.createElement('span');
  const caret = document.createElement('span');
  caret.textContent = '▾';
  button.append(label, caret);
  const kbButton = makeButton(BUTTON + '-hide');
  const kbIcons = [keyboardIcon(false), keyboardIcon(true)];
  const kbCaret = caret.cloneNode(true);
  kbButton.append(...kbIcons, kbCaret);
  const buttons = [button, kbButton];
  const hover = new Set();
  for (const b of buttons) {
    b.addEventListener('mouseenter', () => { hover.add(b); render(); });
    b.addEventListener('mouseleave', () => { hover.delete(b); render(); });
  }

  // A menu opens above its button. The choice in effect is ticked and greyed out.
  function makeMenu(id, owner, choices, now, pick) {
    const box = document.createElement('div');
    box.id = id;
    Object.assign(box.style, {
      position: 'fixed', zIndex: '2147483001', display: 'none', flexDirection: 'column',
      padding: '6px 0', borderRadius: '10px', border: '2px solid #a3abae', background: '#fff',
      boxShadow: '0 2px 10px rgba(0,0,0,.2)', font: '14px/1.3 sans-serif', userSelect: 'none'
    });
    box.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); });
    const rows = choices.map(([value, title, about]) => {
      const item = document.createElement('div');
      item.id = `${id}-${value}`;
      Object.assign(item.style, { padding: '6px 16px 6px 10px', whiteSpace: 'nowrap' });
      const tick = document.createElement('span');
      Object.assign(tick.style, { display: 'inline-block', width: '18px' });
      const name = document.createElement('b');
      name.textContent = title;
      const more = document.createElement('span');
      more.textContent = '  ' + about;
      item.append(tick, name, more);
      item.addEventListener('mouseenter', () => { if (value !== now()) item.style.background = '#eaf5fd'; });
      item.addEventListener('mouseleave', () => { item.style.background = ''; });
      item.addEventListener('click', e => {
        e.stopPropagation();
        if (value === now()) return; // already so
        closeMenus();
        guard(pick)(value);
      });
      return { value, item, tick, name, more };
    });
    box.append(...rows.map(r => r.item));
    root.append(box);
    return {
      box, owner,
      open() {
        for (const r of rows) {
          const current = r.value === now();
          r.tick.textContent = current ? '✓' : '';
          r.name.style.color = current ? '#c4cacc' : '#333';
          r.more.style.color = current ? '#c4cacc' : '#7b8487';
          r.item.style.cursor = current ? 'default' : 'pointer';
          r.item.style.background = '';
        }
        box.style.display = 'flex';
        const o = owner.getBoundingClientRect();
        const left = Math.min(o.left, innerWidth - box.offsetWidth - 8);
        Object.assign(box.style, { left: `${Math.max(8, Math.round(left))}px`, bottom: `${Math.round(innerHeight - o.top + 6)}px` });
      },
      isOpen: () => box.style.display !== 'none'
    };
  }
  const menus = [];
  const closeMenus = () => { for (const m of menus) m.box.style.display = 'none'; render(); };
  let accentsHere = () => !!currentTable(); // refined below, once the keyboard can be read
  let vietnamese = () => false;
  let pickMode = () => {}, pickHidden = () => {}; // set up below
  const modeMenu = makeMenu(BUTTON + '-menu', button, [
    ['keyboard', 'Screen', 'the lesson\'s own screen keyboard, no accents from your keys'],
    ['digit', 'Digit', 'type a digit after the syllable for its accent: ma3 → mǎ'],
    ['chords', 'Chord', 'hold a letter, tap the other hand\'s home row or a digit for an accent'],
    ['repeat', 'Repeat', 'press a letter again for the next accent']
  ], () => mode, v => pickMode(v));
  const kbMenu = makeMenu(BUTTON + '-kbmenu', kbButton, [
    ['shown', 'Show keyboard', 'the cards shrink to make room'],
    ['hidden', 'Hide keyboard', 'the cards grow into its space']
  ], () => hidden ? 'hidden' : 'shown', v => pickHidden(v === 'hidden'));
  menus.push(modeMenu, kbMenu);

  function render() {
    // Grey like the lesson's score and Skip buttons, blue under the pointer or with its menu
    // open, pale when there is nothing to choose; red on error.
    const off = new Set();
    if (!accentsHere() && !problem) off.add(button);
    for (const b of buttons) {
      const open = menus.some(m => m.owner === b && m.isOpen());
      const [back, text, edge] = problem && b === button ? ['#b62519', '#fff', '#b62519']
        : off.has(b) ? ['#fff', '#dadfe1', '#e6e9ea']
        : hover.has(b) || open ? ['#fff', '#3ca0e7', '#3ca0e7'] : ['#fff', '#a3abae', '#a3abae'];
      Object.assign(b.style, { background: back, color: text, borderColor: edge, cursor: off.has(b) ? 'default' : 'pointer' });
      b.dataset.off = off.has(b) ? 'true' : 'false';
    }
    const shown = off.has(button) ? 'Screen' : NAMES[mode];
    label.textContent = problem ? `${shown}: error` : shown;
    caret.style.display = off.has(button) ? 'none' : '';
    kbIcons[0].style.display = hidden ? 'none' : '';
    kbIcons[1].style.display = hidden ? '' : 'none';
    kbButton.dataset.state = hidden ? 'hidden' : 'shown';
    button.title = help();
    kbButton.title = (hidden ? 'The screen keyboard is hidden.' : 'The screen keyboard is showing.') + ' Click to show or hide it.';
  }

  function help() {
    const table = currentTable();
    const keys = table ? Object.keys(table).join(' ') : '';
    const lines = [`Keyboard modes ${VERSION}. Click for the menu: Screen, Digit, Chord, Repeat.`, ''];
    if (problem) lines.push(`ERROR: ${problem}`, '');
    if (vietnamese()) {
      return [`Keyboard modes ${VERSION}.`, '', ...(problem ? [`ERROR: ${problem}`, ''] : []),
        'Vietnamese: the screen keyboard already has a typing method.',
        'To choose one: gear menu (upper right) > Settings > Course > Keyboard layout,',
        'then VIQR (e\' é, e^ ê, e^\' ế) or Vietnamese, the Microsoft Windows layout (e8 é, 3 ê, 38 ế).', '',
        'Keys appear when pressed. The keyboard button beside this one shows or hides the screen keyboard.', '',
        `${PLAY_KEYS.join(' or ')}: play the current card.`].join('\n');
    }
    if (!accentsHere()) {
      return [`Keyboard modes ${VERSION}.`, '', ...(problem ? [`ERROR: ${problem}`, ''] : []),
        'This keyboard has no accented letters, so there is nothing to choose:',
        'keys appear when pressed, as on the screen keyboard.', '',
        'The keyboard button beside this one shows or hides the screen keyboard.', '',
        `${PLAY_KEYS.join(' or ')}: play the current card.`].join('\n');
    }
    if (mode === 'keyboard') {
      lines.push('Now: the lesson\'s own screen keyboard (keys appear when pressed).');
    } else if (!table) {
      lines.push(`Now: ${NAMES[mode]}, but there is no table for this course, so typing is as usual.`);
    } else if (mode === 'digit') {
      lines.push(`Now: Digit. After a word, type a digit for the accent on ${keys}:`);
      for (const k in table) lines.push(`    ${k}:  ${table[k].map((t, i) => i ? `${i % 10} ${t}` : t).join('   ')}`);
      lines.push('', isPinyin(table)
        ? 'The mark goes on a or e, else on the o of ou, else on the last vowel (hao3 hǎo, gui4 guì, liu4 liù).'
        : 'The mark goes on the last of these letters in the word.');
      lines.push('Another digit changes it; 5 or 0 (any digit past the last accent) takes it off.',
        'To type a digit after a word, press Space or ↓ first.');
    } else if (mode === 'chords') {
      const name = k => k === ' ' ? 'space' : typedBy[k] || usName(k);
      const taps = CHORD_KEYS.both.map((ks, i) => `${[...ks, ...(CHORD_KEYS.right[i] || []), ...(CHORD_KEYS.left[i] || [])].map(name).join('/')} = ${i + 1}${['st', 'nd', 'rd'][i] || 'th'}`);
      lines.push(`Now: Chord. Hold ${keys} with one hand and tap on the other hand's home row`);
      lines.push(`(index finger first), or the digits: ${taps.join(',  ')}:`);
      for (const k in table) lines.push(`    ${k}:  ${table[k].join('  ')}`);
    } else {
      lines.push(`Now: Repeat. Press ${keys} again for the next one:`);
      for (const k in table) lines.push(`    ${k}:  ${table[k].join(' → ')}`);
    }
    if (table && !ownTable()) lines.push('', '(Made from the screen keyboard: own keys first, then Shift, then dead keys.)');
    if (mode === 'repeat') lines.push('', 'To type the same letter twice, press ↓ (the lesson ignores it), or Space then Backspace, in between.');
    lines.push('', 'The keyboard button beside this one shows or hides the screen keyboard, in any mode.');
    lines.push('', `${PLAY_KEYS.join(' or ')}: play the current card.`);
    return lines.join('\n');
  }

  function report(message) {
    console.error('[keyboard modes]', message);
    if (problem === message) return;
    problem = message;
    render();
  }
  function guard(fn) {
    return (...args) => {
      try { return fn(...args); } catch (e) { report(String(e && e.message || e)); }
    };
  }

  // Next to the round score button (…) on the bottom strip, on its left.
  function place(keyboard) {
    for (const b of buttons) b.style.display = keyboard ? 'flex' : 'none';
    if (!keyboard) { if (menus.some(m => m.isOpen())) closeMenus(); return; }
    const anchor = document.querySelector('[data-qa="ScoreIcon"] svg') || document.querySelector('[data-qa="skip"]');
    const r = anchor && anchor.getBoundingClientRect();
    const left = r ? r.left - 18 - button.offsetWidth : -1;
    if (r && r.width && left >= 8 && r.bottom <= innerHeight + 1) {
      Object.assign(button.style, {
        right: 'auto', bottom: 'auto', left: `${Math.round(left)}px`,
        top: `${Math.round(r.top + (r.height - button.offsetHeight) / 2)}px`
      });
    } else {
      Object.assign(button.style, { left: 'auto', top: 'auto', right: '120px', bottom: '18px' });
    }
    const m = button.getBoundingClientRect();
    Object.assign(kbButton.style, {
      right: 'auto', bottom: 'auto', top: `${Math.round(m.top)}px`,
      left: `${Math.round(m.left - 10 - kbButton.offsetWidth)}px`
    });
  }

  const typedBy = {}; // what each key position types in the current layout, as last seen
  // Until a key has been typed, show its US QWERTY character.
  const usName = code => /^Key[A-Z]$/.test(code) ? code[3].toLowerCase()
    : { Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Minus: '-', Equal: '=' }[code] || code;
  let autoTable = () => null; // set up below, once the keyboard can be read
  function ownTable() {
    for (const part of location.pathname.split(/[-/]/)) {
      if (Object.hasOwn(LANGUAGES, part.toUpperCase())) return LANGUAGES[part.toUpperCase()];
    }
    return null;
  }
  const currentTable = () => ownTable() || autoTable();
  const isPinyin = table => table === LANGUAGES.CHI;

  guard(() => {
    const HEADER_AND_FOOTER = 64 + 72;
    const GAP = 8;

    // ------------------------------------------------------ hide the keys, enlarge the cards
    // The keys go, but not the <textarea> beside them: it receives the typing.
    const style = document.createElement('style');
    style.textContent = `
      .no-screen-keyboard ${KEYBOARD} > div { display: none !important; }
      .no-screen-keyboard #virtualkeyboardinput { position: fixed !important; top: 0 !important; }
      .no-screen-keyboard #app-under-container { overflow: hidden !important; }`;
    document.head.append(style);

    // The lesson sizes its cards from documentElement.clientHeight and always keeps room
    // for the keyboard below them. Report a taller window, so that the cards alone fill
    // the real one and the empty keyboard area falls below its edge.
    let reported = 0; // 0 = tell the truth
    const native = Object.getOwnPropertyDescriptor(Element.prototype, 'clientHeight').get;
    const realHeight = () => native.call(root);
    guard(() => {
      let height = () => reported || realHeight();
      const page = window.wrappedJSObject || window; // Greasemonkey, or pasted in the Console
      if (typeof exportFunction === 'function') height = exportFunction(height, window);
      const descriptor = new page.Object();
      descriptor.configurable = true;
      descriptor.get = height;
      page.Object.defineProperty(page.document.documentElement, 'clientHeight', descriptor);
    })();

    let lastKeyboard = null;
    let lastOffers = '';
    const update = guard(() => {
      const keyboard = document.querySelector(KEYBOARD);
      const box = document.getElementById('AspectRatioSlotsLayoutWrapper');
      const active = hidden && !!keyboard;
      let wanted = 0;
      if (active && box) {
        // The lesson puts the keyboard's top edge exactly where the cards end.
        const cards = parseFloat(keyboard.parentElement.parentElement.style.top) / box.offsetHeight;
        if (cards > 0.4 && cards <= 1) {
          wanted = Math.floor((realHeight() - HEADER_AND_FOOTER - GAP) / cards) + HEADER_AND_FOOTER;
        }
      }
      root.classList.toggle('no-screen-keyboard', active);
      if (Math.abs(wanted - reported) >= 6) { // ignore rounding
        reported = wanted;
        window.dispatchEvent(new Event('resize')); // the lesson measures itself again
      }
      if (keyboard !== lastKeyboard) { lastKeyboard = keyboard; forgetKeys(); render(); }
      // The keyboard may be drawn after it appears: redraw the buttons when what it offers changes.
      const offers = keyboard ? `${accentsHere()} ${vietnamese()}` : '';
      if (offers !== lastOffers) { lastOffers = offers; render(); }
      // The lesson reads only key presses from its hidden typing field, never its text. Read-only,
      // it gets the same key presses but the Mac no longer pops up its accent menu for it.
      const field = document.getElementById('virtualkeyboardinput');
      if (field && !field.readOnly) field.readOnly = true;
      place(keyboard);
      if (active && [...keyboard.children].some(k => k.localName === 'div' && k.getClientRects().length)) {
        report('the screen keyboard is still showing');
      }
    });

    // ------------------------------------------------------------------ Tab plays the card
    // The card being typed into is the one holding the typing field. Its own play button
    // (upper right) is clicked, so a second press pauses.
    const CARD = '[data-qa^="ActComponent-"]';
    const PLAY = '[data-qa^="RSIcon-audio"]'; // also audioError, audioSuccess, audioPause...
    function currentPlayButton() {
      const field = document.querySelector('textarea[id^="virtualkeyboardconsumer"]');
      const card = field && field.closest(CARD);
      if (card) return card.querySelector(PLAY);
      const all = document.querySelectorAll(`${CARD} ${PLAY}`);
      return all.length === 1 ? all[0] : null; // no typing field: only if there is just one card
    }
    const matches = (e, list) => list.some(k => k === e.key || k === e.code || k === e.key.toLowerCase());
    const plain = e => !e.ctrlKey && !e.metaKey && !e.altKey;
    function mine(e) { e.preventDefault(); e.stopImmediatePropagation(); }
    window.addEventListener('keydown', guard(e => {
      if (!plain(e) || !matches(e, PLAY_KEYS)) return;
      const play = currentPlayButton();
      if (!play) return;
      mine(e); // also stops Tab from moving the focus away from the lesson
      if (!e.repeat) play.click();
    }), true);
    window.addEventListener('keyup', e => {
      if (plain(e) && matches(e, PLAY_KEYS) && currentPlayButton()) mine(e);
    }, true);

    // ------------------------------------------------------------------------- typing
    // Everything is typed by clicking the lesson's own screen keys, which still work while
    // hidden, so the lesson keeps its text, cursor and dead keys to itself.

    // Where the lesson puts each character on a US keyboard: [row, key in row, shift].
    // A key you type goes to the screen key in the same place, as the lesson does itself.
    const US = [
      [null, '`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', null, null],
      [null, null, 'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\', null],
      [null, null, 'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'", null, null],
      [null, null, 'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/', null, null],
      [null, null, ' ', null, null, null]
    ];
    const US_SHIFTED = '~`!1@2#3$4%5^6&7*8(9)0_-+={[}]|\\:;"\'<,>.?/';
    const POSITION = new Map();
    US.forEach((row, r) => row.forEach((ch, c) => {
      if (!ch) return;
      POSITION.set(ch, [r, c, false]);
      if (/[a-z]/.test(ch)) POSITION.set(ch.toUpperCase(), [r, c, true]);
    }));
    for (let i = 0; i < US_SHIFTED.length; i += 2) {
      const [r, c] = POSITION.get(US_SHIFTED[i + 1]);
      POSITION.set(US_SHIFTED[i], [r, c, true]);
    }

    const keyboardEl = () => document.querySelector(KEYBOARD);
    const allKeys = () => [...keyboardEl().children].filter(k => k.localName === 'div' && k.id);
    const byId = id => allKeys().find(k => k.id === id);
    const press = key => { if (key) key.click(); return !!key; };
    const shiftKey = () => allKeys().find(k => k.querySelector('[data-qa*="KeyboardShift"]'));
    const signature = () => allKeys().map(k => k.id).join(' ');
    function rows() { // the screen keys row by row; an empty <div> ends a row
      const out = [[]];
      for (const el of keyboardEl().children) {
        if (el.localName !== 'div') continue;
        if (el.childElementCount) out[out.length - 1].push(el); else out.push([]);
      }
      return out.filter(r => r.length);
    }

    // Once per keyboard: which characters it can type, and how (dead key, Shift).
    const surveys = new WeakMap();
    const retries = new WeakMap(); // keyboard -> { s, at, tries } for looks that came too early
    function goHome() {
      const s = surveys.get(keyboardEl());
      if (!s || signature() !== s.home) press(byId('default'));
    }
    function survey() {
      const keyboard = keyboardEl();
      let s = surveys.get(keyboard);
      if (s) return s;
      // A look that came too early is tried again, at most once a second.
      const early = retries.get(keyboard);
      if (early && Date.now() - early.at < 1000) return early.s;
      // A keyboard still being drawn has no keys yet: look again next time, keep nothing.
      if (!byId('default')) return { home: '', routes: new Map() };
      press(byId('default'));
      s = { home: signature(), routes: new Map() };
      // Dead keys, unshifted (French ^) and shifted (French ¨).
      const deadHere = () => allKeys().filter(k => /^meta/.test(k.id) && k.querySelector('.standardChar')).map(k => k.id);
      const dead = deadHere().map(id => [id]);
      press(shiftKey());
      dead.push(...deadHere().map(id => ['shift', id]));
      press(byId('default'));
      for (const steps of [[], ['shift'], ...dead.flatMap(d => [d, [...d, 'shift']])]) {
        press(byId('default')); // always: a layer can look like home while Shift is still on
        for (const step of steps) press(step === 'shift' ? shiftKey() : byId(step));
        for (const k of allKeys()) {
          const ch = k.id === 'space' ? ' ' : k.id;
          if ([...ch].length === 1 && !s.routes.has(ch)) s.routes.set(ch, steps);
        }
      }
      // Only a complete look is kept: right after the keyboard appears, the lesson may not yet
      // answer its dead keys, and a look then would find no accents at all.
      const tries = early ? early.tries + 1 : 1;
      const viaDead = [...s.routes.values()].some(steps => steps.some(step => step !== 'shift'));
      if (s.routes.size >= 20 && (viaDead || !dead.length || tries >= 30)) { surveys.set(keyboard, s); retries.delete(keyboard); }
      else retries.set(keyboard, { s, at: Date.now(), tries });
      press(byId('default'));
      return s;
    }
    autoTable = () => {
      if (mode === 'keyboard' || !keyboardEl()) return null;
      const s = survey();
      if (!s.auto) {
        s.auto = {};
        const layer = steps => steps.length === 0 ? 0 : steps[0] !== 'shift' ? 1 + steps.length
          : steps.length === 1 ? 1 : 2 + steps.length; // own key 0, Shift 1, dead 2, dead+Shift 3 ...
        const accent = ch => {
          const i = ACCENT_ORDER.indexOf(ch.normalize('NFD')[1]);
          return i < 0 ? ACCENT_ORDER.length : i;
        };
        // Every lower-case letter the keyboard has, in any alphabet: Latin, Greek, Cyrillic ...
        const have = [...s.routes.keys()].filter(ch => ch === ch.toLowerCase() && ch !== ch.toUpperCase());
        const bases = [...new Set(['abcdefghijklmnopqrstuvwxyz', ...have.map(ch => ch.normalize('NFD')[0])].join(''))]
          .filter(b => /\p{L}/u.test(b)).sort((x, y) => x.localeCompare(y));
        for (const base of bases) {
          const accented = have.filter(ch => ch !== base &&
              (ch.normalize('NFD')[0] === base && ch.normalize('NFD').length > 1 || (RELATED[base] || '').includes(ch)))
            .sort((x, y) => layer(s.routes.get(x)) - layer(s.routes.get(y)) ||
              x.normalize('NFD').length - y.normalize('NFD').length || accent(x) - accent(y));
          const ligatures = Object.entries(LIGATURES).filter(([k, v]) => k[0] === base && s.routes.has(v)).map(e => e[1]);
          if (accented.length + ligatures.length) s.auto[base] = [base, ...accented, ...ligatures];
        }
      }
      return s.auto;
    };
    const atHome = () => signature() === survey().home;
    const canType = text => [...text].every(ch => survey().routes.has(ch));
    vietnamese = () => !!keyboardEl() && canType('ẹ'); // both Vietnamese keyboards, nothing else
    accentsHere = () => {
      if (!keyboardEl() || vietnamese()) return false;
      const table = currentTable();
      return !!table && Object.values(table).some(row => row.slice(1).some(t => canType(t)));
    };
    function typeText(text) {
      for (const ch of text) {
        goHome();
        for (const step of survey().routes.get(ch)) press(step === 'shift' ? shiftKey() : byId(step));
        press(byId(ch === ' ' ? 'space' : ch));
      }
    }
    // Swaps text just typed for other text. Checks first, so a surprise can't eat letters.
    function replace(before, after) {
      if (!canType(after)) return false;
      for (let n = [...before].length; n > 0; n--) { goHome(); press(byId('bksp')); }
      typeText(after);
      return true;
    }
    // Types what the lesson would type for this key; returns the screen key's id, or ''.
    function typeByPosition(char) {
      const pos = POSITION.get(char);
      if (!pos) return '';
      if (pos[2]) press(shiftKey());
      const key = (rows()[pos[0]] || [])[pos[1]];
      if (!key || /^(spacedefault|spacespace|spaceleft|spaceright|helpmodal|tab|accept|bksp|default)$/.test(key.id)) {
        if (pos[2]) goHome();
        return '';
      }
      const id = key.id; // read it first: the lesson reuses the key for its next layout
      press(key);
      return id === 'space' ? ' ' : id;
    }
    // The character this key will type, found without pressing anything.
    function willType(char) {
      if (atHome() && canType(char)) return char;
      const pos = POSITION.get(char);
      const key = pos && (rows()[pos[0]] || [])[pos[1]];
      return key && key.id ? (key.id === 'space' ? ' ' : key.id) : char;
    }
    function cased(text, how) {
      if (how.caps) return text.toUpperCase();
      if (!how.upper) return text;
      const [first, ...rest] = text;
      return first.toUpperCase() + rest.join('');
    }

    let word = [];    // Digit: the letters of the word being typed  [{ text, row, index, how }]
    let held = null;  // Chord: the table key being held  { id, row, index, text, how, keyboard }
    let chain = null; // Repeat: the table key just pressed { id, row, index, text, how, keyboard }
    const down = new Set(); // keys handled here, whose repeats and releases the lesson must not see
    const idOf = e => e.code || e.key.toLowerCase();
    const otherHand = state => LEFT_HAND.includes(state.id) ? 'right' : 'left';
    const chordOf = (e, state) => CHORD_KEYS.both.findIndex((ks, i) =>
      matches(e, ks) || matches(e, CHORD_KEYS[otherHand(state)][i] || []));
    const chordLabel = (state, i) => { // the key to show in the hint: as it types now
      const k = (CHORD_KEYS[otherHand(state)][i] || [])[0] || (CHORD_KEYS.both[i] || [])[0];
      return k === undefined ? '' : k === ' ' ? 'space' : typedBy[k] || usName(k);
    };
    function forgetKeys() { held = chain = null; word = []; down.clear(); hideHint(); }

    // The choices for the key being held (Chords) or pressed again (Repeat), like the Mac's menu.
    const hint = document.createElement('div');
    Object.assign(hint.style, {
      position: 'fixed', zIndex: '2147483000', display: 'none', gap: '4px', padding: '6px',
      borderRadius: '8px', background: '#222', color: '#fff', font: '18px/1 sans-serif',
      pointerEvents: 'none', boxShadow: '0 2px 8px rgba(0,0,0,.3)'
    });
    hint.id = BUTTON + '-hint';
    root.append(hint);
    function showHint(state) {
      hint.textContent = '';
      const items = state.row.map((t, i) => [t, i, mode === 'chords' ? chordLabel(state, i) : '']);
      for (const [t, i, key] of items) {
        if (!canType(cased(t, state.how))) continue;
        const cell = document.createElement('span');
        const now = cased(t, state.how) === state.text;
        Object.assign(cell.style, {
          display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '3px',
          padding: '4px 7px', borderRadius: '5px', background: now ? '#3ca0e7' : 'transparent'
        });
        cell.append(cased(t, state.how));
        if (key !== '') {
          const small = document.createElement('small');
          small.textContent = key;
          Object.assign(small.style, { font: '11px/1 sans-serif', opacity: '.75' });
          cell.append(small);
        }
        hint.append(cell);
      }
      hint.style.display = 'flex';
      const field = document.querySelector('textarea[id^="virtualkeyboardconsumer"]');
      const card = field && field.closest('[data-qa^="ActComponent-"]');
      const r = card ? card.getBoundingClientRect() : { left: innerWidth / 2, width: 0, top: innerHeight / 2 };
      const left = Math.max(4, Math.min(innerWidth - hint.offsetWidth - 4, r.left + r.width / 2 - hint.offsetWidth / 2));
      Object.assign(hint.style, { left: `${left}px`, top: `${Math.max(4, r.top - hint.offsetHeight - 8)}px` });
    }
    // The light-blue fill the lesson gives a key under the pointer, laid over the key.
    const PRESSED = 'rgb(183, 218, 240)';
    const mark = document.createElement('div');
    Object.assign(mark.style, {
      position: 'fixed', zIndex: '2147483000', display: 'none', boxSizing: 'border-box',
      alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', background: '#fff'
    });
    mark.id = BUTTON + '-mark';
    root.append(mark);
    // With the screen keyboard showing, the accented letter is shown as Rosetta Stone shows it:
    // its layer is opened, as if its dead or prefix key had been pressed, and the letter's key
    // gets the light-blue fill of a key under the finger.
    let layerOpen = false;
    function leaveLayer() {
      mark.style.display = 'none';
      if (layerOpen) { layerOpen = false; goHome(); }
    }
    function showMark(state) {
      const ch = [...state.text].reverse().find(c => survey().routes.has(c));
      if (!ch) return false;
      goHome();
      for (const step of survey().routes.get(ch)) press(step === 'shift' ? shiftKey() : byId(step));
      layerOpen = true;
      const key = byId(ch === ' ' ? 'space' : ch);
      if (!key || !key.getClientRects().length) return false;
      const r = key.getBoundingClientRect();
      const look = getComputedStyle(key);
      const label = getComputedStyle(key.querySelector('.standardChar') || key);
      const prefix = /^meta/.test(key.id);
      Object.assign(mark.style, {
        display: 'flex', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
        background: PRESSED, border: `${look.borderTopWidth || '2px'} solid ${prefix ? look.borderTopColor : PRESSED}`,
        borderRadius: look.borderRadius, font: label.font, color: label.color
      });
      mark.textContent = (key.querySelector('.standardChar') || key).textContent;
      return true;
    }
    function showChoice(state) {
      if (hidden) { leaveLayer(); if (state.index !== undefined) showHint(state); return; }
      hint.style.display = 'none';
      if (state.text === cased(state.row[0], state.how) || !showMark(state)) leaveLayer();
    }
    function hideHint() { hint.style.display = 'none'; leaveLayer(); }

    function typingHere() {
      const field = document.activeElement;
      // All modes: the lesson itself only types a key when it is released; here it is typed when pressed.
      return !!field && /^virtualkeyboard/.test(field.id) && !!keyboardEl() && rows().length >= 5;
    }

    window.addEventListener('keydown', guard(e => {
      if (e.code && [...e.key].length === 1 && !e.altKey && !e.ctrlKey && !e.metaKey) typedBy[e.code] = e.key.toLowerCase();
      if (!typingHere() || e.isComposing) return;
      if (e.key !== 'Shift' && e.key !== 'CapsLock' && !e.repeat) leaveLayer();
      if (!plain(e)) { held = chain = null; return; }
      if (e.key === 'Shift' || e.key === 'CapsLock') return mine(e); // e.key has the right case already
      const id = idOf(e);
      if (down.has(id)) {
        if (e.repeat) return mine(e); // held down: ignore auto-repeat
        down.delete(id);              // pressed again, so its release never reached us
        if (held && held.id === id) held = null;
      }
      const keyboard = keyboardEl();
      const table = (mode !== 'keyboard' && accentsHere() && currentTable()) || {}; // Screen: no accents
      const how = { upper: e.key !== e.key.toLowerCase(), caps: !!(e.getModifierState && e.getModifierState('CapsLock')) };

      // Chords: a tap while a table key is held down.
      if (mode === 'chords' && held && held.keyboard === keyboard) {
        const j = chordOf(e, held);
        if (j >= 0 && j < held.row.length) {
          mine(e);
          down.add(id);
          const text = cased(held.row[j], held.how);
          if (j !== held.index && replace(held.text, text)) Object.assign(held, { index: j, text });
          showChoice(held);
          return;
        }
      }
      held = null;
      hideHint();

      // Digit: a digit after a word puts an accent on one of its letters.
      if (mode === 'digit' && /^[0-9]$/.test(e.key) && !e.shiftKey) {
        const marked = digitMark(+e.key);
        if (marked) { mine(e); down.add(id); return; }
      }

      // Repeat: the same table key again.
      // The row for this key, or for the letter it types (on a Greek keyboard, A types α).
      const look = ch => Object.hasOwn(table, ch.toLowerCase()) ? table[ch.toLowerCase()] : null;
      const row = ([...e.key].length === 1 && look(willType(e.key))) || look(e.key) || null;
      if (mode === 'repeat' && row && chain && chain.id === id && chain.keyboard === keyboard) {
        mine(e);
        down.add(id);
        for (let step = 1; step <= row.length; step++) { // skip entries this keyboard can't type
          const index = (chain.index + step) % row.length;
          const text = cased(row[index], how);
          if (replace(chain.text, text)) { Object.assign(chain, { index, text }); break; }
        }
        showChoice(chain);
        return;
      }
      chain = null;

      if ([...e.key].length !== 1) { // Enter, Backspace, arrows: the lesson handles them
        if (e.key === 'Backspace') word.pop(); else word = [];
        return;
      }
      let index = -1, text = '';
      if (row && atHome() && canType(cased(row[0], how))) {
        index = 0;
        text = cased(row[0], how);
        typeText(text);
      } else {
        // What you type, if the screen keyboard has it anywhere. Otherwise the screen key in
        // the same place, as the lesson does: dead keys, and the accented letter after one.
        // A prefix or dead key in that place (VIQR's e, a Pinyin tone key) is pressed, as the
        // lesson does, so that its layer opens for the next key.
        const pos = POSITION.get(e.key.toLowerCase()) || POSITION.get(e.key);
        const spot = pos && (rows()[pos[0]] || [])[pos[1]];
        const prefix = !!spot && /^meta/.test(spot.id);
        // Vietnamese keyboards put letters on the number row: always by place, as the lesson does.
        if (!vietnamese() && atHome() && canType(e.key) && !prefix) { typeText(e.key); text = e.key; } else text = typeByPosition(e.key);
        if (!text) return; // the lesson has no such key; leave it alone
        if (row) index = row.findIndex(t => t.toLowerCase() === text.toLowerCase());
      }
      mine(e);
      down.add(id);
      if (mode === 'digit') {
        if (/^\p{L}+$/u.test(text)) word.push({ text, row: index >= 0 ? row : null, index, how });
        else word = [];
      }
      if (index < 0) return;
      const state = { id, row, index, text, how, keyboard };
      if (mode === 'chords') {
        held = state;
        if (hidden) setTimeout(() => { if (held === state) showChoice(state); }, HINT_DELAY);
      } else if (mode === 'repeat') chain = state;
    }), true);

    // Digit: which letter of the word takes the accent, then retype it and what follows.
    function digitMark(digit) {
      const marks = word.map((w, i) => i).filter(i => word[i].row && word[i].row.length > 1);
      if (!marks.length) return false;
      let t = marks[marks.length - 1];
      if (isPinyin(currentTable())) {
        const base = i => word[i].row[0].toLowerCase();
        const ae = marks.find(i => base(i) === 'a' || base(i) === 'e');
        const ou = marks.find(i => base(i) === 'o' && word[i + 1] && word[i + 1].row && base(i + 1) === 'u');
        t = ae !== undefined ? ae : ou !== undefined ? ou : t;
      }
      const w = word[t];
      const n = digit === 0 ? 10 : digit;
      const index = n < w.row.length ? n : 0;
      if (index === w.index) return true; // already so
      const text = cased(w.row[index], w.how);
      const tail = word.slice(t + 1).map(x => x.text).join('');
      if (!replace(w.text + tail, text + tail)) return false;
      Object.assign(w, { index, text });
      if (!hidden) showChoice({ row: w.row, text, how: w.how });
      return true;
    }

    window.addEventListener('keyup', guard(e => {
      if (typingHere() && (e.key === 'Shift' || e.key === 'CapsLock')) return mine(e);
      const id = idOf(e);
      if (!down.delete(id)) return;
      mine(e);
      if (held && id === held.id) { held = null; hideHint(); }
    }), true);
    window.addEventListener('keypress', e => { if (down.has(idOf(e))) mine(e); }, true);
    window.addEventListener('mousedown', e => {
      held = chain = null;
      word = [];
      hint.style.display = 'none';
      mark.style.display = 'none';
      const kb = keyboardEl();
      if (kb && kb.contains(e.target)) layerOpen = false; // the click is for the layer you see
      else leaveLayer();
    }, true);
    window.addEventListener('blur', forgetKeys);

    // ------------------------------------------------------------------------ switching
    for (const m of menus) {
      m.owner.addEventListener('click', guard(e => {
        e.stopPropagation();
        const was = m.isOpen();
        closeMenus();
        if (!was && m.owner.dataset.off !== 'true') m.open();
        render();
      }));
    }
    pickMode = m => {
      mode = m;
      try { localStorage.setItem(STORE, mode); } catch (err) { /* this visit only */ }
      problem = '';
      forgetKeys();
      render();
      update();
    };
    pickHidden = want => {
      hidden = want;
      try { localStorage.setItem(HIDE_STORE, hidden); } catch (err) { /* this visit only */ }
      hideHint();
      render();
      update();
    };
    window.addEventListener('mousedown', e => {
      if (menus.some(m => m.isOpen()) && !menus.some(m => m.box.contains(e.target) || m.owner.contains(e.target))) closeMenus();
    }, true);
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menus.some(m => m.isOpen())) { e.preventDefault(); e.stopImmediatePropagation(); closeMenus(); }
    }, true);

    console.info(`[keyboard modes] ${VERSION} started`);
    render();
    setInterval(update, 250);
    update();
  })();
})();
