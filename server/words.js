// Categorized word bank
const WORDS = {
  easy: [
    "cat", "dog", "sun", "moon", "star", "fish", "bird", "tree", "book", "ball",
    "car", "bus", "hat", "cup", "key", "door", "bed", "lamp", "shoe", "hand",
    "eye", "nose", "ear", "leg", "arm", "cake", "pie", "egg", "milk", "tea",
    "apple", "orange", "banana", "grape", "rain", "snow", "wind", "fire", "ice", "cloud",
  ],
  medium: [
    "guitar", "piano", "violin", "trumpet", "camera", "rocket", "bridge", "castle",
    "dragon", "wizard", "pirate", "zombie", "robot", "ninja", "alien", "witch",
    "compass", "lantern", "anchor", "sailboat", "lighthouse", "volcano", "rainbow",
    "bicycle", "skateboard", "telescope", "microscope", "hourglass", "backpack", "umbrella",
    "cactus", "dolphin", "penguin", "flamingo", "peacock", "giraffe", "elephant", "kangaroo",
    "diamond", "trophy", "crown", "sword", "shield", "potion", "treasure", "map",
  ],
  hard: [
    "constellation", "architecture", "philosophy", "democracy", "metamorphosis",
    "thermometer", "photosynthesis", "archaeology", "hieroglyphics", "camouflage",
    "kaleidoscope", "refrigerator", "parachute", "trampoline", "boomerang",
    "quicksand", "labyrinth", "mirage", "avalanche", "hurricane",
  ],
};

const ALL_WORDS = [...WORDS.easy, ...WORDS.medium, ...WORDS.hard];

/**
 * Pick N random words from the bank, mixing difficulties
 */
function getRandomWords(count = 3) {
  const shuffled = [...ALL_WORDS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

module.exports = { WORDS, ALL_WORDS, getRandomWords };
