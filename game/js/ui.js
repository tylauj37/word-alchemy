// ui.js — everything the player sees: screens, slots, tiles, feedback.
// game.js owns the rules; this file only turns state into DOM.
'use strict';

function el(id) { return document.getElementById(id); }

function showScreen(name) {
  ['start', 'play', 'end'].forEach(function (n) {
    el('screen-' + n).hidden = (n !== name);
  });
}

function showStart() {
  showScreen('start');
}

function partRanges(parts) {
  // Slot index ranges for each word part, e.g. parts SUN+FLOWER -> [[0,3],[3,9]]
  const ranges = [];
  let at = 0;
  parts.forEach(function (p) {
    ranges.push([at, at + p.length]);
    at += p.length;
  });
  return ranges;
}

function renderRound(state) {
  const round = state.round;
  el('round-label').textContent = 'Round ' + (state.roundIndex + 1) + ' / ' + ROUNDS_PER_GAME;
  el('score-label').textContent = 'Score ' + state.score;
  el('streak-label').textContent = state.streak > 1 ? 'Streak ×' + state.streak : 'Streak —';
  el('clue-text').textContent = round.clue;
  el('brew-banner').hidden = !round.def.doubleBrew;
  el('hint-count').textContent = 'Hints left: ' + (MAX_HINTS_PER_ROUND - round.hintsUsed);
  el('hint-btn').disabled = round.hintsUsed >= MAX_HINTS_PER_ROUND;

  // Slots, grouped by word part with a + between parts.
  const slotsBox = el('slots');
  slotsBox.innerHTML = '';
  const ranges = partRanges(round.parts);
  ranges.forEach(function (range, pi) {
    if (pi > 0) {
      const plus = document.createElement('span');
      plus.className = 'plus';
      plus.textContent = '+';
      slotsBox.appendChild(plus);
    }
    const group = document.createElement('span');
    group.className = 'slot-group';
    for (let i = range[0]; i < range[1]; i++) {
      const slot = document.createElement('button');
      slot.className = 'slot';
      slot.dataset.index = i;
      slot.setAttribute('aria-label', 'Letter slot ' + (i + 1));
      group.appendChild(slot);
    }
    slotsBox.appendChild(group);
  });
  updateSlots(state);
  renderTiles(state);
  updateTimer(state);
  setFeedback(placedCount(state) + ' / ' + totalLetters(state) + ' letters placed — brew it when ready!', 'info');
}

function updateSlots(state) {
  const round = state.round;
  document.querySelectorAll('#slots .slot').forEach(function (slotEl) {
    const i = Number(slotEl.dataset.index);
    const slot = round.slots[i];
    slotEl.textContent = slot ? slot.ch : '';
    slotEl.classList.toggle('filled', !!slot);
    slotEl.classList.toggle('wild', !!slot && slot.ch === '★');
    slotEl.classList.toggle('locked', !!slot && slot.locked);
  });
  const placed = placedCount(state);
  const total = totalLetters(state);
  if (state.phase === 'play') {
    setFeedback(placed + ' / ' + total + ' letters placed — brew it when ready!', 'info');
  }
  el('brew-btn').disabled = placed !== total;
}

function renderTiles(state) {
  const round = state.round;
  const rack = el('tiles');
  rack.innerHTML = '';
  round.tiles.forEach(function (tile) {
    const btn = document.createElement('button');
    btn.className = 'tile' + (tile.ch === '★' ? ' wild-tile' : '');
    btn.textContent = tile.ch;
    btn.dataset.tile = tile.id;
    btn.disabled = tile.used;
    btn.setAttribute('aria-label', 'Letter tile ' + tile.ch);
    rack.appendChild(btn);
  });
}

function updateTiles(state) {
  const round = state.round;
  document.querySelectorAll('#tiles .tile').forEach(function (tileEl) {
    const tile = round.tiles.find(function (t) { return t.id === tileEl.dataset.tile; });
    if (tile) tileEl.disabled = tile.used;
  });
}

function updateHud(state) {
  el('score-label').textContent = 'Score ' + state.score;
  el('streak-label').textContent = state.streak > 1 ? 'Streak ×' + state.streak : 'Streak —';
  el('hint-count').textContent = 'Hints left: ' + (MAX_HINTS_PER_ROUND - state.round.hintsUsed);
  el('hint-btn').disabled = state.round.hintsUsed >= MAX_HINTS_PER_ROUND;
}

function updateTimer(state) {
  const left = Math.max(0, Math.ceil(state.round.timeLeft));
  el('timer-text').textContent = left + 's';
  el('timer-fill').style.width = (100 * state.round.timeLeft / SECONDS_PER_ROUND) + '%';
  el('timer-fill').classList.toggle('low', left <= 10);
}

function setFeedback(text, kind) {
  const fb = el('feedback');
  fb.textContent = text;
  fb.className = 'feedback ' + (kind || 'info');
}

function flashSlots(kind) {
  const slotsBox = el('slots');
  slotsBox.classList.remove('shake', 'pop');
  void slotsBox.offsetWidth; // restart the animation
  slotsBox.classList.add(kind);
}

function showEnd(state) {
  showScreen('end');
  el('final-score').textContent = state.score;
  el('final-brewed').textContent = state.brewed + ' / ' + ROUNDS_PER_GAME;
  el('final-perfect').textContent = state.perfect;
  el('final-streak').textContent = '×' + state.bestStreak;
  const verdict = el('end-verdict');
  if (state.brewed === ROUNDS_PER_GAME) {
    verdict.textContent = 'Master Brewer! Every word brewed. The cauldron is yours.';
  } else if (state.brewed >= 6) {
    verdict.textContent = 'Fine brewing! Just a few words left in the pot.';
  } else if (state.brewed >= 4) {
    verdict.textContent = 'A good first batch — the words will come with practice.';
  } else {
    verdict.textContent = 'The cauldron bubbles on. Brew again and beat your score!';
  }
  confetti();
}

function confetti() {
  const box = el('confetti');
  if (!box) return;
  box.innerHTML = '';
  const colors = ['#f5b942', '#7c5cbf', '#3fa796', '#e86a92', '#f2f0e4'];
  for (let i = 0; i < 42; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = (Math.random() * 100) + '%';
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = (Math.random() * 0.8) + 's';
    piece.style.animationDuration = (1.6 + Math.random() * 1.4) + 's';
    box.appendChild(piece);
  }
}
