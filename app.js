"use strict";

// Deutsch A1 – Bolzano. Interfaccia in italiano, frasi in tedesco.

const UI = {
  title: "Deutsch A1 – Bolzano",
  sub: "Tedesco per il lavoro, la città e i viaggi",
  install: "⬇ Installa",
  phrases: "Frasi", words: "Parole", numbers: "Numeri", learned: "Imparate",
  listen: "🔊 Ascolta", slow: "🐢 Lento", markLearned: "⭐ Imparata",
  back: "← Indietro", search: "Cerca in tedesco o in italiano…",
  emptyLearned: "Nessuna frase imparata, per ora.",
  startNow: "Comincia da una categoria!",
  noResults: "Nessun risultato.",
  phraseUnit: "frasi", wordUnit: "parole",
  progress: "frasi imparate"
};

const TOTAL = CATEGORIES.reduce((n, c) => n + c.phrases.length, 0);
let learned = new Set(JSON.parse(localStorage.getItem("deutsch-a1-bolzano-learned") || "[]"));
let tab = "phrases", openCat = null, openList = null, query = "";

const view = document.getElementById("view");
document.getElementById("app-title").textContent = UI.title;
document.getElementById("app-sub").textContent = UI.sub;
document.getElementById("version").textContent = "v1 · " + TOTAL + " " + UI.phraseUnit;
const navLabels = document.querySelectorAll("#bottom-nav .nav-label");
navLabels[0].textContent = UI.phrases;
navLabels[1].textContent = UI.words;
navLabels[2].textContent = UI.numbers;
navLabels[3].textContent = UI.learned;

function saveLearned(){
  localStorage.setItem("deutsch-a1-bolzano-learned", JSON.stringify([...learned]));
  updateProgress();
}
function updateProgress(){
  const n = [...learned].filter(id => id.includes(":")).length;
  document.getElementById("progress-bar").style.width = (n / TOTAL * 100) + "%";
  document.getElementById("progress-text").textContent =
    "⭐ " + n + " / " + TOTAL + " " + UI.progress;
}

// ---- Audio tedesco ----
function speak(text, rate){
  try{
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/…/g, ""));
    u.lang = "de-DE"; u.rate = rate;
    const voice = speechSynthesis.getVoices().find(v =>
      v.lang && v.lang.toLowerCase().startsWith("de"));
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  }catch(e){}
}
if ("speechSynthesis" in window) speechSynthesis.getVoices();

// ---- Numeri in tedesco (per l'allenamento) ----
const ONES = ["null","eins","zwei","drei","vier","fünf","sechs","sieben","acht","neun",
  "zehn","elf","zwölf","dreizehn","vierzehn","fünfzehn","sechzehn","siebzehn",
  "achtzehn","neunzehn"];
const TENS = ["","","zwanzig","dreißig","vierzig","fünfzig","sechzig","siebzig",
  "achtzig","neunzig"];
function numWord(n){
  if (n < 20) return ONES[n];
  if (n < 100){
    const t = Math.floor(n / 10), o = n % 10;
    if (!o) return TENS[t];
    return (o === 1 ? "ein" : ONES[o]) + "und" + TENS[t];
  }
  if (n < 1000){
    const h = Math.floor(n / 100), r = n % 100;
    return (h === 1 ? "ein" : ONES[h]) + "hundert" + (r ? numWord(r) : "");
  }
  const th = Math.floor(n / 1000), r = n % 1000;
  return (th === 1 ? "ein" : numWord(th)) + "tausend" + (r ? numWord(r) : "");
}

// ---- Rendering ----
function el(tag, cls, html){
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
}
function esc(s){ return s.replace(/&/g,"&amp;").replace(/</g,"&lt;"); }
function fold(s){
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss");
}

function phraseCard(catId, index, phrase){
  const [german, meaning, note] = phrase;
  const id = catId + ":" + index;
  const card = el("article", "card" + (learned.has(id) ? " learned" : ""));
  card.append(el("div", "german", esc(german)));
  card.append(el("div", "meaning", esc(meaning)));
  if (note) card.append(el("div", "note", esc(note)));
  const actions = el("div", "actions");
  const bListen = el("button", "listen", UI.listen);
  bListen.onclick = () => speak(german, 0.95);
  const bSlow = el("button", "", UI.slow);
  bSlow.onclick = () => speak(german, 0.6);
  const bDone = el("button", "done" + (learned.has(id) ? " on" : ""), UI.markLearned);
  bDone.onclick = () => {
    learned.has(id) ? learned.delete(id) : learned.add(id);
    saveLearned(); render();
  };
  actions.append(bListen, bSlow, bDone);
  card.append(actions);
  return card;
}

function backButton(onClick){
  const b = el("button", "back-btn", UI.back);
  b.onclick = onClick;
  return b;
}

function renderPhrases(){
  const search = el("input", "search");
  search.type = "search";
  search.placeholder = UI.search;
  search.value = query;
  search.setAttribute("aria-label", UI.search);
  search.oninput = () => { query = search.value; renderResults(); };
  view.append(search);
  const results = el("div");
  results.id = "results";
  view.append(results);

  function renderResults(){
    results.innerHTML = "";
    const q = fold(query.trim());
    if (q){
      let found = 0;
      for (const cat of CATEGORIES)
        cat.phrases.forEach((p, i) => {
          if (fold(p[0]).includes(q) || fold(p[1]).includes(q)){
            results.append(phraseCard(cat.id, i, p)); found++;
          }
        });
      if (!found) results.append(el("div", "empty", UI.noResults));
      return;
    }
    if (!openCat){
      const grid = el("div", "grid");
      for (const cat of CATEGORIES){
        const done = cat.phrases.filter((_, i) => learned.has(cat.id + ":" + i)).length;
        const card = el("button", "cat-card");
        card.append(el("span", "icon", cat.icon));
        card.append(el("span", "name", esc(cat.name)));
        card.append(el("span", "count", cat.phrases.length + " " + UI.phraseUnit +
          (done ? " · ⭐ " + done : "")));
        card.onclick = () => { openCat = cat.id; render(); window.scrollTo(0, 0); };
        grid.append(card);
      }
      results.append(grid);
      return;
    }
    const cat = CATEGORIES.find(c => c.id === openCat);
    results.append(backButton(() => { openCat = null; render(); }));
    results.append(el("h2", "section", cat.icon + " " + esc(cat.name)));
    cat.phrases.forEach((p, i) => results.append(phraseCard(cat.id, i, p)));
  }
  renderResults();
}

function renderWords(){
  if (!openList){
    const grid = el("div", "grid");
    for (const list of WORD_LISTS){
      const card = el("button", "cat-card");
      card.append(el("span", "icon", list.icon));
      card.append(el("span", "name", esc(list.name)));
      card.append(el("span", "count", list.words.length + " " + UI.wordUnit));
      card.onclick = () => { openList = list.id; render(); window.scrollTo(0, 0); };
      grid.append(card);
    }
    view.append(grid);
    return;
  }
  const list = WORD_LISTS.find(l => l.id === openList);
  view.append(backButton(() => { openList = null; render(); }));
  view.append(el("h2", "section", list.icon + " " + esc(list.name)));
  if (list.note) view.append(el("p", "list-note", esc(list.note)));
  for (const [german, meaning, say] of list.words){
    const card = el("article", "card");
    const row = el("div", "word-row");
    const main = el("div", "word-main");
    main.append(el("div", "word-de", esc(german)));
    main.append(el("div", "word-meaning", esc(meaning)));
    const btn = el("button", "word-listen", "🔊");
    btn.setAttribute("aria-label", german);
    btn.onclick = () => speak(say || german, 0.8);
    row.append(main, btn);
    card.append(row);
    view.append(card);
  }
}

// ---- Allenamento numeri ----
let trainMode = "numeri"; // numeri | prezzi
let trainValue = null, trainRevealed = false;
function newTrain(){
  if (trainMode === "numeri"){
    const ranges = [[0,20],[21,99],[100,999],[1000,9999]];
    const [lo, hi] = ranges[Math.floor(Math.random() * ranges.length)];
    trainValue = lo + Math.floor(Math.random() * (hi - lo + 1));
  } else {
    trainValue = [Math.floor(Math.random() * 200),
                  [0,10,20,25,30,40,50,60,70,75,80,90,95,99][Math.floor(Math.random() * 14)]];
  }
  trainRevealed = false;
}
function trainDisplay(){
  if (trainMode === "numeri") return String(trainValue).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return trainValue[0] + "," + String(trainValue[1]).padStart(2, "0") + " €";
}
function trainWord(){
  if (trainMode === "numeri") return numWord(trainValue);
  const [e, c] = trainValue;
  let w = numWord(e) + " Euro";
  if (c) w += " " + numWord(c);
  return w;
}
function renderNumbers(){
  view.append(el("h2", "section", "🔢 Allenamento numeri"));
  view.append(el("p", "list-note",
    "Guarda il numero. Dillo in tedesco. Poi ascolta e controlla."));
  const modes = el("div", "actions modes");
  for (const [mode, label] of [["numeri", "Numeri"], ["prezzi", "Prezzi €"]]){
    const b = el("button", trainMode === mode ? "listen" : "", label);
    b.onclick = () => { trainMode = mode; newTrain(); render(); };
    modes.append(b);
  }
  view.append(modes);
  if (trainValue === null) newTrain();
  const card = el("article", "card train-card");
  card.append(el("div", "train-num", trainDisplay()));
  card.append(el("div", "train-word", trainRevealed ? esc(trainWord()) : "…"));
  const actions = el("div", "actions");
  const bListen = el("button", "listen", UI.listen);
  bListen.onclick = () => speak(trainWord(), 0.85);
  const bReveal = el("button", "", trainRevealed ? "Nascondi" : "Mostra");
  bReveal.onclick = () => { trainRevealed = !trainRevealed; render(); };
  const bNext = el("button", "", "➡️ Altro");
  bNext.onclick = () => { newTrain(); render(); };
  actions.append(bListen, bReveal, bNext);
  card.append(actions);
  view.append(card);
  view.append(el("p", "list-note",
    "Consiglio: i prezzi si dicono come in italiano. 25,50 € = fünfundzwanzig Euro fünfzig."));
}

function renderLearned(){
  const items = [];
  for (const cat of CATEGORIES)
    cat.phrases.forEach((p, i) => {
      if (learned.has(cat.id + ":" + i)) items.push([cat.id, i, p]);
    });
  if (!items.length){
    const empty = el("div", "empty");
    empty.append(el("span", "big", "⭐"));
    empty.append(el("div", "", UI.emptyLearned));
    empty.append(el("div", "", UI.startNow));
    view.append(empty);
    return;
  }
  items.forEach(([catId, i, p]) => view.append(phraseCard(catId, i, p)));
}

function render(){
  view.innerHTML = "";
  document.querySelectorAll("#bottom-nav button").forEach(b =>
    b.classList.toggle("active", b.dataset.tab === tab));
  if (tab === "phrases") renderPhrases();
  else if (tab === "words") renderWords();
  else if (tab === "numbers") renderNumbers();
  else renderLearned();
}
document.querySelectorAll("#bottom-nav button").forEach(b => {
  b.onclick = () => { tab = b.dataset.tab; render(); window.scrollTo(0, 0); };
});

// ---- Installa ----
let installPrompt = null;
const installBtn = document.getElementById("install-btn");
installBtn.textContent = UI.install;
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault(); installPrompt = e; installBtn.hidden = false;
});
installBtn.onclick = async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null; installBtn.hidden = true;
};
window.addEventListener("appinstalled", () => { installBtn.hidden = true; });

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
updateProgress();
render();
