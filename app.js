const chat = document.getElementById("chat");
const micButton = document.getElementById("micButton");
const micText = document.getElementById("micText");
const label = document.getElementById("listeningLabel");
const hero = document.querySelector(".hero");
const input = document.getElementById("messageInput");
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let listening = false;

function addMessage(text, who="assistant") {
  const article = document.createElement("article");
  article.className = `message ${who}`;
  const avatar = document.createElement("span");
  avatar.className = "avatar";
  avatar.textContent = who === "assistant" ? "J" : "YOU";
  const body = document.createElement("div");
  const name = document.createElement("small");
  name.textContent = who === "assistant" ? "JARVIS" : "YOU";
  const p = document.createElement("p");
  p.textContent = text;
  body.append(name, p); article.append(avatar, body); chat.append(article);
  chat.scrollTop = chat.scrollHeight;
}

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = /[\u0900-\u097F]/.test(text) ? "hi-IN" : "en-IN";
  utterance.rate = 1; utterance.pitch = 0.95;
  window.speechSynthesis.speak(utterance);
}

function respond(raw) {
  const q = raw.trim().toLowerCase();
  let answer;
  if (!q) return;
  if (q.includes("time")) answer = "The time is " + new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}) + ".";
  else if (q.includes("date") || q.includes("today")) answer = "Today is " + new Date().toLocaleDateString("en-IN", {weekday:"long",year:"numeric",month:"long",day:"numeric"}) + ".";
  else if (q.includes("youtube")) { answer = "Opening YouTube in a new tab."; window.open("https://www.youtube.com", "_blank", "noopener"); }
  else if (q.includes("google") || q.includes("search")) { const term = raw.replace(/^(hey )?jarvis[, ]*/i,"").replace(/search( for)?/i,"").trim(); answer = "Searching the web for " + (term || "your query") + "."; window.open("https://www.google.com/search?q="+encodeURIComponent(term || "Google"), "_blank", "noopener"); }
  else if (q.includes("help") || q.includes("what can you do")) answer = "I can tell you the time and date, open YouTube, search Google, and speak my replies. This is the offline starter version; the full online AI brain is the next upgrade.";
  else if (q.includes("hello") || q.includes("hi jarvis") || q === "hi") answer = "Hello! I am online and ready. How can I help you?";
  else if (q.includes("stop") || q.includes("quiet")) { window.speechSynthesis?.cancel(); answer = "Voice output stopped."; }
  else answer = "I heard you say: " + raw + ". My starter version can handle time, date and website commands. An AI connection can be added in the next step.";
  addMessage(answer); speak(answer);
}

function submitText(text) {
  const value = (text || "").trim();
  if (!value) return;
  addMessage(value, "user"); respond(value);
}

document.getElementById("chatForm").addEventListener("submit", e => {
  e.preventDefault(); submitText(input.value); input.value = "";
});
document.getElementById("clearButton").addEventListener("click", () => {
  chat.innerHTML = ""; addMessage("Conversation cleared. I'm ready for your next command.");
});
document.querySelectorAll(".quick-card").forEach(btn => btn.addEventListener("click", () => submitText(btn.dataset.command)));

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "en-IN";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onstart = () => { listening = true; hero.classList.add("listening"); micText.textContent = "LISTENING…"; label.textContent = "I'M LISTENING"; };
  recognition.onend = () => { listening = false; hero.classList.remove("listening"); micText.textContent = "TAP TO SPEAK"; label.textContent = "READY WHEN YOU ARE"; };
  recognition.onerror = e => { addMessage("Microphone issue: " + e.error + ". Check Chrome microphone permission and internet connection."); };
  recognition.onresult = e => submitText(e.results[0][0].transcript);
  micButton.addEventListener("click", () => { if (listening) recognition.stop(); else { recognition.lang = /[\u0900-\u097F]/.test(input.value) ? "hi-IN" : "en-IN"; recognition.start(); } });
} else {
  micButton.addEventListener("click", () => addMessage("Voice recognition isn't supported in this browser. Try Chrome on Android and allow microphone access, or type below."));
  document.getElementById("supportHint").textContent = "If voice input is unavailable, type in the chat box.";
}

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(()=>{}));
}