// game.js — the rules and scoring of Word Alchemy, no DOM in here.
// A round: a clue + jumbled letter tiles. The player fills the word-part
// slots, then brews (submits). A wild tile ★ counts as any letter.
// Round 5 of 8 is a Double Brew: three parts instead of two.
'use strict';

const ROUNDS_PER_GAME = 8;
const SECONDS_PER_ROUND = 45;
const BASE_POINTS = 100;
const TIME_BONUS_PER_SECOND = 2;
const STREAK_BONUS_PER_STREAK = 10;
const HINT_COST = 10;
const MAX_HINTS_PER_ROUND = 2;
const WILD_FROM_ROUND = 3; // wild tile ★ appears from round 3

function newGame(seed) {
  const rounds = pickRounds(seed);
  return {
    seed: seed,
    roundIndex: 0,
    rounds: rounds,
    score: 0,
    streak: 0,
    bestStreak: 0,
    brewed: 0,          // rounds solved
    perfect: 0,         // rounds solved on the first brew
    submits: 0,
    phase: 'start',     // start | play | roundEnd | over
    round: null,        // current round state, see startRound
    lastAward: null,    // points breakdown of the last solved round
    lastAnswer: null,   // revealed answer after a timeout
  };
}

function startRound(state) {
  const def = state.rounds[state.roundIndex];
  const answer = def.word.parts.join('');
  const rng = mulberry32(state.seed * 1000 + state.roundIndex + 11);
  const letters = answer.split('').map(function (ch, i) {
    return { id: 't' + i, ch: ch, used: false };
  });
  shuffle(letters, rng);
  const wild = state.roundIndex + 1 >= WILD_FROM_ROUND;
  if (wild) letters.push({ id: 'wild', ch: '★', used: false });
  state.round = {
    def: def,
    parts: def.word.parts.slice(),
    clue: def.word.clue,
    tiles: letters,
    slots: answer.split('').map(function () { return null; }), // {tileId, ch, locked} or null
    hintsUsed: 0,
    submitsThisRound: 0,
    timeLeft: SECONDS_PER_ROUND,
    solved: false,
    timedOut: false,
  };
  state.phase = 'play';
  state.lastAward = null;
  state.lastAnswer = null;
  return state.round;
}

// Fill the first empty slot with a tile. Returns the slot index or -1.
function placeTile(state, tileId) {
  const round = state.round;
  if (!round || state.phase !== 'play') return -1;
  const tile = round.tiles.find(function (t) { return t.id === tileId; });
  if (!tile || tile.used) return -1;
  const slotIndex = round.slots.indexOf(null);
  if (slotIndex === -1) return -1;
  tile.used = true;
  round.slots[slotIndex] = { tileId: tile.id, ch: tile.ch, locked: false };
  return slotIndex;
}

// Remove the letter from a slot, freeing its tile. Returns true on success.
function removeSlot(state, slotIndex) {
  const round = state.round;
  if (!round || state.phase !== 'play') return false;
  const slot = round.slots[slotIndex];
  if (!slot || slot.locked) return false;
  const tile = round.tiles.find(function (t) { return t.id === slot.tileId; });
  if (tile) tile.used = false;
  round.slots[slotIndex] = null;
  return true;
}

// Remove the last filled slot (Backspace key).
function removeLast(state) {
  const round = state.round;
  if (!round || state.phase !== 'play') return false;
  for (let i = round.slots.length - 1; i >= 0; i--) {
    if (round.slots[i] && !round.slots[i].locked) return removeSlot(state, i);
  }
  return false;
}

// Type a letter: use the first free tile showing it (wild never types).
function typeLetter(state, ch) {
  const round = state.round;
  if (!round || state.phase !== 'play') return -1;
  const tile = round.tiles.find(function (t) { return !t.used && t.ch === ch; });
  return tile ? placeTile(state, tile.id) : -1;
}

// A hint fills the next empty slot with its true letter and locks it.
// Costs HINT_COST points, at most MAX_HINTS_PER_ROUND per round.
function useHint(state) {
  const round = state.round;
  if (!round || state.phase !== 'play') return false;
  if (round.hintsUsed >= MAX_HINTS_PER_ROUND) return false;
  const answer = round.parts.join('');
  const slotIndex = round.slots.indexOf(null);
  if (slotIndex === -1) return false;
  const ch = answer[slotIndex];
  const tile = round.tiles.find(function (t) { return !t.used && t.ch === ch; });
  if (tile) tile.used = true;
  round.slots[slotIndex] = { tileId: tile ? tile.id : null, ch: ch, locked: true };
  round.hintsUsed++;
  state.score = Math.max(0, state.score - HINT_COST);
  return true;
}

// Brew (submit) the filled slots. Returns 'incomplete' | 'wrong' | 'right'.
function brew(state) {
  const round = state.round;
  if (!round || state.phase !== 'play') return 'incomplete';
  if (round.slots.some(function (s) { return s === null; })) return 'incomplete';
  round.submitsThisRound++;
  state.submits++;
  const answer = round.parts.join('');
  const correct = round.slots.every(function (slot, i) {
    return slot.ch === '★' || slot.ch === answer[i];
  });
  if (!correct) {
    state.streak = 0;
    return 'wrong';
  }
  const timeBonus = Math.round(round.timeLeft) * TIME_BONUS_PER_SECOND;
  const streakBonus = state.streak * STREAK_BONUS_PER_STREAK;
  const award = BASE_POINTS + timeBonus + streakBonus;
  state.score += award;
  state.streak++;
  if (state.streak > state.bestStreak) state.bestStreak = state.streak;
  state.brewed++;
  if (round.submitsThisRound === 1) state.perfect++;
  round.solved = true;
  state.phase = 'roundEnd';
  state.lastAward = { base: BASE_POINTS, time: timeBonus, streak: streakBonus, total: award };
  return 'right';
}

// The timer ran out: reveal the answer and end the round with no points.
function timeOut(state) {
  const round = state.round;
  if (!round || state.phase !== 'play') return;
  round.timedOut = true;
  state.streak = 0;
  state.phase = 'roundEnd';
  state.lastAnswer = round.parts.join(' + ');
}

// Move on: next round, or the end screen after round 8.
function advance(state) {
  if (state.roundIndex + 1 >= ROUNDS_PER_GAME) {
    state.phase = 'over';
    return false;
  }
  state.roundIndex++;
  startRound(state);
  return true;
}

function placedCount(state) {
  if (!state.round) return 0;
  return state.round.slots.filter(function (s) { return s !== null; }).length;
}

function totalLetters(state) {
  if (!state.round) return 0;
  return state.round.slots.length;
}
