/* Deterministic, fixed-step physics shared by the demo and its checks. */
(function (global) {
  class DeskRunner {
    constructor(random = Math.random) { this.random = random; this.reset(); }
    reset() {
      this.time = 0; this.distance = 0; this.speed = 250; this.y = 0; this.vy = 0;
      this.obstacles = []; this.next = 1.5; this.buffer = 0; this.accumulator = 0;
      this.state = 'ready'; this.passed = 0;
    }
    jump() { if (this.state === 'running') this.buffer = .13; }
    advance(elapsed) {
      if (this.state !== 'running') return;
      this.accumulator += Math.min(Math.max(elapsed, 0), .1);
      while (this.accumulator >= 1 / 120 && this.state === 'running') {
        this.step(1 / 120); this.accumulator -= 1 / 120;
      }
    }
    step(dt) {
      this.time += dt; this.speed = Math.min(580, 250 + this.time * 2.8);
      this.distance += this.speed * dt;
      if (this.buffer > 0 && this.y === 0) { this.vy = 650; this.buffer = 0; }
      this.buffer = Math.max(0, this.buffer - dt);
      this.y += this.vy * dt; this.vy -= 1750 * dt;
      if (this.y < 0) { this.y = 0; this.vy = 0; }
      this.next -= dt;
      if (this.next <= 0) {
        const kind = Math.floor(this.random() * 3);
        this.obstacles.push({ x: 1000, w: [42, 38, 52][kind], h: [48, 66, 54][kind], kind, scored: false });
        // Time-based spacing preserves a full landing and a fresh reaction window at any speed.
        this.next = 1.35 + this.random() * .65;
      }
      for (const item of this.obstacles) {
        item.x -= this.speed * dt;
        if (!item.scored && item.x + item.w < 173) { item.scored = true; this.passed++; }
        // Slightly forgiving body and obstacle hitboxes; hair and toes do not count.
        if (item.x + item.w - 5 > 177 && item.x + 5 < 205 && this.y + 7 < item.h) this.state = 'over';
      }
      this.obstacles = this.obstacles.filter(item => item.x + item.w > -30);
    }
    get score() { return Math.floor(this.distance / 25); }
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = DeskRunner;
  else global.DeskRunner = DeskRunner;
})(globalThis);
