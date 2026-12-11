const OPPONENTS = [
  { name: "Sunday League FC", rating: 58, winReward: 120, drawReward: 50, lossReward: 25 },
  { name: "Metro United", rating: 72, winReward: 250, drawReward: 100, lossReward: 40 },
  { name: "Royal Madridistas", rating: 86, winReward: 500, drawReward: 200, lossReward: 75 }
];

const MARKET_PLAYERS = [
  { id: 101, name: "Leo Vance", pos: "FWD", ovr: 68, pace: 72, shot: 70, price: 150 },
  { id: 102, name: "Mateo Silva", pos: "MID", ovr: 71, pace: 70, shot: 68, price: 200 },
  { id: 103, name: "Dante Brooks", pos: "DEF", ovr: 73, pace: 66, shot: 55, price: 220 },
  { id: 104, name: "Hugo Becker", pos: "GK", ovr: 75, pace: 50, shot: 40, price: 240 },
  { id: 105, name: "Kai Tanaka", pos: "MID", ovr: 80, pace: 82, shot: 79, price: 420 },
  { id: 106, name: "Viktor Novak", pos: "DEF", ovr: 82, pace: 76, shot: 62, price: 460 },
  { id: 107, name: "Rafael Costa", pos: "FWD", ovr: 85, pace: 88, shot: 87, price: 650 },
  { id: 108, name: "Luka Moretti", pos: "GK", ovr: 88, pace: 58, shot: 45, price: 720 },
  { id: 109, name: "Kylian Mercer", pos: "FWD", ovr: 92, pace: 95, shot: 93, price: 1100 }
];

let state = {
  coins: 250,
  wins: 0,
  draws: 0,
  losses: 0,
  ownedIds: [],
  squad: [
    { id: 1, name: "Sam Carter", pos: "GK", ovr: 58, pace: 45, shot: 35 },
    { id: 2, name: "Benny Cole", pos: "DEF", ovr: 60, pace: 58, shot: 48 },
    { id: 3, name: "Toby Grant", pos: "MID", ovr: 61, pace: 62, shot: 59 },
    { id: 4, name: "Alex Reed", pos: "MID", ovr: 60, pace: 61, shot: 58 },
    { id: 5, name: "Noah Diaz", pos: "FWD", ovr: 61, pace: 65, shot: 63 }
  ]
};

let matchRunning = false;
let ballPos = { x: 380, y: 210, vx: 2.5, vy: 1.8 };

const canvas = document.getElementById("pitch-canvas");
const ctx = canvas.getContext("2d");

function saveGame() {
  localStorage.setItem("pocketStrikerSave", JSON.stringify(state));
}

function loadGame() {
  const saved = localStorage.getItem("pocketStrikerSave");
  if (saved) {
    try {
      state = JSON.parse(saved);
    } catch (e) {
      console.error("Failed to parse save data", e);
    }
  }
}

function getTeamRating() {
  const sum = state.squad.reduce((acc, p) => acc + p.ovr, 0);
  return Math.round(sum / state.squad.length);
}

function updateHeader() {
  document.getElementById("coin-display").textContent = state.coins;
  document.getElementById("rating-display").textContent = getTeamRating();
  document.getElementById("record-display").textContent = `${state.wins}W - ${state.draws}D - ${state.losses}L`;
}

function renderSquad() {
  const grid = document.getElementById("squad-grid");
  grid.innerHTML = "";
  state.squad.forEach((p) => {
    const card = document.createElement("div");
    card.className = "player-card";
    card.innerHTML = `
      <div class="card-top">
        <span class="pos-badge">${p.pos}</span>
        <span class="ovr-badge">OVR ${p.ovr}</span>
      </div>
      <div class="player-name">${p.name}</div>
      <div class="player-stats">
        <span>PAC: ${p.pace}</span>
        <span>SHO: ${p.shot}</span>
      </div>
    `;
    grid.appendChild(card);
  });
}

function renderMarket() {
  const grid = document.getElementById("market-grid");
  grid.innerHTML = "";
  MARKET_PLAYERS.forEach((p) => {
    const isOwned = state.ownedIds.includes(p.id);
    const canAfford = state.coins >= p.price;
    const card = document.createElement("div");
    card.className = "player-card";
    card.innerHTML = `
      <div class="card-top">
        <span class="pos-badge">${p.pos}</span>
        <span class="ovr-badge">OVR ${p.ovr}</span>
      </div>
      <div class="player-name">${p.name}</div>
      <div class="player-stats">
        <span>PAC: ${p.pace}</span>
        <span>SHO: ${p.shot}</span>
      </div>
      <button class="buy-btn" ${isOwned || !canAfford ? "disabled" : ""} data-id="${p.id}">
        ${isOwned ? "Signed" : `Sign for ${p.price} Coins`}
      </button>
    `;
    grid.appendChild(card);
  });

  grid.querySelectorAll(".buy-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.getAttribute("data-id"));
      buyPlayer(id);
    });
  });
}

function buyPlayer(id) {
  const player = MARKET_PLAYERS.find((p) => p.id === id);
  if (!player || state.coins < player.price || state.ownedIds.includes(id)) return;

  // Find lowest-rated player matching position (or lowest overall if none match)
  let targetIndex = -1;
  let lowestOvr = 999;
  state.squad.forEach((p, idx) => {
    if (p.pos === player.pos && p.ovr < lowestOvr) {
      lowestOvr = p.ovr;
      targetIndex = idx;
    }
  });

  if (targetIndex === -1) {
    state.squad.forEach((p, idx) => {
      if (p.ovr < lowestOvr) {
        lowestOvr = p.ovr;
        targetIndex = idx;
      }
    });
  }

  state.coins -= player.price;
  state.ownedIds.push(player.id);
  state.squad[targetIndex] = { ...player };

  saveGame();
  refreshUI();
  logEvent(`Signed ${player.name} (${player.pos}, OVR ${player.ovr}) for ${player.price} coins!`);
}

function logEvent(text) {
  const log = document.getElementById("match-log");
  const li = document.createElement("li");
  li.textContent = text;
  log.prepend(li);
}

function drawPitch() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Grass stripes
  ctx.fillStyle = "#16a34a";
  for (let i = 0; i < canvas.width; i += 95) {
    if ((i / 95) % 2 === 0) ctx.fillRect(i, 0, 95, canvas.height);
  }

  // Pitch lines
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 3;
  ctx.strokeRect(15, 15, canvas.width - 30, canvas.height - 30);

  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 15);
  ctx.lineTo(canvas.width / 2, canvas.height - 15);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 55, 0, Math.PI * 2);
  ctx.stroke();

  // Penalty boxes
  ctx.strokeRect(15, canvas.height / 2 - 90, 95, 180);
  ctx.strokeRect(canvas.width - 110, canvas.height / 2 - 90, 95, 180);

  // Player dots (Blue = Home, Red = Away)
  const homeCoords = [
    [55, 210], [180, 110], [180, 310], [320, 150], [320, 270]
  ];
  const awayCoords = [
    [705, 210], [580, 110], [580, 310], [440, 150], [440, 270]
  ];

  homeCoords.forEach(([x, y]) => {
    const jitterX = matchRunning ? (Math.random() - 0.5) * 14 : 0;
    const jitterY = matchRunning ? (Math.random() - 0.5) * 14 : 0;
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(x + jitterX, y + jitterY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  awayCoords.forEach(([x, y]) => {
    const jitterX = matchRunning ? (Math.random() - 0.5) * 14 : 0;
    const jitterY = matchRunning ? (Math.random() - 0.5) * 14 : 0;
    ctx.fillStyle = "#f43f5e";
    ctx.beginPath();
    ctx.arc(x + jitterX, y + jitterY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Ball
  if (matchRunning) {
    ballPos.x += ballPos.vx * 3;
    ballPos.y += ballPos.vy * 3;
    if (ballPos.x < 40 || ballPos.x > canvas.width - 40) ballPos.vx *= -1;
    if (ballPos.y < 30 || ballPos.y > canvas.height - 30) ballPos.vy *= -1;
  }

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(ballPos.x, ballPos.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function startMatch() {
  if (matchRunning) return;
  matchRunning = true;

  const oppIdx = Number(document.getElementById("opponent-select").value);
  const opponent = OPPONENTS[oppIdx];
  const myRating = getTeamRating();

  document.getElementById("away-team-name").textContent = opponent.name;
  document.getElementById("start-match-btn").disabled = true;
  document.getElementById("opponent-select").disabled = true;
  document.getElementById("match-status").textContent = "Live";

  let minute = 0;
  let homeGoals = 0;
  let awayGoals = 0;

  document.getElementById("home-score").textContent = "0";
  document.getElementById("away-score").textContent = "0";
  document.getElementById("match-log").innerHTML = "";
  logEvent(`Kick off against ${opponent.name} (OVR ${opponent.rating})!`);

  const animTimer = setInterval(drawPitch, 60);

  const matchTimer = setInterval(() => {
    minute += 3;
    document.getElementById("match-minute").textContent = `${minute}'`;

    // Goal probability scaled by team rating vs opponent rating
    const ratingDiff = myRating - opponent.rating;
    const homeChance = Math.max(0.03, Math.min(0.22, 0.08 + ratingDiff * 0.004));
    const awayChance = Math.max(0.03, Math.min(0.22, 0.08 - ratingDiff * 0.004));

    if (Math.random() < homeChance) {
      homeGoals++;
      document.getElementById("home-score").textContent = homeGoals;
      const scorer = state.squad[Math.floor(Math.random() * 4) + 1];
      logEvent(`${minute}' GOAL! ${scorer.name} scores for Your Club!`);
    } else if (Math.random() < awayChance) {
      awayGoals++;
      document.getElementById("away-score").textContent = awayGoals;
      logEvent(`${minute}' Goal for ${opponent.name}.`);
    }

    if (minute >= 90) {
      clearInterval(matchTimer);
      clearInterval(animTimer);
      matchRunning = false;
      drawPitch();

      let reward = 0;
      let outcomeText = "";
      if (homeGoals > awayGoals) {
        state.wins++;
        reward = opponent.winReward;
        outcomeText = `Full Time! You won ${homeGoals}-${awayGoals} and earned +${reward} coins!`;
      } else if (homeGoals === awayGoals) {
        state.draws++;
        reward = opponent.drawReward;
        outcomeText = `Full Time! Draw ${homeGoals}-${awayGoals}. You earned +${reward} coins.`;
      } else {
        state.losses++;
        reward = opponent.lossReward;
        outcomeText = `Full Time! Lost ${homeGoals}-${awayGoals}. Match participation reward: +${reward} coins.`;
      }

      state.coins += reward;
      saveGame();
      refreshUI();

      document.getElementById("match-status").textContent = "Full Time";
      document.getElementById("start-match-btn").disabled = false;
      document.getElementById("opponent-select").disabled = false;
      logEvent(outcomeText);
    }
  }, 220);
}

function refreshUI() {
  updateHeader();
  renderSquad();
  renderMarket();
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.getAttribute("data-tab")).classList.add("active");
  });
});

document.getElementById("start-match-btn").addEventListener("click", startMatch);

loadGame();
refreshUI();
drawPitch();
