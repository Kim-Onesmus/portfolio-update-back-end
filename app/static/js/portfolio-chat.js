document.addEventListener('DOMContentLoaded', () => {
    const panel = document.getElementById('portfolioChatPanel');
    const toggle = document.getElementById('portfolioChatToggle');
    const closeButton = document.getElementById('portfolioChatClose');
    const form = document.getElementById('portfolioChatForm');
    const input = document.getElementById('portfolioChatInput');
    const messages = document.getElementById('portfolioChatMessages');
    const sendButton = document.getElementById('portfolioChatSend');
    const status = document.getElementById('portfolioChatStatus');
    const csrfInput = document.querySelector('#portfolioChatCsrfForm [name=csrfmiddlewaretoken]');

    if (!panel || !toggle || !closeButton || !form || !input || !messages || !sendButton || !status) {
        return;
    }

    const setOpen = (isOpen) => {
        panel.classList.toggle('hidden', !isOpen);
        panel.classList.toggle('flex', isOpen);
        panel.setAttribute('aria-hidden', String(!isOpen));
        toggle.setAttribute('aria-expanded', String(isOpen));
        if (isOpen) input.focus();
    };

    const addMessage = (text, isVisitor) => {
        const message = document.createElement('p');
        message.className = isVisitor
            ? 'ml-auto max-w-[90%] rounded-2xl rounded-tr-sm bg-primary p-3 text-sm text-white'
            : 'max-w-[90%] rounded-2xl rounded-tl-sm bg-white p-3 text-sm text-gray-700 shadow-sm';
        message.textContent = text;
        messages.appendChild(message);
        messages.scrollTop = messages.scrollHeight;
    };

    toggle.addEventListener('click', () => {
        setOpen(panel.classList.contains('hidden'));
    });

    closeButton.addEventListener('click', () => {
        setOpen(false);
        toggle.focus();
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !panel.classList.contains('hidden')) {
            setOpen(false);
            toggle.focus();
        }
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const message = input.value.trim();
        if (!message) return;

        addMessage(message, true);
        input.value = '';
        input.disabled = true;
        sendButton.disabled = true;
        status.textContent = 'Thinking...';

        try {
            const response = await fetch(panel.dataset.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': csrfInput ? csrfInput.value : ''
                },
                body: JSON.stringify({ message })
            });
            const data = await response.json();

            if (!response.ok) {
                addMessage(data.message || 'The assistant is unavailable. Please try again later.', false);
                status.textContent = '';
                return;
            }

            if (typeof data.answer !== 'string' || !data.answer.trim()) {
                addMessage('The assistant returned an invalid response. Please try again.', false);
                status.textContent = '';
                return;
            }

            addMessage(data.answer.trim(), false);
            status.textContent = typeof data.notice === 'string' ? data.notice : '';
        } catch (error) {
            addMessage('I could not reach the assistant. Please try again later.', false);
            status.textContent = '';
        } finally {
            input.disabled = false;
            sendButton.disabled = false;
            input.focus();
        }
    });
});
