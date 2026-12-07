// ================= WORDS (add your own here) =================
const WORDS = {
"Animals": [
  [
    "ELEPHANT",
    "The largest land animal"
  ],
  [
    "GIRAFFE",
    "Tallest animal with a very long neck"
  ],
  [
    "PENGUIN",
    "A bird that swims but cannot fly"
  ],
  [
    "DOLPHIN",
    "A very smart sea mammal"
  ],
  [
    "KANGAROO",
    "Hops around Australia with a pouch"
  ],
  [
    "TARSIER",
    "Tiny big-eyed primate found in Bohol"
  ],
  [
    "LION",
    "The king of the jungle"
  ],
  [
    "ZEBRA",
    "Striped horse-like animal"
  ],
  [
    "PANDA",
    "Black and white bear that eats bamboo"
  ],
  [
    "TIGER",
    "Big striped cat"
  ],
  [
    "MONKEY",
    "Climbs trees and loves bananas"
  ],
  [
    "CROCODILE",
    "Large reptile with powerful jaws"
  ],
  [
    "ORANGUTAN",
    "Red-haired ape from Borneo"
  ],
  [
    "HIPPOPOTAMUS",
    "Large river horse of Africa"
  ]
],
"Fruits": [
  [
    "MANGO",
    "Sweet yellow fruit, a Philippine favorite"
  ],
  [
    "PINEAPPLE",
    "Spiky outside, sweet and tangy inside"
  ],
  [
    "WATERMELON",
    "Green outside, red and juicy inside"
  ],
  [
    "STRAWBERRY",
    "Red fruit with seeds on the outside"
  ],
  [
    "BANANA",
    "Long yellow fruit monkeys love"
  ],
  [
    "DURIAN",
    "The king of fruits, famous for its smell"
  ],
  [
    "APPLE",
    "Keeps the doctor away"
  ],
  [
    "GRAPE",
    "Small fruit that grows in bunches"
  ],
  [
    "LEMON",
    "Sour yellow citrus"
  ],
  [
    "PEACH",
    "Fuzzy skin, sweet stone fruit"
  ],
  [
    "DRAGONFRUIT",
    "Pink spiky skin with speckled flesh"
  ]
],
"Countries": [
  [
    "PHILIPPINES",
    "An archipelago of over 7,000 islands"
  ],
  [
    "JAPAN",
    "Land of the rising sun"
  ],
  [
    "BRAZIL",
    "Largest country in South America"
  ],
  [
    "CANADA",
    "Has a maple leaf on its flag"
  ],
  [
    "EGYPT",
    "Home of the great pyramids"
  ],
  [
    "AUSTRALIA",
    "A country that is also a continent"
  ],
  [
    "CHINA",
    "Home of the Great Wall"
  ],
  [
    "INDIA",
    "Home of the Taj Mahal"
  ],
  [
    "KENYA",
    "East African country famous for safaris"
  ],
  [
    "PERU",
    "Home of Machu Picchu"
  ],
  [
    "SINGAPORE",
    "A city-state with a Merlion"
  ],
  [
    "INDONESIA",
    "The world's largest island country"
  ]
],
"Programming": [
  [
    "PYTHON",
    "A language named after a comedy group"
  ],
  [
    "JAVASCRIPT",
    "The language of web browsers"
  ],
  [
    "VARIABLE",
    "A named container that stores a value"
  ],
  [
    "FUNCTION",
    "A reusable block of code"
  ],
  [
    "BOOLEAN",
    "A value that is either true or false"
  ],
  [
    "COMPILER",
    "Turns source code into machine code"
  ],
  [
    "CODE",
    "What programmers write"
  ],
  [
    "LOOP",
    "Repeats a block of code"
  ],
  [
    "ARRAY",
    "An ordered list of items"
  ],
  [
    "DEBUG",
    "Find and fix errors"
  ],
  [
    "STRING",
    "A sequence of characters"
  ],
  [
    "ALGORITHM",
    "Step-by-step instructions to solve a problem"
  ]
]
};

// ================= SETTINGS =================
const MAX_WRONG = 6;
const MULTIPLIER = { easy: 1, normal: 1.5, hard: 2 };

const $ = (id) => document.getElementById(id);

// ================= SAVED STATS (this browser only) =================
const EMPTY_STATS = { score: 0, wins: 0, games: 0, streak: 0, bestStreak: 0, lastDaily: "" };
let stats = Object.assign({}, EMPTY_STATS);
try { stats = Object.assign(stats, JSON.parse(localStorage.getItem("hangmanStats") || "{}")); } catch (e) {}
function saveStats() { try { localStorage.setItem("hangmanStats", JSON.stringify(stats)); } catch (e) {} }

function renderStats() {
  $("stats").innerHTML =
    `<span class="stat">⭐ ${stats.score}</span> ` +
    `<span class="stat">🔥 streak ${stats.streak}</span> ` +
    `<span class="stat">best ${stats.bestStreak}</span> ` +
    `<span class="stat">${stats.wins}/${stats.games} wins</span>`;
}

// ================= SOUND =================
let muted = false;
try { muted = localStorage.getItem("muted") === "1"; } catch (e) {}
let audioCtx = null;
function beep(freqs, dur = 0.12, type = "sine") {
  if (muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    freqs.forEach((f, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type; o.frequency.value = f; o.connect(g); g.connect(audioCtx.destination);
      const t = audioCtx.currentTime + i * dur;
      g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.start(t); o.stop(t + dur);
    });
  } catch (e) {}
}
const sounds = {
  correct: () => beep([660, 880], 0.08),
  wrong: () => beep([220, 160], 0.14, "sawtooth"),
  win: () => beep([523, 659, 784, 1047], 0.13),
  lose: () => beep([392, 330, 262, 196], 0.18, "triangle"),
};

// ================= GAME LOGIC =================
let game = null;

function todayStr() { return new Date().toLocaleDateString("en-CA"); }  // YYYY-MM-DD, local time

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function pickWord(category, difficulty, daily) {
  if (daily) {   // same word for everyone on the same day
    const flat = [];
    Object.keys(WORDS).sort().forEach((c) => WORDS[c].forEach(([w, h]) => flat.push([c, w, h])));
    flat.sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]));
    return flat[hashStr(todayStr()) % flat.length];
  }
  const cats = Object.keys(WORDS);
  if (!WORDS[category]) category = cats[Math.floor(Math.random() * cats.length)];
  let items = WORDS[category];
  if (difficulty === "easy") items = items.filter((i) => i[0].length <= 6);
  if (difficulty === "hard") items = items.filter((i) => i[0].length >= 8);
  if (!items.length) items = WORDS[category];
  const [w, h] = items[Math.floor(Math.random() * items.length)];
  return [category, w, h];
}

function newGame(daily = false) {
  const [category, word, hint] = pickWord($("category").value, $("difficulty").value, daily === true);
  game = {
    category, word, hint, daily: daily === true,
    difficulty: $("difficulty").value,
    guessed: new Set(), wrong: [],
    hintUsed: false, status: "playing", earned: 0,
    locked: daily === true && stats.lastDaily === todayStr(),
    startedAt: Date.now(), finishedAt: null,
  };
  $("solveInput").value = "";
  render();
}

const elapsed = () => ((game.finishedAt || Date.now()) - game.startedAt) / 1000;
const isWon = () => [...game.word].every((c) => game.guessed.has(c));

function settle() {   // called after every move
  if (game.status !== "playing") return;
  const won = isWon(), lost = game.wrong.length >= MAX_WRONG;
  if (!won && !lost) return;
  game.status = won ? "won" : "lost";
  game.finishedAt = Date.now();

  if (game.daily && game.locked) return;           // daily already played: practice only
  let bonus = 0;
  if (game.daily) { stats.lastDaily = todayStr(); bonus = 25; }
  stats.games++;
  if (won) {
    let pts = game.word.length * 10 + (MAX_WRONG - game.wrong.length) * 5
            + Math.min(stats.streak, 5) * 5
            + Math.max(0, 20 - Math.floor(elapsed() / 3))
            - (game.hintUsed ? 10 : 0);
    pts = Math.floor(Math.max(pts, 5) * (MULTIPLIER[game.difficulty] || 1.5)) + bonus;
    game.earned = pts;
    stats.wins++; stats.streak++;
    stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
    stats.score += pts;
  } else {
    stats.streak = 0;
  }
  saveStats();
}

function shake() {
  const board = document.querySelector(".board");
  board.classList.remove("shake"); void board.offsetWidth; board.classList.add("shake");
}

function afterMove(result) {
  settle();
  if (result === "wrong") shake();
  render();
  if (game.status === "won") sounds.win();
  else if (game.status === "lost") sounds.lose();
  else if (result === "wrong") sounds.wrong();
  else if (result === "correct") sounds.correct();
}

function guess(letter) {
  if (!game || game.status !== "playing") return;
  letter = letter.toUpperCase();
  if (!/^[A-Z]$/.test(letter) || game.guessed.has(letter)) return;
  game.guessed.add(letter);
  let result = "correct";
  if (!game.word.includes(letter)) { game.wrong.push(letter); result = "wrong"; }
  afterMove(result);
}

function solve(word) {
  if (!game || game.status !== "playing") return;
  word = word.trim().toUpperCase();
  if (!/^[A-Z]+$/.test(word) || game.wrong.includes(word)) return;
  let result;
  if (word === game.word) { [...word].forEach((c) => game.guessed.add(c)); result = "correct"; }
  else { game.wrong.push(word); result = "wrong"; }
  afterMove(result);
}

function useHint() {
  if (!game || game.status !== "playing" || game.hintUsed) return;
  const left = [...new Set(game.word)].filter((c) => !game.guessed.has(c));
  if (!left.length) return;
  game.guessed.add(left[Math.floor(Math.random() * left.length)]);
  game.hintUsed = true;
  afterMove("correct");
}

// ================= DRAWING =================
function render() {
  const over = game.status !== "playing";
  $("categoryTag").innerHTML = game.category + (game.daily ? ' <span class="badge">📅 Daily</span>' : "");
  $("hint").textContent = "Hint: " + game.hint;
  $("wrongCount").textContent = `${game.wrong.length} / ${MAX_WRONG}`;
  $("wrongLetters").innerHTML = game.wrong.map((l) => `<span>${l}</span>`).join("");

  $("word").innerHTML = [...game.word].map((c) => {
    if (game.guessed.has(c)) return `<div class="letter">${c}</div>`;
    if (over) return `<div class="letter revealed">${c}</div>`;
    return `<div class="letter"></div>`;
  }).join("");

  for (let i = 0; i < MAX_WRONG; i++) $("part-" + i).classList.toggle("show", i < game.wrong.length);
  document.querySelector(".gallows").classList.toggle("lost", game.status === "lost");

  document.querySelectorAll(".key").forEach((k) => {
    const l = k.dataset.letter, used = game.guessed.has(l);
    k.classList.toggle("correct", used && !game.wrong.includes(l));
    k.classList.toggle("wrong", game.wrong.includes(l));
    k.disabled = used || over;
  });

  $("hintBtn").disabled = over || game.hintUsed;
  $("solveInput").disabled = over;
  $("difficulty").value = game.difficulty;

  const msg = $("message");
  msg.className = "message";
  if (game.status === "won") {
    msg.textContent = "🎉 You got it! Well done! " +
      (game.locked ? "(daily already played today: no points)" : `+${game.earned} points`);
    msg.classList.add("win");
  } else if (game.status === "lost") {
    msg.textContent = `💀 Game over! The word was ${game.word}.`;
    msg.classList.add("lose");
  } else msg.textContent = "";

  renderStats();
  updateTimer();
}

function updateTimer() {
  if (!game) return;
  const secs = elapsed(), over = game.status !== "playing";
  $("timer").textContent = `⏱ ${Math.floor(secs)}s` +
    (over ? "" : `  ·  speed bonus +${Math.max(0, 20 - Math.floor(secs / 3))}`);
}
setInterval(() => { if (game && game.status === "playing") updateTimer(); }, 500);

// ================= SETUP =================
for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
  const btn = document.createElement("button");
  btn.className = "key"; btn.textContent = ch; btn.dataset.letter = ch;
  btn.addEventListener("click", () => guess(ch));
  $("keyboard").appendChild(btn);
}
Object.keys(WORDS).forEach((c) => {
  const o = document.createElement("option"); o.value = c; o.textContent = c; $("category").appendChild(o);
});

document.addEventListener("keydown", (e) => {
  if (["INPUT", "SELECT"].includes(e.target.tagName)) return;
  if (/^[a-zA-Z]$/.test(e.key)) guess(e.key);
  else if (e.key === "Enter" && game.status !== "playing") newGame(false);
});

$("newGame").addEventListener("click", () => newGame(false));
$("dailyBtn").addEventListener("click", () => newGame(true));
$("difficulty").addEventListener("change", () => newGame(false));
$("category").addEventListener("change", () => newGame(false));
$("hintBtn").addEventListener("click", useHint);
$("solveForm").addEventListener("submit", (e) => { e.preventDefault(); solve($("solveInput").value); $("solveInput").value = ""; });
$("muteBtn").textContent = muted ? "🔇" : "🔊";
$("muteBtn").addEventListener("click", () => {
  muted = !muted;
  try { localStorage.setItem("muted", muted ? "1" : "0"); } catch (e) {}
  $("muteBtn").textContent = muted ? "🔇" : "🔊";
  if (!muted) sounds.correct();
});
$("resetStats").addEventListener("click", () => {
  if (confirm("Erase your saved score and streak?")) { stats = Object.assign({}, EMPTY_STATS); saveStats(); renderStats(); }
});

newGame(false);
