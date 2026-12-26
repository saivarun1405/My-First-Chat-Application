
const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const micBtn = document.getElementById("mic-btn");
const voiceLang = document.getElementById("voice-lang");
const voiceStatus = document.getElementById("voice-status");

const API_URL = "https://my-first-chat-application-1.onrender.com/api/chat";

let conversation = [];

const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

let recognition = null;
let isListening = false;
let autoSend = false;

const VOICE_ERRORS = {
    "not-allowed": "Microphone is blocked. Allow microphone access.",
    "service-not-allowed": "Speech recognition is not allowed.",
    "no-speech": "No speech detected. Please try again.",
    "audio-capture": "No microphone found.",
    "network": "Voice service unavailable. Check your internet.",
    "language-not-supported": "This language is not supported."
};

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

        if (!data.reply) {
            throw new Error("No response received from the server.");
        }

        loadingMessage.textContent = data.reply;

        conversation.push({
            role: "model",
            text: data.reply
        });

    } catch (error) {
        console.error("Chat Error:", error);

        conversation.pop();

        loadingMessage.textContent =
            error.message === "Failed to fetch"
                ? "Cannot connect to the server. Please try again."
                : error.message;

    } finally {
        chatBox.scrollTop = chatBox.scrollHeight;

        sendBtn.disabled = false;
        micBtn.disabled = !SpeechRecognition;

        userInput.focus();
    }
}

/* VOICE INPUT */

function setListening(value) {
    isListening = value;

    micBtn.classList.toggle("listening", value);

    micBtn.textContent = value ? "⏹️" : "🎤";

    micBtn.setAttribute(
        "aria-label",
        value ? "Stop listening" : "Speak your question"
    );
}

function startListening() {
    if (!SpeechRecognition || sendBtn.disabled) return;

    recognition = new SpeechRecognition();

    recognition.lang = voiceLang.value;
    recognition.interimResults = true;
    recognition.continuous = false;

    const typedText = userInput.value.trim();

    autoSend = false;

    recognition.onstart = () => {
        setListening(true);
        voiceStatus.textContent = "🎙️ Listening... Speak now";
    };

    recognition.onresult = (event) => {
        const spoken = Array.from(event.results)
            .map(result => result[0].transcript)
            .join("");

        userInput.value = typedText
            ? `${typedText} ${spoken}`
            : spoken;

        autoSend = true;
    };

    recognition.onerror = (event) => {
        autoSend = false;

        if (event.error !== "aborted") {
            voiceStatus.textContent =
                VOICE_ERRORS[event.error] ||
                `Voice error: ${event.error}`;
        }
    };

    recognition.onend = () => {
        setListening(false);

        if (voiceStatus.textContent.startsWith("🎙️")) {
            voiceStatus.textContent = "";
        }

        if (autoSend) {
            autoSend = false;
            sendMessage();
        }
    };

    try {
        recognition.start();
    } catch (error) {
        setListening(false);
        voiceStatus.textContent = "Unable to start microphone.";
    }
}

/* MICROPHONE BUTTON */

if (SpeechRecognition) {
    micBtn.addEventListener("click", () => {
        if (isListening) {
            recognition.stop();
        } else {
            startListening();
        }
    });
} else {
    micBtn.disabled = true;
    micBtn.title = "Voice input is not supported in this browser";

    voiceStatus.textContent =
        "Voice input needs Chrome, Edge or Safari.";
}

/* SEND MESSAGE */

function sendTyped() {
    if (isListening && recognition) {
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
