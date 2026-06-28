function init() {
    console.log("Chatwoot GIF Sender: Extensão carregada. Procurando painel de mensagens...");
    
    
    if (!document.getElementById('chatwoot-gif-css-fix')) {
        const style = document.createElement('style');
        style.id = 'chatwoot-gif-css-fix';
        style.innerHTML = `
            .conversation-wrap .message-wrap img {
                min-width: 280px;
                width: 100%;
                height: auto;
                object-fit: cover;
                border-radius: 4px;
            }
        `;
        document.head.appendChild(style);
    }

    const observer = new MutationObserver((mutations) => {
        const allButtons = Array.from(document.querySelectorAll('button'));
        const sendButton = allButtons.find(b => b.textContent.includes('Enviar') || b.textContent.includes('Send') || b.classList.contains('button--send'));
        
        if (sendButton && !document.querySelector('#injected-gif-btn')) {
            console.log("Chatwoot GIF Sender: Botão Enviar encontrado! Tentando injetar o ícone GIF...");
            injectButton(sendButton);
        }
    });

    observer.observe(document.body, { childList: true, subtree: true });
}

function injectButton(sendButton) {
    const wrapper = document.createElement('div');
    wrapper.style.position = 'relative';
    wrapper.style.display = 'inline-flex';
    wrapper.id = 'injected-gif-btn';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chatwoot-gif-btn';
    btn.title = 'Enviar GIF';
    btn.innerHTML = `<svg viewBox="0 0 24 24" style="width:20px;height:20px;fill:currentColor;font-family:sans-serif;font-weight:900;font-size:9.5px;"><rect x="1" y="4" width="22" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"></rect><text x="50%" y="53%" dominant-baseline="middle" text-anchor="middle" stroke="none">GIF</text></svg>`;

    const menu = document.createElement('div');
    menu.className = 'chatwoot-gif-menu';
    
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
        const isShowing = menu.classList.contains('show');
        if (!isShowing) {
            menu.classList.add('show');
            if (grid.children.length === 0) fetchGifs();
            setTimeout(() => searchInput.focus(), 100);
        } else {
            menu.classList.remove('show');
        }
    };

    document.addEventListener('click', () => {
        menu.classList.remove('show');
    });

    // Encontra o container dos ícones da esquerda
    const editorRow = sendButton.closest('.flex');
    let leftActions = null;
    
    if (editorRow) {
        // Pega todos os flex containers na mesma linha do botão Enviar
        const flexContainers = Array.from(editorRow.querySelectorAll('.flex'));
        // Acha um container flex que tenha botões, mas que NÃO contenha o botão enviar (provavelmente o da esquerda)
        leftActions = flexContainers.find(c => c.querySelector('button') && !c.contains(sendButton));
        // Fallback: tenta pegar o primeiro filho
        if (!leftActions) leftActions = editorRow.firstElementChild;
    }

    try {
        if (leftActions) {
            // **Novo**: Copia exatamente as classes do primeiro botão para o nosso botão
            const firstBtn = leftActions.querySelector('button');
            if (firstBtn) {
                btn.className = firstBtn.className + ' chatwoot-gif-btn';
            }
            leftActions.appendChild(wrapper);
            console.log("Chatwoot GIF Sender: Botão injetado ao lado dos ícones da esquerda!");
        } else {
            sendButton.parentNode.insertBefore(wrapper, sendButton);
            console.log("Chatwoot GIF Sender: Botão injetado ao lado do Enviar (fallback)!");
        }
    } catch (e) {
        console.error("Chatwoot GIF Sender: Erro ao injetar", e);
    }
}

async function sendGifUrl(gifUrl) {
    const match = window.location.pathname.match(/\/conversations\/(\d+)/);
    if (!match) {
        alert("Erro: Não achei o ID da conversa na URL atual: " + window.location.pathname + "\n\nPor favor, abra a conversa pelo menu 'Conversas' (na barra esquerda) para que a URL seja atualizada.");
        return;
    }
    const conversationId = match[1];

    const formData = new FormData();
    formData.append('conversation_id', conversationId);
    formData.append('gif_url', gifUrl);

    try {
        const response = await fetch('http://localhost:8090/send-gif', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        if (!result.success) {
            alert("Erro ao enviar GIF: " + result.error);
        }
    } catch (e) {
        alert("Erro na comunicação com o servidor de GIFs.");
    }
}

init();
