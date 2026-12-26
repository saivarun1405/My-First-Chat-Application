const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const micBtn = document.getElementById("mic-btn");
const voiceLang = document.getElementById("voice-lang");
const voiceStatus = document.getElementById("voice-status");

// Same address when the backend serves the page, otherwise call port 5000.
const API_URL = location.port === "5000"
    ? "/api/chat"
    : "https://my-first-chat-application-1.onrender.com/";

let conversation = [];

function addMessage(text, sender) {
    const message = document.createElement("div");
    message.classList.add("message", sender);
    message.textContent = text;

    chatBox.appendChild(message);
    chatBox.scrollTop = chatBox.scrollHeight;

    return message;
}

async function sendMessage() {
    const text = userInput.value.trim();

    if (!text || sendBtn.disabled) return;

    addMessage(text, "user");

    conversation.push({
        role: "user",
        text: text
    });

    userInput.value = "";
    voiceStatus.textContent = "";
    sendBtn.disabled = true;
    micBtn.disabled = true;

    const loadingMessage = addMessage("Thinking... 🍃", "bot");

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                messages: conversation
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Something went wrong.");
        }

        loadingMessage.textContent = data.reply;

        conversation.push({
            role: "model",
            text: data.reply
        });

    } catch (error) {
        conversation.pop(); // do not keep a question that got no answer
        loadingMessage.textContent = error.message === "Failed to fetch"
            ? "Cannot reach the server. Is the backend running?"
            : error.message;
    }

    chatBox.scrollTop = chatBox.scrollHeight;
    sendBtn.disabled = false;
    micBtn.disabled = !SpeechRecognition;
    userInput.focus();
}

/* ---------- Voice input (Web Speech API, built into the browser) ---------- */
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

let recognition = null;
let isListening = false;
let autoSend = false;

const VOICE_ERRORS = {
    "not-allowed": "Microphone is blocked. Allow it from the icon near the address bar.",
    "service-not-allowed": "Speech recognition is not allowed in this browser.",
    "no-speech": "I did not hear anything. Tap the mic and try again.",
    "audio-capture": "No microphone found.",
    "network": "Voice service unreachable. Check your internet or use Chrome / Edge.",
    "language-not-supported": "This language is not supported by your browser."
};

function setListening(value) {
    isListening = value;
    micBtn.classList.toggle("listening", value);
    micBtn.textContent = value ? "⏹️" : "🎤";
    micBtn.setAttribute("aria-label", value ? "Stop listening" : "Speak your question");
}

function startListening() {
    recognition = new SpeechRecognition();
    recognition.lang = voiceLang.value;
    recognition.interimResults = true; // show words while you speak
    recognition.continuous = false;    // stops when you pause

    const typedText = userInput.value.trim();
    autoSend = false;

    recognition.onstart = () => {
        setListening(true);
        voiceStatus.textContent = "🎙️ Listening... speak now";
    };

    recognition.onresult = (event) => {
        const spoken = Array.from(event.results)
            .map(result => result[0].transcript)
            .join("");

        userInput.value = typedText ? `${typedText} ${spoken}` : spoken;
        autoSend = true;
    };

    recognition.onerror = (event) => {
        autoSend = false;
        if (event.error !== "aborted") {
            voiceStatus.textContent = VOICE_ERRORS[event.error] || `Voice error: ${event.error}`;
        }
    };

    recognition.onend = () => {
        setListening(false);
        if (voiceStatus.textContent.startsWith("🎙️")) voiceStatus.textContent = "";
        if (autoSend) sendMessage(); // question goes to the bot automatically
    };

    recognition.start();
}

if (SpeechRecognition) {
    micBtn.addEventListener("click", () => {
        if (isListening) {
            recognition.stop(); // finish now and send what was heard
        } else {
            startListening();
        }
    });
} else {
    micBtn.disabled = true;
    micBtn.title = "Voice input is not supported in this browser";
    voiceStatus.textContent = "Voice input needs Chrome, Edge or Safari.";
}

// If the user sends by hand while the mic is on, stop the mic first.
function sendTyped() {
    if (isListening) {
        autoSend = false;
        recognition.onresult = null;
        recognition.abort();
    }
    sendMessage();
}

sendBtn.addEventListener("click", sendTyped);

userInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.isComposing) {
        sendTyped();
    }
});