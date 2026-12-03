
/* =========================================================
   J.A.R.V.I.S — PERSONAL AI ASSISTANT
   PART 1 — CONFIGURATION, AI CONNECTION & CORE SETUP
========================================================= */

"use strict";

/* ================= CONFIGURATION ================= */

const CONFIG = {
  assistantName: "JARVIS",

  aiEndpoint:
    "https://floral-tree-a287.harshchaudhary-codes.workers.dev/api/chat",

  aiEnabled: true,

  language: "en-IN",
  hindiLanguage: "hi-IN",

  autoSpeak: true,
  wakeWord: "hey jarvis",
  wakeWordEnabled: false,

  maxHistory: 30,
  maxMessageLength: 4000
};

/* ================= GLOBAL STATE ================= */

let conversation = [];
let userMemory = {};

let isListening = false;
let isSpeaking = false;
let recognition = null;

let currentLanguage = CONFIG.language;

/* ================= DOM HELPERS ================= */

const $ = (selector) => document.querySelector(selector);

const $$ = (selector) =>
  document.querySelectorAll(selector);

function getElement(...ids) {
  for (const id of ids) {
    const element =
      document.getElementById(id) || $(id);

    if (element) return element;
  }

  return null;
}

/* ================= STORAGE ================= */

function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn("Storage error:", error);
  }
}

function loadData(key, fallback = null) {
  try {
    const data = localStorage.getItem(key);

    return data ? JSON.parse(data) : fallback;
  } catch (error) {
    console.warn("Storage read error:", error);
    return fallback;
  }
}

/* ================= CONVERSATION ================= */

function saveConversation() {
  saveData(
    "jarvis_conversation",
    conversation.slice(-CONFIG.maxHistory)
  );
}

function loadConversation() {
  conversation = loadData(
    "jarvis_conversation",
    []
  );

  if (!Array.isArray(conversation)) {
    conversation = [];
  }
}

function addToHistory(role, content) {
  conversation.push({
    role,
    content: String(content),
    timestamp: Date.now()
  });

  conversation = conversation.slice(
    -CONFIG.maxHistory
  );

  saveConversation();
}

/* ================= USER MEMORY ================= */

function loadMemory() {
  userMemory = loadData("jarvis_memory", {});

  if (
    !userMemory ||
    typeof userMemory !== "object" ||
    Array.isArray(userMemory)
  ) {
    userMemory = {};
  }
}

function saveMemory(key, value) {
  userMemory[key] = value;

  saveData("jarvis_memory", userMemory);
}

/* ================= AI CONNECTION ================= */

async function askAI(message) {
  if (!CONFIG.aiEnabled) {
    return "Sir, my AI connection is disabled.";
  }

  try {
    const cleanMessage = String(message)
      .trim()
      .slice(0, CONFIG.maxMessageLength);

    if (!cleanMessage) {
      return "Sir, please enter a message.";
    }

    const history = conversation
      .filter(item =>
        item.role === "user" ||
        item.role === "assistant"
      )
      .slice(-12)
      .map(item => ({
        role: item.role,
        content: String(item.content)
          .slice(0, CONFIG.maxMessageLength)
      }));

    const response = await fetch(
      CONFIG.aiEndpoint,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          message: cleanMessage,
          history: history
        })
      }
    );

    const responseText = await response.text();

    let data;

    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error(
        "Invalid server response: " +
        responseText.slice(0, 200)
      );
    }

    if (!response.ok) {
      throw new Error(
        data.error ||
        `HTTP Error ${response.status}`
      );
    }

    if (
      !data.reply ||
      typeof data.reply !== "string"
    ) {
      throw new Error("AI returned an empty reply.");
    }

    return data.reply.trim();

  } catch (error) {
    console.error("JARVIS AI Error:", error);

    return (
      "Sir, I cannot connect to my AI brain. " +
      error.message
    );
  }
}

/* ================= CONNECTION STATUS ================= */

function setStatus(message) {
  const status = getElement(
    "status",
    "connectionStatus",
    "jarvisStatus",
    "#status"
  );

  if (status) {
    status.textContent = message;
  }
}

async function testAIConnection() {
  setStatus("JARVIS SYSTEM READY");

  console.log(
    "JARVIS AI endpoint:",
    CONFIG.aiEndpoint
  );

  return true;
}

   
/* =========================================================
   PART 2 — JARVIS VOICE SYSTEM
   Deep Male AI Voice + Speech Recognition
========================================================= */

/* ================= VOICE SETTINGS ================= */

const VOICE_SETTINGS = {
  rate: 0.88,
  pitch: 0.78,
  volume: 1,
  preferredVoice: [
    "Google UK English Male",
    "Microsoft Ryan",
    "Daniel",
    "Alex",
    "Google US English"
  ]
};

/* ================= LOAD MALE VOICE ================= */

let jarvisVoice = null;

function loadJarvisVoice() {
  if (!("speechSynthesis" in window)) {
    console.warn("Speech synthesis not supported.");
    return;
  }

  const voices = speechSynthesis.getVoices();

  if (!voices.length) return;

  jarvisVoice = null;

  for (const preferred of VOICE_SETTINGS.preferredVoice) {
    jarvisVoice = voices.find(voice =>
      voice.name.toLowerCase().includes(
        preferred.toLowerCase()
      ) &&
      voice.lang.toLowerCase().startsWith("en")
    );

    if (jarvisVoice) break;
  }

  if (!jarvisVoice) {
    jarvisVoice = voices.find(voice =>
      voice.lang.toLowerCase().startsWith("en")
    );
  }

  console.log(
    "JARVIS voice:",
    jarvisVoice?.name || "Default system voice"
  );
}

if ("speechSynthesis" in window) {
  loadJarvisVoice();

  speechSynthesis.onvoiceschanged = loadJarvisVoice;
}

/* ================= STOP SPEAKING ================= */

function stopSpeaking() {
  if ("speechSynthesis" in window) {
    speechSynthesis.cancel();
  }

  isSpeaking = false;
}

/* ================= JARVIS SPEAK ================= */

function speak(text) {
  if (!CONFIG.autoSpeak) return;

  if (!("speechSynthesis" in window)) {
    console.warn("Voice not supported.");
    return;
  }

  stopSpeaking();

  const utterance = new SpeechSynthesisUtterance(
    String(text)
  );

  const isHindi = /[\u0900-\u097F]/.test(text);

  if (isHindi) {
    utterance.lang = "hi-IN";
    utterance.rate = 0.90;
    utterance.pitch = 0.85;
  } else {
    utterance.lang = "en-GB";
    utterance.rate = VOICE_SETTINGS.rate;
    utterance.pitch = VOICE_SETTINGS.pitch;

    if (jarvisVoice) {
      utterance.voice = jarvisVoice;
    }
  }

  utterance.volume = VOICE_SETTINGS.volume;

  utterance.onstart = () => {
    isSpeaking = true;
    setStatus("JARVIS SPEAKING");
  };

  utterance.onend = () => {
    isSpeaking = false;
    setStatus("JARVIS ONLINE");
  };

  utterance.onerror = (event) => {
    isSpeaking = false;
    console.warn("Voice error:", event.error);
    setStatus("JARVIS ONLINE");
  };

  speechSynthesis.speak(utterance);
}

/* ================= SPEECH RECOGNITION ================= */

function initializeRecognition() {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    console.warn(
      "Speech recognition is not supported in this browser."
    );

    return false;
  }

  recognition = new SpeechRecognition();

  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.lang = currentLanguage;

  recognition.onstart = () => {
    isListening = true;
    setStatus("JARVIS LISTENING...");
  };

  recognition.onresult = (event) => {
    let finalText = "";

    for (
      let i = event.resultIndex;
      i < event.results.length;
      i++
    ) {
      const transcript =
        event.results[i][0].transcript;

      if (event.results[i].isFinal) {
        finalText += transcript;
      }
    }

    if (finalText.trim()) {
      handleVoiceCommand(finalText.trim());
    }
  };

  recognition.onerror = (event) => {
    console.error(
      "Recognition error:",
      event.error
    );

    isListening = false;

    if (event.error === "not-allowed") {
      setStatus("MICROPHONE PERMISSION DENIED");
    } else {
      setStatus("JARVIS ONLINE");
    }
  };

  recognition.onend = () => {
    isListening = false;

    if (!isSpeaking) {
      setStatus("JARVIS ONLINE");
    }
  };

  return true;
}

/* ================= START LISTENING ================= */

function startListening() {
  if (!recognition) {
    if (!initializeRecognition()) {
      alert(
        "Voice recognition is not supported. Try Chrome and allow microphone access."
      );

      return;
    }
  }

  if (isListening) return;

  recognition.lang = currentLanguage;

  try {
    recognition.start();
  } catch (error) {
    console.warn("Microphone error:", error);
  }
}

/* ================= STOP LISTENING ================= */

function stopListening() {
  if (recognition && isListening) {
    recognition.stop();
  }

  isListening = false;
  setStatus("JARVIS ONLINE");
}

/* ================= LANGUAGE SWITCH ================= */

function setLanguage(language) {
  if (language === "hi") {
    currentLanguage = CONFIG.hindiLanguage;
  } else {
    currentLanguage = CONFIG.language;
  }

  if (recognition) {
    recognition.lang = currentLanguage;
  }

  saveData("jarvis_language", currentLanguage);

  speak(
    language === "hi"
      ? "नमस्ते सर। हिंदी भाषा सक्रिय है।"
      : "Hello Sir. English language activated."
  );
}

/* ================= VOICE COMMAND HANDLER ================= */

function handleVoiceCommand(text) {
  console.log("Voice command:", text);

  const input = getElement(
    "userInput",
    "messageInput",
    "chatInput",
    "#userInput"
  );

  if (input) {
    input.value = text;

    if (typeof submitText === "function") {
      submitText();
    }
  } else if (typeof respond === "function") {
    respond(text);
  }
}

/* ================= WAKE WORD DETECTION ================= */

function checkWakeWord(text) {
  return String(text)
    .toLowerCase()
    .includes(CONFIG.wakeWord.toLowerCase());
}

/* ================= VOICE SYSTEM READY ================= */

console.log(
  "JARVIS Voice System Initialized."
);

/* =========================================================
   PART 3 — JARVIS AI CHAT & COMMAND SYSTEM
========================================================= */

/* ================= CHAT MESSAGE UI ================= */

function addMessage(message, sender = "assistant") {
  const chat = getElement(
    "chatMessages",
    "chatBox",
    "messages",
    "#chatMessages"
  );

  if (!chat) {
    console.warn("Chat container not found.");
    return;
  }

  const messageElement = document.createElement("div");

  messageElement.className =
    sender === "user"
      ? "message user-message"
      : "message assistant-message";

  messageElement.textContent = String(message);

  chat.appendChild(messageElement);

  chat.scrollTop = chat.scrollHeight;

  return messageElement;
}

/* ================= TYPING INDICATOR ================= */

function showTyping() {
  const chat = getElement(
    "chatMessages",
    "chatBox",
    "messages",
    "#chatMessages"
  );

  if (!chat) return null;

  const typing = document.createElement("div");

  typing.className = "message assistant-message typing";
  typing.textContent = "JARVIS is thinking...";

  chat.appendChild(typing);
  chat.scrollTop = chat.scrollHeight;

  return typing;
}

/* ================= TIME COMMAND ================= */

function getCurrentTime() {
  return new Date().toLocaleTimeString(
    currentLanguage,
    {
      hour: "2-digit",
      minute: "2-digit"
    }
  );
}

/* ================= DATE COMMAND ================= */

function getCurrentDate() {
  return new Date().toLocaleDateString(
    currentLanguage,
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }
  );
}

/* ================= LOCAL COMMANDS ================= */

function localCommand(command) {
  const text = String(command).toLowerCase().trim();

  if (
    text.includes("what time") ||
    text.includes("current time") ||
    text === "time" ||
    text.includes("समय")
  ) {
    return "Sir, the current time is " + getCurrentTime();
  }

  if (
    text.includes("today's date") ||
    text.includes("current date") ||
    text === "date" ||
    text.includes("आज की तारीख")
  ) {
    return "Sir, today is " + getCurrentDate();
  }

  if (
    text.includes("who are you") ||
    text.includes("your name")
  ) {
    return "I am JARVIS, your personal AI assistant. I am always ready to assist you, Sir.";
  }

  if (
    text.includes("open youtube") ||
    text.includes("youtube kholo")
  ) {
    window.open(
      "https://www.youtube.com/",
      "_blank"
    );

    return "Opening YouTube, Sir.";
  }

  if (
    text.includes("open google") ||
    text.includes("google kholo")
  ) {
    window.open(
      "https://www.google.com/",
      "_blank"
    );

    return "Opening Google, Sir.";
  }

  if (
    text.includes("stop speaking") ||
    text.includes("stop voice")
  ) {
    stopSpeaking();

    return "Voice output stopped, Sir.";
  }

  if (
    text.includes("help") ||
    text === "commands"
  ) {
    return "Sir, I can tell you the time and date, open Google and YouTube, answer your questions and assist you using my AI brain.";
  }

  return null;
}

/* ================= AI RESPONSE ================= */

async function respond(message) {
  const userMessage = String(message || "").trim();

  if (!userMessage) return;

  addMessage(userMessage, "user");

  addToHistory("user", userMessage);

  const typing = showTyping();

  setStatus("JARVIS PROCESSING...");

  try {
    let reply = localCommand(userMessage);

    if (!reply) {
      reply = await askAI(userMessage);
    }

    if (typing) {
      typing.remove();
    }

    addMessage(reply, "assistant");

    addToHistory("assistant", reply);

    speak(reply);

  } catch (error) {
    console.error("Response error:", error);

    if (typing) {
      typing.remove();
    }

    const errorMessage =
      "Sir, something went wrong. Please try again.";

    addMessage(errorMessage, "assistant");

    speak(errorMessage);

  } finally {
    setStatus("JARVIS ONLINE");
  }
}

/* ================= TEXT SUBMISSION ================= */

function submitText() {
  const input = getElement(
    "userInput",
    "messageInput",
    "chatInput",
    "#userInput"
  );

  if (!input) {
    console.warn("Input element not found.");
    return;
  }

  const message = input.value.trim();

  if (!message) return;

  input.value = "";

  respond(message);
}

/* ================= ENTER KEY SUPPORT ================= */

function setupChatKeyboard() {
  const input = getElement(
    "userInput",
    "messageInput",
    "chatInput",
    "#userInput"
  );

  if (!input) return;

  input.addEventListener("keydown", event => {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      submitText();
    }
  });
}

/* ================= QUICK COMMANDS ================= */

function runQuickCommand(command) {
  if (!command) return;

  respond(command);
}

/* ================= CLEAR CHAT ================= */

function clearChat() {
  conversation = [];

  saveConversation();

  const chat = getElement(
    "chatMessages",
    "chatBox",
    "messages",
    "#chatMessages"
  );

  if (chat) {
    chat.innerHTML = "";
  }

  const greeting =
    "Hello Sir. JARVIS systems are online. How may I assist you?";

  addMessage(greeting, "assistant");

  speak("Chat cleared, Sir.");
}

/* ================= CHAT RESTORE ================= */

function restoreChat() {
  const chat = getElement(
    "chatMessages",
    "chatBox",
    "messages",
    "#chatMessages"
  );

  if (!chat) return;

  chat.innerHTML = "";

  if (conversation.length === 0) {
    addMessage(
      "Hello Sir. JARVIS systems are online. How may I assist you?",
      "assistant"
    );

    return;
  }

  conversation.forEach(item => {
    addMessage(item.content, item.role);
  });
}

/* ================= COMMAND SYSTEM READY ================= */

console.log("JARVIS AI Chat System Initialized.");

/* =========================================================
   PART 4 — JARVIS SYSTEM BOOT & FINAL CONNECTIONS
========================================================= */

/* ================= VOICE BUTTONS ================= */

function toggleListening() {
  if (isListening) {
    stopListening();
  } else {
    startListening();
  }
}

function toggleAutoSpeak() {
  CONFIG.autoSpeak = !CONFIG.autoSpeak;

  saveData("jarvis_autoSpeak", CONFIG.autoSpeak);

  speak(
    CONFIG.autoSpeak
      ? "Voice response activated, Sir."
      : "Voice response deactivated, Sir."
  );
}

/* ================= WAKE WORD SETTINGS ================= */

function toggleWakeWord() {
  CONFIG.wakeWordEnabled = !CONFIG.wakeWordEnabled;

  saveData(
    "jarvis_wakeWord",
    CONFIG.wakeWordEnabled
  );

  if (CONFIG.wakeWordEnabled) {
    speak(
      "Wake word setting activated, Sir. Use the microphone to speak."
    );
  } else {
    speak("Wake word setting deactivated, Sir.");
  }
}

/* ================= LANGUAGE BUTTONS ================= */

function switchToHindi() {
  setLanguage("hi");
}

function switchToEnglish() {
  setLanguage("en");
}

/* ================= GREETING ================= */

function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) {
    return "Good morning, Sir. JARVIS is online.";
  }

  if (hour < 17) {
    return "Good afternoon, Sir. All systems are ready.";
  }

  return "Good evening, Sir. How may I assist you?";
}

/* ================= SYSTEM INITIALIZATION ================= */

function bootJarvis() {
  console.log("Initializing JARVIS systems...");

  /* Restore saved settings */

  CONFIG.autoSpeak = loadData(
    "jarvis_autoSpeak",
    true
  );

  CONFIG.wakeWordEnabled = loadData(
    "jarvis_wakeWord",
    false
  );

  currentLanguage = loadData(
    "jarvis_language",
    CONFIG.language
  );

  /* Load conversation and memory */

  loadConversation();
  loadMemory();

  /* Initialize voice */

  loadJarvisVoice();
  initializeRecognition();

  /* Connect keyboard */

  setupChatKeyboard();

  /* Restore chat */

  restoreChat();

  /* Set initial status */

  setStatus("JARVIS ONLINE");

  console.log("JARVIS systems initialized.");

  console.log("AI enabled:", CONFIG.aiEnabled);

  console.log(
    "AI endpoint:",
    CONFIG.aiEndpoint
  );
}

/* ================= HTML BUTTON CONNECTIONS ================= */

function connectJarvisButtons() {

  const sendButton = getElement(
    "sendBtn",
    "sendButton",
    "sendMessage",
    "#sendBtn"
  );

  const micButton = getElement(
    "micBtn",
    "micButton",
    "voiceBtn",
    "#micBtn"
  );

  const stopButton = getElement(
    "stopVoiceBtn",
    "stopSpeakingBtn",
    "#stopVoiceBtn"
  );

  const clearButton = getElement(
    "clearChatBtn",
    "clearBtn",
    "#clearChatBtn"
  );

  const wakeButton = getElement(
    "wakeWordBtn",
    "wakeBtn",
    "#wakeWordBtn"
  );

  const voiceButton = getElement(
    "autoSpeakBtn",
    "voiceToggleBtn",
    "#autoSpeakBtn"
  );

  if (sendButton) {
    sendButton.addEventListener(
      "click",
      submitText
    );
  }

  if (micButton) {
    micButton.addEventListener(
      "click",
      toggleListening
    );
  }

  if (stopButton) {
    stopButton.addEventListener(
      "click",
      stopSpeaking
    );
  }

  if (clearButton) {
    clearButton.addEventListener(
      "click",
      clearChat
    );
  }

  if (wakeButton) {
    wakeButton.addEventListener(
      "click",
      toggleWakeWord
    );
  }

  if (voiceButton) {
    voiceButton.addEventListener(
      "click",
      toggleAutoSpeak
    );
  }
}

/* ================= GLOBAL CONTROLS ================= */

window.JARVIS = {
  askAI,
  respond,
  speak,
  stopSpeaking,
  startListening,
  stopListening,
  submitText,
  clearChat,
  setLanguage,
  switchToHindi,
  switchToEnglish,
  toggleListening,
  toggleWakeWord,
  toggleAutoSpeak,
  runQuickCommand,
  getCurrentTime,
  getCurrentDate
};

/* ================= START JARVIS ================= */

function initializeJarvisApp() {
  bootJarvis();
  connectJarvisButtons();

  console.log(
    "J.A.R.V.I.S — ALL SYSTEMS ONLINE."
  );
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initializeJarvisApp
  );
} else {
  initializeJarvisApp();
}

/* ================= END OF JARVIS APP ================= */
