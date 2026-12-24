const spaceship = document.getElementById("spaceship");
const gameArea = document.getElementById("game-area");
const heroSection = document.getElementById("container-foreground-hs-img");
const bestTimeElement = document.getElementById("best-time");
const timerElement = document.getElementById("timer");
const hintElement = document.getElementById("game-hint");

const CAPTION_RULES = {
  risk: [
    {
      max: 735,
      text: "Calculated gambles and bold decisions-can you take the Risk?"
    },
    {
      max: 1200,
      text: "A thrilling card game of gambles and strategy. Each turn, pick the right card, hit or stand, and balance nerve with tactics. Will you take the Risk?"
    },
    {
      max: Infinity,
      text: "The ultimate playing card game of calculated gambles and bold decisions. Players face a thrilling dilemma each turn: select the right card and decide whether to hit or stand, balancing strategy and nerve in a game where every move could lead to triumph or disaster. Are you ready to take the Risk?"
    }
  ],
  squared: [
    {
      max: 970,
      text: "Squared reimagines Tic-Tac-Toe on a 5x5 grid. Race to form the ultimate square with strategy and quick thinking!"
    },
    {
      max: 1390,
      text: "Rethink Tic-Tac-Toe on a 5x5 grid! Squared challenges players to drop X's and O's, racing to form the ultimate square. Quick thinking and strategy are key in this electrifying twist on a classic game."
    },
    {
      max: Infinity,
      text: "Get ready to rethink Tic-Tac-Toe! Played on a vibrant 5x5 grid, Squared challenges players to drop X's and O's in a thrilling race to form the ultimate square. With each turn, the stakes rise, demanding quick thinking, sharp strategy, and a dash of cunning. Get ready for an electrifying twist on a beloved classic-victory has never been this satisfying!"
    }
  ],
  employee216: [
    {
      max: 970,
      text: "In this thrilling short film, Employee 216's normal day turns into a spine-chilling mystery, with tension rising at every click!"
    },
    {
      max: 1390,
      text: "Brace yourself for a spine-tingling short film! Employee 216, absorbed in their office work, begins noticing strange occurrences. What starts as a normal day spirals into a mind-bending mystery, with tension building at every click."
    },
    {
      max: Infinity,
      text: "Brace yourself for a spine-tingling ride in this thrilling short film! Watch as Employee 216, completely absorbed in their office assignment, suddenly begins to notice strange and unnerving occurrences around the office. What starts as a routine day quickly spirals into a mind-bending mystery, and the tension keeps building with every click of the mouse."
    }
  ],
  solitaire: [
    {
      max: 970,
      text: "Modern Solitaire-relax, reset, and shuffle your way to victory!"
    },
    {
      max: 1390,
      text: "Solitaire with a modern twist! Enjoy smooth gameplay, reset the board anytime, and challenge yourself with every shuffle."
    },
    {
      max: Infinity,
      text: "A fresh twist on the classic card game! Experience the timeless challenge of Solitaire with a sleek, modern design and smooth gameplay. Whether you're relaxing or testing your skills, this fully functioning version lets you reset the board and dive right back into the action. Simple yet addictive, it's the perfect way to unwind, and every shuffle brings a new opportunity to strategize and win!"
    }
  ],
  spaceshooter: [
    {
      max: 870,
      text: "Space shooter action-dodge, upgrade, and save the galaxy!"
    },
    {
      max: 1470,
      text: "Embark on a thrilling space adventure with a modern twist on the classic Galaga! Face waves of enemies, dodge attacks, and unleash powerful upgrades to save the galaxy."
    },
    {
      max: Infinity,
      text: "Blast off into an exhilarating space adventure! Inspired by the classic Galaga, this space shooter brings a fresh, modern twist with stunning graphics and intense action. Face waves of enemies, dodge relentless attacks, and unleash powerful upgrades as you race to save the galaxy. Every level escalates the excitement, challenging your reflexes and strategy-are you ready to take on the challenge and become the ultimate space hero?"
    }
  ]
};

const CAPTION_TARGETS = {
  risk: "#risk-caption .caption-text",
  squared: "#squared-caption .caption-text",
  employee216: "#employee-216-caption .caption-text",
  solitaire: "#solitaire-caption .caption-text",
  spaceshooter: "#space-shooter-caption .caption-text"
};

const GAME_CONFIG = {
  initialSpawnRate: 1000, // ms between asteroids at the start of a run
  spawnRateDecrement: 50, // ms taken off the spawn gap after each asteroid during a run
  asteroidSize: 40,
  shipHitRadius: 14, // smaller than the 50px sprite so near misses feel fair
  shipHitOffsetY: -6, // the triangle sits slightly above the centre of its box
  maxFrameMs: 100, // one long frame (tab switch, jank) never adds more than this
  difficultyRampSec: 50, // asteroid speed goes up by 1x for every 50 s survived
  maxDifficulty: 3,
  invincibleDurationMs: 3000,
  respawnDelayMs: 3000,
  newBestFlashMs: 2500,
  maxAsteroids: 40,
  maxAsteroidsLowPower: 12,
  storageKey: "bestTime"
};

// Speeds are in px per second, so the game plays the same at 60 Hz and 144 Hz.
const BREAKPOINTS = [
  { max: 400, minSpawnRate: 500, minSpeed: 120, maxSpeed: 480 },
  { max: 500, minSpawnRate: 400, minSpeed: 120, maxSpeed: 480 },
  { max: 600, minSpawnRate: 300, minSpeed: 120, maxSpeed: 480 },
  { max: 800, minSpawnRate: 200, minSpeed: 180, maxSpeed: 540 },
  { max: 1200, minSpawnRate: 150, minSpeed: 300, maxSpeed: 900 },
  { max: Infinity, minSpawnRate: 50, minSpeed: 600, maxSpeed: 1200 }
];

const isTouchDevice = window.matchMedia("(hover: none), (pointer: coarse)").matches;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// navigator.connection and deviceMemory are Chromium-only; elsewhere these stay false.
const connection = navigator.connection || {};
// Data saver or a 2G connection: don't stream project videos unless the visitor asks.
// ("3g" is left out on purpose: Chrome reports it on plenty of ordinary connections.)
const saveNetwork = Boolean(connection.saveData) || /2g/.test(connection.effectiveType || "");
// Low-end hardware (or data saver): lighter effects, fewer asteroids.
const lowPowerDevice =
  Boolean(connection.saveData) ||
  (navigator.deviceMemory !== undefined && navigator.deviceMemory <= 2) ||
  (navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency <= 2);

const BIO_SHORT_LINES = [
  "Step into the ring-virtually, of course. No broken noses, just broken strategies.",
  "No helmets required-just bring your curiosity and maybe a snack."
];

const state = {
  // "game": playable with a mouse. "decor": touch screens, asteroids only.
  // "off": reduced motion, nothing moves.
  mode: "game",
  // "idle" until the first mouse move, then "playing" and "respawning" after a hit.
  phase: "idle",
  x: window.innerWidth / 2,
  y: window.innerHeight / 2,
  asteroids: [],
  lastFrame: null,
  spawnClockMs: 0,
  spawnRate: GAME_CONFIG.initialSpawnRate,
  minSpawnRate: 300,
  asteroidMinSpeed: 300,
  asteroidMaxSpeed: 600,
  runMs: 0,
  shownSeconds: -1,
  invincibleMs: 0,
  respawnMs: 0,
  heroInView: true,
  heroVisible: true,
  loopRunning: false,
  maxAsteroids: GAME_CONFIG.maxAsteroids,
  newBestUntil: 0,
  bestTime: loadBestTime()
};

function loadBestTime() {
  try {
    const saved = Number.parseInt(localStorage.getItem(GAME_CONFIG.storageKey) || "0", 10);
    return Number.isFinite(saved) && saved > 0 ? saved : 0;
  } catch {
    return 0; // storage blocked (private browsing, strict privacy settings)
  }
}

function saveBestTime(seconds) {
  try {
    localStorage.setItem(GAME_CONFIG.storageKey, String(seconds));
  } catch {
    // Not being able to save a high score shouldn't break the page.
  }
}

function pickBreakpoint(width) {
  return BREAKPOINTS.find((bp) => width <= bp.max);
}

function updateDifficultyByViewport() {
  const bp = pickBreakpoint(window.innerWidth);
  // Half as many asteroids at peak on low-power devices.
  state.minSpawnRate = bp.minSpawnRate * (lowPowerDevice ? 2 : 1);
  state.asteroidMinSpeed = bp.minSpeed;
  state.asteroidMaxSpeed = bp.maxSpeed;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function formatClock(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = String(totalSeconds % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

function runSeconds() {
  return Math.floor(state.runMs / 1000);
}

function isPaused() {
  return document.hidden || !state.heroInView;
}

function renderHud() {
  const seconds = runSeconds();
  state.shownSeconds = seconds;
  bestTimeElement.textContent = `Best ${state.bestTime > 0 ? formatClock(state.bestTime) : "--:--"}`;
  timerElement.textContent = `Time ${formatClock(seconds)}`;
  // Light up the clock once this run is beating the saved record.
  timerElement.classList.toggle("is-record", state.bestTime > 0 && seconds > state.bestTime);
}

function hintText() {
  if (performance.now() < state.newBestUntil) return "New best!";
  if (state.phase === "idle") return "Move mouse to play";
  if (state.phase === "playing" && isPaused()) return "Paused";
  return "";
}

function renderHint() {
  const text = hintText();
  if (hintElement.textContent === text) return;
  hintElement.textContent = text;
  hintElement.classList.toggle("is-new-best", text === "New best!");
}

function updatePlayerPosition() {
  if (!spaceship) return;
  spaceship.style.left = `${state.x}px`;
  spaceship.style.top = `${state.y}px`;
}

function onMouseMove(event) {
  state.x = event.clientX;
  state.y = event.clientY;
  updatePlayerPosition();
  wakeLoop();

  if (state.phase === "idle" && !isPaused()) startRun();
}

function startRun() {
  state.phase = "playing";
  state.runMs = 0;
  state.spawnRate = GAME_CONFIG.initialSpawnRate;
  renderHud();
}

function difficultyMultiplier() {
  const ramp = 1 + runSeconds() / GAME_CONFIG.difficultyRampSec;
  return Math.min(ramp, GAME_CONFIG.maxDifficulty);
}

// A plain 2D translate on purpose. translate3d (or will-change) would give every asteroid
// its own GPU layer, and creating and dropping those layers once a second made the
// see-through text boxes in front of them flicker.
function placeAsteroid(asteroid) {
  asteroid.element.style.transform = `translate(${asteroid.x}px, ${asteroid.y}px)`;
}

function createAsteroid(multiplier) {
  const size = GAME_CONFIG.asteroidSize;
  const element = document.createElement("div");
  element.className = "asteroid";
  gameArea.appendChild(element);

  const baseSpeed =
    Math.random() * (state.asteroidMaxSpeed - state.asteroidMinSpeed) + state.asteroidMinSpeed;

  const asteroid = {
    element,
    x: Math.random() * Math.max(gameArea.clientWidth - size, 0),
    y: -size - 10,
    speed: baseSpeed * multiplier
  };
  placeAsteroid(asteroid);
  state.asteroids.push(asteroid);
}

function moveAsteroids(dtSeconds) {
  const floor = gameArea.clientHeight;

  state.asteroids = state.asteroids.filter((asteroid) => {
    asteroid.y += asteroid.speed * dtSeconds;
    if (asteroid.y > floor) {
      asteroid.element.remove();
      return false;
    }
    placeAsteroid(asteroid);
    return true;
  });
}

function canSpawn() {
  if (state.mode === "off" || isPaused()) return false;
  return state.phase !== "respawning";
}

function spawnTick(dt) {
  state.spawnClockMs += dt;
  if (state.spawnClockMs < state.spawnRate) return;
  if (state.asteroids.length >= state.maxAsteroids) return; // wait for one to fall off-screen
  state.spawnClockMs = 0;

  if (state.mode === "game" && state.phase === "playing") {
    createAsteroid(difficultyMultiplier());
    state.spawnRate = Math.max(state.spawnRate - GAME_CONFIG.spawnRateDecrement, state.minSpawnRate);
  } else {
    // Idle screen and touch screens: a gentle, constant shower in the background.
    createAsteroid(1);
  }
}

function createExplosion() {
  const explosion = document.createElement("div");
  explosion.className = "explosion";
  explosion.style.left = `${state.x}px`;
  explosion.style.top = `${state.y}px`;
  gameArea.appendChild(explosion);

  setTimeout(() => explosion.remove(), 1000);
}

function checkCollisions() {
  const radius = GAME_CONFIG.asteroidSize / 2;
  const hitDistance = radius + GAME_CONFIG.shipHitRadius;
  const shipY = state.y + GAME_CONFIG.shipHitOffsetY;

  const hit = state.asteroids.find(
    (asteroid) => Math.hypot(asteroid.x + radius - state.x, asteroid.y + radius - shipY) < hitDistance
  );
  if (hit) handleCollision(hit);
}

function handleCollision(asteroid) {
  asteroid.element.remove();
  state.asteroids = state.asteroids.filter((a) => a !== asteroid);
  createExplosion();

  const seconds = runSeconds();
  if (seconds > state.bestTime) {
    state.bestTime = seconds;
    saveBestTime(seconds);
    state.newBestUntil = performance.now() + GAME_CONFIG.newBestFlashMs;
  }

  state.phase = "respawning";
  state.respawnMs = GAME_CONFIG.respawnDelayMs;
  state.runMs = 0;
  spaceship.hidden = true;
  spaceship.classList.remove("invincible");
  renderHud();
}

function respawn() {
  state.phase = "playing";
  state.runMs = 0;
  state.spawnClockMs = 0;
  state.spawnRate = GAME_CONFIG.initialSpawnRate;
  state.invincibleMs = GAME_CONFIG.invincibleDurationMs;
  spaceship.hidden = false;
  spaceship.classList.add("invincible");
  renderHud();
}

function updateRun(dt, paused) {
  if (state.phase === "respawning") {
    state.respawnMs -= dt;
    if (state.respawnMs <= 0) respawn();
    return;
  }

  // The clock only runs while someone can actually be playing: never before the
  // first mouse move, while the tab is hidden, or while the hero is scrolled away.
  if (state.phase !== "playing" || paused) return;

  state.runMs += dt;

  if (state.invincibleMs > 0) {
    state.invincibleMs -= dt;
    if (state.invincibleMs <= 0) spaceship.classList.remove("invincible");
  } else {
    checkCollisions();
  }

  if (state.phase === "playing" && runSeconds() !== state.shownSeconds) renderHud();
}

// The game only runs while the hero still fills the top half of the screen.
// Read before this frame moves anything, so the layout is still clean.
function updateHeroInView() {
  if (!heroSection) return;
  const rect = heroSection.getBoundingClientRect();
  state.heroInView = rect.bottom > window.innerHeight / 2;

  // Pause the marquee's CSS animation once the hero is out of sight. Its last ~100px can
  // sit hidden behind the fixed navbar after jumping to Projects, so ignore that strip.
  const visible = rect.bottom > 100 && rect.top < window.innerHeight;
  if (visible !== state.heroVisible) {
    state.heroVisible = visible;
    document.body.classList.toggle("hero-offscreen", !visible);
  }
}

function gameLoop(timestamp) {
  const dt =
    state.lastFrame === null ? 0 : Math.min(timestamp - state.lastFrame, GAME_CONFIG.maxFrameMs);
  state.lastFrame = timestamp;

  updateHeroInView();
  if (canSpawn()) spawnTick(dt);
  moveAsteroids(dt / 1000);

  if (state.mode === "game") {
    updateRun(dt, isPaused());
    renderHint();
  }

  // Nothing left to animate or time: stop asking for frames so slow devices can rest.
  // Scrolling back, returning to the tab or moving the mouse wakes the loop again.
  if (isPaused() && state.asteroids.length === 0 && state.phase !== "respawning") {
    state.loopRunning = false;
    state.lastFrame = null;
    return;
  }

  requestAnimationFrame(gameLoop);
}

function wakeLoop() {
  if (state.loopRunning || state.mode === "off") return;
  state.loopRunning = true;
  state.lastFrame = null;
  requestAnimationFrame(gameLoop);
}

// Save a record that is still in progress, so closing the tab mid-run doesn't lose it.
function persistRunInProgress() {
  const seconds = runSeconds();
  if (state.phase === "playing" && seconds > state.bestTime) saveBestTime(seconds);
}

function onVisibilityChange() {
  // Start timing afresh when the tab comes back, so hidden time is never counted.
  state.lastFrame = null;
  if (document.hidden) persistRunInProgress();
  else wakeLoop();
}

function initGame() {
  if (!spaceship || !gameArea || !bestTimeElement || !timerElement || !hintElement) return;

  if (prefersReducedMotion) state.mode = "off";
  else if (isTouchDevice) state.mode = "decor";
  document.body.classList.toggle("no-game", state.mode !== "game");
  if (lowPowerDevice) state.maxAsteroids = GAME_CONFIG.maxAsteroidsLowPower;

  updateDifficultyByViewport();
  updatePlayerPosition();
  updateHeroInView();
  renderHud();
  renderHint();

  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", persistRunInProgress);
  if (state.mode === "game") {
    document.addEventListener("mousemove", onMouseMove, { passive: true });
  }
  window.addEventListener("scroll", wakeLoop, { passive: true });
  wakeLoop();
}

function textForWidth(rules, width) {
  return rules.find((rule) => width <= rule.max).text;
}

function updateCaptions() {
  const width = window.innerWidth;

  Object.keys(CAPTION_TARGETS).forEach((key) => {
    const target = document.querySelector(CAPTION_TARGETS[key]);
    if (!target) return;
    target.textContent = textForWidth(CAPTION_RULES[key], width);
  });
}

function setupMarqueeTracks() {
  const tracks = document.querySelectorAll(".marquee-text-track-one, .marquee-text-track-two");
  tracks.forEach((track) => {
    const distance = track.scrollWidth / 2;
    track.style.setProperty("--marquee-distance", `${distance}px`);
  });
}

function setupResize() {
  let marqueeTimer = null;
  let captionTimer = null;

  window.addEventListener("resize", () => {
    updateDifficultyByViewport();
    state.x = clamp(state.x, 0, window.innerWidth);
    state.y = clamp(state.y, 0, window.innerHeight);
    updatePlayerPosition();

    clearTimeout(marqueeTimer);
    marqueeTimer = setTimeout(setupMarqueeTracks, 120);

    clearTimeout(captionTimer);
    captionTimer = setTimeout(updateCaptions, 50);
  });
}

// Bootstrap leaves the mobile menu open after a link is tapped; close it.
function setupNavAutoClose() {
  const collapseElement = document.getElementById("nav-collapse");
  const toggler = document.querySelector(".navbar-toggler");
  if (!collapseElement || !toggler || !window.bootstrap) return;

  collapseElement.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      const menuIsCollapsible = getComputedStyle(toggler).display !== "none";
      if (menuIsCollapsible && collapseElement.classList.contains("show")) {
        window.bootstrap.Collapse.getOrCreateInstance(collapseElement, { toggle: false }).hide();
      }
    });
  });
}

// Runs `callback` once, the first time `element` comes within `rootMargin` of the screen.
function whenNear(element, rootMargin, callback) {
  if (!("IntersectionObserver" in window)) {
    callback();
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      callback();
    },
    { rootMargin }
  );
  observer.observe(element);
}

// A Play/Pause button for each project video. The browser's own controls sit at the
// bottom-left of the video, underneath the carousel's "previous" arrow, so they can't
// be clicked. A big Play button shows while paused; a small Pause button sits in the
// corner while it plays.
function addVideoToggle(video) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "video-toggle";
  video.after(button);

  const render = () => {
    const paused = video.paused;
    button.classList.toggle("is-paused", paused);
    button.textContent = paused ? "\u25B6 Play" : "\u275A\u275A Pause"; // "▶ Play" / "❚❚ Pause"
    button.setAttribute("aria-label", paused ? "Play video" : "Pause video");
  };

  button.addEventListener("click", () => {
    if (video.paused) {
      delete video.dataset.userPaused;
      video.play().catch(() => {});
    } else {
      // Remember the choice, so autoplay doesn't restart a video the visitor stopped.
      video.dataset.userPaused = "true";
      video.pause();
    }
  });
  video.addEventListener("play", render);
  video.addEventListener("pause", render);
  render();
}

// data-loop-end="8" on a <video> makes it loop only its first 8 seconds instead of
// the whole file. Checked on every frame where the browser supports it, so the jump
// back to the start lands right on time; otherwise a few times a second.
function limitLoop(video) {
  const end = parseFloat(video.dataset.loopEnd);
  if (!(end > 0)) return;

  const check = () => {
    if (video.currentTime >= end) video.currentTime = 0;
  };

  if ("requestVideoFrameCallback" in video) {
    const onFrame = () => {
      check();
      video.requestVideoFrameCallback(onFrame);
    };
    video.requestVideoFrameCallback(onFrame);
  } else {
    video.addEventListener("timeupdate", check);
  }
}

// Only the visible slide's video loads and plays, and only while Projects is on screen.
// With data saver, a 2G connection or reduced motion, videos wait for the Play button.
function setupProjectVideos() {
  const carousel = document.getElementById("carouselExampleCaptions");
  const section = document.getElementById("projects-section");
  if (!carousel || !section) return;

  const videos = Array.from(carousel.querySelectorAll("video"));
  const autoplay = !prefersReducedMotion && !saveNetwork;

  const setPoster = (video) => {
    if (video && video.dataset.poster && !video.getAttribute("poster")) {
      video.poster = video.dataset.poster;
    }
  };

  videos.forEach(addVideoToggle);
  videos.forEach(limitLoop);

  // The first slide's still image loads just before Projects scrolls into view,
  // the others once the visitor is there and might flip through them.
  whenNear(section, "50% 0px", () => setPoster(carousel.querySelector(".carousel-item.active video")));
  whenNear(section, "0px", () => videos.forEach(setPoster));

  if (!autoplay) {
    // Stop a video the visitor started once they move to another slide.
    carousel.addEventListener("slide.bs.carousel", () => videos.forEach((video) => video.pause()));
    return;
  }

  let inView = false;

  const playSlide = (slide) => {
    const video = slide && slide.querySelector("video");
    if (video && inView && !video.dataset.userPaused) video.play().catch(() => {});
  };

  const sync = () => {
    const activeSlide = carousel.querySelector(".carousel-item.active");
    videos.forEach((video) => {
      if (!inView || !activeSlide || !activeSlide.contains(video)) video.pause();
    });
    playSlide(activeSlide);
  };

  carousel.addEventListener("slide.bs.carousel", (event) => playSlide(event.relatedTarget));
  carousel.addEventListener("slid.bs.carousel", sync);

  if (!("IntersectionObserver" in window)) {
    inView = true;
    sync();
    return;
  }

  const observer = new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      sync();
    },
    { threshold: 0.25 }
  );
  observer.observe(section);
}

function setFooterYear() {
  const yearElement = document.getElementById("year");
  if (yearElement) yearElement.textContent = String(new Date().getFullYear());
}

// Types the bio, then alternates the long welcome text with two short lines.
// The long text lives in the HTML (#bio-ghost) so the box has its final size before
// any script loads.
function initBio() {
  const bioText = document.getElementById("bio-text");
  const bioGhost = document.getElementById("bio-ghost");
  if (!bioText || !bioGhost) return;

  const longBio = bioGhost.textContent.replace(/\s+/g, " ").trim();

  if (prefersReducedMotion || typeof window.Typed === "undefined") {
    bioText.textContent = longBio;
    return;
  }

  // Each message stays on screen for `pause` ms once typed.
  const messages = [
    { text: longBio, pause: 10000 },
    { text: BIO_SHORT_LINES[0], pause: 3000 },
    { text: longBio, pause: 10000 },
    { text: BIO_SHORT_LINES[1], pause: 3000 }
  ];

  const typeMessage = (index) => {
    const message = messages[index];
    new window.Typed("#bio-text", {
      strings: [message.text],
      typeSpeed: 25,
      backSpeed: 5,
      startDelay: 10,
      showCursor: false,
      fadeOut: true,
      loop: false,
      onComplete: () => {
        setTimeout(() => typeMessage((index + 1) % messages.length), message.pause);
      }
    });
  };

  typeMessage(0);
}

function init() {
  document.body.classList.toggle("lite", lowPowerDevice);
  initBio();
  updateCaptions();
  setupMarqueeTracks();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(setupMarqueeTracks);
  }

  setupResize();
  setupNavAutoClose();
  setupProjectVideos();
  setFooterYear();
  initGame();
}

document.addEventListener("DOMContentLoaded", init);
