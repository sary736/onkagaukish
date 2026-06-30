const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get("resetRsvp") === "1") {
  localStorage.removeItem("wedding-rsvp-answer");
  localStorage.removeItem("wedding-local-wishes");
}

const firebaseConfig = window.weddingFirebaseConfig || {};
const GOOGLE_SCRIPT_FALLBACK_URL = "https://script.google.com/macros/s/AKfycbwNPWA0yv4p6Puj6SxKzT0AflwflEDiOoN7XJ9REpdQk92lOC3HQNUMoRo0uAPWDCep/exec";
const googleScriptUrl = (window.weddingGoogleScriptUrl || GOOGLE_SCRIPT_FALLBACK_URL || "").trim();

const music = document.querySelector("#wedding-music");
const musicButtons = document.querySelectorAll(".music-inline");
const rsvpForm = document.querySelector(".rsvp-form");
const surveyNote = document.querySelector(".survey-note");
const wishList = document.querySelector(".wish-list");
const databaseStatus = document.querySelector(".database-status");

function setMusicState(isPlaying) {
  musicButtons.forEach((button) => {
    button.dataset.playing = String(isPlaying);
    button.setAttribute("aria-label", isPlaying ? "Музыканы өшіру" : "Музыканы қосу");
  });
}

async function playMusic() {
  if (!music) return;
  try {
    music.volume = 0.72;
    await music.play();
    setMusicState(true);
  } catch (error) {
    setMusicState(false);
  }
}

function toggleMusic() {
  if (!music) return;
  if (music.paused) playMusic();
  else {
    music.pause();
    setMusicState(false);
  }
}

if (music) {
  playMusic();
  musicButtons.forEach((button) => button.addEventListener("click", toggleMusic));
  ["pointerdown", "touchstart", "keydown"].forEach((eventName) => {
    window.addEventListener(eventName, () => {
      if (music.paused) playMusic();
    }, { once: true, passive: true });
  });
}

const weddingDate = new Date("2026-07-22T17:00:00+07:00");
const countdownParts = {
  days: document.querySelector('[data-countdown="days"]'),
  hours: document.querySelector('[data-countdown="hours"]'),
  minutes: document.querySelector('[data-countdown="minutes"]'),
  seconds: document.querySelector('[data-countdown="seconds"]'),
};

function padTime(value) {
  return String(value).padStart(2, "0");
}

function updateCountdown() {
  if (!countdownParts.days) return;
  const remaining = Math.max(0, weddingDate.getTime() - Date.now());
  const totalSeconds = Math.floor(remaining / 1000);
  countdownParts.days.textContent = padTime(Math.floor(totalSeconds / 86400));
  countdownParts.hours.textContent = padTime(Math.floor((totalSeconds % 86400) / 3600));
  countdownParts.minutes.textContent = padTime(Math.floor((totalSeconds % 3600) / 60));
  countdownParts.seconds.textContent = padTime(totalSeconds % 60);
}

updateCountdown();
setInterval(updateCountdown, 1000);

const animatedItems = document.querySelectorAll(".section-inner, .portrait-frame, .gallery img");
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.18 });
  animatedItems.forEach((item) => revealObserver.observe(item));
} else {
  animatedItems.forEach((item) => item.classList.add("is-visible"));
}

const autoScrollSettings = {
  delayBeforeStart: 2600,
  step: 0.55,
  frameMs: 16,
  pauseAfterInteraction: 8000,
};
let autoScrollTimer = null;
let autoScrollPausedUntil = 0;
let autoScrollStarted = false;

function maxScrollTop() {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}

function pauseAutoScroll() {
  if (!autoScrollStarted) return;
  autoScrollPausedUntil = Date.now() + autoScrollSettings.pauseAfterInteraction;
}

function autoScrollTick() {
  if (window.scrollY >= maxScrollTop() - 2) {
    window.clearInterval(autoScrollTimer);
    return;
  }
  if (Date.now() < autoScrollPausedUntil) return;
  window.scrollBy({ top: autoScrollSettings.step, left: 0, behavior: "auto" });
}

function startAutoScroll() {
  if (autoScrollStarted || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  autoScrollStarted = true;
  autoScrollTimer = window.setInterval(autoScrollTick, autoScrollSettings.frameMs);
}

window.setTimeout(startAutoScroll, autoScrollSettings.delayBeforeStart);
["wheel", "touchstart", "pointerdown", "keydown"].forEach((eventName) => {
  window.addEventListener(eventName, pauseAutoScroll, { passive: true });
});

function cleanText(value, fallback = "") {
  return String(value || fallback).trim().slice(0, 220);
}

function setDatabaseStatus(text, mode) {
  if (!databaseStatus) return;
  databaseStatus.textContent = text;
  databaseStatus.classList.toggle("is-online", mode === "online");
  databaseStatus.classList.toggle("is-local", mode === "local");
}

function getLocalWishes() {
  try {
    return JSON.parse(localStorage.getItem("wedding-local-wishes") || "[]");
  } catch (error) {
    return [];
  }
}

function saveLocalWish(wish) {
  const wishes = getLocalWishes();
  wishes.unshift(wish);
  localStorage.setItem("wedding-local-wishes", JSON.stringify(wishes.slice(0, 30)));
  renderWishes(wishes);
}

function renderWishes(wishes) {
  if (!wishList) return;
  wishList.innerHTML = "";
  wishes.slice(0, 30).forEach((wish) => {
    const item = document.createElement("article");
    item.className = "wish-item";
    const name = document.createElement("strong");
    name.textContent = cleanText(wish.name, "Қонақ");
    const message = document.createElement("p");
    message.textContent = cleanText(wish.message, "Ақ тілекпен!");
    const meta = document.createElement("span");
    meta.className = "wish-meta";
    meta.textContent = `${cleanText(wish.attendance, "Жауап")}, ${cleanText(wish.guestCount, "1")} адам`;
    item.append(name, message, meta);
    wishList.appendChild(item);
  });
}

function isFirebaseConfigured() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.databaseURL && firebaseConfig.projectId && firebaseConfig.appId);
}

function isGoogleSheetConfigured() {
  return googleScriptUrl.startsWith("https://script.google.com/");
}

function jsonp(url) {
  return new Promise((resolve, reject) => {
    const callbackName = `weddingJsonp_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const script = document.createElement("script");
    const separator = url.includes("?") ? "&" : "?";
    window[callbackName] = (data) => {
      delete window[callbackName];
      script.remove();
      resolve(data);
    };
    script.onerror = () => {
      delete window[callbackName];
      script.remove();
      reject(new Error("Google Sheet жауап бермеді"));
    };
    script.src = `${url}${separator}callback=${callbackName}`;
    document.body.appendChild(script);
  });
}

async function loadGoogleWishes() {
  const data = await jsonp(`${googleScriptUrl}?action=list`);
  renderWishes(Array.isArray(data.wishes) ? data.wishes : []);
}

async function saveGoogleWish(wish) {
  const body = new URLSearchParams({
    action: "add",
    name: wish.name,
    attendance: wish.attendance,
    guestCount: wish.guestCount,
    message: wish.message,
    submittedAt: wish.submittedAt,
  });
  await fetch(googleScriptUrl, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body,
  });
  window.setTimeout(loadGoogleWishes, 900);
}

let sharedDatabase = null;
let sharedDatabaseReady = false;
let googleSheetReady = false;

async function initFirebaseDatabase() {
  const appModule = await import("https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js");
  const databaseModule = await import("https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js");
  const app = appModule.initializeApp(firebaseConfig);
  const database = databaseModule.getDatabase(app);
  const wishesRef = databaseModule.ref(database, "wedding-wishes");
  const wishesQuery = databaseModule.query(wishesRef, databaseModule.limitToLast(30));
  sharedDatabase = { ...databaseModule, wishesRef };
  sharedDatabaseReady = true;
  setDatabaseStatus("Firebase ортақ база", "online");
  databaseModule.onValue(wishesQuery, (snapshot) => {
    const value = snapshot.val() || {};
    const wishes = Object.values(value).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    renderWishes(wishes);
  });
}

async function initSharedDatabase() {
  if (!wishList) return;
  if (isGoogleSheetConfigured()) {
    try {
      googleSheetReady = true;
      setDatabaseStatus("Google Sheet ортақ база", "online");
      await loadGoogleWishes();
      window.setInterval(loadGoogleWishes, 15000);
      return;
    } catch (error) {
      googleSheetReady = false;
    }
  }
  if (isFirebaseConfigured()) {
    try {
      await initFirebaseDatabase();
      return;
    } catch (error) {
      sharedDatabaseReady = false;
    }
  }
  setDatabaseStatus("Local preview", "local");
  renderWishes(getLocalWishes());
}

async function saveWish(wish) {
  if (googleSheetReady) {
    await saveGoogleWish(wish);
    renderWishes([{ ...wish, createdAt: Date.now() }, ...getLocalWishes()]);
    return;
  }
  if (sharedDatabaseReady && sharedDatabase) {
    await sharedDatabase.push(sharedDatabase.wishesRef, { ...wish, createdAt: sharedDatabase.serverTimestamp() });
    return;
  }
  saveLocalWish({ ...wish, createdAt: Date.now() });
}

if (rsvpForm) {
  const savedAnswer = localStorage.getItem("wedding-rsvp-answer");
  if (savedAnswer && surveyNote) surveyNote.textContent = "Жауабыңыз сақталған. Рахмет!";
  rsvpForm.addEventListener("input", pauseAutoScroll);
  rsvpForm.addEventListener("focusin", pauseAutoScroll);
  rsvpForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    pauseAutoScroll();
    const formData = new FormData(rsvpForm);
    const answer = {
      name: cleanText(formData.get("guestName"), "Қонақ"),
      attendance: cleanText(formData.get("attendance"), "Жауап берілмеді"),
      guestCount: cleanText(formData.get("guestCount"), "1"),
      message: cleanText(formData.get("message"), "Ақ тілекпен!"),
      submittedAt: new Date().toISOString(),
    };
    localStorage.setItem("wedding-rsvp-answer", JSON.stringify(answer));
    try {
      await saveWish(answer);
      if (surveyNote) {
        surveyNote.textContent = answer.attendance === "Келемін"
          ? "Рахмет! Тілегіңіз ортақ тізімге қосылды."
          : "Жауабыңыз және тілегіңіз сақталды. Рахмет!";
      }
      rsvpForm.reset();
    } catch (error) {
      if (surveyNote) surveyNote.textContent = "Қате шықты. Кейінірек қайта жіберіп көріңіз.";
    }
  });
}

initSharedDatabase();



