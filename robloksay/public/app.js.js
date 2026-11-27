// Глобальные переменные
let currentUser = null;
let currentGame = null;
let ws = null;
let canvas = document.getElementById('gameCanvas');
let ctx = canvas.getContext('2d');
let isLoginMode = true;
let players = [];
let myPlayer = null;

// DOM элементы
const authSection = document.getElementById('authSection');
const gamesSection = document.getElementById('gamesSection');
const gamePlaySection = document.getElementById('gamePlaySection');
const authForm = document.getElementById('authForm');
const authTitle = document.getElementById('authTitle');
const toggleAuth = document.getElementById('toggleAuth');

// Переключение вход/регистрация
toggleAuth.addEventListener('click', (e) => {
    e.preventDefault();
    isLoginMode = !isLoginMode;
    authTitle.textContent = isLoginMode ? 'Вход' : 'Регистрация';
    toggleAuth.textContent = isLoginMode ? 'Нет аккаунта? Зарегистрироваться' : 'Уже есть аккаунт? Войти';
});

// Обработка формы
authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    const endpoint = isLoginMode ? '/api/login' : '/api/register';
    
    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            if (isLoginMode) {
                currentUser = { id: data.userId, username: data.username };
                showGames();
            } else {
                alert('Регистрация успешна! Теперь войдите.');
                isLoginMode = true;
                authTitle.textContent = 'Вход';
            }
        } else {
            alert(data.error);
        }
    } catch (error) {
        alert('Ошибка соединения с сервером');
    }
});

// Показать список игр
async function showGames() {
    authSection.classList.add('hidden');
    gamesSection.classList.remove('hidden');
    
    document.getElementById('btnLogin').classList.add('hidden');
    document.getElementById('btnRegister').classList.add('hidden');
    document.getElementById('btnLogout').classList.remove('hidden');
    document.getElementById('btnStudio').classList.remove('hidden');
    
    // Загрузка игр
    const response = await fetch('/api/games');
    const games = await response.json();
    
    const grid = document.getElementById('gamesGrid');
    grid.innerHTML = '';
    
    games.forEach(game => {
        const card = document.createElement('div');
        card.className = 'game-card';
        card.innerHTML = `
            <div class="game-thumbnail">🎮</div>
            <div class="game-info">
                <h3>${game.title}</h3>
                <p>Автор: ${game.creator_name}</p>
                <p>Игроков: ${game.players_count}</p>
            </div>
        `;
        card.addEventListener('click', () => joinGame(game));
        grid.appendChild(card);
    });
}

// Войти в игру
function joinGame(game) {
    currentGame = game;
    gamesSection.classList.add('hidden');
    gamePlaySection.classList.remove('hidden');
    document.getElementById('gameTitle').textContent = game.title;
    
    // Подключение к WebSocket
    connectWebSocket();
    
    // Инициализация игры
    initGame(JSON.parse(game.level_data));
}

// Подключение WebSocket
function connectWebSocket() {
    ws = new WebSocket(`ws://${window.location.host}`);
    
    ws.onopen = () => {
        console.log('Connected to server');
        ws.send(JSON.stringify({
            type: 'join',
            playerId: currentUser.id,
            username: currentUser.username,
            x: 100,
            y: 100
        }));
    };
    
    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        
        switch (data.type) {
            case 'players':
                players = data.players;
                break;
            case 'chat':
                addChatMessage(data.username, data.message);
                break;
        }
    };
}

// Инициализация игры
function initGame(levelData) {
    myPlayer = { x: 100, y: 100, vx: 0, vy: 0, onGround: false };
    
    // Управление
    const keys = {};
    document.addEventListener('keydown', (e) => keys[e.key] = true);
    document.addEventListener('keyup', (e) => keys[e.key] = false);
    
    // Игровой цикл
    function gameLoop() {
        update(keys, levelData);
        render(levelData);
        requestAnimationFrame(gameLoop);
    }
    
    gameLoop();
}

// Обновление игры
function update(keys, levelData) {
    if (!myPlayer) return;
    
    // Гравитация
    myPlayer.vy += 0.5;
    
    // Управление
    if (keys['ArrowLeft'] || keys['a']) myPlayer.vx = -5;
    else if (keys['ArrowRight'] || keys['d']) myPlayer.vx = 5;
    else myPlayer.vx *= 0.8;
    
    if ((keys['ArrowUp'] || keys['w'] || keys[' ']) && myPlayer.onGround) {
        myPlayer.vy = -12;
        myPlayer.onGround = false;
    }
    
    // Движение
    myPlayer.x += myPlayer.vx;
    myPlayer.y += myPlayer.vy;
    
    // Коллизии с платформами
    myPlayer.onGround = false;
    levelData.platforms?.forEach(platform => {
        if (checkCollision(myPlayer, platform)) {
            if (myPlayer.vy > 0) {
                myPlayer.y = platform.y - 30;
                myPlayer.vy = 0;
                myPlayer.onGround = true;
            }
        }
    });
    
    // Границы
    if (myPlayer.x < 0) myPlayer.x = 0;
    if (myPlayer.x > 770) myPlayer.x = 770;
    if (myPlayer.y > 570) {
        myPlayer.y = 570;
        myPlayer.vy = 0;
        myPlayer.onGround = true;
    }
    
    // Отправка позиции на сервер
    if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
            type: 'move',
            x: myPlayer.x,
            y: myPlayer.y
        }));
    }
}

// Проверка коллизий
function checkCollision(player, platform) {
    return player.x < platform.x + platform.width &&
           player.x + 30 > platform.x &&
           player.y < platform.y + platform.height &&
           player.y + 30 > platform.y;
}

// Рендеринг
function render(levelData) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Фон
    ctx.fillStyle = '#87CEEB';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Платформы
    ctx.fillStyle = '#8B4513';
    levelData.platforms?.forEach(platform => {
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
    });
    
    // Монеты
    ctx.fillStyle = '#FFD700';
    levelData.coins?.forEach(coin => {
        ctx.beginPath();
        ctx.arc(coin.x + 15, coin.y + 15, 10, 0, Math.PI * 2);
        ctx.fill();
    });
    
    // Другие игроки
    players.forEach(player => {
        if (player.id !== currentUser.id) {
            ctx.fillStyle = '#FF6B6B';
            ctx.fillRect(player.x, player.y, 30, 30);
            ctx.fillStyle = 'white';
            ctx.font = '12px Arial';
            ctx.fillText(player.username, player.x, player.y - 5);
        }
    });
    
    // Мой игрок
    if (myPlayer) {
        ctx.fillStyle = '#4ECDC4';
        ctx.fillRect(myPlayer.x, myPlayer.y, 30, 30);
        ctx.fillStyle = 'white';
        ctx.font = '12px Arial';
        ctx.fillText(currentUser.username, myPlayer.x, myPlayer.y - 5);
    }
}

// Чат
document.getElementById('btnSend').addEventListener('click', sendChat);
document.getElementById('chatInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendChat();
});

function sendChat() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    
    if (message && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
            type: 'chat',
            message: message,
            username: currentUser.username
        }));
        input.value = '';
    }
}

function addChatMessage(username, message) {
    const chatMessages = document.getElementById('chatMessages');
    const msgDiv = document.createElement('div');
    msgDiv.innerHTML = `<strong>${username}:</strong> ${message}`;
    msgDiv.style.marginBottom = '5px';
    chatMessages.appendChild(msgDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Кнопки навигации
document.getElementById('btnLogout').addEventListener('click', () => {
    location.reload();
});

document.getElementById('btnStudio').addEventListener('click', () => {
    window.location.href = 'studio.html';
});

document.getElementById('btnBackToGames').addEventListener('click', () => {
    gamePlaySection.classList.add('hidden');
    gamesSection.classList.remove('hidden');
    if (ws) ws.close();
});