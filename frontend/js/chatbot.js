// frontend/js/chatbot.js

const toggleBtn = document.getElementById('chatbot-toggle');
const popup = document.getElementById('chatbot-popup');
const messagesEl = document.getElementById('chatbot-messages');
const inputEl = document.getElementById('chatbot-input');
const sendBtn = document.getElementById('chatbot-send');

// 1) Toggle open/close
toggleBtn.addEventListener('click', () => {
    popup.style.display = popup.style.display === 'flex' ? 'none' : 'flex';
    if (popup.style.display === 'flex') inputEl.focus();
});

// 2) Send on click or Enter
sendBtn.addEventListener('click', sendMessage);
inputEl.addEventListener('keypress', e => {
    if (e.key === 'Enter') sendMessage();
});

function appendMessage(author, text) {
    const div = document.createElement('div');
    div.style.marginBottom = '8px';
    div.innerHTML = `<strong>${author}:</strong> ${text}`;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
}

async function sendMessage() {
    const text = inputEl.value.trim();
    if (!text) return;
    appendMessage('You', text);
    inputEl.value = '';

    try {
        const resp = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: text })
        });
        const data = await resp.json();
        appendMessage('Bot', data.success ? data.response : 'Error: ' + data.error);
    } catch (err) {
        appendMessage('Bot', 'Network Error');
    }
}
