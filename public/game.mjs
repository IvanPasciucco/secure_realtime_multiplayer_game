import Player from './Player.mjs';
import Collectible from './Collectible.mjs';

const socket = io();
const canvas = document.getElementById('game-window');
const context = canvas.getContext('2d');

let allPlayers = [];
let item;
let myId;

// 1. INICIALIZACIÓN
// Cuando me conecto, el servidor me manda mi ID, la lista de jugadores y el item
socket.on('init', ({ id, players, collectible }) => {
  console.log('Conectado con ID:', id);
  myId = id;
  
  // Convertimos los objetos simples en instancias de la clase Player
  allPlayers = Object.values(players).map(p => new Player(p));
  item = new Collectible(collectible);

  // Arrancamos el bucle de dibujo
  window.requestAnimationFrame(draw);
});

// 2. ESCUCHAR EVENTOS DEL SERVIDOR

// Alguien nuevo se conectó
socket.on('new-player', (obj) => {
  allPlayers.push(new Player(obj));
});

// Alguien se movió o cambió su puntaje
socket.on('update-player', (obj) => {
  const player = allPlayers.find(p => p.id === obj.id);
  if (player) {
    player.x = obj.x;
    player.y = obj.y;
    player.score = obj.score;
  }
});

// Alguien se desconectó
socket.on('remove-player', (id) => {
  allPlayers = allPlayers.filter(p => p.id !== id);
});

// El item fue recogido y hay uno nuevo
socket.on('new-collectible', (newCol) => {
  item = new Collectible(newCol);
});


// 3. CONTROLES (TECLADO)
document.onkeydown = (e) => {
  const dir = e.key;
  const speed = 5;
  let direction = null;

  if (dir === 'ArrowUp' || dir === 'w') direction = 'up';
  if (dir === 'ArrowDown' || dir === 's') direction = 'down';
  if (dir === 'ArrowLeft' || dir === 'a') direction = 'left';
  if (dir === 'ArrowRight' || dir === 'd') direction = 'right';

  if (direction) {
    // Enviamos la intención de movimiento al servidor
    socket.emit('move-player', direction, speed);
  }
};


// 4. BUCLE DE DIBUJO (RENDER LOOP)
function draw() {
  // Limpiar el canvas en cada frame
  context.clearRect(0, 0, canvas.width, canvas.height);

  // a. Dibujar el fondo (opcional, negro por defecto en CSS, aquí transparente)

  // b. Dibujar Jugadores
  allPlayers.forEach(p => {
    // Si soy yo, color rojo. Si es otro, azul.
    context.fillStyle = p.id === myId ? 'red' : 'blue';
    context.fillRect(p.x, p.y, 40, 40); // Jugador es un cuadrado de 40px
  });

  // c. Dibujar Item (Collectible)
  if (item) {
    context.fillStyle = 'gold';
    context.fillRect(item.x, item.y, 20, 20); // Item es cuadrado de 20px
  }

  // d. Mostrar Texto de Rango y Puntaje
  if (myId) {
    const currentUser = allPlayers.find(p => p.id === myId);
    if (currentUser) {
      // Usamos el método de la clase Player
      const rankText = currentUser.calculateRank(allPlayers);
      
      context.fillStyle = 'white';
      context.font = '20px Arial';
      context.fillText(rankText, 10, 30);
      context.fillText(`Score: ${currentUser.score}`, 10, 50);
    }
  }

  // Llamar al siguiente frame
  window.requestAnimationFrame(draw);
}