(function () {
  'use strict';

  const rules = window.GardenRules;
  const art = window.GardenArt;
  const byId = id => document.getElementById(id);
  const names = [
    'Пустая грядка', 'Росток моркови', 'Молодая морковь', 'Спелая морковь',
    'Росток томата', 'Зелёный томат', 'Спелые томаты'
  ];
  const storageKey = 'gryadka.game.v1';
  const menu = byId('menu');
  const gameScreen = byId('game');
  const board = byId('board');
  const preview = byId('preview');
  const overlay = byId('overlay');
  const actions = byId('dialog-actions');
  const play = byId('play');
  const continueButton = byId('continue');
  const saved = readSave();
  let game = saved.game;
  let best = saved.best;
  let sound = saved.sound;
  let selection = null;
  let gesture = null;
  let modal = null;
  let restoreFocus = null;
  let audioContext;

  const plots = Array.from({ length: rules.TILE_COUNT }, (_, index) => {
    const plot = document.createElement('button');
    plot.type = 'button';
    plot.className = 'plot';
    plot.dataset.index = index;
    const plant = document.createElement('img');
    plant.alt = '';
    plant.draggable = false;
    plot.append(plant);
    board.append(plot);
    return plot;
  });

  byId('menu-carrot').src = art.sprite(3);
  byId('score-carrot').src = art.sprite(3);
  updateMenu();

  function readSave() {
    const fallback = { game: null, best: 0, sound: true };
    try {
      const data = JSON.parse(localStorage.getItem(storageKey));
      if (!data || data.version !== 1) return fallback;
      const restored = rules.valid(data.game) ? data.game : null;
      const record = Number.isSafeInteger(data.best) && data.best >= 0 ? data.best : 0;
      return { game: restored, best: Math.max(restored?.score ?? 0, record), sound: data.sound !== false };
    } catch {
      return fallback;
    }
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ version: 1, game, best, sound }));
    } catch {
      // The current session remains playable if browser storage is unavailable.
    }
  }

  function updateMenu() {
    continueButton.disabled = !game || rules.finished(game.board);
  }

  function showGame() {
    closeDialog(false);
    selection = null;
    menu.hidden = true;
    gameScreen.hidden = false;
    render();
    byId('pause').focus();
  }

  function showMenu() {
    closeDialog(false);
    selection = null;
    gameScreen.hidden = true;
    menu.hidden = false;
    updateMenu();
    (continueButton.disabled ? play : continueButton).focus();
  }

  function start() {
    game = rules.start();
    save();
    showGame();
  }

  function setPlant(container, tile) {
    const image = container.firstElementChild;
    image.hidden = !tile;
    if (tile) {
      const url = art.sprite(tile);
      if (image.src !== url) image.src = url;
    }
  }

  function defaultHint(guide) {
    if (guide) return 'Объедини одинаковые ростки';
    if (selection !== null) return 'Выбери такое же растение рядом';
    if (game.board.some(rules.ripe)) return 'Нажми на спелый овощ, чтобы собрать';
    return 'Выбери пустую грядку для посадки';
  }

  function render(change = null, message = '') {
    const guide = game.turns === 0;
    game.board.forEach((tile, index) => {
      const plot = plots[index];
      const selected = selection === index;
      plot.setAttribute('aria-pressed', String(selected));
      plot.setAttribute('aria-label', 'Ряд ' + (Math.floor(index / rules.SIZE) + 1)
        + ', клетка ' + (index % rules.SIZE + 1) + '. ' + names[tile]);
      plot.classList.toggle('is-selected', selected);
      plot.classList.toggle('is-target', selection !== null && rules.canMerge(game.board, selection, index));
      plot.classList.toggle('is-guide', guide && (index === 11 || index === 12));
      plot.classList.toggle('has-crop', rules.ripe(tile));
      if (plot.dataset.tile !== String(tile)) {
        setPlant(plot, tile);
        plot.dataset.tile = String(tile);
      }
    });
    if (change) {
      const plot = plots[change.to];
      const animation = change.type === 'harvest' ? 'has-harvest' : 'has-change';
      plot.classList.remove('has-harvest', 'has-change');
      void plot.offsetWidth;
      plot.classList.add(animation);
    }
    byId('guide-arrow').hidden = !guide;
    byId('score').textContent = game.score;
    byId('best').textContent = best;
    preview.setAttribute('aria-label', names[game.next]);
    setPlant(preview, game.next);
    const hint = byId('hint');
    const text = message || defaultHint(guide);
    if (hint.textContent !== text) hint.textContent = text;
  }

  function perform(action) {
    const move = rules.play(game, action);
    if (!move) return false;
    game = move.game;
    if (game.score > best) best = game.score;
    selection = null;
    save();
    render(action, move.points ? '+' + move.points + ' к урожаю' : '');
    chime(action.type);
    if (rules.finished(game.board)) endGame();
    return true;
  }

  function tap(index) {
    if (modal || !game || gameScreen.hidden) return;
    const tile = game.board[index];
    if (rules.ripe(tile)) {
      perform({ type: 'harvest', to: index });
    } else if (!tile) {
      perform({ type: 'plant', to: index });
    } else if (selection === index) {
      selection = null;
      render();
    } else if (selection === null || !perform({ type: 'merge', from: selection, to: index })) {
      selection = index;
      render();
    }
  }

  function indexOf(element) {
    const plot = element?.closest('.plot');
    return plot?.parentElement === board ? Number(plot.dataset.index) : null;
  }

  board.addEventListener('pointerdown', event => {
    if (modal || gesture || !event.isPrimary || event.button !== 0) return;
    const index = indexOf(event.target);
    if (index === null) return;
    gesture = { id: event.pointerId, index, x: event.clientX, y: event.clientY };
    board.setPointerCapture(event.pointerId);
  });

  board.addEventListener('pointerup', event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const from = gesture;
    gesture = null;
    const to = indexOf(document.elementFromPoint(event.clientX, event.clientY));
    if (to === null || modal || gameScreen.hidden) return;
    if (to === from.index && Math.hypot(event.clientX - from.x, event.clientY - from.y) < 14) {
      tap(to);
    } else if (to !== from.index && !perform({ type: 'merge', from: from.index, to })) {
      selection = null;
      render(null, 'Соедини два одинаковых растения рядом');
    }
  });

  function clearGesture(event) {
    if (gesture?.id === event.pointerId) gesture = null;
  }

  board.addEventListener('pointercancel', clearGesture);
  board.addEventListener('lostpointercapture', clearGesture);

  board.addEventListener('click', event => {
    // Pointer input is handled on release. Keyboard and accessibility clicks arrive with detail 0.
    const index = indexOf(event.target);
    if (event.detail === 0 && index !== null) tap(index);
  });

  function chime(type) {
    if (!sound || !window.AudioContext) return;
    try {
      audioContext ||= new AudioContext();
      if (audioContext.state === 'suspended') {
        audioContext.resume().then(() => playNotes(type)).catch(() => {});
      } else {
        playNotes(type);
      }
    } catch {
      // Audio availability does not affect gameplay.
    }
  }

  function playNotes(type) {
    const notes = { plant: [392], merge: [494, 659], harvest: [523, 659, 784] }[type];
    const startTime = audioContext.currentTime;
    notes.forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      const time = startTime + index * .075;
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      volume.gain.setValueAtTime(.001, time);
      volume.gain.exponentialRampToValueAtTime(.095, time + .02);
      volume.gain.exponentialRampToValueAtTime(.001, time + .14);
      oscillator.connect(volume);
      volume.connect(audioContext.destination);
      oscillator.start(time);
      oscillator.stop(time + .15);
    });
  }

  function openDialog(kind, title, message, buttons) {
    if (!modal) restoreFocus = document.activeElement;
    modal = kind;
    gesture = null;
    byId('dialog-title').textContent = title;
    const paragraph = byId('dialog-message');
    paragraph.hidden = !message;
    paragraph.textContent = message;
    actions.replaceChildren();
    buttons.forEach(([label, handler], index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button ' + (index === 0 ? 'primary' : 'secondary');
      button.textContent = label;
      button.addEventListener('click', handler);
      actions.append(button);
    });
    overlay.hidden = false;
    document.querySelector('main').inert = true;
    actions.firstElementChild.focus();
  }

  function closeDialog(focus = true) {
    if (!modal) return;
    modal = null;
    overlay.hidden = true;
    document.querySelector('main').inert = false;
    if (focus) restoreFocus?.focus();
    restoreFocus = null;
  }

  function pause() {
    openDialog('pause', 'Пауза', '', [
      ['Продолжить', () => closeDialog()],
      ['В главное меню', showMenu]
    ]);
  }

  function settings() {
    openDialog('settings', 'Настройки', '', [
      [sound ? 'Звук включён' : 'Звук выключен', toggleSound],
      ['Готово', () => closeDialog()]
    ]);
  }

  function toggleSound(event) {
    sound = !sound;
    save();
    event.currentTarget.textContent = sound ? 'Звук включён' : 'Звук выключен';
    if (sound) chime('plant');
  }

  function endGame() {
    openDialog('end', 'Урожай собран', 'Очки за партию — ' + game.score + '. Рекорд — ' + best + '.', [
      ['Играть ещё', start],
      ['В главное меню', showMenu]
    ]);
  }

  play.addEventListener('click', () => {
    if (continueButton.disabled) {
      start();
    } else {
      openDialog('restart', 'Новая партия?', 'Текущая партия будет заменена.', [
        ['Продолжить текущую', showGame],
        ['Начать заново', start],
        ['Отмена', () => closeDialog()]
      ]);
    }
  });
  continueButton.addEventListener('click', showGame);
  byId('pause').addEventListener('click', pause);
  byId('settings').addEventListener('click', settings);

  window.gameBack = function () {
    if (modal === 'end') {
      showMenu();
    } else if (modal) {
      closeDialog();
    } else if (!gameScreen.hidden) {
      pause();
    } else {
      return false;
    }
    return true;
  };

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && window.gameBack()) event.preventDefault();
    if (event.key !== 'Tab' || !modal) return;
    const first = actions.firstElementChild;
    const last = actions.lastElementChild;
    const active = document.activeElement;
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  });
}());
