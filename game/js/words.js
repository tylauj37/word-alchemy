// words.js — the word list for Word Alchemy.
// Every entry is an original clue for a compound word, split into its parts.
// Two-part words are the everyday rounds; three-part words are the Double Brew.
'use strict';

const TWO_PART_WORDS = [
  { parts: ['SUN', 'FLOWER'], clue: 'A tall yellow flower that turns to face the sun' },
  { parts: ['RAIN', 'BOW'], clue: 'A colourful arc that appears in the sky after rain' },
  { parts: ['BUTTER', 'FLY'], clue: 'A winged insect that was once a caterpillar' },
  { parts: ['MOON', 'LIGHT'], clue: 'The soft glow the moon spills at night' },
  { parts: ['FIRE', 'FLY'], clue: 'A tiny beetle that blinks like a lantern' },
  { parts: ['SNOW', 'MAN'], clue: 'A frosty figure with a carrot nose' },
  { parts: ['STAR', 'FISH'], clue: 'A five-armed creature on the sea floor' },
  { parts: ['CUP', 'CAKE'], clue: 'A tiny cake baked in a cup' },
  { parts: ['FOOT', 'BALL'], clue: 'The game where feet do the talking' },
  { parts: ['KEY', 'BOARD'], clue: 'The board you tap to write words' },
  { parts: ['SUN', 'SHINE'], clue: 'Warm light straight from the sun' },
  { parts: ['BOOK', 'WORM'], clue: 'A reader who never puts a book down' },
  { parts: ['WATER', 'FALL'], clue: 'A river that takes a leap off a cliff' },
  { parts: ['RAIN', 'COAT'], clue: 'Wear it and the rain cannot touch you' },
  { parts: ['FINGER', 'PRINT'], clue: 'The swirl on your fingertip that no one else shares' },
  { parts: ['SNOW', 'FLAKE'], clue: 'A six-pointed crystal that melts on your tongue' },
  { parts: ['BACK', 'PACK'], clue: 'Your bag that rides on your shoulders' },
  { parts: ['FIRE', 'WORKS'], clue: 'Booms of colour that paint the night sky' },
  { parts: ['SUN', 'SET'], clue: "The sky's farewell as the day ends" },
  { parts: ['AIR', 'PLANE'], clue: 'A metal bird that carries people across the sky' },
  { parts: ['LADY', 'BUG'], clue: 'A tiny red beetle dotted with black spots' },
  { parts: ['JELLY', 'FISH'], clue: 'A drifting umbrella of the sea that stings' },
  { parts: ['PINE', 'APPLE'], clue: 'A spiky fruit wearing a crown of leaves' },
  { parts: ['GRASS', 'HOPPER'], clue: 'A green insect that jumps through the meadow' },
  { parts: ['PLAY', 'GROUND'], clue: 'Swings, slides and laughter live here' },
  { parts: ['BIRTH', 'DAY'], clue: 'Cake, candles and one year older' },
  { parts: ['SKY', 'SCRAPER'], clue: 'A building that scrapes the clouds' },
  { parts: ['TOOTH', 'BRUSH'], clue: "Your teeth's morning workout tool" },
  { parts: ['HOUSE', 'BOAT'], clue: 'A home that floats on the water' },
  { parts: ['SNOW', 'BALL'], clue: "Winter's favourite ammunition" },
];

const THREE_PART_WORDS = [
  { parts: ['MERRY', 'GO', 'ROUND'], clue: 'The fairground ride that spins in circles' },
  { parts: ['JACK', 'O', 'LANTERN'], clue: 'A pumpkin with a grinning face on Halloween' },
  { parts: ['MOTHER', 'IN', 'LAW'], clue: "Your partner's mum, by marriage" },
];

// Pick 8 rounds for one game: 7 two-part words plus 1 three-part word
// as the Double Brew at round 5. Same seed -> same rounds, every time.
function pickRounds(seed) {
  const rng = mulberry32(seed);
  const two = shuffle(TWO_PART_WORDS.slice(), rng).slice(0, 7);
  const three = THREE_PART_WORDS[Math.floor(rng() * THREE_PART_WORDS.length)];
  const rounds = two.map(function (w) { return { word: w, doubleBrew: false }; });
  rounds.splice(4, 0, { word: three, doubleBrew: true });
  return rounds;
}
