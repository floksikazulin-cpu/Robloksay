const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');
const routes = require('./routes');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// API routes
app.use('/api', routes);

// Хранение подключенных игроков
const players = new Map();
const gameRooms = new Map();

// WebSocket обработка
wss.on('connection', (ws) => {
  console.log('New player connected');
  
  ws.on('message', (message) => {
    const data = JSON.parse(message);
    
    switch (data.type) {
      case 'join':
        players.set(ws, {
          id: data.playerId,
          x: data.x || 100,
          y: data.y || 100,
          username: data.username
        });
        broadcastPlayers();
        break;
        
      case 'move':
        const player = players.get(ws);
        if (player) {
          player.x = data.x;
          player.y = data.y;
          broadcastPlayers();
        }
        break;
        
      case 'chat':
        broadcast({ type: 'chat', message: data.message, username: data.username });
        break;
    }
  });
  
  ws.on('close', () => {
    players.delete(ws);
    broadcastPlayers();
    console.log('Player disconnected');
  });
});

function broadcastPlayers() {
  const playersList = Array.from(players.values());
  broadcast({ type: 'players', players: playersList });
}

function broadcast(data) {
  const message = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});