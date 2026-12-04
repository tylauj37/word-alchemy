// main.js — boots Word Alchemy, wires input, runs the round timer.
// Also honours ?shot=start|play|end&seed=N for deterministic screenshots
// and ?selftest=1, which plays a whole game by itself and reports the result.
'use strict';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = Number(params.get('seed') || '1') || 1;
const SELFTEST = params.get('selftest') === '1';

let state = null;
let timerId = null;

function startTimer() {
  stopTimer();
  timerId = setInterval(function () {
    if (!state || state.phase !== 'play') return;
    state.round.timeLeft = Math.max(0, state.round.timeLeft - 0.25);
    updateTimer(state);
    if (state.round.timeLeft <= 0) {
      stopTimer();
      timeOut(state);
      setFeedback("Time's up! The word was " + state.lastAnswer + '.', 'wrong');
      flashSlots('shake');
      el('next-btn').hidden = false;
      el('brew-btn').hidden = true;
    }
  }, 250);
}

function stopTimer() {
  if (timerId !== null) { clearInterval(timerId); timerId = null; }
}

function beginGame(seed) {
  state = newGame(seed);
  startRound(state);
  showScreen('play');
  renderRound(state);
  el('next-btn').hidden = true;
  el('brew-btn').hidden = false;
  if (!SHOT && !SELFTEST) startTimer();
}

function onBrew() {
  if (!state || state.phase !== 'play') return;
  const result = brew(state);
  if (result === 'incomplete') {
    setFeedback('Fill every slot first — then brew!', 'info');
    return;
  }
  if (result === 'wrong') {
    setFeedback('Not quite — try again! The letters are all there.', 'wrong');
    flashSlots('shake');
    updateHud(state);
    return;
  }
  stopTimer();
  const a = state.lastAward;
  setFeedback('Brewed! +' + a.total + ' points (' + a.base + ' + ' + a.time + ' time + ' + a.streak + ' streak).', 'right');
  flashSlots('pop');
  updateHud(state);
  updateSlots(state);
  el('next-btn').hidden = false;
  el('brew-btn').hidden = true;
  if (!SELFTEST && !SHOT) {
    setTimeout(function () { if (state.phase === 'roundEnd') onNext(); }, 2200);
  }
}

function onNext() {
  if (!state) return;
  const more = advance(state);
  if (!more) {
    stopTimer();
    showEnd(state);
    return;
  }
  renderRound(state);
  el('next-btn').hidden = true;
  el('brew-btn').hidden = false;
  if (!SHOT && !SELFTEST) startTimer();
}

function onHint() {
  if (!state || state.phase !== 'play') return;
  if (useHint(state)) {
    setFeedback('Hint placed a letter for you (−10 points).', 'info');
    updateSlots(state);
    updateTiles(state);
    updateHud(state);
  } else {
    setFeedback('No hints left this round.', 'info');
  }
}

function wireInput() {
  el('start-btn').addEventListener('click', function () { beginGame((Math.random() * 100000) | 0); });
  el('again-btn').addEventListener('click', function () { beginGame((Math.random() * 100000) | 0); });
  el('brew-btn').addEventListener('click', onBrew);
  el('next-btn').addEventListener('click', onNext);
  el('hint-btn').addEventListener('click', onHint);
  el('help-btn').addEventListener('click', function () { el('howto-overlay').hidden = false; });
  el('howto-close').addEventListener('click', function () { el('howto-overlay').hidden = true; });
  el('howto-overlay').addEventListener('click', function (e) {
    if (e.target === el('howto-overlay')) el('howto-overlay').hidden = true;
  });
  el('tiles').addEventListener('click', function (e) {
    const btn = e.target.closest('.tile');
    if (!btn || btn.disabled || !state || state.phase !== 'play') return;
    if (placeTile(state, btn.dataset.tile) >= 0) {
      updateSlots(state);
      updateTiles(state);
    }
  });
  el('slots').addEventListener('click', function (e) {
    const slotEl = e.target.closest('.slot');
    if (!slotEl || !state || state.phase !== 'play') return;
    if (removeSlot(state, Number(slotEl.dataset.index))) {
      updateSlots(state);
      updateTiles(state);
    }
  });
  document.addEventListener('keydown', function (e) {
    if (!state || state.phase !== 'play') return;
    if (e.key === 'Enter') { onBrew(); return; }
    if (e.key === 'Backspace') {
      if (removeLast(state)) { updateSlots(state); updateTiles(state); }
      e.preventDefault();
      return;
    }
    if (e.key === 'h' || e.key === 'H') { onHint(); return; }
    if (/^[a-zA-Z]$/.test(e.key)) {
      if (typeLetter(state, e.key.toUpperCase()) >= 0) {
        updateSlots(state);
        updateTiles(state);
      }
    }
  });
}

// ---- deterministic screenshot states (?shot=...) ----

function shotPlay() {
  beginGame(SEED);
  stopTimer();
  // Fill round 1 correctly and brew it, frozen mid-celebration.
  const round = state.round;
  round.timeLeft = 38;
  const answer = round.parts.join('');
  for (let i = 0; i < answer.length; i++) typeLetter(state, answer[i]);
  updateSlots(state);
  updateTiles(state);
  updateTimer(state);
  onBrew();
}

function shotEnd() {
  state = newGame(SEED);
  state.score = 940;
  state.brewed = 7;
  state.perfect = 5;
  state.bestStreak = 5;
  showEnd(state);
}

// ---- self-test: play a whole game through the real functions ----

function selftest() {
  const out = [];
  function check(name, ok) { out.push((ok ? 'PASS' : 'FAIL') + ' ' + name); }
  beginGame(7);
  stopTimer();
  // Round 1: a wrong brew first, then the right one.
  const r1 = state.round;
  const wrongOrder = r1.tiles.filter(function (t) { return t.ch !== '★'; }).map(function (t) { return t.id; }).reverse();
  wrongOrder.forEach(function (id) { placeTile(state, id); });
  check('wrong brew rejected', brew(state) === 'wrong' && state.streak === 0);
  while (removeLast(state)) { /* clear */ }
  const a1 = r1.parts.join('');
  for (let i = 0; i < a1.length; i++) typeLetter(state, a1[i]);
  check('right brew accepted', brew(state) === 'right');
  check('score grew', state.score > 0);
  // Round 2: a hint works and costs points.
  onNext();
  const before = state.score;
  check('hint works', useHint(state) === true && state.score === before - HINT_COST);
  const a2 = state.round.parts.join('');
  for (let i = 0; i < a2.length; i++) typeLetter(state, a2[i]);
  check('round 2 brewed', brew(state) === 'right');
  // Round 3: a timeout ends the round with no points.
  onNext();
  timeOut(state);
  check('timeout ends round', state.phase === 'roundEnd' && state.streak === 0);
  // Remaining rounds: brew them all correctly.
  let solved = state.brewed;
  while (state.phase !== 'over') {
    if (state.phase === 'roundEnd') { onNext(); continue; }
    const a = state.round.parts.join('');
    for (let i = 0; i < a.length; i++) typeLetter(state, a[i]);
    if (brew(state) === 'right') solved++;
  }
  check('game finished', state.phase === 'over');
  check('brewed 7 of 8 (one timeout)', state.brewed === 7 && solved === 7);
  check('end screen shown', !el('screen-end').hidden);
  const ok = out.every(function (line) { return line.indexOf('PASS') === 0; });
  const text = (ok ? 'SELFTEST OK' : 'SELFTEST FAILED') + ' — ' + out.join(' · ') +
    ' — score=' + state.score + ' brewed=' + state.brewed + '/8';
  el('selftest').textContent = text;
  document.title = text;
}

// ---- boot ----

wireInput();
if (SELFTEST) {
  selftest();
} else if (SHOT === 'play') {
  shotPlay();
} else if (SHOT === 'end') {
  shotEnd();
} else {
  showStart();
}
