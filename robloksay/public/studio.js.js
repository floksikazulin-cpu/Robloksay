// Глобальные переменные
let currentTool = 'platform';
let levelData = {
    platforms: [],
    coins: [],
    enemies: [],
    playerStart: { x: 100, y: 400 }
};

const canvas = document.getElementById('editorCanvas');
const ctx = canvas.getContext('2d');

// Выбор инструмента
document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentTool = btn.dataset.tool;
    });
});

// Рисование на канвасе
let isDrawing = false;

canvas.addEventListener('mousedown', (e) => {
    isDrawing = true;
    addElement(e);
});

canvas.addEventListener('mousemove', (e) => {
    if (isDrawing && currentTool === 'platform') {
        addElement(e);
    }
});

canvas.addEventListener('mouseup', () => {
    isDrawing = false;
});

function addElement(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Привязка к сетке (40px)
    const gridX = Math.floor(x / 40) * 40;
    const gridY = Math.floor(y / 40) * 40;
    
    switch (currentTool) {
        case 'platform':
            // Проверка, нет ли уже платформы здесь
            const exists = levelData.platforms.some(p => 
                p.x === gridX && p.y === gridY
            );
            if (!exists) {
                levelData.platforms.push({
                    x: gridX,
                    y: gridY,
                    width: 40,
                    height: 40
                });
            }
            break;
            
        case 'player':
            levelData.playerStart = { x: gridX, y: gridY };
            break;
            
        case 'enemy':
            levelData.enemies.push({
                x: gridX,
                y: gridY,
                width: 30,
                height: 30,
                vx: 2
            });
            break;
            
        case 'coin':
            levelData.coins.push({
                x: gridX,
                y: gridY,
                width: 30,
                height: 30
            });
            break;
            
        case 'erase':
            levelData.platforms = levelData.platforms.filter(p => 
                !(p.x === gridX && p.y === gridY)
            );
            levelData.coins = levelData.coins.filter(c => 
                !(c.x === gridX && c.y === gridY)
            );
            levelData.enemies = levelData.enemies.filter(e => 
                !(e.x === gridX && e.y === gridY)
            );
            break;
    }
    
    renderEditor();
}

// Рендеринг редактора
function renderEditor() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Сетка
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
    
    // Платформы
    ctx.fillStyle = '#8B4513';
    levelData.platforms.forEach(platform => {
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
        ctx.strokeStyle = '#654321';
        ctx.strokeRect(platform.x, platform.y, platform.width, platform.height);
    });
    
    // Игрок (начальная позиция)
    ctx.fillStyle = '#4ECDC4';
    ctx.fillRect(levelData.playerStart.x, levelData.playerStart.y, 30, 30);
    ctx.fillStyle = 'white';
    ctx.font = '12px Arial';
    ctx.fillText('START', levelData.playerStart.x, levelData.playerStart.y - 5);
    
    // Враги
    ctx.fillStyle = '#FF6B6B';
    levelData.enemies.forEach(enemy => {
        ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
    });
    
    // Монеты
    ctx.fillStyle = '#FFD700';
    levelData.coins.forEach(coin => {
        ctx.beginPath();
        ctx.arc(coin.x + 15, coin.y + 15, 10, 0, Math.PI * 2);
        ctx.fill();
    });
}

// Сохранение игры
document.getElementById('btnSave').addEventListener('click', async () => {
    const title = document.getElementById('gameTitle').value.trim();
    
    if (!title) {
        alert('Введите название игры!');
        return;
    }
    
    // Получаем ID пользователя из localStorage или prompt
    const userId = prompt('Введите ваш User ID (можно найти в консоли после входа):');
    
    if (!userId) return;
    
    try {
        const response = await fetch('/api/games', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: title,
                creatorId: parseInt(userId),
                levelData: levelData
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Игра сохранена! ID игры: ' + data.gameId);
        } else {
            alert('Ошибка: ' + data.error);
        }
    } catch (error) {
        alert('Ошибка сохранения: ' + error.message);
    }
});

// Тестирование игры
document.getElementById('btnTest').addEventListener('click', () => {
    // Сохраняем уровень во временное хранилище
    localStorage.setItem('testLevel', JSON.stringify(levelData));
    window.open('test-game.html', '_blank');
});

// Назад
document.getElementById('btnBack').addEventListener('click', () => {
    window.location.href = 'index.html';
});

// Начальный рендер
renderEditor();