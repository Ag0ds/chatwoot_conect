function init() {
    console.log("Chatwoot Custom Extensão carregada...");
    
    if (!document.getElementById('chatwoot-custom-css-fix')) {
        const style = document.createElement('style');
        style.id = 'chatwoot-custom-css-fix';
        style.innerHTML = `
.chatwoot-custom-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    margin-right: 8px;
}
.chatwoot-custom-btn svg {
    width: 20px;
    height: 20px;
    fill: currentColor;
}
.chatwoot-custom-menu {
    position: absolute;
    bottom: 100%;
    left: 0;
    margin-bottom: 10px;
    background: white;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    border: 1px solid #e2e8f0;
    display: none;
    flex-direction: column;
    padding: 12px;
    z-index: 9999;
    width: 280px;
}
.chatwoot-custom-menu.show {
    display: flex;
}
.chatwoot-gif-search, .chatwoot-schedule-input {
    width: 100%;
    padding: 8px;
    border: 1px solid #e2e8f0;
    border-radius: 4px;
    margin-bottom: 8px;
    box-sizing: border-box;
    font-size: 14px;
}
.chatwoot-gif-search:focus, .chatwoot-schedule-input:focus {
    outline: none;
    border-color: #1f93ff;
}
.chatwoot-gif-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    max-height: 200px;
    overflow-y: auto;
}
.chatwoot-gif-grid img {
    width: 100%;
    height: 80px;
    object-fit: cover;
    border-radius: 4px;
    cursor: pointer;
    background: #f7fafc;
}
.chatwoot-gif-grid img:hover {
    opacity: 0.8;
}
.chatwoot-gif-loading {
    text-align: center;
    padding: 10px;
    font-size: 12px;
    color: #a0aec0;
}
.conversation-wrap .message-wrap img {
    min-width: 280px;
    width: 100%;
    height: auto;
    object-fit: cover;
    border-radius: 4px;
}
.schedule-submit-btn {
    background: #1f93ff;
    color: white;
    border: none;
    padding: 8px;
    border-radius: 4px;
    cursor: pointer;
    font-weight: bold;
}
.schedule-submit-btn:hover {
    background: #007ae6;
}
        `;
        document.head.appendChild(style);
    }

    const observer = new MutationObserver((mutations) => {
        const allButtons = Array.from(document.querySelectorAll('button'));
        const sendButton = allButtons.find(b => b.textContent.includes('Enviar') || b.textContent.includes('Send') || b.classList.contains('button--send'));
        
        if (sendButton) {
            if (!document.querySelector('#injected-gif-btn')) {
                injectGifButton(sendButton);
            }
            if (!document.querySelector('#injected-schedule-btn')) {
                injectScheduleButton(sendButton);
            }
        }
    });

    observer.observe(document.body, { childList: true, subtree: true });
}

function injectGifButton(sendButton) {
    const wrapper = document.createElement('div');
    wrapper.style.position = 'relative';
    wrapper.style.display = 'inline-flex';
    wrapper.id = 'injected-gif-btn';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chatwoot-custom-btn';
    btn.title = 'Enviar GIF';
    btn.innerHTML = `<svg viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"></rect><text x="50%" y="53%" dominant-baseline="middle" text-anchor="middle" stroke="none" style="font-family:sans-serif;font-weight:900;font-size:9.5px;">GIF</text></svg>`;

    const menu = document.createElement('div');
    menu.className = 'chatwoot-custom-menu';
    
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'chatwoot-gif-search';
    searchInput.placeholder = 'Pesquisar GIF...';
    
    const grid = document.createElement('div');
    grid.className = 'chatwoot-gif-grid';
    
    menu.appendChild(searchInput);
    menu.appendChild(grid);

    let searchTimeout;
    const fetchGifs = async (query = '') => {
        grid.innerHTML = '<div class="chatwoot-gif-loading">Carregando...</div>';
        try {
            let url = 'https://g.tenor.com/v1/trending?key=LIVDSRZULELA&limit=8';
            if (query.trim()) {
                url = `https://g.tenor.com/v1/search?q=${encodeURIComponent(query)}&key=LIVDSRZULELA&limit=12`;
            }
            const res = await fetch(url);
            const data = await res.json();
            
            grid.innerHTML = '';
            
            if (data.results && data.results.length > 0) {
                data.results.forEach(gif => {
                    const img = document.createElement('img');
                    img.src = gif.media[0].tinygif.url;
                    img.onclick = (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        sendGifUrl(gif.media[0].gif.url);
                        menu.classList.remove('show');
                        searchInput.value = '';
                    };
                    grid.appendChild(img);
                });
            } else {
                grid.innerHTML = '<div class="chatwoot-gif-loading">Nenhum GIF encontrado</div>';
            }
        } catch (err) {
            grid.innerHTML = '<div class="chatwoot-gif-loading">Erro ao carregar GIFs</div>';
        }
    };

    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            fetchGifs(e.target.value);
        }, 500);
    });

    searchInput.addEventListener('click', (e) => {
        e.stopPropagation();
    });

    wrapper.appendChild(btn);
    wrapper.appendChild(menu);

    btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        document.querySelectorAll('.chatwoot-custom-menu').forEach(m => {
            if (m !== menu) m.classList.remove('show');
        });
        const isShowing = menu.classList.contains('show');
        if (!isShowing) {
            menu.classList.add('show');
            if (grid.children.length === 0) fetchGifs();
            setTimeout(() => searchInput.focus(), 100);
        } else {
            menu.classList.remove('show');
        }
    };

    appendButtonToLeftActions(sendButton, wrapper, btn);
}

function injectScheduleButton(sendButton) {
    const wrapper = document.createElement('div');
    wrapper.style.position = 'relative';
    wrapper.style.display = 'inline-flex';
    wrapper.id = 'injected-schedule-btn';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chatwoot-custom-btn';
    btn.title = 'Agendar Mensagem';
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`;

    const menu = document.createElement('div');
    menu.className = 'chatwoot-custom-menu';
    
    const textInput = document.createElement('textarea');
    textInput.className = 'chatwoot-schedule-input';
    textInput.placeholder = 'Mensagem a ser agendada...';
    textInput.rows = 3;
    
    const dateInput = document.createElement('input');
    dateInput.type = 'datetime-local';
    dateInput.className = 'chatwoot-schedule-input';
    
    const submitBtn = document.createElement('button');
    submitBtn.type = 'button';
    submitBtn.className = 'schedule-submit-btn';
    submitBtn.innerText = 'Agendar';
    
    menu.appendChild(textInput);
    menu.appendChild(dateInput);
    menu.appendChild(submitBtn);

    [textInput, dateInput].forEach(el => {
        el.addEventListener('click', (e) => e.stopPropagation());
    });

    submitBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!textInput.value.trim() || !dateInput.value) {
            alert('Preencha a mensagem e a data/hora!');
            return;
        }
        
        const datetimeStr = dateInput.value.replace('T', ' ') + ':00';
        
        scheduleMessage(textInput.value, datetimeStr);
        menu.classList.remove('show');
        textInput.value = '';
        dateInput.value = '';
    };

    wrapper.appendChild(btn);
    wrapper.appendChild(menu);

    btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        document.querySelectorAll('.chatwoot-custom-menu').forEach(m => {
            if (m !== menu) m.classList.remove('show');
        });
        const isShowing = menu.classList.contains('show');
        if (!isShowing) {
            menu.classList.add('show');
            setTimeout(() => textInput.focus(), 100);
        } else {
            menu.classList.remove('show');
        }
    };

    appendButtonToLeftActions(sendButton, wrapper, btn);
}

function appendButtonToLeftActions(sendButton, wrapper, btn) {
    const editorRow = sendButton.closest('.flex');
    let leftActions = null;
    
    if (editorRow) {
        const flexContainers = Array.from(editorRow.querySelectorAll('.flex'));
        leftActions = flexContainers.find(c => c.querySelector('button') && !c.contains(sendButton));
        if (!leftActions) leftActions = editorRow.firstElementChild;
    }

    try {
        if (leftActions) {
            const firstBtn = leftActions.querySelector('button');
            if (firstBtn) {
                btn.className = firstBtn.className + ' chatwoot-custom-btn';
            }
            leftActions.appendChild(wrapper);
        } else {
            sendButton.parentNode.insertBefore(wrapper, sendButton);
        }
    } catch (e) {
        console.error("Erro ao injetar botao", e);
    }
}

document.addEventListener('click', () => {
    document.querySelectorAll('.chatwoot-custom-menu').forEach(menu => {
        menu.classList.remove('show');
    });
});

async function sendGifUrl(gifUrl) {
    const match = window.location.pathname.match(/\/conversations\/(\d+)/);
    if (!match) return;
    const conversationId = match[1];

    const formData = new FormData();
    formData.append('conversation_id', conversationId);
    formData.append('gif_url', gifUrl);

    try {
        const baseUrl = window.location.protocol + "//" + window.location.hostname;
        const response = await fetch(baseUrl + ':8090/send-gif', {
            method: 'POST',
            body: formData
        });
        const result = await response.json();
        if (!result.success) alert("Erro ao enviar GIF: " + result.error);
    } catch (e) {
        alert("Erro na comunicação com o servidor.");
    }
}

async function scheduleMessage(content, datetimeStr) {
    const match = window.location.pathname.match(/\/conversations\/(\d+)/);
    if (!match) return;
    const conversationId = match[1];

    const formData = new FormData();
    formData.append('conversation_id', conversationId);
    formData.append('content', content);
    formData.append('scheduled_at', datetimeStr);

    try {
        const baseUrl = window.location.protocol + "//" + window.location.hostname;
        const response = await fetch(baseUrl + ':8092/schedule', {
            method: 'POST',
            body: formData
        });
        const result = await response.json();
        if (!result.success && !result.message_id) {
            alert("Erro ao agendar: " + JSON.stringify(result));
        } else {
            alert("Mensagem agendada com sucesso para " + datetimeStr);
        }
    } catch (e) {
        alert("Erro na comunicação com o servidor de agendamento.");
    }
}

init();
