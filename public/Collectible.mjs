class Collectible {
  constructor({x, y, value, id}) {
    this.x = x;
    this.y = y;
    this.value = value;
    this.id = id;
  }
}

// Lógica de exportación compatible
try {
  module.exports = Collectible;
} catch (e) {}

export default Collectible;