// ==========================================
// CARA A CARA - SIMPSONS EDITION
// Servidor Multiplayer com Socket.IO
// ==========================================

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

// Criar servidor
const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Configuração
const PORT = 3000;

// Servir arquivos estáticos (HTML, CSS, JS, manifest)
app.use(express.static(path.join(__dirname)));

// ==========================================
// DADOS DOS PERSONAGENS
// ==========================================
const characters = [
  { 
    id: 1, 
    name: 'Homer Simpson', 
    emoji: '🍩',
    traits: { 
      male: true, 
      female: false,
      bald: true, 
      glasses: false, 
      hat: false, 
      beard: false,
      yellow: true,
      adult: true,
      family: true
    } 
  },
  { 
    id: 2, 
    name: 'Marge Simpson', 
    emoji: '💙',
    traits: { 
      male: false, 
      female: true,
      bald: false, 
      glasses: false, 
      hat: false, 
      beard: false,
      yellow: true,
      adult: true,
      family: true
    } 
  },
  { 
    id: 3, 
    name: 'Bart Simpson', 
    emoji: '🛹',
    traits: { 
      male: true, 
      female: false,
      bald: false, 
      glasses: false, 
      hat: false, 
      beard: false,
      yellow: true,
      adult: false,
      family: true
    } 
  },
  { 
    id: 4, 
    name: 'Lisa Simpson', 
    emoji: '🎷',
    traits: { 
      male: false, 
      female: true,
      bald: false, 
      glasses: false, 
      hat: false, 
      beard: false,
      yellow: true,
      adult: false,
      family: true
    } 
  },
  { 
    id: 5, 
    name: 'Maggie Simpson', 
    emoji: '🍼',
    traits: { 
      male: false, 
      female: true,
      bald: false, 
      glasses: false, 
      hat: false, 
      beard: false,
      yellow: true,
      adult: false,
      family: true
    } 
  },
  { 
    id: 6, 
    name: 'Ned Flanders', 
    emoji: '🙏',
    traits: { 
      male: true, 
      female: false,
      bald: false, 
      glasses: true, 
      hat: false, 
      beard: true,
      yellow: true,
      adult: true,
      family: false
    } 
  },
  { 
    id: 7, 
    name: 'Mr. Burns', 
    emoji: '💼',
    traits: { 
      male: true, 
      female: false,
      bald: true, 
      glasses: false, 
      hat: false, 
      beard: false,
      yellow: true,
      adult: true,
      family: false
    } 
  },
  { 
    id: 8, 
    name: 'Moe Szyslak', 
    emoji: '🍺',
    traits: { 
      male: true, 
      female: false,
      bald: false, 
      glasses: false, 
      hat: false, 
      beard: false,
      yellow: true,
      adult: true,
      family: false
    } 
  },
  { 
    id: 9, 
    name: 'Krusty', 
    emoji: '🤡',
    traits: { 
      male: true, 
      female: false,
      bald: false, 
      glasses: false, 
      hat: false, 
      beard: false,
      yellow: false,
      adult: true,
      family: false
    } 
  },
  { 
    id: 10, 
    name: 'Apu', 
    emoji: '🏪',
    traits: { 
      male: true, 
      female: false,
      bald: false, 
      glasses: false, 
      hat: false, 
      beard: false,
      yellow: true,
      adult: true,
      family: false
    } 
  },
  { 
    id: 11, 
    name: 'Chief Wiggum', 
    emoji: '👮',
    traits: { 
      male: true, 
      female: false,
      bald: false, 
      glasses: false, 
      hat: true, 
      beard: false,
      yellow: true,
      adult: true,
      family: false
    } 
  },
  { 
    id: 12, 
    name: 'Milhouse', 
    emoji: '🤓',
    traits: { 
      male: true, 
      female: false,
      bald: false, 
      glasses: true, 
      hat: false, 
      beard: false,
      yellow: true,
      adult: false,
      family: false
    } 
  }
];

// ==========================================
// GERENCIAMENTO DE SALAS
// ==========================================
const waitingPlayers = [];
const activeGames = {};

function createGame(player1Id, player1Name, player2Id, player2Name) {
  // Sortear personagens diferentes
  const shuffled = [...characters].sort(() => Math.random() - 0.5);
  const char1 = shuffled[0];
  const char2 = shuffled[1];
  
  const roomId = 'room_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
  
  activeGames[roomId] = {
    id: roomId,
    players: {
      [player1Id]: { 
        nickname: player1Name, 
        character: char1,
        score: 0
      },
      [player2Id]: { 
        nickname: player2Name, 
        character: char2,
        score: 0
      }
    },
    currentTurn: player1Id,
    questions: [],
    createdAt: Date.now()
  };
  
  return roomId;
}

// ==========================================
// SOCKET.IO - EVENTOS
// ==========================================
io.on('connection', (socket) => {
  console.log('🟢 Conectado:', socket.id);
  
  // Entrar na fila de espera
  socket.on('joinQueue', (data) => {
    const nickname = data.nickname || data;
    socket.nickname = nickname;
    
    console.log(`👤 ${nickname} entrou na fila`);
    
    waitingPlayers.push({
      id: socket.id,
      nickname: nickname
    });
    
    // Se tiver 2 jogadores, iniciar partida
    if (waitingPlayers.length >= 2) {
      const player1 = waitingPlayers.shift();
      const player2 = waitingPlayers.shift();
      
      const socket1 = io.sockets.sockets.get(player1.id);
      const socket2 = io.sockets.sockets.get(player2.id);
      
      if (socket1 && socket2) {
        const roomId = createGame(
          player1.id, player1.nickname,
          player2.id, player2.nickname
        );
        
        socket1.join(roomId);
        socket2.join(roomId);
        
        const game = activeGames[roomId];
        
        // Avisar jogador 1
        socket1.emit('gameStart', {
          roomId: roomId,
          opponent: player2.nickname,
          myCharacter: game.players[player1.id].character,
          myTurn: true,
          message: `Partida contra ${player2.nickname}`
        });
        
        // Avisar jogador 2
        socket2.emit('gameStart', {
          roomId: roomId,
          opponent: player1.nickname,
          myCharacter: game.players[player2.id].character,
          myTurn: false,
          message: `Partida contra ${player1.nickname}`
        });
        
        console.log(`🎮 Partida: ${player1.nickname} vs ${player2.nickname} [${roomId}]`);
      }
    }
  });
  
  // Fazer pergunta
  socket.on('askQuestion', (data) => {
    const { roomId, question, questionText } = data;
    const game = activeGames[roomId];
    
    if (!game) {
      socket.emit('error', { message: 'Sala não encontrada!' });
      return;
    }
    
    if (game.currentTurn !== socket.id) {
      socket.emit('error', { message: 'Não é sua vez!' });
      return;
    }
    
    // Encontrar oponente
    const opponentId = Object.keys(game.players).find(id => id !== socket.id);
    const opponent = game.players[opponentId];
    
    // Verificar característica
    const answer = opponent.character.traits[question] || false;
    
    // Registrar pergunta
    game.questions.push({
      from: socket.nickname,
      question: questionText,
      answer: answer,
      timestamp: Date.now()
    });
    
    // Enviar resposta para ambos
    io.to(roomId).emit('questionAnswer', {
      from: socket.nickname,
      fromId: socket.id,
      question: questionText,
      questionId: question,
      answer: answer,
      nextTurn: opponentId
    });
    
    // Mudar turno
    game.currentTurn = opponentId;
    
    console.log(`❓ ${socket.nickname}: "${questionText}" → ${answer ? 'SIM' : 'NÃO'}`);
  });
  
  // Tentar adivinhar
  socket.on('makeGuess', (data) => {
    const { roomId, characterName } = data;
    const game = activeGames[roomId];
    
    if (!game) {
      socket.emit('error', { message: 'Sala não encontrada!' });
      return;
    }
    
    const opponentId = Object.keys(game.players).find(id => id !== socket.id);
    const opponent = game.players[opponentId];
    
    if (characterName === opponent.character.name) {
      // ACERTOU!
      io.to(roomId).emit('gameOver', {
        winner: socket.nickname,
        winnerId: socket.id,
        loser: opponent.nickname,
        loserId: opponentId,
        character: opponent.character,
        reason: 'guess'
      });
      
      console.log(`🏆 ${socket.nickname} VENCEU! Personagem: ${opponent.character.name}`);
      
      // Remover sala após 5 segundos
      setTimeout(() => {
        delete activeGames[roomId];
      }, 5000);
      
    } else {
      // ERROU!
      io.to(roomId).emit('wrongGuess', {
        player: socket.nickname,
        playerId: socket.id,
        guess: characterName,
        nextTurn: opponentId
      });
      
      game.currentTurn = opponentId;
      
      console.log(`❌ ${socket.nickname} errou: "${characterName}"`);
    }
  });
  
  // Desistir
  socket.on('surrender', (data) => {
    const { roomId } = data;
    const game = activeGames[roomId];
    
    if (game) {
      const opponentId = Object.keys(game.players).find(id => id !== socket.id);
      const opponent = game.players[opponentId];
      
      io.to(roomId).emit('gameOver', {
        winner: opponent.nickname,
        winnerId: opponentId,
        loser: socket.nickname,
        loserId: socket.id,
        character: game.players[socket.id].character,
        reason: 'surrender'
      });
      
      console.log(`🏳️ ${socket.nickname} desistiu! ${opponent.nickname} vence!`);
      
      delete activeGames[roomId];
    }
  });
  
  // Desconectar
  socket.on('disconnect', () => {
    console.log('🔴 Desconectado:', socket.nickname || socket.id);
    
    // Remover da fila
    const queueIndex = waitingPlayers.findIndex(p => p.id === socket.id);
    if (queueIndex > -1) {
      waitingPlayers.splice(queueIndex, 1);
    }
    
    // Verificar jogos ativos
    for (const roomId in activeGames) {
      const game = activeGames[roomId];
      if (game.players[socket.id]) {
        const opponentId = Object.keys(game.players).find(id => id !== socket.id);
        if (opponentId) {
          io.to(roomId).emit('playerDisconnected', {
            player: socket.nickname || 'Jogador',
            message: `${socket.nickname || 'Jogador'} desconectou!`
          });
        }
        delete activeGames[roomId];
      }
    }
  });
});

// ==========================================
// ROTAS
// ==========================================

// Rota principal
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// API - Listar personagens
app.get('/api/characters', (req, res) => {
  res.json(characters);
});

// API - Status do servidor
app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    players: io.engine.clientsCount,
    waiting: waitingPlayers.length,
    games: Object.keys(activeGames).length,
    uptime: process.uptime()
  });
});

// Manifest para PWA
app.get('/manifest.json', (req, res) => {
  res.sendFile(path.join(__dirname, 'manifest.json'));
});

// ==========================================
// INICIAR SERVIDOR
// ==========================================
server.listen(PORT, () => {
  console.log('');
  console.log('╔═══════════════════════════════════════╗');
  console.log('║   🎮 CARA A CARA - SIMPSONS EDITION  ║');
  console.log('║                                      ║');
  console.log(`║   🌐 http://localhost:${PORT}             ║`);
  console.log('║   📱 Mobile: http://SEU_IP:' + PORT + '      ║');
  console.log('╚═══════════════════════════════════════╝');
  console.log('');
  console.log('✅ Servidor pronto! Aguardando jogadores...');
  console.log('');
});