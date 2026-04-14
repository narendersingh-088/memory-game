const THEMES = {
  animals: ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐙','🦋','🐬','🦄'],
  space:   ['🚀','🌙','⭐','🪐','🌌','☄️','🛸','🌟','🌏','🔭','👾','🌠','🪂','🛰️','🌞','🌜','💫','🌈'],
  food:    ['🍕','🍔','🌮','🍜','🍣','🍩','🍦','🧁','🍓','🍇','🍉','🥑','🌽','🍋','🥐','🍫','🧇','🥞'],
  nature:  ['🌸','🌿','🍀','🌻','🌊','🍂','🌵','🍄','🌺','🌾','🦋','🌴','🍁','🌷','🌱','🎋','🦜','🌍'],
};

const DIFFICULTIES = {
  easy:   { cols: 4, pairs: 8,  baseScore: 100, timeBonus: 5  },
  medium: { cols: 5, pairs: 10, baseScore: 150, timeBonus: 8  },
  hard:   { cols: 6, pairs: 18, baseScore: 200, timeBonus: 12 },
};

let difficulty = 'easy';
let theme = 'animals';
let cards = [];
let flipped = [];
let matched = 0;
let score = 0;
let moves = 0;
let combo = 0;
let timerEl, scoreEl, movesEl, comboEl, comboBadge, grid;
let seconds = 0;
let timerInterval = null;
let locked = false;
let gameActive = false;

function init() {
  timerEl    = document.getElementById('timer');
  scoreEl    = document.getElementById('score');
  movesEl    = document.getElementById('moves');
  comboEl    = document.getElementById('combo');
  comboBadge = document.getElementById('combo-badge');
  grid       = document.getElementById('grid');

  document.querySelectorAll('.diff-btn').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('.diff-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      difficulty = b.dataset.diff;
    });
  });

  document.querySelectorAll('.theme-btn').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('.theme-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      theme = b.dataset.theme;
    });
  });

  updateBestStrip();
}

function startGame() {
  document.getElementById('win-overlay').classList.remove('show');
  stopTimer();
  flipped = []; matched = 0; score = 0; moves = 0; combo = 0; seconds = 0; locked = false; gameActive = false;
  scoreEl.textContent = '0';
  movesEl.textContent = '0';
  comboEl.textContent = '×1';
  timerEl.textContent = '0:00';
  timerEl.classList.remove('warning');
  comboBadge.classList.remove('show');

  const cfg = DIFFICULTIES[difficulty];
  const emojis = [...THEMES[theme]].slice(0, cfg.pairs);
  cards = shuffle([...emojis, ...emojis]);

  grid.className = `cols-${cfg.cols}`;
  grid.innerHTML = '';

  cards.forEach((emoji, i) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.index = i;
    card.dataset.emoji = emoji;
    card.innerHTML = `<div class="card-inner"><div class="card-face card-back"></div><div class="card-face card-front">${emoji}</div></div>`;
    card.addEventListener('click', () => flipCard(card));
    grid.appendChild(card);
  });
}

function flipCard(card) {
  if (!gameActive) { gameActive = true; startTimer(); }
  if (locked || card.classList.contains('flipped') || card.classList.contains('matched')) return;
  if (flipped.length >= 2) return;

  card.classList.add('flipped');
  flipped.push(card);

  if (flipped.length === 2) {
    locked = true;
    moves++;
    movesEl.textContent = moves;
    setTimeout(checkMatch, 700);
  }
}

function checkMatch() {
  const [a, b] = flipped;
  if (a.dataset.emoji === b.dataset.emoji) {
    a.classList.add('matched');
    b.classList.add('matched');
    matched += 2;
    combo++;
    const mult = Math.min(combo, 5);
    const cfg = DIFFICULTIES[difficulty];
    const earned = cfg.baseScore * mult;
    score += earned;
    scoreEl.textContent = score;
    comboEl.textContent = `×${mult}`;
    if (combo >= 2) showComboBadge(`×${mult} COMBO!`);
    showScoreFloat(a, `+${earned}`);
    if (matched === cards.length) setTimeout(winGame, 400);
  } else {
    combo = 0;
    comboEl.textContent = '×1';
    a.classList.add('wrong'); b.classList.add('wrong');
    setTimeout(() => {
      a.classList.remove('flipped', 'wrong');
      b.classList.remove('flipped', 'wrong');
    }, 400);
  }
  flipped = [];
  locked = false;
}

function showComboBadge(text) {
  comboBadge.textContent = text;
  comboBadge.classList.remove('show');
  void comboBadge.offsetWidth;
  comboBadge.classList.add('show');
  setTimeout(() => comboBadge.classList.remove('show'), 1400);
}

function showScoreFloat(card, text) {
  const rect = card.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'score-float';
  el.textContent = text;
  el.style.left = rect.left + rect.width / 2 - 20 + 'px';
  el.style.top  = rect.top + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 900);
}

function startTimer() {
  timerInterval = setInterval(() => {
    seconds++;
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    timerEl.textContent = `${m}:${s.toString().padStart(2, '0')}`;
    if (seconds >= 90) timerEl.classList.add('warning');
  }, 1000);
}

function stopTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
}

function winGame() {
  stopTimer();
  const cfg = DIFFICULTIES[difficulty];
  const timeBonus = Math.max(0, (120 - seconds) * cfg.timeBonus);
  score += timeBonus;
  scoreEl.textContent = score;
  saveBest(difficulty, score);
  updateBestStrip();

  const m = Math.floor(seconds / 60), s = seconds % 60;
  document.getElementById('win-stats').innerHTML =
    `Time: <b>${m}:${s.toString().padStart(2, '0')}</b> &nbsp;|&nbsp; Moves: <b>${moves}</b><br>Score: <b>${score}</b> (incl. +${timeBonus} time bonus)`;

  setTimeout(() => {
    document.getElementById('win-overlay').classList.add('show');
    launchConfetti();
  }, 300);
}

function saveBest(diff, val) {
  const key = `memgame_best_${diff}`;
  const prev = parseInt(localStorage.getItem(key)) || 0;
  if (val > prev) localStorage.setItem(key, val);
}

function getBest(diff) {
  return localStorage.getItem(`memgame_best_${diff}`) || '—';
}

function updateBestStrip() {
  document.getElementById('b-easy').textContent = getBest('easy');
  document.getElementById('b-med').textContent  = getBest('medium');
  document.getElementById('b-hard').textContent = getBest('hard');
}

function showBest() {
  updateBestStrip();
  document.getElementById('best-strip').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function launchConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const pieces = Array.from({ length: 140 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * -canvas.height,
    w: Math.random() * 10 + 5,
    h: Math.random() * 6 + 3,
    color: ['#7c3aed','#06b6d4','#f59e0b','#10b981','#ef4444','#fff'][Math.floor(Math.random() * 6)],
    rot: Math.random() * 360,
    vx: (Math.random() - 0.5) * 4,
    vy: Math.random() * 4 + 2,
    vr: (Math.random() - 0.5) * 8,
  }));

  let frame;
  let elapsed = 0;

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot * Math.PI / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
      p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.vy += 0.08;
    });
    elapsed++;
    if (elapsed < 180) frame = requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  cancelAnimationFrame(frame);
  draw();
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

init();
startGame();