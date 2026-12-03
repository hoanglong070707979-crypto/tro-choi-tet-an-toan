(() => {
  'use strict';

  const DATA = window.GAME_DATA;
  const STORAGE_KEY = 'chot-don-khong-chot-bay-save-v1';
  const W = 1100;
  const H = 700;
  const SPEED = 210;
  const ZONES = {
    home: { x: 176, y: 266 },
    shops: { x: 506, y: 273 },
    market: { x: 880, y: 273 },
    post: { x: 220, y: 560 },
    square: { x: 627, y: 548 }
  };
  const BLOCKS = [
    { x: 43, y: 62, w: 214, h: 188 },
    { x: 390, y: 68, w: 238, h: 190 },
    { x: 765, y: 68, w: 248, h: 190 },
    { x: 72, y: 397, w: 250, h: 145 },
    { x: 440, y: 366, w: 340, h: 157 }
  ];
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const refs = {
    home: $('#homeScreen'), intro: $('#introScreen'), guide: $('#guideScreen'), game: $('#gameScreen'),
    town: $('#townScreen'), result: $('#resultScreen'), hud: $('#hud'), world: $('#world'), canvas: $('#mapCanvas'),
    minh: $('#minh'), question: $('#questionLayer'), explanation: $('#explanationLayer'), guideModal: $('#guideModal'),
    miuWidget: $('#miuWidget'), miuChat: $('#miuChat'), miuLauncher: $('#miuLauncher'), chatMessages: $('#chatMessages'),
    chatStatus: $('#chatStatus'), playerNameModal: $('#playerNameModal'), playerNameForm: $('#playerNameForm'),
    toast: $('#toast'), mapToast: $('#mapToast'), interactionTip: $('#interactionTip'), questPrompt: $('#questPrompt'),
    storyMusic: $('#storyMusic'), completionSfx: $('#completionSfx'),
    missionHint: $('#missionHint'), miuBubble: $('#miuBubble')
  };

  const freshState = () => ({
    schema: 1, started: false, coins: 100, badges: 0, right: 0, wrong: 0,
    playerName: '', elapsedMs: 0, timerStartedAt: null, durationMs: null,
    deck: [], cursor: 0, completed: {}, choiceOrder: {}, pendingFeedback: null,
    position: { x: 166, y: 326 },
    touchedAt: Date.now()
  });
  let state = readSave() || freshState();
  let gameActive = false;
  let keys = new Set();
  let touchDirections = new Set();
  let lastFrame = 0;
  let toastTimer = 0;
  let mapToastTimer = 0;
  let introTimer = 0;
  let introStart = 0;
  let completionMusicTimer = 0;
  let currentQuestion = null;
  let answerLocked = false;
  let activeZone = null;
  let lastPositionSave = 0;
  let targetWaypoint = null;
  let routePath = [];
  let autoInteract = false;
  let currentDestination = null;
  let soundOn = true;
  let audioContext = null;
  let chatPending = false;
  let chatTimer = 0;
  let chatSentAt = [];
  let lastDistanceZone = null;
  let player = { x: 166, y: 326 };
  let pendingNameAction = 'start';
  let pendingNewRun = false;
  let nameDialogReturnFocus = null;
  const INTRO_LENGTH = 15000;

  function readSave() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!parsed || parsed.schema !== 1 || !Array.isArray(parsed.deck)) return null;
      const validIds = new Set(DATA.questions.map(q => q.id));
      if (parsed.deck.length && (parsed.deck.length !== 15 || parsed.deck.some(id => !validIds.has(id)))) return null;
      const restored = { ...freshState(), ...parsed };
      restored.playerName = typeof restored.playerName === 'string' ? restored.playerName.slice(0, 18) : '';
      restored.elapsedMs = Number.isFinite(restored.elapsedMs) ? Math.max(0, restored.elapsedMs) : 0;
      restored.timerStartedAt = Number.isFinite(restored.timerStartedAt) ? restored.timerStartedAt : null;
      restored.durationMs = Number.isFinite(restored.durationMs) ? Math.max(0, restored.durationMs) : null;
      delete restored.leaderboardSaved;
      return restored;
    } catch (_) { return null; }
  }

  function save() {
    state.position = { x: Math.round(player.x), y: Math.round(player.y) };
    state.touchedAt = Date.now();
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) { /* Lưu cục bộ có thể bị trình duyệt chặn. */ }
    updateHomeResume();
  }

  function elapsedRunMs() {
    const activeMs = state.timerStartedAt ? Math.max(0, Date.now() - state.timerStartedAt) : 0;
    return Math.max(0, (Number(state.elapsedMs) || 0) + activeMs);
  }

  function formatRunTime(milliseconds) {
    const totalSeconds = Math.floor(Math.max(0, milliseconds || 0) / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return hours > 0
      ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
      : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function pauseRunClock() {
    if (!state.timerStartedAt || state.durationMs !== null) return;
    state.elapsedMs = elapsedRunMs();
    state.timerStartedAt = null;
    save();
  }

  function resumeRunClock() {
    if (state.durationMs === null && !state.timerStartedAt) state.timerStartedAt = Date.now();
  }

  function validatePlayerName(value) {
    const name = String(value || '').replace(/\s+/gu, ' ').trim();
    if (name.length < 2) return { error: 'Nhập biệt danh từ 2 ký tự trở lên nhé.' };
    if (name.length > 18) return { error: 'Biệt danh tối đa 18 ký tự.' };
    if (/https?:\/\/|www\.|\S+@\S+\.\S+/iu.test(name)) return { error: 'Đừng dùng email hoặc đường link làm biệt danh nhé.' };
    if (name.replace(/\D/g, '').length >= 9) return { error: 'Đừng dùng số điện thoại hoặc dãy số riêng tư làm biệt danh nhé.' };
    return { name };
  }

  function openPlayerNameDialog(action = 'start', newRun = false) {
    pendingNameAction = action;
    pendingNewRun = newRun;
    nameDialogReturnFocus = document.activeElement;
    $('#playerNameInput').value = action === 'start' && newRun ? '' : state.playerName;
    $('#playerNameError').textContent = '';
    refs.playerNameModal.hidden = false;
    $('#playerNameInput').focus();
  }

  function closePlayerNameDialog() {
    refs.playerNameModal.hidden = true;
    if (nameDialogReturnFocus && typeof nameDialogReturnFocus.focus === 'function') nameDialogReturnFocus.focus();
  }

  function submitPlayerName(event) {
    event.preventDefault();
    const validation = validatePlayerName($('#playerNameInput').value);
    if (validation.error) {
      $('#playerNameError').textContent = validation.error;
      $('#playerNameInput').focus();
      return;
    }
    state.playerName = validation.name;
    const action = pendingNameAction;
    const newRun = pendingNewRun;
    refs.playerNameModal.hidden = true;
    if (action === 'resume') resumeSavedRun();
    else if (action === 'result') showResult();
    else beginGame(newRun, validation.name);
  }

  function updateHomeResume() {
    const button = $('#resumeStory');
    const hasRun = state.started && state.deck.length === 15 && (Object.keys(state.completed).length < 15 || !!state.pendingFeedback);
    button.hidden = !hasRun;
    if (hasRun) button.textContent = `Tiếp tục hành trình · ${Object.keys(state.completed).length}/15`;
  }

  function showOnly(screen) {
    [refs.home, refs.intro, refs.guide, refs.game].forEach(el => { el.hidden = true; });
    screen.hidden = false;
    updateChatVisibility();
  }

  function updateChatVisibility() {
    const showChat = !gameActive;
    refs.miuWidget.hidden = !showChat;
    if (!showChat) refs.miuChat.hidden = true;
  }

  function setScreenForResume() {
    showOnly(refs.game);
    refs.town.hidden = false;
    refs.result.hidden = true;
    refs.hud.hidden = true;
    $('#townScreen').classList.remove('playing');
    gameActive = false;
    updateChatVisibility();
    updateHud();
    updateQuestMarker();
  }

  function startIntro() {
    clearCompletionSequence();
    closeChat();
    showOnly(refs.intro);
    startStoryMusic();
    clearInterval(introTimer);
    introStart = performance.now();
    introTimer = window.setInterval(() => {
      const elapsed = performance.now() - introStart;
      const progress = Math.min(100, (elapsed / INTRO_LENGTH) * 100);
      $('#introProgress').style.width = `${progress}%`;
      const index = Math.min(3, Math.floor(elapsed / (INTRO_LENGTH / 4)));
      showIntroScene(index);
      if (elapsed >= INTRO_LENGTH) finishIntro();
    }, 70);
  }

  function startStoryMusic() {
    refs.storyMusic.volume = 0.24;
    refs.storyMusic.muted = !soundOn;
    const playback = refs.storyMusic.play();
    if (playback && typeof playback.catch === 'function') {
      playback.catch(() => showToast('Nhạc chưa phát được. Hãy kiểm tra âm lượng trình duyệt.', true));
    }
  }

  function stopStoryMusic() {
    refs.storyMusic.pause();
    refs.storyMusic.currentTime = 0;
  }

  function clearCompletionSequence() {
    window.clearTimeout(completionMusicTimer);
    completionMusicTimer = 0;
    stopCompletionEffects();
  }

  function stopCompletionEffects() {
    refs.completionSfx.pause();
    refs.completionSfx.currentTime = 0;
  }

  function playCompletionSound() {
    if (!soundOn) return;
    refs.completionSfx.currentTime = 0;
    refs.completionSfx.volume = 0.9;
    refs.completionSfx.muted = !soundOn;
    const playback = refs.completionSfx.play();
    if (playback && typeof playback.catch === 'function') playback.catch(() => {});
  }

  function playCompletionSequence() {
    clearCompletionSequence();
    refs.storyMusic.pause();
    if (soundOn) playCompletionSound();
    completionMusicTimer = window.setTimeout(() => {
      completionMusicTimer = 0;
      if (refs.result.hidden) return;
      refs.storyMusic.currentTime = 0;
      startStoryMusic();
    }, 8000);
  }

  function showIntroScene(index) {
    $$('.intro-scene').forEach((scene, i) => { scene.hidden = i !== index; });
    $('#introCounter').textContent = `${String(index + 1).padStart(2, '0')} / 04`;
  }

  function finishIntro() {
    clearInterval(introTimer);
    $('#introProgress').style.width = '100%';
    showOnly(refs.guide);
  }

  function enterTown() {
    showOnly(refs.game);
    refs.town.hidden = false;
    refs.result.hidden = true;
    refs.hud.hidden = true;
    $('#townScreen').classList.remove('playing');
    gameActive = false;
    player = state.started && state.position ? { ...state.position } : { x: 166, y: 326 };
    renderPlayer();
    updateHud();
    updateQuestMarker();
    drawMap();
  }

  function createDeck() {
    const ids = DATA.questions.map(q => q.id);
    let shuffled = [];
    let validOrder = false;
    for (let tries = 0; tries < 100; tries += 1) {
      shuffled = shuffle(ids);
      const mcqIndices = shuffled.map((id, i) => DATA.questions.find(q => q.id === id).type === 'mcq' ? i : -1).filter(i => i >= 0);
      if (Math.abs(mcqIndices[0] - mcqIndices[1]) > 1) { validOrder = true; break; }
    }
    if (!validOrder) {
      // Deterministic fallback guarantees the two MCQs are separated even in an unlucky shuffle streak.
      const multipleChoiceIds = shuffle(DATA.questions.filter(q => q.type === 'mcq').map(q => q.id));
      const trueFalseIds = shuffle(DATA.questions.filter(q => q.type === 'tf').map(q => q.id));
      const slots = [];
      for (let a = 0; a < 15; a += 1) for (let b = a + 2; b < 15; b += 1) slots.push([a, b]);
      const [a, b] = slots[Math.floor(Math.random() * slots.length)];
      const fallback = Array(15).fill(null);
      fallback[a] = multipleChoiceIds[0]; fallback[b] = multipleChoiceIds[1];
      let tfIndex = 0;
      shuffled = fallback.map(id => id ?? trueFalseIds[tfIndex++]);
    }
    const choiceOrder = {};
    DATA.questions.filter(q => q.type === 'mcq').forEach(q => { choiceOrder[q.id] = shuffle(q.choices.map(c => c.id)); });
    return { deck: shuffled, choiceOrder };
  }

  function beginGame(newRun = false, playerName = null) {
    const hasCompletedOldRun = !state.playerName && state.durationMs === null
      && Object.keys(state.completed).length >= 15 && !state.pendingFeedback;
    const shouldReset = newRun || !state.started || state.deck.length !== 15 || hasCompletedOldRun;
    if ((shouldReset && !playerName) || (!shouldReset && !state.playerName && !playerName)) {
      openPlayerNameDialog('start', shouldReset);
      return;
    }
    if (newRun) {
      clearCompletionSequence();
      refs.storyMusic.currentTime = 0;
      startStoryMusic();
    }
    if (shouldReset) {
      state = freshState();
      state.playerName = playerName;
      state.elapsedMs = 0;
      state.timerStartedAt = Date.now();
      const shuffled = createDeck();
      state.deck = shuffled.deck;
      state.choiceOrder = shuffled.choiceOrder;
      player = { ...state.position };
      renderPlayer();
    } else {
      if (playerName) state.playerName = playerName;
      resumeRunClock();
    }
    state.started = true;
    if (Object.keys(state.completed).length >= 15 && !state.pendingFeedback) { showResult(); return; }
    gameActive = true;
    closeChat();
    refs.town.hidden = false;
    refs.result.hidden = true;
    refs.hud.hidden = false;
    $('#townScreen').classList.add('playing');
    updateChatVisibility();
    updateHud();
    updateQuestMarker();
    save();
    refs.world.focus();
    if (state.pendingFeedback) showFeedback(state.pendingFeedback);
    else showToast('Bắt đầu nhé! Hãy đi đến nơi có dấu chấm than màu vàng.', true);
    playTone(540, .06);
  }

  function resumeSavedRun() {
    if (Object.keys(state.completed).length >= 15 && !state.pendingFeedback) { showResult(); return; }
    startStoryMusic();
    player = { x: 166, y: 326 };
    setScreenForResume();
    gameActive = true;
    $('#townScreen').classList.add('playing');
    refs.hud.hidden = false;
    resumeRunClock();
    updateChatVisibility(); updateHud(); updateQuestMarker();
    save();
    refs.world.focus();
    if (state.pendingFeedback) showFeedback(state.pendingFeedback);
  }

  function shuffle(input) {
    const result = [...input];
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function currentQuestionFromDeck() {
    while (state.cursor < state.deck.length && state.completed[state.deck[state.cursor]]) state.cursor += 1;
    if (state.cursor >= state.deck.length) return null;
    return DATA.questions.find(q => q.id === state.deck[state.cursor]) || null;
  }

  function updateHud() {
    $('#coinCount').textContent = String(state.coins);
    $('#badgeCount').textContent = String(state.badges);
    const count = Object.keys(state.completed).length;
    $('#progressCount').textContent = `${count}/15`;
    $('#progressBar').style.width = `${Math.min(100, count / 15 * 100)}%`;
    updateHomeResume();
  }

  function updateQuestMarker() {
    const q = state.started ? currentQuestionFromDeck() : null;
    activeZone = q?.zone || null;
    $$('.zone-marker').forEach(marker => {
      const zoneId = marker.dataset.zone;
      marker.classList.toggle('active-quest', !!(gameActive && activeZone === zoneId));
      const icon = $('button i', marker);
      icon.hidden = !(gameActive && activeZone === zoneId);
      marker.classList.toggle('done-zone', gameActive && DATA.questions.filter(item => item.zone === zoneId).every(item => state.completed[item.id]));
    });
    if (!gameActive) {
      refs.missionHint.textContent = 'Dạo quanh và khám phá nhé!';
      refs.miuBubble.textContent = 'Chào Minh! Mình cùng khám phá phố Tết nhé.';
      $('#questPrompt').hidden = true;
      return;
    }
    if (!q) { refs.missionHint.textContent = 'Tuyệt vời! Minh đã hoàn thành!'; return; }
    refs.missionHint.textContent = `Đi đến: ${DATA.zones[q.zone].label}`;
    refs.miuBubble.textContent = `Nhiệm vụ ${Object.keys(state.completed).length + 1}/15: ${DATA.zones[q.zone].label} đang có điều cần Minh khám phá.`;
    $('#questPromptText').textContent = `Đi đến ${DATA.zones[q.zone].label} để xem chuyện gì đang xảy ra.`;
  }

  function renderPlayer() {
    refs.minh.style.left = `${(player.x / W) * 100}%`;
    refs.minh.style.top = `${(player.y / H) * 100}%`;
  }

  function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  function activeMissionQuestion() { return gameActive ? currentQuestionFromDeck() : null; }

  function locationClick(zone) {
    if (!ZONES[zone]) return;
    if (!gameActive) {
      showMapToast(`${DATA.zones[zone].label} · Dùng WASD hoặc mũi tên để đi dạo quanh phố.`);
      setDestination(zone, false);
      return;
    }
    const q = activeMissionQuestion();
    if (!q) { showResult(); return; }
    if (q.zone !== zone) {
      showMapToast(`Dấu nhiệm vụ đang ở ${DATA.zones[q.zone].label}.`);
      setDestination(q.zone, false);
      return;
    }
    if (distance(player, ZONES[zone]) <= 95) {
      openQuestion(q);
    } else {
      showMapToast(`Hãy đi đến gần ${DATA.zones[zone].label} rồi nhấn E.`);
      setDestination(zone, true);
    }
  }

  function setDestination(zone, shouldInteract) {
    const goal = ZONES[zone];
    const path = findPath(player, goal);
    if (!path.length) {
      showMapToast('Chưa tìm được lối đi. Hãy dùng phím điều khiển để đi bộ nhé.');
      return;
    }
    routePath = path;
    targetWaypoint = routePath.shift() || { ...goal };
    currentDestination = zone;
    autoInteract = shouldInteract;
    showMapToast(`Minh đang đi đến ${DATA.zones[zone].label}…`);
  }

  function findPath(start, goal) {
    const cell = 35;
    const cols = Math.floor(W / cell);
    const rows = Math.floor(H / cell);
    const toGrid = p => ({ x: Math.max(0, Math.min(cols - 1, Math.floor(p.x / cell))), y: Math.max(0, Math.min(rows - 1, Math.floor(p.y / cell))) });
    const key = p => `${p.x},${p.y}`;
    const startCell = toGrid(start);
    const goalCell = toGrid(goal);
    const isWalkable = p => {
      const px = p.x * cell + cell / 2;
      const py = p.y * cell + cell / 2;
      if (px < 24 || px > W - 24 || py < 25 || py > H - 30) return false;
      return !BLOCKS.some(b => px >= b.x - 13 && px <= b.x + b.w + 13 && py >= b.y - 13 && py <= b.y + b.h + 13);
    };
    const nearestWalkable = origin => {
      if (isWalkable(origin)) return origin;
      for (let radius = 1; radius < 8; radius += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          for (let dy = -radius; dy <= radius; dy += 1) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
            const p = { x: origin.x + dx, y: origin.y + dy };
            if (p.x >= 0 && p.x < cols && p.y >= 0 && p.y < rows && isWalkable(p)) return p;
          }
        }
      }
      return origin;
    };
    const startAt = nearestWalkable(startCell);
    const goalAt = nearestWalkable(goalCell);
    const queue = [startAt];
    const cameFrom = new Map([[key(startAt), null]]);
    const directions = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
    let found = null;
    for (let index = 0; index < queue.length; index += 1) {
      const cur = queue[index];
      if (cur.x === goalAt.x && cur.y === goalAt.y) { found = cur; break; }
      for (const d of directions) {
        const next = { x: cur.x + d.x, y: cur.y + d.y };
        const k = key(next);
        if (next.x < 0 || next.x >= cols || next.y < 0 || next.y >= rows || cameFrom.has(k) || !isWalkable(next)) continue;
        cameFrom.set(k, cur);
        queue.push(next);
      }
    }
    if (!found) return [];
    const cells = [];
    let cursor = found;
    while (cursor && key(cursor) !== key(startAt)) { cells.push(cursor); cursor = cameFrom.get(key(cursor)); }
    cells.reverse();
    const points = cells.map(p => ({ x: p.x * cell + cell / 2, y: p.y * cell + cell / 2 }));
    points.push({ ...goal });
    return points;
  }

  function interactNearby() {
    if (!gameActive) {
      const nearest = nearestZone();
      if (nearest && nearest.distance <= 95) showMapToast(`${DATA.zones[nearest.zone].label}: một góc phố rộn ràng ngày Tết!`);
      else showMapToast('Dạo quanh phố Tết nhé. Đến gần biểu tượng địa điểm để khám phá.');
      return;
    }
    const q = activeMissionQuestion();
    if (!q) { showResult(); return; }
    const nearest = nearestZone();
    if (nearest && nearest.distance <= 98) {
      if (nearest.zone === q.zone) openQuestion(q);
      else showMapToast(`Nhiệm vụ tiếp theo ở ${DATA.zones[q.zone].label}.`);
    } else {
      showMapToast(`Nhiệm vụ tiếp theo ở ${DATA.zones[q.zone].label}. Hãy theo dấu ! màu vàng.`);
    }
  }

  function stopMovement() {
    keys.clear();
    touchDirections.clear();
    targetWaypoint = null;
    routePath = [];
    autoInteract = false;
    currentDestination = null;
  }

  function nearestZone() {
    let result = null;
    Object.entries(ZONES).forEach(([zone, pos]) => {
      const d = distance(player, pos);
      if (!result || d < result.distance) result = { zone, distance: d };
    });
    return result;
  }

  function tick(now) {
    if (!lastFrame) lastFrame = now;
    const dt = Math.min(.035, (now - lastFrame) / 1000);
    lastFrame = now;
    const oldX = player.x, oldY = player.y;
    movePlayer(dt);
    if (gameActive && (Math.abs(player.x - oldX) > .1 || Math.abs(player.y - oldY) > .1) && now - lastPositionSave > 1500) {
      lastPositionSave = now;
      save();
    }
    window.requestAnimationFrame(tick);
  }

  function movePlayer(dt) {
    if (refs.game.hidden || refs.town.hidden || !refs.question.hidden || !refs.explanation.hidden || !refs.guideModal.hidden) {
      refs.minh.classList.remove('walking');
      return;
    }
    let dx = 0;
    let dy = 0;
    if (keys.has('ArrowLeft') || keys.has('a')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('d')) dx += 1;
    if (keys.has('ArrowUp') || keys.has('w')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('s')) dy += 1;
    if (touchDirections.has('left')) dx -= 1;
    if (touchDirections.has('right')) dx += 1;
    if (touchDirections.has('up')) dy -= 1;
    if (touchDirections.has('down')) dy += 1;
    const manuallyMoving = dx !== 0 || dy !== 0;
    if (manuallyMoving && targetWaypoint) {
      targetWaypoint = null; routePath = []; autoInteract = false; currentDestination = null;
    }
    if (!manuallyMoving && targetWaypoint) {
      const remaining = distance(player, targetWaypoint);
      if (remaining < 5) {
        player = { ...targetWaypoint };
        targetWaypoint = routePath.shift() || null;
        if (!targetWaypoint) {
          const destination = currentDestination;
          currentDestination = null;
          if (autoInteract && destination) {
            autoInteract = false;
            const q = activeMissionQuestion();
            if (q?.zone === destination) openQuestion(q);
          }
        }
      } else {
        dx = targetWaypoint.x - player.x;
        dy = targetWaypoint.y - player.y;
      }
    }
    if (dx || dy) {
      const length = Math.hypot(dx, dy);
      dx = dx / length * SPEED * dt;
      dy = dy / length * SPEED * dt;
      const nextX = clamp(player.x + dx, 22, W - 22);
      const nextY = clamp(player.y + dy, 28, H - 28);
      if (canStand(nextX, player.y)) player.x = nextX;
      if (canStand(player.x, nextY)) player.y = nextY;
    }
    refs.minh.classList.toggle('walking', !!(dx || dy));
    renderPlayer();
    const nearest = nearestZone();
    const canInteract = nearest && nearest.distance <= 97;
    refs.interactionTip.hidden = !canInteract || !gameActive;
    if (canInteract) {
      refs.interactionTip.style.left = `${(player.x / W) * 100}%`;
      refs.interactionTip.style.top = `${((player.y - 41) / H) * 100}%`;
    }
    const q = activeMissionQuestion();
    const promptVisible = !!(gameActive && q && canInteract && nearest.zone === q.zone);
    refs.questPrompt.hidden = !promptVisible;
    if (promptVisible && lastDistanceZone !== nearest.zone) playTone(690, .05);
    lastDistanceZone = promptVisible ? nearest.zone : null;
  }

  function canStand(x, y) {
    return !BLOCKS.some(b => x > b.x - 10 && x < b.x + b.w + 10 && y > b.y - 10 && y < b.y + b.h + 10);
  }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

  function openQuestion(question) {
    if (!gameActive || !question) return;
    if (state.completed[question.id]) { showMapToast('Nhiệm vụ này Minh đã hoàn thành rồi!'); return; }
    currentQuestion = question;
    answerLocked = false;
    stopMovement();
    const number = Object.keys(state.completed).length + 1;
    $('#questionLocation').textContent = `${DATA.zones[question.zone].emoji} ${DATA.zones[question.zone].label}`;
    $('#questionNumber').textContent = `Nhiệm vụ ${number}/15`;
    $('#questionKind').textContent = question.kind;
    $('#questionTitle').textContent = question.title;
    $('#questionBody').innerHTML = `<p>${escapeHtml(question.body)}</p><span class="quoted">“${escapeHtml(question.preview)}”</span>`;
    renderIllustration(question);
    renderAnswerButtons(question);
    $('#answerFeedback').hidden = true;
    refs.question.hidden = false;
    $('#closeQuestion').focus();
    playTone(470, .07);
  }

  const SCENARIO_IMAGES = {
    1: { src: 'assets/free-game-coins.png', alt: 'Tin nhắn hứa tặng xu game miễn phí và yêu cầu đăng nhập qua đường link lạ.', caption: 'Ảnh tin nhắn minh họa cho lời mời nhận xu qua link.' },
    2: { src: 'assets/game-event-crop.png', alt: 'Ảnh giao diện game có các thẻ thông báo sự kiện.', caption: 'Ảnh đã cắt phần nhãn độ tuổi; chỉ minh họa mục sự kiện, không xác nhận trò chơi trong ảnh phù hợp với trẻ.' },
    3: { src: 'assets/flash-sale-shop.png', alt: 'Ảnh tin nhắn quảng cáo giảm 90%, giục chuyển khoản trước để giữ đơn.', caption: 'Ảnh tình huống giả lập; không phải kết luận về thương hiệu hiển thị.' },
    4: { src: 'assets/shop-listing.png', alt: 'Trang sản phẩm quà Tết hiển thị giá và thông tin gian hàng.', caption: 'Ảnh minh họa giá sản phẩm hiển thị trong ứng dụng mua sắm.' },
    5: { src: 'assets/parcel-fee-updated.png', alt: 'Tin nhắn báo bưu kiện bị giữ và yêu cầu bấm link để trả phí giao hàng.', caption: 'Ảnh tin nhắn minh họa; không mở link trong tin nhắn bất ngờ.' },
    7: { src: 'assets/fake-police.png', alt: 'Tin nhắn giả danh công an, đe dọa và yêu cầu chuyển tiền hoặc gửi mã OTP.', caption: 'Ảnh tin nhắn minh họa; khi gặp chuyện đáng sợ, hãy báo ngay với người lớn tin cậy.' },
    8: { src: 'assets/official-warning.png', alt: 'Poster cảnh báo thủ đoạn giả mạo thiệp cưới và khuyên không mở link lạ hoặc chia sẻ OTP.', caption: 'Poster đã cắt chân trang; hãy kiểm tra tài khoản đăng bài qua kênh chính thức đã biết.' },
    12: { src: 'assets/mmo-recruitment.png', alt: 'Tin tuyển cộng tác viên online hứa thu nhập cao nhưng đòi phí trước hoặc mã OTP.', caption: 'Ảnh tin tuyển dụng minh họa cho lời mời việc nhẹ, thu nhập cao.' },
    13: { src: 'assets/prize-otp-updated.png', alt: 'Tin nhắn báo trúng thưởng từ một tài khoản lạ và yêu cầu mã OTP.', caption: 'Không chia sẻ OTP để nhận quà.' },
    14: { src: 'assets/password-reset-updated.png', alt: 'Tin nhắn bất ngờ dọa khóa tài khoản và yêu cầu đặt lại mật khẩu qua link.', caption: 'Ảnh tin nhắn minh họa cho yêu cầu đổi mật khẩu khẩn cấp qua link.' }
  };

  function renderIllustration(question) {
    const art = $('#scenarioIllustration');
    const imageInfo = SCENARIO_IMAGES[question.id];
    if (imageInfo) {
      const figure = document.createElement('figure');
      figure.className = 'scenario-photo';
      const image = document.createElement('img');
      image.src = imageInfo.src;
      image.alt = imageInfo.alt;
      image.loading = 'eager';
      image.decoding = 'async';
      const caption = document.createElement('figcaption');
      caption.textContent = imageInfo.caption;
      figure.append(image, caption);
      art.classList.add('has-photo');
      art.replaceChildren(figure);
      return;
    }

    art.classList.remove('has-photo');
    const who = escapeHtml(question.sender);
    const sig = escapeHtml(question.signal);
    const emoji = escapeHtml(question.avatar || '📨');
    const icon = escapeHtml(question.visualIcon || '💬');
    art.innerHTML = `<div class="mock-phone"><div class="mock-phone-top"><span>○ Ứng dụng</span><span>•••</span></div><div class="mock-profile"><span class="mock-avatar">${emoji}</span><span>${who}</span></div><div class="mock-line"></div><div class="mock-line short"></div><div class="mock-preview"><span class="mock-art">${icon}</span>${escapeHtml(question.preview)}<br><span class="mock-alert">🔎 ${sig}</span></div></div>`;
  }

  function renderAnswerButtons(question) {
    const area = $('#answerArea');
    area.replaceChildren();
    if (question.type === 'tf') {
      [['true', 'THẬT', 'truth'], ['false', 'GIẢ', 'falsehood']].forEach(([id, label, cls]) => {
        const button = document.createElement('button');
        button.className = `answer-button ${cls}`;
        button.type = 'button'; button.textContent = label;
        button.addEventListener('click', () => submitAnswer(id));
        area.append(button);
      });
    } else {
      const orderedIds = state.choiceOrder[question.id] || question.choices.map(choice => choice.id);
      orderedIds.forEach((choiceId, index) => {
        const choice = question.choices.find(item => item.id === choiceId);
        if (!choice) return;
        const button = document.createElement('button');
        button.className = 'answer-button choice';
        button.type = 'button';
        button.innerHTML = `<span class="choice-letter">${String.fromCharCode(65 + index)}</span><span>${escapeHtml(choice.text)}</span>`;
        button.addEventListener('click', () => submitAnswer(choice.id));
        area.append(button);
      });
    }
  }

  function submitAnswer(choiceId) {
    if (!currentQuestion || answerLocked || state.completed[currentQuestion.id]) return;
    answerLocked = true;
    const q = currentQuestion;
    const isCorrect = choiceId === q.correct;
    const penalty = q.type === 'tf' && q.fake && choiceId === 'true' ? 10 : 0;
    state.coins = Math.max(0, state.coins - penalty);
    if (isCorrect) { state.badges += 1; state.right += 1; }
    else state.wrong += 1;
    state.completed[q.id] = { answer: choiceId, correct: isCorrect, penalty, timestamp: Date.now() };
    state.pendingFeedback = { questionId: q.id, correct: isCorrect, choiceId, penalty };
    $$('.answer-button', $('#answerArea')).forEach(button => { button.disabled = true; });
    const selectedButton = $$('.answer-button', $('#answerArea')).find(button => button === document.activeElement);
    if (selectedButton) selectedButton.classList.add('selected');
    refs.question.hidden = true;
    updateHud();
    save();
    playTone(isCorrect ? 790 : 310, isCorrect ? .1 : .12);
    showFeedback(state.pendingFeedback);
  }

  function showFeedback(feedback) {
    const question = DATA.questions.find(q => q.id === feedback.questionId);
    if (!question) return;
    stopMovement();
    const answer = question.type === 'tf'
      ? (question.correct === 'true' ? 'THẬT' : 'GIẢ')
      : question.choices.find(choice => choice.id === question.correct)?.text;
    const answerText = question.type === 'tf' ? `Đáp án phù hợp là ${answer}.` : `Cách xử lý phù hợp: “${escapeHtml(answer || '')}”`;
    $('#feedbackIcon').textContent = feedback.correct ? '🎖️' : '🐱';
    $('#feedbackEyebrow').textContent = feedback.correct ? 'HUY HIỆU AN TOÀN +1' : 'MIU CÙNG MINH KIỂM TRA';
    $('#feedbackTitle').textContent = feedback.correct ? 'Chính xác! Minh tinh mắt lắm!' : 'Chưa chính xác — mình cùng xem dấu hiệu nhé';
    const penalty = feedback.penalty ? `<p><b>Xu:</b> Minh mất 10 xu vì đã tin một tình huống giả. Số xu không thể xuống dưới 0.</p>` : '';
    const correction = feedback.correct ? '' : `<p><b>${answerText}</b></p>`;
    $('#feedbackDetails').innerHTML = `<p><b>Dấu hiệu nhận biết:</b> ${escapeHtml(question.signal)}.</p><p>${escapeHtml(question.explain)}</p>${correction}<p><strong>Lời khuyên:</strong> ${escapeHtml(question.tip)}</p>${penalty}`;
    refs.explanation.hidden = false;
    $('#continueMission').focus();
  }

  function continueMission() {
    refs.explanation.hidden = true;
    refs.question.hidden = true;
    const count = Object.keys(state.completed).length;
    state.pendingFeedback = null;
    while (state.cursor < state.deck.length && state.completed[state.deck[state.cursor]]) state.cursor += 1;
    save();
    updateHud();
    if (count >= 15 || state.cursor >= 15) { showResult(); return; }
    currentQuestion = null;
    updateQuestMarker();
    refs.mapToast.textContent = 'Hay lắm! Dấu nhiệm vụ tiếp theo đã xuất hiện.';
    showMapToast('Hay lắm! Dấu nhiệm vụ tiếp theo đã xuất hiện.');
    playTone(580, .07);
  }

  function closeQuestion() {
    refs.question.hidden = true;
    currentQuestion = null;
    showMapToast('Nhiệm vụ vẫn đang chờ Minh. Hãy quay lại khi sẵn sàng nhé.');
  }

  function renderTetGiftScene(gift) {
    return `
      <svg class="tet-gift-scene" viewBox="0 0 960 450" role="img" aria-labelledby="tetSceneTitle tetSceneDesc">
        <defs>
          <linearGradient id="tetSky" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8c3241"/><stop offset=".52" stop-color="#d96943"/><stop offset="1" stop-color="#f0bd68"/></linearGradient>
          <linearGradient id="tetWindow" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f5bd6d"/><stop offset="1" stop-color="#f9e0a7"/></linearGradient>
          <linearGradient id="tetFloor" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f4d294"/><stop offset="1" stop-color="#ffe8ba"/></linearGradient>
          <filter id="tetShadow" x="-20%" y="-30%" width="140%" height="170%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#53242c" flood-opacity=".22"/></filter>
        </defs>
        <title id="tetSceneTitle">Minh mang quà Tết về tặng bố mẹ</title>
        <desc id="tetSceneDesc">Cả nhà đoàn tụ trong căn nhà trang trí Tết, cạnh chậu mai vàng, chậu đào hồng, bàn trà và mâm bánh trái. Gói quà được gợi ý theo ${escapeHtml(gift.name)}.</desc>
        <rect x="8" y="8" width="944" height="434" rx="30" fill="url(#tetSky)"/>
        <circle cx="480" cy="133" r="101" fill="#fff1c8" opacity=".17"/>
        <g fill="#fff0bd" opacity=".86"><circle cx="287" cy="81" r="3"/><circle cx="690" cy="71" r="4"/><circle cx="725" cy="145" r="2.5"/><circle cx="235" cy="169" r="2"/><path d="M480 38l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/><path d="M767 218l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/></g>
        <path d="M20 338 Q235 294 480 332 Q720 294 940 339 L940 420 Q480 448 20 420Z" fill="url(#tetFloor)"/>
        <g filter="url(#tetShadow)">
          <rect x="309" y="48" width="342" height="231" rx="18" fill="#562b3d" stroke="#f8d992" stroke-width="8"/>
          <rect x="330" y="69" width="300" height="190" rx="9" fill="url(#tetWindow)"/>
          <path d="M480 69v190M330 164h300" stroke="#8b3e42" stroke-width="12"/>
          <circle cx="539" cy="113" r="29" fill="#fff3c7"/>
          <path d="M539 84a29 29 0 1 0 29 29 25 25 0 0 1-29-29" fill="#f1c46f"/>
          <path d="M357 69q37 30 77 0M525 69q44 29 80 0" fill="none" stroke="#d26c51" stroke-width="7" opacity=".65"/>
        </g>
        <g class="scene-lantern" filter="url(#tetShadow)">
          <path d="M128 13v30M830 13v30" stroke="#f6d994" stroke-width="3"/>
          <path d="M104 42q24-15 48 0v46q-24 19-48 0zM806 42q24-15 48 0v46q-24 19-48 0z" fill="#bf3f39" stroke="#f7cf73" stroke-width="3"/>
          <path d="M111 50h34M813 50h34M111 80h34M813 80h34M128 89v22M830 89v22" stroke="#f8d983" stroke-width="3"/>
        </g>
        <g aria-hidden="true">
          <!-- Chậu mai vàng -->
          <path d="M128 327Q142 250 119 176M130 270q-46-31-54-69m58 40q47-28 55-66m-51 116q-37-10-57-38m58 15q36-13 55-37" fill="none" stroke="#744628" stroke-width="10" stroke-linecap="round"/>
          <path d="M82 192q-18-18-31-6 0 19 31 22 23-2 27-18-13-11-27 2m78-8q18-18 31-6 0 19-31 22-23-2-27-18 13-11 27 2m-72 49q-19-17-32-4 2 19 32 19 22-4 25-20-14-10-25 5m70-8q19-17 32-4-2 19-32 19-22-4-25-20 14-10 25 5m-56-73q-17-18-29-6 0 18 29 20 22-2 24-18-12-11-24 4" fill="#fff7cf" stroke="#dfad38" stroke-width="4"/>
          <circle cx="80" cy="186" r="5" fill="#e99a37"/><circle cx="183" cy="186" r="5" fill="#e99a37"/><circle cx="76" cy="243" r="5" fill="#e99a37"/><circle cx="187" cy="243" r="5" fill="#e99a37"/><circle cx="128" cy="153" r="5" fill="#e99a37"/>
          <path d="M91 329h78l-9 69H100z" fill="#ab493a" stroke="#f0c267" stroke-width="5"/><path d="M88 331h84v13H88z" fill="#d9904a"/>
          <!-- Chậu đào hồng -->
          <path d="M829 327q-14-77 9-151m-10 107q-48-27-55-61m58 22q47-24 54-60m-56 101q-38-8-56-34m56 13q36-11 55-34" fill="none" stroke="#75462a" stroke-width="10" stroke-linecap="round"/>
          <g fill="#f08d9b" stroke="#ffe4be" stroke-width="3"><circle cx="772" cy="210" r="15"/><circle cx="793" cy="221" r="14"/><circle cx="868" cy="205" r="15"/><circle cx="848" cy="219" r="14"/><circle cx="781" cy="267" r="14"/><circle cx="874" cy="260" r="15"/><circle cx="837" cy="161" r="15"/></g>
          <g fill="#ffd972"><circle cx="772" cy="210" r="4"/><circle cx="868" cy="205" r="4"/><circle cx="781" cy="267" r="4"/><circle cx="874" cy="260" r="4"/><circle cx="837" cy="161" r="4"/></g>
          <path d="M790 329h78l-9 69h-60z" fill="#b84b46" stroke="#f0c267" stroke-width="5"/><path d="M787 331h84v13h-84z" fill="#df9854"/>
        </g>
        <!-- Bố mẹ và Minh -->
        <g filter="url(#tetShadow)">
          <g>
            <path d="M302 363q6-72 50-83 43 11 49 83z" fill="#b63c42" stroke="#ffe2a4" stroke-width="4"/>
            <path d="M322 282q-8-47 30-51 39 4 32 50l-12-16-8-20-12 16-19 7z" fill="#34262a"/>
            <circle cx="352" cy="264" r="28" fill="#f3c79f"/>
            <path d="M324 258q0-31 28-34 29 4 30 31-20-8-28-24-7 17-30 27" fill="#34262a"/>
            <path d="M342 267h3m17 0h3" stroke="#573b32" stroke-width="4" stroke-linecap="round"/><path d="M346 278q8 8 16 0" fill="none" stroke="#ac584c" stroke-width="3" stroke-linecap="round"/>
            <path d="M324 306q34 27 67 2" fill="none" stroke="#f3c79f" stroke-width="12" stroke-linecap="round"/>
          </g>
          <g>
            <path d="M566 363q6-72 50-83 43 11 49 83z" fill="#48766a" stroke="#f5d59a" stroke-width="4"/>
            <path d="M584 282q-8-47 30-51 39 4 32 50l-12-16-8-20-12 16-19 7z" fill="#42332d"/>
            <circle cx="614" cy="264" r="28" fill="#eac09b"/>
            <path d="M586 258q2-32 28-34 30 3 32 31-20-8-28-24-7 17-32 27" fill="#42332d"/>
            <path d="M604 267h3m17 0h3" stroke="#573b32" stroke-width="4" stroke-linecap="round"/><path d="M608 278q8 8 16 0" fill="none" stroke="#a8564c" stroke-width="3" stroke-linecap="round"/>
            <path d="M588 306q34 27 67 2" fill="none" stroke="#eac09b" stroke-width="12" stroke-linecap="round"/>
          </g>
          <g>
            <path d="M421 367q5-75 53-82 47 8 53 82z" fill="#e4a943" stroke="#fff0c5" stroke-width="4"/>
            <path d="M440 286q-4-44 34-48 36 4 34 47l-11-12-7-19-12 14-23 4z" fill="#30252b"/>
            <circle cx="474" cy="266" r="26" fill="#f4c9a0"/>
            <path d="M448 261q2-31 27-33 28 3 29 29-19-6-27-22-7 16-29 26" fill="#30252b"/>
            <path d="M465 268h3m15 0h3" stroke="#573b32" stroke-width="4" stroke-linecap="round"/><path d="M468 279q7 7 14 0" fill="none" stroke="#ad5748" stroke-width="3" stroke-linecap="round"/>
          </g>
        </g>
        <!-- Quà nhiều món đặt trước gia đình -->
        <g filter="url(#tetShadow)">
          <path d="M428 350h58v42h-58z" fill="#bd393b" stroke="#ffdf90" stroke-width="4"/><path d="M451 350h12v42h-12z" fill="#f5ca61"/><path d="M428 365h58v9h-58z" fill="#f5ca61"/><path d="M457 350q-20-15-22-2 2 11 22 7m0-5q19-15 23-2-2 11-23 7" fill="#eebd4b"/>
          <path d="M490 359h55v33h-55z" fill="#e9784c" stroke="#ffe3a2" stroke-width="4"/><path d="M511 359h12v33h-12z" fill="#ffe18a"/><path d="M490 370h55v8h-55z" fill="#ffe18a"/>
          <ellipse cx="674" cy="373" rx="70" ry="17" fill="#fff0c5" stroke="#c67d43" stroke-width="4"/><circle cx="642" cy="366" r="11" fill="#df5641"/><circle cx="667" cy="361" r="12" fill="#e9aa36"/><circle cx="692" cy="367" r="11" fill="#7d9c57"/><circle cx="710" cy="363" r="9" fill="#e66c4e"/>
          <path d="M630 400h89m-76-7v17m63-17v17" stroke="#9a5735" stroke-width="5" stroke-linecap="round"/>
          <path d="M738 347h42v37h-42z" fill="#527b5b" stroke="#f4dfad" stroke-width="4"/><path d="M738 347l21 14 21-14m-42 17h42m-21-17v37" fill="none" stroke="#d5e0a1" stroke-width="3"/>
          <path d="M797 366q0-20 19-20t19 20v11h-38z" fill="#fff5de" stroke="#bd7b49" stroke-width="3"/><path d="M797 365h38m-18-19v6" stroke="#bd7b49" stroke-width="3"/>
        </g>
        <g fill="#fff1c3" font-family="sans-serif" font-weight="800" text-anchor="middle"><text x="480" y="34" font-size="16" letter-spacing="4">TẾT SUM VẦY</text></g>
      </svg>`;
  }

  function downloadAchievementCard(gift) {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1540;
    const ctx = canvas.getContext('2d');
    const status = $('#achievementDownloadStatus');
    if (!ctx) { status.textContent = 'Trình duyệt này chưa hỗ trợ tạo ảnh. Bạn có thể chụp màn hình bảng thành tích.'; return; }

    function roundedPanel(x, y, width, height, radius, fill, stroke = null) {
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, radius);
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
    }

    function drawWrapped(text, x, y, maxWidth, lineHeight) {
      const words = String(text).split(/\s+/u);
      let line = '';
      const lines = [];
      words.forEach(word => {
        const candidate = line ? `${line} ${word}` : word;
        if (ctx.measureText(candidate).width > maxWidth && line) { lines.push(line); line = word; }
        else line = candidate;
      });
      if (line) lines.push(line);
      lines.slice(0, 2).forEach((item, index) => ctx.fillText(item, x, y + index * lineHeight));
    }

    function exportPng() {
      const safeName = state.playerName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9-]/gi, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'nguoi-choi';
      const filename = `bang-thanh-tich-${safeName}.png`;
      const dataUrl = canvas.toDataURL('image/png');
      const base64 = dataUrl.split(',')[1];
      const bytes = Uint8Array.from(atob(base64), character => character.charCodeAt(0));
      const downloadUrl = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);
      status.textContent = 'Đã tải ảnh bảng thành tích xuống thiết bị.';
    }

    function drawCard() {
      const background = ctx.createLinearGradient(0, 0, 1200, 1540);
      background.addColorStop(0, '#7d2934');
      background.addColorStop(.52, '#c44739');
      background.addColorStop(1, '#e6a34e');
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (let i = 0; i < 32; i += 1) {
        const x = 28 + ((i * 173) % 1144);
        const y = 22 + ((i * 241) % 1496);
        ctx.fillStyle = i % 3 === 0 ? '#ffe19b99' : '#fff4d166';
        ctx.beginPath(); ctx.arc(x, y, i % 4 === 0 ? 4 : 2, 0, Math.PI * 2); ctx.fill();
      }
      roundedPanel(46, 42, 1108, 1456, 44, '#fffaf0', '#f6d88f');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#a45a35';
      ctx.font = '800 25px "Be Vietnam Pro", Arial, sans-serif';
      ctx.fillText('CHỐT ĐƠN KHÔNG CHỐT BẪY!', 600, 105);
      ctx.fillStyle = '#80353a';
      ctx.font = '800 56px "Baloo 2", "Be Vietnam Pro", Arial, sans-serif';
      ctx.fillText('BẢNG THÀNH TÍCH', 600, 178);
      ctx.fillStyle = '#755b43';
      ctx.font = '600 29px "Be Vietnam Pro", Arial, sans-serif';
      ctx.fillText(`Người chơi: ${state.playerName}`, 600, 235);

      ctx.save();
      ctx.beginPath(); ctx.roundRect(100, 282, 1000, 469, 26); ctx.clip();
      const sceneGradient = ctx.createLinearGradient(100, 282, 1100, 751);
      sceneGradient.addColorStop(0, '#8c3241'); sceneGradient.addColorStop(.55, '#d96943'); sceneGradient.addColorStop(1, '#f0bd68');
      ctx.fillStyle = sceneGradient; ctx.fillRect(100, 282, 1000, 469);
      ctx.fillStyle = '#fff1c84a'; ctx.beginPath(); ctx.arc(600, 415, 115, 0, Math.PI * 2); ctx.fill();
      roundedPanel(420, 320, 360, 220, 18, '#562b3d', '#f8d992');
      roundedPanel(440, 340, 320, 180, 10, '#f4d69a', '#a64a42');
      ctx.strokeStyle = '#8b3e42'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(600, 340); ctx.lineTo(600, 520); ctx.moveTo(440, 430); ctx.lineTo(760, 430); ctx.stroke();
      ctx.fillStyle = '#fff3c7'; ctx.beginPath(); ctx.arc(690, 385, 28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f1c46f'; ctx.beginPath(); ctx.arc(700, 377, 25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff2ca'; ctx.font = '800 19px "Be Vietnam Pro", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('TẾT SUM VẦY', 600, 308);

      [[286, 354], [916, 354]].forEach(([x, y], index) => {
        ctx.strokeStyle = '#f6d994'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - 52); ctx.lineTo(x, y - 23); ctx.stroke();
        roundedPanel(x - 22, y - 25, 44, 59, 13, index ? '#bf3f39' : '#c4453b', '#f7cf73');
        ctx.strokeStyle = '#f8d983'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 14, y - 14); ctx.lineTo(x + 14, y - 14); ctx.moveTo(x - 14, y + 13); ctx.lineTo(x + 14, y + 13); ctx.moveTo(x, y + 34); ctx.lineTo(x, y + 47); ctx.stroke();
      });

      function drawFlower(cx, cy, petalColor) {
        for (let petal = 0; petal < 5; petal += 1) {
          const angle = petal * Math.PI * 2 / 5;
          ctx.fillStyle = petalColor; ctx.beginPath(); ctx.arc(cx + Math.cos(angle) * 9, cy + Math.sin(angle) * 9, 8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#f3bf4c'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
      }
      function drawBlossomTree(x, baseY, petalColor, potColor) {
        ctx.strokeStyle = '#744628'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath();
        ctx.moveTo(x, baseY - 22); ctx.bezierCurveTo(x - 13, baseY - 90, x + 12, baseY - 173, x, baseY - 235);
        ctx.moveTo(x - 2, baseY - 139); ctx.quadraticCurveTo(x - 57, baseY - 170, x - 75, baseY - 211);
        ctx.moveTo(x + 2, baseY - 164); ctx.quadraticCurveTo(x + 61, baseY - 191, x + 78, baseY - 229);
        ctx.moveTo(x - 5, baseY - 97); ctx.quadraticCurveTo(x - 50, baseY - 114, x - 68, baseY - 148);
        ctx.moveTo(x + 4, baseY - 118); ctx.quadraticCurveTo(x + 50, baseY - 136, x + 68, baseY - 170); ctx.stroke();
        [[-75,-211],[-55,-180],[-68,-148],[78,-229],[57,-195],[68,-170],[0,-235],[-24,-207],[29,-218]].forEach(([dx,dy]) => drawFlower(x + dx, baseY + dy, petalColor));
        roundedPanel(x - 43, baseY - 25, 86, 56, 13, potColor, '#f0c267');
        roundedPanel(x - 48, baseY - 31, 96, 14, 7, '#d9904a');
      }
      drawBlossomTree(183, 710, '#fff7cf', '#ab493a');
      drawBlossomTree(1017, 710, '#f08d9b', '#b84b46');

      function drawPerson(x, headY, clothes, skin, hair, scale = 1) {
        ctx.save(); ctx.translate(x, headY); ctx.scale(scale, scale);
        roundedPanel(-43, 42, 86, 116, 32, clothes, '#ffe2a4');
        ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, 13, 30, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(0, 8, 30, Math.PI, Math.PI * 2); ctx.lineTo(29, 18); ctx.quadraticCurveTo(0, 2, -29, 18); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#54392f'; ctx.beginPath(); ctx.arc(-10, 14, 3, 0, Math.PI * 2); ctx.arc(10, 14, 3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#a8564c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 21, 9, .2, Math.PI - .2); ctx.stroke();
        ctx.restore();
      }
      drawPerson(436, 554, '#b63c42', '#f3c79f', '#34262a', 1.02);
      drawPerson(699, 554, '#48766a', '#eac09b', '#42332d', 1.02);
      drawPerson(566, 574, '#e4a943', '#f4c9a0', '#30252b', .88);

      roundedPanel(500, 674, 66, 50, 5, '#bd393b', '#ffdf90');
      roundedPanel(525, 674, 14, 50, 3, '#f5ca61'); roundedPanel(500, 694, 66, 10, 3, '#f5ca61');
      roundedPanel(574, 688, 59, 36, 5, '#e9784c', '#ffe3a2');
      roundedPanel(596, 688, 13, 36, 3, '#ffe18a'); roundedPanel(574, 700, 59, 8, 3, '#ffe18a');
      roundedPanel(782, 684, 170, 19, 10, '#fff0c5', '#c67d43');
      [[808,'#df5641'],[837,'#e9aa36'],[868,'#7d9c57'],[898,'#e66c4e'],[925,'#eab34a']].forEach(([x,color],index) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, 675 - (index % 2) * 8, 12, 0, Math.PI * 2); ctx.fill(); });
      ctx.strokeStyle = '#9a5735'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(800, 710); ctx.lineTo(936, 710); ctx.moveTo(818, 702); ctx.lineTo(818, 730); ctx.moveTo(918, 702); ctx.lineTo(918, 730); ctx.stroke();
      roundedPanel(657, 680, 47, 42, 5, '#527b5b', '#f4dfad');
      ctx.strokeStyle = '#d5e0a1'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(657,680); ctx.lineTo(680,695); ctx.lineTo(704,680); ctx.moveTo(680,695); ctx.lineTo(680,722); ctx.stroke();
      ctx.restore();

      const metrics = [
        ['CÂU ĐÚNG', `${state.right} / 15`],
        ['XU CÒN LẠI', `${state.coins} xu`],
        ['HUY HIỆU', `${state.badges} / 15`],
        ['THỜI GIAN', formatRunTime(state.durationMs)]
      ];
      const metricX = [100, 354, 608, 862];
      metrics.forEach(([label, value], index) => {
        roundedPanel(metricX[index], 778, 238, 136, 20, '#fff2d6', '#ecd7aa');
        ctx.fillStyle = '#92734d'; ctx.font = '700 17px "Be Vietnam Pro", Arial, sans-serif';
        ctx.fillText(label, metricX[index] + 119, 815);
        ctx.fillStyle = '#764233'; ctx.font = '800 32px "Baloo 2", "Be Vietnam Pro", Arial, sans-serif';
        ctx.fillText(value, metricX[index] + 119, 866);
      });

      roundedPanel(100, 945, 1000, 342, 25, '#fff4dc', '#e9d19d');
      ctx.textAlign = 'left';
      ctx.fillStyle = '#85503a'; ctx.font = '800 33px "Baloo 2", "Be Vietnam Pro", Arial, sans-serif';
      ctx.fillText(gift.name, 135, 1000);
      ctx.fillStyle = '#806b50'; ctx.font = '600 19px "Be Vietnam Pro", Arial, sans-serif';
      ctx.fillText('Món quà Tết Minh mang về cho bố mẹ', 135, 1035);
      gift.items.slice(0, 4).forEach((item, index) => {
        const column = index % 2;
        const row = Math.floor(index / 2);
        const x = 130 + column * 485;
        const y = 1060 + row * 92;
        roundedPanel(x, y, 455, 76, 15, '#fffdf7', '#efe0bf');
        ctx.textAlign = 'left'; ctx.font = '30px system-ui, sans-serif';
        ctx.fillText(item.emoji, x + 18, y + 39);
        ctx.fillStyle = '#69533d'; ctx.font = '650 18px "Be Vietnam Pro", Arial, sans-serif';
        drawWrapped(item.name, x + 65, y + 33, 370, 23);
      });

      ctx.textAlign = 'center';
      ctx.fillStyle = '#6e7954'; ctx.font = '650 21px "Be Vietnam Pro", Arial, sans-serif';
      ctx.fillText('Dừng lại · Kiểm tra · Hỏi người lớn', 600, 1355);
      ctx.fillStyle = '#9b613b'; ctx.font = '800 27px "Baloo 2", "Be Vietnam Pro", Arial, sans-serif';
      ctx.fillText('Chúc mừng năm mới, ' + state.playerName + '!', 600, 1410);
      exportPng();
    }

    drawCard();
  }

  function showResult() {
    if (!state.playerName) { openPlayerNameDialog('result'); return; }
    stopMovement();
    gameActive = false;
    showOnly(refs.game);
    if (state.durationMs === null) state.durationMs = elapsedRunMs();
    state.elapsedMs = state.durationMs;
    state.timerStartedAt = null;
    refs.question.hidden = true;
    refs.explanation.hidden = true;
    refs.town.hidden = true;
    refs.hud.hidden = true;
    refs.result.hidden = false;
    updateChatVisibility();
    const coin = state.coins;
    const gift = DATA.gifts.find(item => coin >= item.min && coin <= item.max) || DATA.gifts.at(-1);
    const lessons = DATA.questions.map(question => `<span>${DATA.zones[question.zone].emoji} ${escapeHtml(question.kind.toLowerCase())}</span>`).join('');
    const giftItems = gift.items.map(item => `<li class="gift-item"><span class="gift-item-icon" aria-hidden="true">${escapeHtml(item.emoji)}</span><span>${escapeHtml(item.name)}</span></li>`).join('');
    refs.result.innerHTML = `
      <article class="result-card result-card-tet">
        <header class="result-intro">
          <span class="result-kicker"><span aria-hidden="true">🏮</span> MINH ĐÃ VỀ ĐẾN NHÀ</span>
          <h2>Tết này, Minh mang quà về nhà</h2>
          <p class="result-lead">Bố mẹ vui vì Minh nhớ đến gia đình — và càng tự hào vì Minh biết dừng lại, kiểm tra, hỏi người lớn khi gặp chuyện đáng ngờ.</p>
        </header>
        <div class="tet-scene">${renderTetGiftScene(gift)}</div>
        <section class="gift-bundle" aria-labelledby="giftBundleTitle">
          <div class="gift-bundle-heading"><span class="gift-bundle-icon" aria-hidden="true">${escapeHtml(gift.emoji)}</span><div><span class="eyebrow">VỚI ${coin} XU CÒN LẠI</span><h3 id="giftBundleTitle">${escapeHtml(gift.name)}</h3></div></div>
          <ul class="gift-items" aria-label="Các món quà Minh mang về">${giftItems}</ul>
          <p class="gift-personal-note">Có thể đổi bánh, mứt hoặc trái cây thành món bố mẹ thật sự yêu thích — Minh nhớ hỏi người lớn nhé.</p>
        </section>
        <section class="achievement-panel" aria-labelledby="achievementTitle">
          <div class="achievement-panel-heading"><span class="achievement-medal" aria-hidden="true">🏅</span><div><span class="eyebrow">BẢNG THÀNH TÍCH</span><h3 id="achievementTitle">${escapeHtml(state.playerName)}</h3><p>Đã hoàn thành 15 thử thách an toàn số</p></div></div>
          <div class="achievement-stats"><div class="achievement-stat"><span>✅ Câu đúng</span><b>${state.right} / 15</b></div><div class="achievement-stat"><span>🪙 Xu còn lại</span><b>${coin}</b></div><div class="achievement-stat"><span>🏅 Huy hiệu</span><b>${state.badges} / 15</b></div><div class="achievement-stat achievement-time"><span>⏱️ Thời gian hoàn thành</span><b>${formatRunTime(state.durationMs)}</b></div></div>
        </section>
        <p class="result-message">${coin < 10 ? 'Một bông hoa tự tay làm và lời chúc chân thành cũng là món quà quý.' : 'Mỗi món quà nhỏ đều gói trong đó sự quan tâm của Minh dành cho bố mẹ.'} Minh đã học thêm cách tự bảo vệ mình trên Internet. Chúc cả nhà năm mới bình an!</p>
        <details class="lesson-summary"><summary>Xem các chủ đề Minh đã khám phá (${Object.keys(state.completed).length}/15)</summary><div class="lesson-list">${lessons}</div></details>
        <div class="achievement-download"><button id="downloadAchievement" class="btn btn-primary" type="button">📥 Tải ảnh thành tích (PNG)</button><p id="achievementDownloadStatus" role="status" aria-live="polite">Ảnh sẽ lưu xuống thiết bị này; không gửi lên mạng.</p></div>
        <div class="result-actions"><button id="replayGame" class="btn btn-primary">Chơi lại từ đầu ↻</button><button id="resultHome" class="btn btn-soft">Về trang chủ</button></div>
        <p class="small-note">Game chỉ dùng xu giả lập. Miu Assistant hiện ở chế độ demo, không gửi tin nhắn ra Internet.</p>
      </article>`;
    $('#replayGame').addEventListener('click', () => beginGame(true));
    $('#resultHome').addEventListener('click', goHome);
    $('#downloadAchievement').addEventListener('click', () => downloadAchievementCard(gift));
    save();
    playCompletionSequence();
    $('#replayGame').focus();
  }

  function goHome(event) {
    if (event) event.preventDefault();
    clearCompletionSequence();
    stopStoryMusic();
    pauseRunClock();
    gameActive = false;
    stopMovement();
    closeChat();
    refs.question.hidden = true;
    refs.explanation.hidden = true;
    refs.guideModal.hidden = true;
    showOnly(refs.home);
    updateHomeResume();
  }

  function showToast(text, global = false) {
    const element = global ? refs.toast : refs.mapToast;
    window.clearTimeout(global ? toastTimer : mapToastTimer);
    element.textContent = text;
    element.classList.add('show');
    if (global) toastTimer = window.setTimeout(() => element.classList.remove('show'), 2600);
    else mapToastTimer = window.setTimeout(() => element.classList.remove('show'), 2300);
  }

  function escapeHtml(text) {
    return String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  function openChat() {
    refs.miuChat.hidden = false;
    $('#chatInput').focus();
  }
  function closeChat() { refs.miuChat.hidden = true; }

  function normalize(text) {
    return text.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  }

  function miuReply(text, ageBand = $('#ageBand').value) {
    if (!window.MIU_SAFETY) return { categoryLabel: 'Chưa sẵn sàng', riskLabel: 'Cần chú ý', risk: 'attention', emotions: [], confidence: 'low', response: { text: 'Bộ hỗ trợ an toàn chưa khởi động được. Hãy tạm dừng và hỏi người lớn đáng tin cậy.', actions: [], question: '' } };
    return window.MIU_SAFETY.analyze(text, ageBand);
  }

  function appendChat(text, mine = false) {
    const message = document.createElement('div');
    message.className = `chat-bubble ${mine ? 'user-message' : 'miu-message'}`;
    message.textContent = text;
    refs.chatMessages.append(message);
    while (refs.chatMessages.children.length > 42) refs.chatMessages.firstElementChild.remove();
    refs.chatMessages.scrollTop = refs.chatMessages.scrollHeight;
    return message;
  }

  function appendSafetyAnalysis(result) {
    const meta = document.createElement('div');
    meta.className = 'chat-analysis';
    const risk = document.createElement('span');
    risk.className = `chat-risk ${result.risk}`;
    risk.textContent = `Mức sàng lọc: ${result.riskLabel} · có thể nhầm`;
    meta.append(risk);
    const topic = document.createElement('p');
    topic.className = 'chat-topic';
    topic.textContent = `Có thể liên quan: ${result.categoryLabel}`;
    meta.append(topic);
    if (result.emotions?.length) {
      const emotions = document.createElement('p');
      emotions.className = 'chat-emotions';
      emotions.textContent = `Miu đoán có thể bạn đang ${result.emotions.join(' và ')}${result.mixedEmotion ? ' (cảm xúc pha trộn)' : ''}. Miu có thể đoán sai.`;
      meta.append(emotions);
    }
    refs.chatMessages.append(meta);
    appendChat(result.response.text);
    if (result.response.actions?.length) {
      const list = document.createElement('ul');
      list.className = 'chat-bubble miu-message';
      result.response.actions.forEach(action => { const item = document.createElement('li'); item.textContent = action; list.append(item); });
      refs.chatMessages.append(list);
    }
    if (result.response.question) appendChat(result.response.question);
    const confidence = document.createElement('div');
    confidence.className = 'chat-confidence';
    confidence.textContent = result.confidence === 'low' ? 'Miu chưa đủ dữ kiện để chắc chắn.' : 'Miu chỉ sàng lọc nội dung bạn gõ; chưa kiểm tra tài khoản, đường link hay sự thật bên ngoài.';
    refs.chatMessages.append(confidence);
    while (refs.chatMessages.children.length > 42) refs.chatMessages.firstElementChild.remove();
    refs.chatMessages.scrollTop = refs.chatMessages.scrollHeight;
  }

  function appendSupportCard(kind) {
    const card = document.createElement('article');
    card.className = 'chat-support-card';
    const childPronoun = $('#ageBand').value === 'under13' ? 'con' : 'em';
    if (kind === 'help') {
      const heading = document.createElement('b'); heading.textContent = 'Tìm người thật để hỗ trợ'; card.append(heading);
      const advice = document.createElement('p'); advice.textContent = `Nếu ${childPronoun} đang gặp nguy hiểm, hãy đến chỗ người lớn đáng tin cậy hoặc nơi an toàn. Miu không gọi thay ${childPronoun}.`; card.append(advice);
      const childHelp = document.createElement('p'); childHelp.textContent = '111 · Tổng đài bảo vệ trẻ em, hoạt động 24/7 và miễn phí.'; card.append(childHelp);
      const childLink = document.createElement('a'); childLink.href = 'tel:111'; childLink.textContent = 'Gọi 111'; childLink.setAttribute('aria-label', 'Gọi Tổng đài bảo vệ trẻ em 111'); card.append(childLink);
      const emergency = document.createElement('p'); emergency.textContent = '112 · Số khẩn cấp toàn quốc nếu nguy hiểm đang xảy ra.'; card.append(emergency);
      const emergencyLink = document.createElement('a'); emergencyLink.href = 'tel:112'; emergencyLink.textContent = 'Gọi 112'; emergencyLink.setAttribute('aria-label', 'Gọi số khẩn cấp toàn quốc 112'); card.append(emergencyLink);
      const note = document.createElement('p'); note.className = 'not-sent'; note.textContent = 'Chạm vào số chỉ khi cần gọi. Miu không tự thực hiện cuộc gọi.'; card.append(note);
    } else {
      const heading = document.createElement('b'); heading.textContent = 'Cách báo cáo an toàn'; card.append(heading);
      const note = document.createElement('p'); note.textContent = `Miu chưa kết nối hệ thống nhận báo cáo nên chưa gửi nội dung của ${childPronoun} đi đâu cả. Hãy nhờ người lớn cùng dùng nút Báo cáo trong ứng dụng hoặc nền tảng nơi ${childPronoun} thấy nội dung.`; card.append(note);
      const proof = document.createElement('p'); proof.textContent = `Nếu an toàn, giữ lại tin nhắn và tên tài khoản để người lớn xem; không chuyển tiếp ảnh riêng tư.`; card.append(proof);
    }
    refs.chatMessages.append(card);
    refs.chatMessages.scrollTop = refs.chatMessages.scrollHeight;
  }

  function clearChatHistory() {
    window.clearTimeout(chatTimer);
    refs.chatMessages.replaceChildren();
    appendChat('Lịch sử trong cửa sổ chat đã được xóa khỏi trang này. Miu không lưu tin nhắn vào tiến trình game.');
    $('#chatInput').value = '';
    refs.chatStatus.textContent = 'Đã xóa lịch sử trò chuyện.';
    chatPending = false;
  }

  function sendChat(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) return;
    if (chatPending) { refs.chatStatus.textContent = 'Miu đang trả lời tin nhắn trước. Chờ một chút nhé.'; return; }
    if (trimmed.length > 1200) { refs.chatStatus.textContent = 'Tin nhắn quá dài. Hãy rút gọn, không kèm thông tin riêng tư.'; return; }
    const now = Date.now();
    chatSentAt = chatSentAt.filter(time => now - time < 60000);
    if (chatSentAt.length >= 8) { refs.chatStatus.textContent = 'Miu tạm nghỉ một phút để tránh gửi dồn dập. Nếu đang nguy hiểm, hãy tìm người lớn ngay.'; return; }
    chatSentAt.push(now);
    appendChat(trimmed, true);
    const typing = document.createElement('div');
    typing.className = 'chat-bubble typing-bubble'; typing.setAttribute('role', 'status'); typing.textContent = 'Miu đang xem xét ngữ cảnh';
    refs.chatMessages.append(typing); refs.chatMessages.scrollTop = refs.chatMessages.scrollHeight;
    refs.chatStatus.textContent = 'Miu đang xem xét dấu hiệu và mức an toàn…';
    chatPending = true;
    const ageBand = $('#ageBand').value;
    chatTimer = window.setTimeout(() => {
      const result = miuReply(trimmed, ageBand);
      typing.remove();
      appendSafetyAnalysis(result);
      refs.chatStatus.textContent = 'Miu đã trả lời. Nếu câu trả lời chưa phù hợp, hãy hỏi người lớn đáng tin cậy.';
      chatPending = false;
    }, 420);
  }

  function playTone(frequency, duration) {
    if (!soundOn) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') audioContext.resume();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.035, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + duration);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
    } catch (_) { /* Âm thanh không khả dụng thì game vẫn hoạt động. */ }
  }

  function drawMap() {
    const canvas = refs.canvas;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#c9ddb9'; ctx.fillRect(0, 0, W, H);
    // Các mảng cỏ tạo nền phố ấm áp.
    for (let row = 0; row < 14; row += 1) {
      for (let col = 0; col < 22; col += 1) {
        if ((row + col) % 4 === 0) {
          ctx.fillStyle = '#bed5ae'; ctx.beginPath(); ctx.ellipse(col * 54 + 18, row * 54 + 23, 13, 5, -.3, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    // Lối đi bộ nối 5 địa điểm.
    ctx.fillStyle = '#eadab8'; ctx.fillRect(0, 302, W, 63); ctx.fillRect(330, 242, 58, 458); ctx.fillRect(712, 242, 58, 458);
    ctx.fillRect(185, 354, 53, 80); ctx.fillRect(590, 354, 55, 42); ctx.fillRect(185, 365, 53, 40);
    ctx.strokeStyle = '#f7eccf'; ctx.lineWidth = 3; ctx.setLineDash([14, 11]);
    ctx.beginPath(); ctx.moveTo(0, 333); ctx.lineTo(W, 333); ctx.moveTo(359, 250); ctx.lineTo(359, 700); ctx.moveTo(741, 250); ctx.lineTo(741, 700); ctx.stroke(); ctx.setLineDash([]);
    // Lề đường.
    ctx.strokeStyle = '#d5c39f'; ctx.lineWidth = 2;
    [302, 365].forEach(y => { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); });
    // Vườn nhà Minh.
    drawBuilding(ctx, 43, 62, 214, 188, '#ffe2a8', '#bd5746', 'NHÀ MINH', '🏠');
    drawBuilding(ctx, 390, 68, 238, 190, '#f6d9a4', '#d66d4e', 'QUÀ TẾT · ĐỒ CHƠI · ÁO TẾT', '🎁');
    drawBuilding(ctx, 765, 68, 248, 190, '#f3dcae', '#7a9c73', 'SIÊU THỊ MINI', '🛒');
    drawBuilding(ctx, 72, 397, 250, 145, '#f7e8c7', '#c85d47', 'BƯU ĐIỆN', '📮');
    drawBuilding(ctx, 440, 366, 340, 157, '#dce8c6', '#81a16e', 'QUẢNG TRƯỜNG TẾT', '🎏');
    // Bồn hoa và mai/đào.
    [[295,205],[680,190],[1045,260],[390,480],[838,475],[1000,580],[365,588],[58,300],[1060,382]].forEach((p,i)=>drawTree(ctx,p[0],p[1],i%3===0?'#efa764':'#f3cb65'));
    [[285,390],[666,580],[825,350],[450,285],[945,400],[40,570],[690,275],[840,605]].forEach((p,i)=>drawFlowerBed(ctx,p[0],p[1],i%2?'#e87979':'#ebba53'));
    // Đèn lồng dây trang trí.
    ctx.strokeStyle = '#bd7355'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(260,38); ctx.quadraticCurveTo(550,103,810,38); ctx.stroke();
    [[330,51],[440,69],[555,77],[680,67],[780,49]].forEach((p,i)=>drawLantern(ctx,p[0],p[1],i%2?'#d95041':'#efb644'));
    // NPC đi dạo và sạp nhỏ.
    drawStall(ctx, 923, 400, '🍊'); drawStall(ctx, 826, 565, '🌼');
    // Cây mai trước hiên nhà và chậu Tết.
    ctx.font = '40px system-ui, sans-serif'; ctx.fillText('🌼', 243, 269); ctx.fillText('🏮', 273, 289); ctx.fillText('🪴', 272, 420);
  }

  function drawBuilding(ctx, x, y, w, h, wall, roof, name, icon) {
    ctx.save(); ctx.shadowColor = '#55443236'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 7;
    roundedRect(ctx, x, y + 25, w, h - 25, 13, wall); ctx.restore();
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 9, y + 44); ctx.lineTo(x + w / 2, y - 8); ctx.lineTo(x + w + 9, y + 44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f7eacb'; roundedRect(ctx, x + 15, y + 52, w - 30, 21, 7, '#fff3cf');
    ctx.fillStyle = '#624b36'; ctx.font = 'bold 11px "Be Vietnam Pro", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(name, x + w / 2, y + 63);
    ctx.fillStyle = '#f3c979'; roundedRect(ctx, x + w / 2 - 19, y + h - 42, 38, 42, 9, '#c58f5d');
    ctx.fillStyle = '#6e4f35'; ctx.beginPath(); ctx.arc(x + w / 2 + 10, y + h - 21, 2, 0, Math.PI * 2); ctx.fill();
    ctx.font = '27px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(icon, x + 30, y + h - 30);
    ctx.fillStyle = '#fff4db'; roundedRect(ctx, x + 14, y + h - 57, 39, 32, 6, '#dceddf'); roundedRect(ctx, x + w - 53, y + h - 57, 39, 32, 6, '#dceddf');
    ctx.strokeStyle = '#d99d4c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 33, y + h - 57); ctx.lineTo(x + 33, y + h - 25); ctx.moveTo(x + 14, y + h - 41); ctx.lineTo(x + 53, y + h - 41); ctx.moveTo(x + w - 34, y + h - 57); ctx.lineTo(x + w - 34, y + h - 25); ctx.moveTo(x + w - 53, y + h - 41); ctx.lineTo(x + w - 14, y + h - 41); ctx.stroke();
  }

  function drawTree(ctx, x, y, blossom) {
    ctx.fillStyle = '#916844'; roundedRect(ctx, x - 4, y + 9, 8, 28, 4, '#916844');
    ctx.fillStyle = '#7fa37a'; ctx.beginPath(); ctx.arc(x, y + 2, 21, 0, Math.PI * 2); ctx.arc(x - 15, y + 9, 13, 0, Math.PI * 2); ctx.arc(x + 15, y + 11, 13, 0, Math.PI * 2); ctx.fill();
    ctx.font = '16px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🌼', x, y + 4);
  }
  function drawFlowerBed(ctx, x, y, color) {
    ctx.fillStyle = '#99b17d'; roundedRect(ctx, x - 22, y - 7, 44, 14, 7, '#a1b786');
    ctx.fillStyle = color;
    [[-14,-3],[-6,1],[2,-4],[10,2],[17,-2]].forEach(([dx,dy]) => { ctx.beginPath(); ctx.arc(x+dx,y+dy,3,0,Math.PI*2); ctx.fill(); });
  }
  function drawLantern(ctx,x,y,color) {
    ctx.strokeStyle='#7b5941';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x,y-15);ctx.stroke();
    ctx.fillStyle=color;roundedRect(ctx,x-8,y-8,16,20,5,color);ctx.fillStyle='#fff3c5';ctx.fillRect(x-1,y-5,2,14);ctx.fillStyle='#b54d3e';ctx.fillRect(x-5,y+12,10,3);
  }
  function drawStall(ctx,x,y,emoji) {
    ctx.fillStyle='#d99b54';roundedRect(ctx,x-30,y-16,60,33,7,'#d99b54');ctx.fillStyle='#e25542';ctx.beginPath();ctx.moveTo(x-34,y-16);ctx.lineTo(x-22,y-33);ctx.lineTo(x+22,y-33);ctx.lineTo(x+34,y-16);ctx.closePath();ctx.fill();
    ctx.font='21px system-ui, sans-serif';ctx.textAlign='center';ctx.fillText(emoji,x,y+3);
  }
  function roundedRect(ctx,x,y,w,h,r,color) {
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
  }

  function bindEvents() {
    $('#beginStory').addEventListener('click', startIntro);
    $('#skipIntro').addEventListener('click', finishIntro);
    $('#openGuide').addEventListener('click', () => showOnly(refs.guide));
    $('#enterTown').addEventListener('click', enterTown);
    $('#startGame').addEventListener('click', () => beginGame(false));
    $('#resumeStory').addEventListener('click', () => {
      if (!state.playerName) { openPlayerNameDialog('resume'); return; }
      resumeSavedRun();
    });
    refs.playerNameForm.addEventListener('submit', submitPlayerName);
    $('#cancelPlayerName').addEventListener('click', closePlayerNameDialog);
    refs.playerNameModal.addEventListener('click', event => { if (event.target === refs.playerNameModal) closePlayerNameDialog(); });
    refs.playerNameModal.addEventListener('keydown', event => { if (event.key === 'Escape') closePlayerNameDialog(); });
    $('#backHome').addEventListener('click', goHome);
    $('#closeQuestion').addEventListener('click', closeQuestion);
    $('#continueMission').addEventListener('click', continueMission);
    refs.question.addEventListener('click', event => { if (event.target === refs.question) closeQuestion(); });
    refs.explanation.addEventListener('click', event => { if (event.target === refs.explanation) continueMission(); });
    refs.guideModal.addEventListener('click', event => { if (event.target === refs.guideModal) refs.guideModal.hidden = true; });
    $$('[data-close="guideModal"]').forEach(button => button.addEventListener('click', () => { refs.guideModal.hidden = true; }));
    $('#miuLauncher').addEventListener('click', () => refs.miuChat.hidden ? openChat() : closeChat());
    $('#closeChat').addEventListener('click', closeChat);
    $('#helpMiu').addEventListener('click', () => appendSupportCard('help'));
    $('#reportMiu').addEventListener('click', () => appendSupportCard('report'));
    $('#clearMiuHistory').addEventListener('click', clearChatHistory);
    $('#chatForm').addEventListener('submit', event => { event.preventDefault(); const input = $('#chatInput'); sendChat(input.value); input.value = ''; input.focus(); });
    $$('.chat-suggestions button').forEach(button => button.addEventListener('click', () => sendChat(button.dataset.suggest)));
    $('#soundToggle').addEventListener('click', event => {
      soundOn = !soundOn; event.currentTarget.textContent = soundOn ? '🔈' : '🔇';
      event.currentTarget.setAttribute('aria-label', soundOn ? 'Tắt âm thanh' : 'Bật âm thanh');
      refs.storyMusic.muted = !soundOn;
      if (!soundOn) stopCompletionEffects();
      showToast(soundOn ? 'Đã bật âm thanh nhẹ.' : 'Đã tắt âm thanh.', true);
      if (soundOn) playTone(540, .06);
    });
    $$('.zone-marker button').forEach(button => button.addEventListener('click', () => locationClick(button.closest('.zone-marker').dataset.zone)));
    $$('.map-npc').forEach(button => button.addEventListener('click', () => locationClick(button.dataset.zone)));
    $$('.location-row').forEach(button => button.addEventListener('click', () => locationClick(button.dataset.goto)));
    $('#questPromptAction').addEventListener('click', interactNearby);
    $('#touchInteract').addEventListener('click', interactNearby);
    $$('.dpad button').forEach(button => {
      const dir = button.dataset.dir;
      button.addEventListener('pointerdown', event => { event.preventDefault(); touchDirections.add(dir); button.setPointerCapture?.(event.pointerId); });
      ['pointerup','pointercancel','lostpointercapture','pointerleave'].forEach(type => button.addEventListener(type, () => touchDirections.delete(dir)));
    });
    window.addEventListener('keydown', event => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target.isContentEditable) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(key)) event.preventDefault();
      if (key === 'Escape') {
        if (!refs.question.hidden) closeQuestion();
        else if (!refs.guideModal.hidden) refs.guideModal.hidden = true;
        else closeChat();
      }
      if (key === 'e' || key === 'Enter') {
        if (!refs.question.hidden || !refs.explanation.hidden || !gameActive) return;
        interactNearby();
      }
      keys.add(key);
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pauseRunClock();
      else if (gameActive) { resumeRunClock(); save(); }
    });
    window.addEventListener('pagehide', pauseRunClock);
    window.addEventListener('keyup', event => keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key));
    window.addEventListener('blur', () => { keys.clear(); touchDirections.clear(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); touchDirections.clear(); } });
  }

  function init() {
    try { localStorage.removeItem('chot-don-khong-chot-bay-leaderboard-v1'); } catch (_) { /* Dữ liệu bảng xếp hạng cũ không còn được dùng. */ }
    bindEvents();
    drawMap();
    renderPlayer();
    updateHud();
    updateHomeResume();
    updateQuestMarker();
    window.requestAnimationFrame(tick);
  }

  init();
})();
