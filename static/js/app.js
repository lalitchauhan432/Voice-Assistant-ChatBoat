/* ── Chanakya – Client-side logic ────────────────────────────────────── */

const chatArea   = document.getElementById("chatArea");
const textInput  = document.getElementById("textInput");
const sendBtn    = document.getElementById("sendBtn");
const micBtn     = document.getElementById("micBtn");
const statusBadge = document.getElementById("statusBadge");
const statusText  = statusBadge.querySelector(".status-text");
const welcomeMsg  = document.getElementById("welcomeMessage");

let isListening = false;
let recognition  = null;

/* ── Speech Synthesis (TTS) ──────────────────────────────────────────── */

function speak(text) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1;
    utter.pitch = 1;
    // Pick a good voice if available
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(v => v.name.includes("Google") && v.lang.startsWith("en"))
                   || voices.find(v => v.lang.startsWith("en"));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
}

// Ensure voices are loaded
if ("speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = () => {};
}

/* ── Speech Recognition ──────────────────────────────────────────────── */

function initRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;
    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = "en-US";

    rec.onstart = () => {
        isListening = true;
        micBtn.classList.add("active");
        setStatus("Listening...", "listening");
    };

    rec.onend = () => {
        isListening = false;
        micBtn.classList.remove("active");
        setStatus("Ready", "");
    };

    rec.onerror = (e) => {
        console.error("Speech error:", e.error);
        isListening = false;
        micBtn.classList.remove("active");
        setStatus("Ready", "");
    };

    rec.onresult = (e) => {
        const transcript = e.results[0][0].transcript;
        textInput.value = transcript;
        sendCommand(transcript);
    };

    return rec;
}

recognition = initRecognition();

/* ── Status Badge ────────────────────────────────────────────────────── */

function setStatus(text, cls) {
    statusText.textContent = text;
    statusBadge.className = "status-badge" + (cls ? " " + cls : "");
}

/* ── Send Command ────────────────────────────────────────────────────── */

async function sendCommand(text) {
    text = text.trim();
    if (!text) return;

    // Remove welcome message
    if (welcomeMsg) welcomeMsg.remove();

    // Add user message
    appendUserMessage(text);
    textInput.value = "";

    // Typing indicator
    const typing = appendTypingIndicator();
    setStatus("Thinking...", "thinking");

    try {
        const res = await fetch("/api/command", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ command: text }),
        });
        const data = await res.json();
        typing.remove();
        setStatus("Ready", "");
        renderResponse(data);
    } catch (err) {
        typing.remove();
        setStatus("Ready", "");
        appendBotMessage("Something went wrong. Please try again.");
    }
}

/* ── Render Helpers ──────────────────────────────────────────────────── */

function appendUserMessage(text) {
    const el = document.createElement("div");
    el.className = "message user";
    el.innerHTML = `
        <div class="message-avatar">U</div>
        <div class="message-content">${escapeHTML(text)}</div>
    `;
    chatArea.appendChild(el);
    scrollToBottom();
}

function appendBotMessage(text) {
    const el = document.createElement("div");
    el.className = "message bot";
    el.innerHTML = `
        <div class="message-avatar">C</div>
        <div class="message-content">${escapeHTML(text)}</div>
    `;
    chatArea.appendChild(el);
    scrollToBottom();
    speak(text);
}

function appendTypingIndicator() {
    const el = document.createElement("div");
    el.className = "message bot";
    el.innerHTML = `
        <div class="message-avatar">C</div>
        <div class="typing-indicator">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
        </div>
    `;
    chatArea.appendChild(el);
    scrollToBottom();
    return el;
}

function renderResponse(data) {
    switch (data.type) {
        case "wikipedia":
            renderWikipedia(data);
            break;
        case "play":
            renderPlay(data);
            break;
        case "joke":
            renderJoke(data);
            break;
        case "time":
            renderTime(data);
            break;
        case "stop":
            appendBotMessage(data.text);
            break;
        default:
            appendBotMessage(data.text);
    }
}

/* ── Wikipedia Card ──────────────────────────────────────────────────── */

function renderWikipedia(data) {
    const el = document.createElement("div");
    el.className = "message bot";

    let thumbHTML = "";
    if (data.thumbnail) {
        thumbHTML = `<img class="wiki-thumb" src="${escapeHTML(data.thumbnail)}" 
                      alt="${escapeHTML(data.title)}" onerror="this.style.display='none'">`;
    }

    el.innerHTML = `
        <div class="message-avatar">C</div>
        <div class="wiki-card">
            <div class="wiki-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                <span>Wikipedia</span>
            </div>
            <div class="wiki-card-body">
                ${thumbHTML}
                <h3>${escapeHTML(data.title)}</h3>
                <p>${escapeHTML(data.text)}</p>
                <a href="${escapeHTML(data.url)}" target="_blank" rel="noopener" class="wiki-link">
                    Read More
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
                </a>
            </div>
        </div>
    `;
    chatArea.appendChild(el);
    scrollToBottom();
    speak(data.text);
}

/* ── Play Card ───────────────────────────────────────────────────────── */

function renderPlay(data) {
    const el = document.createElement("div");
    el.className = "message bot";
    el.innerHTML = `
        <div class="message-avatar">C</div>
        <div class="play-card">
            <div class="play-card-icon">
                <svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                <span>YouTube</span>
            </div>
            <p>${escapeHTML(data.text)}</p>
            <a href="${escapeHTML(data.url)}" target="_blank" rel="noopener">
                Open YouTube
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" width="14" height="14"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
            </a>
        </div>
    `;
    chatArea.appendChild(el);
    scrollToBottom();
    speak(data.text);
    // Auto-open
    window.open(data.url, "_blank");
}

/* ── Joke Card ───────────────────────────────────────────────────────── */

function renderJoke(data) {
    const el = document.createElement("div");
    el.className = "message bot";
    el.innerHTML = `
        <div class="message-avatar">C</div>
        <div class="joke-card">
            <div class="joke-icon">
                <span style="font-size:1.1rem;">😄</span>
                <span>Joke</span>
            </div>
            <p>${escapeHTML(data.text)}</p>
        </div>
    `;
    chatArea.appendChild(el);
    scrollToBottom();
    speak(data.text);
}

/* ── Time Card ───────────────────────────────────────────────────────── */

function renderTime(data) {
    const el = document.createElement("div");
    el.className = "message bot";
    el.innerHTML = `
        <div class="message-avatar">C</div>
        <div class="time-card">
            <div class="time-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            </div>
            <p>${escapeHTML(data.text)}</p>
        </div>
    `;
    chatArea.appendChild(el);
    scrollToBottom();
    speak(data.text);
}

/* ── Utilities ───────────────────────────────────────────────────────── */

function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

function scrollToBottom() {
    requestAnimationFrame(() => {
        chatArea.scrollTop = chatArea.scrollHeight;
    });
}

/* ── Event Listeners ─────────────────────────────────────────────────── */

sendBtn.addEventListener("click", () => sendCommand(textInput.value));

textInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        sendCommand(textInput.value);
    }
});

micBtn.addEventListener("click", () => {
    if (!recognition) {
        alert("Speech recognition is not supported in this browser. Please use Chrome or Edge.");
        return;
    }
    if (isListening) {
        recognition.stop();
    } else {
        recognition.start();
    }
});

// Quick action buttons
document.querySelectorAll(".quick-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        const cmd = btn.getAttribute("data-cmd");
        textInput.value = cmd;
        sendCommand(cmd);
    });
});
