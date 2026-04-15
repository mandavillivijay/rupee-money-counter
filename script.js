const LEVELS = [
  { label: "Level 1 — Coins", denominations: [1,2,5,10], targets: [3,5,7,8,11,13,15,17] },
  { label: "Level 2 — Small notes", denominations: [1,2,5,10,20,50], targets: [25,30,35,42,47,55,60,75] },
  { label: "Level 3 — Bigger notes", denominations: [1,2,5,10,20,50,100], targets: [75,85,105,120,135,150,175,200] },
  { label: "Level 4 — All notes", denominations: [2,5,10,20,50,100,500], targets: [125,250,350,450,550,600,750,1000] }
];

const DENOM_META = {
  1: { type: "coin", cssClass: "coin-1", label: "₹1" },
  2: { type: "coin", cssClass: "coin-2", label: "₹2" },
  5: { type: "coin", cssClass: "coin-5", label: "₹5" },
  10: { type: "coin", cssClass: "coin-10", label: "₹10" },
  20: { type: "note", cssClass: "note-20", label: "₹20" },
  50: { type: "note", cssClass: "note-50", label: "₹50" },
  100: { type: "note", cssClass: "note-100", label: "₹100" },
  500: { type: "note", cssClass: "note-500", label: "₹500" }
};

let currentLevel = 0;
let questionIndex = 0;
let shuffledTargets = [];
let target = 0;
let basket = [];
let score = []; 
let answered = false;

// Audio context stuff for a cute pop
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playPop() {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(600, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.1);
  gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.1);
}

function shuffle(array) {
  let currentIndex = array.length, randomIndex;
  while (currentIndex !== 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
  }
  return array;
}

function initLevel() {
  shuffledTargets = shuffle([...LEVELS[currentLevel].targets]);
  questionIndex = 0;
  score = [];
  startQuestion();
}

function startQuestion() {
  if (questionIndex >= 8) {
    const passCount = score.filter(s => s).length;
    if (passCount >= Math.floor(0.7 * 8)) {
      if (currentLevel < LEVELS.length - 1) {
        alert(`🌟 AMAZING! You passed Level ${currentLevel + 1}! 🌟`);
        currentLevel++;
      } else {
        alert(`🏆 YOU WIN! YOU PASSED ALL LEVELS! 🏆`);
        currentLevel = 0;
      }
    } else {
      alert(`You got ${passCount}/8. You need at least 6 to pass. Let's try again!`);
    }
    initLevel();
    return;
  }

  target = shuffledTargets[questionIndex];
  basket = [];
  answered = false;

  document.getElementById("target-amount").textContent = `₹${target}`;
  document.getElementById("level-badge").textContent = LEVELS[currentLevel].label;
  
  const status = document.getElementById("status-bar");
  status.className = "status-need";
  status.classList.remove("shake");
  
  document.getElementById("next-btn").style.display = "none";
  document.getElementById("check-btn").style.display = "block";
  document.getElementById("clear-btn").style.display = "block";

  renderTray();
  renderBasket();
  updateTotals();
  renderScorePips();
  clearConfetti();
}

function renderScorePips() {
  const row = document.getElementById("score-row");
  row.innerHTML = "";
  for (let i = 0; i < 8; i++) {
    const pip = document.createElement("div");
    pip.className = "score-pip";
    if (i < score.length) {
      pip.classList.add(score[i] ? "correct" : "wrong");
    }
    row.appendChild(pip);
  }
}

function renderTray() {
  const tray = document.getElementById("coin-tray");
  tray.innerHTML = "";
  LEVELS[currentLevel].denominations.forEach(d => {
    const meta = DENOM_META[d];
    const btn = document.createElement("div");
    btn.className = `coin-btn ${meta.cssClass}`;
    if (meta.type === "note") btn.classList.add("note-btn");
    btn.textContent = meta.label;
    btn.onclick = () => addToBasket(d);
    tray.appendChild(btn);
  });
}

function renderBasket() {
  const bDiv = document.getElementById("basket");
  let emptyMsg = document.getElementById("basket-empty");
  
  Array.from(bDiv.children).forEach(child => {
    if (child.id !== 'basket-empty') bDiv.removeChild(child);
  });

  if (basket.length === 0) {
    emptyMsg.style.display = "block";
    bDiv.style.background = "white";
  } else {
    emptyMsg.style.display = "none";
    bDiv.style.background = "#F0F8FF";
    basket.forEach((d, idx) => {
      const meta = DENOM_META[d];
      const el = document.createElement("div");
      el.className = `coin-btn basket-item ${meta.cssClass}`;
      if (meta.type === "note") el.classList.add("note-btn");
      el.textContent = meta.label;
      el.onclick = () => removeFromBasket(idx);
      bDiv.appendChild(el);
    });
  }
}

function addToBasket(denom) {
  if (answered) return;
  playPop();
  basket.push(denom);
  renderBasket();
  updateTotals();
}

function removeFromBasket(index) {
  if (answered) return;
  basket.splice(index, 1);
  renderBasket();
  updateTotals();
}

function clearBasket() {
  if (answered) return;
  basket = [];
  renderBasket();
  updateTotals();
}

function updateTotals() {
  const currentTotal = basket.reduce((a, b) => a + b, 0);
  const currentTotalEl = document.getElementById("current-total");
  currentTotalEl.textContent = `₹${currentTotal}`;
  
  currentTotalEl.style.transform = "scale(1.2)";
  currentTotalEl.style.display = "inline-block";
  setTimeout(() => currentTotalEl.style.transform = "scale(1)", 150);

  const diffText = document.getElementById("diff-text");
  const statusBar = document.getElementById("status-bar");
  
  if (answered) return; 

  const diff = target - currentTotal;
  
  if (diff > 0) {
    diffText.textContent = `Need ₹${diff} more`;
    statusBar.className = "status-need";
  } else if (diff === 0) {
    diffText.textContent = `Perfect! Check Answer!`;
    statusBar.className = "status-perfect";
  } else {
    diffText.textContent = `Too much by ₹${Math.abs(diff)}`;
    statusBar.className = "status-over";
  }
}

function checkAnswer() {
  if (answered) return;
  const currentTotal = basket.reduce((a, b) => a + b, 0);
  
  answered = true;
  document.getElementById("check-btn").style.display = "none";
  document.getElementById("clear-btn").style.display = "none";
  document.getElementById("next-btn").style.display = "block";
  
  const status = document.getElementById("status-bar");
  const diffText = document.getElementById("diff-text");

  status.classList.remove("shake");

  if (currentTotal === target) {
    status.className = "status-perfect";
    diffText.innerHTML = "🥳 EXACTLY RIGHT! 🎉";
    score.push(true);
    triggerConfetti();
  } else {
    status.className = "status-over shake";
    diffText.innerHTML = `Oops! Needed ₹${target}.`;
    score.push(false);
    
    // Quick re-trigger of shake animation
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        status.classList.add("shake");
      });
    });
  }
  
  renderScorePips();
}

function nextQuestion() {
  questionIndex++;
  startQuestion();
}

function triggerConfetti() {
  const container = document.getElementById('confetti-container');
  const colors = ['#f44336', '#e91e63', '#9c27b0', '#673ab7', '#3f51b5', '#2196f3', '#4caf50', '#ffeb3b', '#ff9800'];
  for(let i=0; i<60; i++) {
    const conf = document.createElement('div');
    conf.style.position = 'absolute';
    conf.style.width = Math.random() * 12 + 6 + 'px';
    conf.style.height = Math.random() * 12 + 6 + 'px';
    conf.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    conf.style.left = '50%';
    conf.style.top = '50%';
    conf.style.borderRadius = Math.random() > 0.5 ? '50%' : '0';
    conf.style.opacity = 1;
    container.appendChild(conf);

    const angle = Math.random() * Math.PI * 2;
    const velocity = 5 + Math.random() * 20;
    let dx = Math.cos(angle) * velocity;
    let dy = Math.sin(angle) * velocity - 10;

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    
    let time = 0;
    const animate = () => {
      time += 1;
      dy += 0.5; // gravity
      x += dx;
      y += dy;
      conf.style.transform = `translate(${x - window.innerWidth/2}px, ${y - window.innerHeight/2}px) rotate(${time * 5}deg)`;
      conf.style.opacity = 1 - (time/100);
      if (time < 100) {
        requestAnimationFrame(animate);
      } else {
        conf.remove();
      }
    };
    requestAnimationFrame(animate);
  }
}

function clearConfetti() {
  document.getElementById('confetti-container').innerHTML = '';
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("clear-btn").addEventListener("click", clearBasket);
  document.getElementById("check-btn").addEventListener("click", checkAnswer);
  document.getElementById("next-btn").addEventListener("click", nextQuestion);
  initLevel();
});
