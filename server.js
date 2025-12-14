require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const expect = require('chai').expect;
const socket = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const nocache = require('nocache');
const http = require('http');

const fccTestingRoutes = require('./routes/fcctesting.js');
const runner = require('./test-runner.js');

const app = express();
// Creamos el servidor HTTP envolviendo a la app de Express
const server = http.createServer(app);
// Iniciamos Socket.io sobre ese servidor
const io = socket(server);

// --- SEGURIDAD (Requisitos FCC) ---
app.use(helmet.noSniff()); // Evitar sniffing de MIME type
app.use(helmet.xssFilter()); // Prevenir XSS
app.use(nocache()); // No cachear nada
app.use(helmet.hidePoweredBy({ setTo: 'PHP 7.4.3' })); // Spoofing del header

app.use(function (req, res, next) {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.set('Surrogate-Control', 'no-store');
  next();
});

app.use('/public', express.static(process.cwd() + '/public'));
app.use('/assets', express.static(process.cwd() + '/assets'));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Permitir conexiones externas (CORS)
app.use(cors({origin: '*'})); 

// Index page
app.route('/')
  .get(function (req, res) {
    res.sendFile(process.cwd() + '/views/index.html');
  }); 

// FCC Testing Routes
fccTestingRoutes(app);

// 404 Middleware
app.use(function(req, res, next) {
  res.status(404)
    .type('text')
    .send('Not Found');
});

// --- LÓGICA DEL JUEGO (BACKEND) ---
let players = {};
let collectible = {
  x: Math.floor(Math.random() * 500),
  y: Math.floor(Math.random() * 500),
  value: 1,
  id: Date.now()
};

io.on('connection', (socket) => {
  console.log('Nuevo jugador conectado:', socket.id);

  // Crear jugador nuevo en el servidor
  players[socket.id] = {
    id: socket.id,
    x: Math.floor(Math.random() * 500),
    y: Math.floor(Math.random() * 500),
    score: 0
  };

  // 1. Enviar estado actual al nuevo jugador
  socket.emit('init', { id: socket.id, players, collectible });

  // 2. Avisar a los demas que llegó alguien nuevo
  socket.broadcast.emit('new-player', players[socket.id]);

  // 3. Manejar movimiento
  socket.on('move-player', (dir, speed) => {
    const player = players[socket.id];
    if (player) {
      if (dir === 'left') player.x -= speed;
      if (dir === 'right') player.x += speed;
      if (dir === 'up') player.y -= speed;
      if (dir === 'down') player.y += speed;

      // Detección de colisión simple en servidor
      // Asumiendo jugador 40x40 e item 20x20
      if (
        player.x < collectible.x + 20 &&
        player.x + 40 > collectible.x &&
        player.y < collectible.y + 20 &&
        player.y + 40 > collectible.y
      ) {
        player.score += collectible.value;
        // Regenerar item
        collectible = {
          x: Math.floor(Math.random() * 500),
          y: Math.floor(Math.random() * 500),
          value: 1,
          id: Date.now()
        };
        io.emit('new-collectible', collectible);
      }

      io.emit('update-player', player);
    }
  });

  // 4. Manejar desconexión
  socket.on('disconnect', () => {
    delete players[socket.id];
    io.emit('remove-player', socket.id);
  });
});

const portNum = process.env.PORT || 3000;

// IMPORTANTE: Usamos server.listen en lugar de app.listen
server.listen(portNum, () => {
  console.log(`Listening on port ${portNum}`);
  if (process.env.NODE_ENV==='test') {
    console.log('Running Tests...');
    setTimeout(function () {
      try {
        runner.run();
      } catch (error) {
        console.log('Tests are not valid:');
        console.error(error);
      }
    }, 1500);
  }
});

module.exports = app; // For testing