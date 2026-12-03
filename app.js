
/* =====================================================
   J.A.R.V.I.S — ADVANCED PERSONAL AI ASSISTANT
   Voice | AI | Memory | Wake Word | Android | HUD
===================================================== */

"use strict";

// ---------------- DOM ELEMENTS ----------------

const $ = (id) => document.getElementById(id);

const chat = $("chat");
const micButton = $("micButton");
const micText = $("micText");
const label = $("listeningLabel");
const hero = document.querySelector(".hero");
const input = $("messageInput");
const chatForm = $("chatForm");
const clearButton = $("clearButton");
const supportHint = $("supportHint");

// ---------------- CONFIGURATION ----------------

const CONFIG = {
    assistantName: "JARVIS",
    wakeWord: "hey jarvis",

    // CLOUDFLARE WORKER AI CONNECTION
    aiEndpoint: "https://floral-tree-a287.harshchaudhary-codes.workers.dev/api/chat",

    aiEnabled: true,

    language: "en-IN",
    hindiLanguage: "hi-IN",

    maxHistory: 30,
    autoSpeak: true,
    wakeWordEnabled: false
};

// ---------------- STATE ----------------

let recognition = null;
let listening = false;
let wakeMode = false;
let speaking = false;

let conversation = [];
let userMemory = {};

let currentLanguage = CONFIG.language;

// ---------------- STORAGE ----------------

function loadMemory() {
    try {
        conversation = JSON.parse(
            localStorage.getItem("jarvis_history") || "[]"
        );

        userMemory = JSON.parse(
            localStorage.getItem("jarvis_memory") || "{}"
        );
    } catch (error) {
        conversation = [];
        userMemory = {};
    }
}

function saveMemory() {
    try {
        localStorage.setItem(
            "jarvis_history",
            JSON.stringify(conversation.slice(-CONFIG.maxHistory))
        );

        localStorage.setItem(
            "jarvis_memory",
            JSON.stringify(userMemory)
        );
    } catch (error) {
        console.warn("JARVIS storage unavailable:", error);
    }
}

// ---------------- CHAT SYSTEM ----------------

function addMessage(text, who = "assistant", save = true) {
    if (!chat) return;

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

    body.append(name, p);
    article.append(avatar, body);
    chat.append(article);

    chat.scrollTop = chat.scrollHeight;

    if (save) {
        conversation.push({
            role: who === "assistant" ? "assistant" : "user",
            content: text,
            time: Date.now()
        });

        conversation = conversation.slice(-CONFIG.maxHistory);
        saveMemory();
    }
}

function restoreChat() {
    if (!chat) return;

    chat.innerHTML = "";

    conversation.forEach(item => {
        addMessage(
            item.content,
            item.role === "assistant" ? "assistant" : "user",
            false
        );
    });

    if (!conversation.length) {
        addMessage(
            "Systems online. Good to see you, sir. JARVIS is ready.",
            "assistant"
        );
    }
}

// ---------------- VOICE OUTPUT ----------------

function speak(text) {
    if (!CONFIG.autoSpeak || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.lang = /[\u0900-\u097F]/.test(text)
        ? "hi-IN"
        : currentLanguage;

    utterance.rate = 0.95;
    utterance.pitch = 0.85;
    utterance.volume = 1;

    utterance.onstart = () => {
        speaking = true;
        hero?.classList.add("speaking");
    };

    utterance.onend = () => {
        speaking = false;
        hero?.classList.remove("speaking");
    };

    window.speechSynthesis.speak(utterance);
}

function stopSpeaking() {
    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }

    speaking = false;
    hero?.classList.remove("speaking");
}

// ---------------- HUD STATUS ----------------

function setStatus(status, message) {
    if (label) label.textContent = message;

    hero?.classList.remove(
        "listening",
        "speaking",
        "thinking",
        "online"
    );

    if (status) hero?.classList.add(status);
}

// ---------------- DATE AND TIME ----------------

function getTime() {
    return new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit"
    });
}

function getDate() {
    return new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    });
}

// ---------------- WEB SEARCH ----------------

function googleSearch(query) {
    const url =
        "https://www.google.com/search?q=" +
        encodeURIComponent(query);

    window.open(url, "_blank", "noopener,noreferrer");

    return `Searching Google for ${query}.`;
}

function openYouTube(query = "") {
    const url = query
        ? "https://www.youtube.com/results?search_query=" +
          encodeURIComponent(query)
        : "https://www.youtube.com";

    window.open(url, "_blank", "noopener,noreferrer");

    return query
        ? `Searching YouTube for ${query}.`
        : "Opening YouTube.";
}

// ---------------- ANDROID APP LAUNCHER ----------------

const androidApps = {
    youtube: {
        intent: "intent://www.youtube.com/#Intent;scheme=https;package=com.google.android.youtube;end",
        fallback: "https://www.youtube.com"
    },

    chrome: {
        intent: "googlechrome://"
    },

    whatsapp: {
        intent: "intent://send/#Intent;scheme=smsto;package=com.whatsapp;end",
        fallback: "https://web.whatsapp.com"
    },

    maps: {
        intent: "geo:0,0?q=",
        fallback: "https://maps.google.com"
    },

    settings: {
        intent: "intent:#Intent;action=android.settings.SETTINGS;end"
    }
};

function openApp(app) {
    const item = androidApps[app];

    if (!item) return `I don't have a launcher for ${app}.`;

    if (item.intent.startsWith("geo:")) {
        window.location.href = item.intent;
        return "Opening Maps.";
    }

    if (item.fallback) {
        window.location.href = item.intent;

        setTimeout(() => {
            if (document.visibilityState === "visible") {
                window.location.href = item.fallback;
            }
        }, 1500);
    } else {
        window.location.href = item.intent;
    }

    return `Attempting to open ${app}.`;
}

// ---------------- PERSONAL MEMORY ----------------

function rememberInformation(raw) {
    const match = raw.match(
        /(?:remember that|remember|my name is|call me)\s+(.+)/i
    );

    if (!match) return null;

    const value = match[1].trim();

    if (!value) return "Please tell me what I should remember.";

    if (/my name is|call me/i.test(raw)) {
        userMemory.name = value;
        saveMemory();
        return `Understood. I will call you ${value}.`;
    }

    const notes = userMemory.notes || [];
    notes.push(value);

    userMemory.notes = notes.slice(-30);
    saveMemory();

    return "I have saved that information on this device.";
}

// ---------------- LOCAL COMMAND ENGINE ----------------

function localCommand(raw) {
    const q = raw.toLowerCase().trim();

    if (!q) return null;

    // Stop speech
    if (/\b(stop speaking|stop talking|be quiet|quiet)\b/.test(q)) {
        stopSpeaking();
        return "Voice output stopped.";
    }

    // Time
    if (/\b(time|current time)\b/.test(q)) {
        return `The current time is ${getTime()}.`;
    }

    // Date
    if (/\b(date|today|what day)\b/.test(q)) {
        return `Today is ${getDate()}.`;
    }

    // Remember
    const memoryReply = rememberInformation(raw);
    if (memoryReply) return memoryReply;

    // Recall
    if (/\b(what is my name|who am i)\b/.test(q)) {
        return userMemory.name
            ? `Your name is ${userMemory.name}.`
            : "You haven't told me your name yet.";
    }

    if (q.includes("what do you remember")) {
        const notes = userMemory.notes || [];

        return notes.length
            ? "Here is what I remember: " + notes.join(". ")
            : "I don't have any saved notes yet.";
    }

    // YouTube
    if (q.includes("youtube")) {
        const term = raw.replace(/.*youtube/i, "").trim();
        return openYouTube(term);
    }

    // Google
    if (q.includes("google") || q.startsWith("search")) {
        const term = raw
            .replace(/^(hey jarvis[, ]*)?/i, "")
            .replace(/^(search|google)( for)?/i, "")
            .trim();

        return googleSearch(term || "Google");
    }

    // Android apps
    const appMatch = q.match(
        /\b(open|launch|start)\s+(youtube|chrome|whatsapp|maps|settings)\b/
    );

    if (appMatch) {
        return openApp(appMatch[2]);
    }

    // Greetings
    if (/\b(hello|hi|hey jarvis)\b/.test(q)) {
        return "Hello, sir. All systems are operational. How may I assist you?";
    }

    // Clear
    if (q.includes("clear chat")) {
        conversation = [];
        saveMemory();
        chat.innerHTML = "";
        return "Conversation cleared. Ready for your next command.";
    }

    // Help
    if (q.includes("help") || q.includes("what can you do")) {
        return [
            "My available commands are:",
            "Tell me the time",
            "Tell me today's date",
            "Search Google for something",
            "Open YouTube",
            "Open WhatsApp",
            "Open Chrome",
            "Open Maps",
            "Remember that something",
            "What do you remember",
            "Stop speaking"
        ].join(". ");
    }

    return null;
}

// ---------------- ONLINE AI BRAIN ----------------

async function askAI(message) {
    if (!CONFIG.aiEnabled) return null;

    setStatus("thinking", "CONNECTING TO CLOUDFLARE AI...");

    try {
        const response = await fetch(CONFIG.aiEndpoint, {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                message,
                history: conversation.slice(-12),
                memory: userMemory
            })
        });

        if (!response.ok) {
            throw new Error(`AI server error: ${response.status}`);
        }

        const data = await response.json();

        if (!data.reply) {
            throw new Error("No AI reply received.");
        }

        return data.reply;

    } catch (error) {
        console.error("Cloudflare AI error:", error);

        return "Sir, I cannot connect to my Cloudflare AI brain right now. Please check the Worker API deployment and connection.";
    }
}

// ---------------- MAIN RESPONSE SYSTEM ----------------

async function respond(raw) {
    const command = raw.trim();

    if (!command) return;

    setStatus("thinking", "ANALYSING...");

    let answer = localCommand(command);

    // If no local command matches, use Cloudflare AI
    if (!answer) {
        answer = await askAI(command);
    }

    if (!answer) {
        answer =
            "I received your command, sir. My online AI brain is not enabled.";
    }

    addMessage(answer, "assistant");

    setStatus("online", "SYSTEM ONLINE");

    speak(answer);
}

// ---------------- SUBMIT SYSTEM ----------------

async function submitText(text) {
    const value = text.trim();

    if (!value) return;

    addMessage(value, "user");

    await respond(value);
}

if (chatForm) {
    chatForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const value = input?.value || "";

        if (input) input.value = "";

        await submitText(value);
    });
}

// ---------------- CLEAR BUTTON ----------------

clearButton?.addEventListener("click", () => {
    conversation = [];
    saveMemory();

    if (chat) chat.innerHTML = "";

    addMessage("Conversation cleared. All systems ready.");
});

// ---------------- QUICK COMMANDS ----------------

document.querySelectorAll(".quick-card").forEach(button => {
    button.addEventListener("click", () => {
        submitText(button.dataset.command || button.textContent);
    });
});

// ---------------- VOICE RECOGNITION ----------------

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

function setupRecognition() {
    if (!SpeechRecognition) {
        if (supportHint) {
            supportHint.textContent =
                "Voice recognition unavailable. Please use Chrome on Android or type your command.";
        }

        if (micButton) {
            micButton.addEventListener("click", () => {
                addMessage(
                    "Voice recognition is not supported in this browser.",
                    "assistant"
                );
            });
        }

        return;
    }

    recognition = new SpeechRecognition();

    recognition.lang = currentLanguage;
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
        listening = true;

        setStatus("listening", "I'M LISTENING...");

        if (micText) micText.textContent = "LISTENING...";
    };

    recognition.onresult = async (event) => {
        const transcript = event.results[0][0].transcript.trim();

        if (!transcript) return;

        // Wake word handling
        if (wakeMode) {
            if (!transcript.toLowerCase().includes(CONFIG.wakeWord)) {
                return;
            }

            wakeMode = false;

            const command = transcript
                .replace(/hey jarvis/i, "")
                .trim();

            if (command) {
                await submitText(command);
            } else {
                speak("Yes sir. I'm listening.");
            }

            return;
        }

        await submitText(transcript);
    };

    recognition.onerror = (event) => {
        console.warn("Voice error:", event.error);

        if (event.error !== "no-speech" &&
            event.error !== "aborted") {
            addMessage(
                "Microphone issue: " + event.error +
                ". Please check microphone permissions.",
                "assistant"
            );
        }
    };

    recognition.onend = () => {
        listening = false;

        if (micText) micText.textContent = "TAP TO SPEAK";

        if (!speaking) {
            setStatus("online", "SYSTEM ONLINE");
        }
    };

    micButton?.addEventListener("click", () => {
        if (listening) {
            recognition.stop();
            return;
        }

        currentLanguage =
            input?.value &&
            /[\u0900-\u097F]/.test(input.value)
                ? "hi-IN"
                : "en-IN";

        recognition.lang = currentLanguage;

        try {
            recognition.start();
        } catch (error) {
            console.warn("Recognition start:", error);
        }
    });
}

// ---------------- WAKE WORD MODE ----------------

function enableWakeWord() {
    if (!recognition) {
        addMessage("Voice recognition is unavailable.", "assistant");
        return;
    }

    if (wakeMode) return;

    wakeMode = true;
    recognition.continuous = true;
    recognition.lang = "en-IN";

    try {
        recognition.start();

        addMessage(
            'Wake word mode enabled. Say "Hey JARVIS".',
            "assistant"
        );
    } catch (error) {
        wakeMode = false;
        addMessage(
            "Could not enable wake word mode. Try tapping the microphone again.",
            "assistant"
        );
    }
}

function disableWakeWord() {
    wakeMode = false;

    if (recognition && listening) {
        recognition.stop();
    }

    addMessage("Wake word mode disabled.", "assistant");
}

// ---------------- LANGUAGE SWITCH ----------------

function setLanguage(language) {
    if (language === "Hindi") {
        currentLanguage = "hi-IN";
    } else {
        currentLanguage = "en-IN";
    }

    if (recognition) {
        recognition.lang = currentLanguage;
    }

    addMessage(
        `Voice language changed to ${language}.`,
        "assistant"
    );
}

// ---------------- AUTO GREETING ----------------

function bootJarvis() {
    loadMemory();
    restoreChat();
    setupRecognition();

    setStatus("online", "ALL SYSTEMS ONLINE");

    console.log("JARVIS INITIALIZED SUCCESSFULLY");
}

// ---------------- INITIALIZE ----------------

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootJarvis);
} else {
    bootJarvis();
}

// ---------------- SERVICE WORKER ----------------

if ("serviceWorker" in navigator &&
    location.protocol.startsWith("http")) {

    window.addEventListener("load", () => {
        navigator.serviceWorker
            .register("./sw.js")
            .catch(error => {
                console.warn("Service worker:", error);
            });
    });
}

// ---------------- GLOBAL CONTROLS ----------------

window.JARVIS = {
    speak,
    stopSpeaking,
    enableWakeWord,
    disableWakeWord,
    setLanguage,
    submitText,
    getTime,
    getDate
};
