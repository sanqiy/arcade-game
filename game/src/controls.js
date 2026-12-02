// Neon Courier — keyboard and mouse. The game reads a steering axis, a
// queued dash and a queue of action keys; nothing here knows game rules.
export class Controls {
  constructor(canvas) {
    this.keys = new Set();
    this.pointer = { x: 480, y: 300, inside: false };
    this.dashQueued = false;
    this.actions = [];
    this.onGesture = null;
    this.canvas = canvas;

    this._down = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'Space') this.dashQueued = true;
      if (['Enter', 'KeyP', 'KeyM', 'KeyR', 'Space'].includes(e.code)) this.actions.push(e.code);
      if (this.onGesture) this.onGesture();
    };
    this._up = (e) => this.keys.delete(e.code);
    this._move = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
      this.pointer.y = ((e.clientY - rect.top) / rect.height) * this.canvas.height;
      this.pointer.inside = true;
    };
    this._click = (e) => {
      this._move(e);
      this.dashQueued = true;
      this.actions.push('Click');
      if (this.onGesture) this.onGesture();
    };

    window.addEventListener('keydown', this._down);
    window.addEventListener('keyup', this._up);
    canvas.addEventListener('pointermove', this._move);
    canvas.addEventListener('pointerdown', this._click);
  }

  axis() {
    let x = 0;
    let y = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y += 1;
    if (x && y) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  }

  takeActions() {
    const out = this.actions;
    this.actions = [];
    return out;
  }

  consumeDash() {
    const d = this.dashQueued;
    this.dashQueued = false;
    return d;
  }
}
