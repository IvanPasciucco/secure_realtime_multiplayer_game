class Player {
  constructor({x, y, score, id}) {
    this.x = x;
    this.y = y;
    this.score = score;
    this.id = id;
  }

  movePlayer(dir, speed) {
    if (dir === 'up') this.y -= speed;
    if (dir === 'down') this.y += speed;
    if (dir === 'left') this.x -= speed;
    if (dir === 'right') this.x += speed;
  }

  collision(item) {
    // Detectar si el jugador choca con el item
    if (
      this.x < item.x + 20 &&
      this.x + 40 > item.x &&
      this.y < item.y + 20 &&
      this.y + 40 > item.y
    ) {
      return true;
    }
    return false;
  }

  calculateRank(arr) {
    // Ordenar jugadores por puntaje (de mayor a menor)
    const sorted = arr.sort((a, b) => b.score - a.score);
    
    // Buscar mi posición
    let rank = 0;
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i].id === this.id) {
        rank = i + 1;
        break;
      }
    }
    
    return `Rank: ${rank}/${arr.length}`;
  }
}

// Lógica de exportación compatible con servidor (Node) y cliente (Browser)
try {
  module.exports = Player;
} catch (e) {}

export default Player;