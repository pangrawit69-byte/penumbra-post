// Keyboard and mouse state for Penumbra Post. The game polls this object
// each frame; one-shot actions (throw, restart, pause) are queued as flags
// the main loop consumes so a fast click is never lost between frames.

export class Input {
  constructor(canvas, viewWidth, viewHeight) {
    this.canvas = canvas;
    this.viewWidth = viewWidth;
    this.viewHeight = viewHeight;
    this.keys = new Set();
    this.mouseX = viewWidth / 2;
    this.mouseY = viewHeight / 3;
    this.throwQueued = false;
    this.confirmQueued = false;
    this.restartQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.anyGesture = false;
    this.bindListeners();
  }

  bindListeners() {
    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      this.anyGesture = true;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        event.preventDefault();
      }
      if (event.repeat) return;
      this.keys.add(key);
      if (key === 'enter' || key === ' ') this.confirmQueued = true;
      if (key === 'r') this.restartQueued = true;
      if (key === 'p' || key === 'escape') this.pauseQueued = true;
      if (key === 'm') this.muteQueued = true;
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => this.keys.clear());

    this.canvas.addEventListener('mousemove', (event) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * this.viewWidth;
      this.mouseY = ((event.clientY - rect.top) / rect.height) * this.viewHeight;
    });
    this.canvas.addEventListener('mousedown', (event) => {
      this.anyGesture = true;
      if (event.button === 0) {
        this.throwQueued = true;
        this.confirmQueued = true;
      }
    });
  }

  // Movement intent as a unit vector; diagonals are normalized so sneaking
  // diagonally is not faster than sneaking straight.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    const length = Math.hypot(x, y);
    if (length === 0) return { x: 0, y: 0, moving: false };
    return { x: x / length, y: y / length, moving: true };
  }

  get sneaking() {
    return this.keys.has('shift');
  }

  consume(flag) {
    const value = this[flag];
    this[flag] = false;
    return value;
  }
}
