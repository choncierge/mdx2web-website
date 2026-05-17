/* ============================================================
   mdx2web Game Center
   5 fully playable canvas games
   ============================================================ */

(function () {
  'use strict';

  const LOGICAL_W = 800;
  const LOGICAL_H = 600;

  /* ============================================================
     Shared base class
     ============================================================ */
  class GameBase {
    constructor(canvas, scoreEl, levelEl) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.scoreEl = scoreEl;
      this.levelEl = levelEl;
      this.W = LOGICAL_W;
      this.H = LOGICAL_H;
      this.reset();

      this._keydown = (e) => {
        const key = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
        this.keys[key] = true;

        // Only swallow arrow/space/pgup-down when game canvas is visible
        if (this._inView) {
          const grab = ['arrowup','arrowdown','arrowleft','arrowright',' ','p','r'];
          if (grab.includes(key)) e.preventDefault();
        }

        if (this._inView && key === 'p' && !this.gameOver) {
          this.paused = !this.paused;
          this.lastTime = performance.now();
        }
        if (this._inView && key === 'r' && this.gameOver) this.restart();
        if (this._inView && this.onKey) this.onKey(key);
      };
      this._keyup = (e) => {
        this.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase()] = false;
      };

      this._inView = true;

      this._click = (e) => {
        if (!this._inView) return;
        const rect = this.canvas.getBoundingClientRect();
        const x = (e.clientX - rect.left) * (this.canvas.width / rect.width);
        const y = (e.clientY - rect.top) * (this.canvas.height / rect.height);
        if (this.gameOver) { this.restart(); return; }
        if (this.paused) return;
        if (this.onClick) this.onClick(x, y);
      };
    }

    reset() {
      this.score = 0;
      this.level = 1;
      this.gameOver = false;
      this.paused = false;
      this.keys = {};
      this.lastTime = 0;
      this.raf = null;
    }

    updateUI() {
      if (this.scoreEl) this.scoreEl.textContent = this.score;
      if (this.levelEl) this.levelEl.textContent = this.level;
    }

    start() {
      this.canvas.width = LOGICAL_W;
      this.canvas.height = LOGICAL_H;
      window.addEventListener('keydown', this._keydown);
      window.addEventListener('keyup', this._keyup);
      this.canvas.addEventListener('click', this._click);
      this.init();
      this.updateUI();
      this.lastTime = performance.now();
      this._tick();
    }

    _tick = () => {
      const now = performance.now();
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      if (!this.paused && !this.gameOver) this.update(dt);
      this.render();
      if (this.paused) this.drawPaused();
      if (this.gameOver) this.drawGameOver();
      this.raf = requestAnimationFrame(this._tick);
    };

    destroy() {
      cancelAnimationFrame(this.raf);
      window.removeEventListener('keydown', this._keydown);
      window.removeEventListener('keyup', this._keyup);
      this.canvas.removeEventListener('click', this._click);
    }

    restart() {
      this.reset();
      this.init();
      this.updateUI();
      this.lastTime = performance.now();
    }

    drawGameOver() {
      const ctx = this.ctx;
      ctx.fillStyle = 'rgba(5, 5, 16, 0.86)';
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.textAlign = 'center';

      const grad = ctx.createLinearGradient(0, this.H/2 - 40, 0, this.H/2 + 10);
      grad.addColorStop(0, '#ff6b9d');
      grad.addColorStop(1, '#bd4abf');
      ctx.fillStyle = grad;
      ctx.font = '700 60px "Space Grotesk", system-ui, sans-serif';
      ctx.fillText('GAME OVER', this.W / 2, this.H / 2 - 20);

      ctx.fillStyle = '#f0f0fa';
      ctx.font = '600 22px "Space Grotesk", system-ui, sans-serif';
      ctx.fillText(`Score: ${this.score}   Level: ${this.level}`, this.W / 2, this.H / 2 + 18);

      ctx.fillStyle = '#00d4ff';
      ctx.font = '600 16px "Space Grotesk", system-ui, sans-serif';
      ctx.fillText('Press  R  to restart', this.W / 2, this.H / 2 + 60);
    }

    drawPaused() {
      const ctx = this.ctx;
      ctx.fillStyle = 'rgba(5, 5, 16, 0.7)';
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f1fa8c';
      ctx.font = '700 50px "Space Grotesk", system-ui, sans-serif';
      ctx.fillText('PAUSED', this.W / 2, this.H / 2);
      ctx.fillStyle = '#9ea0c4';
      ctx.font = '14px "Space Grotesk", system-ui, sans-serif';
      ctx.fillText('Press  P  to resume', this.W / 2, this.H / 2 + 30);
    }

    bgGrid(majorColor, gridSize) {
      const ctx = this.ctx;
      ctx.fillStyle = '#050510';
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.strokeStyle = majorColor || 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      const g = gridSize || 40;
      for (let x = 0; x < this.W; x += g) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.H); ctx.stroke();
      }
      for (let y = 0; y < this.H; y += g) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.W, y); ctx.stroke();
      }
    }
  }

  /* ============================================================
     1. BRICK BREAKER
     ============================================================ */
  class BrickBreaker extends GameBase {
    init() {
      this.paddle = { x: this.W / 2 - 70, y: this.H - 38, w: 140, h: 14, speed: 720 };
      this.balls = [{ x: this.W / 2, y: this.H - 80, r: 9, vx: 240, vy: -340 }];
      this._spawnBricks();
    }

    _spawnBricks() {
      this.bricks = [];
      const rows = Math.min(4 + Math.floor(this.level / 2), 8);
      const cols = 10;
      const padX = 50;
      const gap = 6;
      const bw = (this.W - padX * 2 - gap * (cols - 1)) / cols;
      const bh = 24;
      const colors = ['#6b5ce7', '#bd4abf', '#ff6b9d', '#00d4ff', '#50fa7b', '#f1fa8c', '#ffb86c', '#ff5555'];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          this.bricks.push({
            x: padX + c * (bw + gap),
            y: 70 + r * (bh + gap),
            w: bw, h: bh,
            color: colors[r % colors.length],
            alive: true
          });
        }
      }
    }

    update(dt) {
      const p = this.paddle;
      if (this.keys['arrowleft']  || this.keys['a']) p.x -= p.speed * dt;
      if (this.keys['arrowright'] || this.keys['d']) p.x += p.speed * dt;
      p.x = Math.max(0, Math.min(this.W - p.w, p.x));

      for (let i = this.balls.length - 1; i >= 0; i--) {
        const b = this.balls[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (b.x - b.r < 0)     { b.x = b.r;        b.vx = Math.abs(b.vx); }
        if (b.x + b.r > this.W){ b.x = this.W - b.r; b.vx = -Math.abs(b.vx); }
        if (b.y - b.r < 0)     { b.y = b.r;        b.vy = Math.abs(b.vy); }
        if (b.y - b.r > this.H){ this.balls.splice(i, 1); continue; }

        // paddle hit
        if (b.vy > 0 &&
            b.y + b.r >= p.y && b.y + b.r <= p.y + p.h + 8 &&
            b.x >= p.x && b.x <= p.x + p.w) {
          b.y = p.y - b.r;
          const hit = (b.x - (p.x + p.w / 2)) / (p.w / 2);
          const speed = Math.min(Math.hypot(b.vx, b.vy), 700);
          const angle = hit * 1.0;
          b.vx = Math.sin(angle) * speed;
          b.vy = -Math.abs(Math.cos(angle) * speed);
        }

        // bricks
        for (const br of this.bricks) {
          if (!br.alive) continue;
          if (b.x + b.r > br.x && b.x - b.r < br.x + br.w &&
              b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
            br.alive = false;
            this.score += 10;
            this.updateUI();
            const dx = (b.x - (br.x + br.w / 2)) / br.w;
            const dy = (b.y - (br.y + br.h / 2)) / br.h;
            if (Math.abs(dx) > Math.abs(dy)) b.vx *= -1;
            else b.vy *= -1;
            break;
          }
        }
      }

      if (this.balls.length === 0) { this.gameOver = true; return; }

      if (!this.bricks.some(b => b.alive)) {
        this.level++;
        this._spawnBricks();
        const s = 280 + this.level * 20;
        this.balls.push({ x: this.W / 2, y: this.H - 80, r: 9, vx: s * 0.6, vy: -s });
        this.updateUI();
      }
    }

    render() {
      const ctx = this.ctx;
      ctx.fillStyle = '#050510';
      ctx.fillRect(0, 0, this.W, this.H);

      // Subtle background gradient orbs
      const rg = ctx.createRadialGradient(this.W/2, 100, 0, this.W/2, 100, this.W/2);
      rg.addColorStop(0, 'rgba(107, 92, 231, 0.18)');
      rg.addColorStop(1, 'transparent');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, this.W, this.H);

      // bricks
      for (const b of this.bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(b.x, b.y, b.w, 4);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.fillRect(b.x, b.y + b.h - 3, b.w, 3);
      }

      // paddle
      const p = this.paddle;
      const grad = ctx.createLinearGradient(p.x, 0, p.x + p.w, 0);
      grad.addColorStop(0, '#6b5ce7');
      grad.addColorStop(1, '#bd4abf');
      ctx.shadowColor = '#bd4abf';
      ctx.shadowBlur = 18;
      ctx.fillStyle = grad;
      this._roundRect(p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.shadowBlur = 0;

      // balls
      for (const b of this.balls) {
        ctx.fillStyle = '#00d4ff';
        ctx.shadowColor = '#00d4ff';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    _roundRect(x, y, w, h, r) {
      const ctx = this.ctx;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  /* ============================================================
     2. SPACE SHOOTER
     ============================================================ */
  class SpaceShooter extends GameBase {
    init() {
      this.player = { x: this.W / 2, y: this.H - 70, speed: 380, cooldown: 0, lives: 3, invuln: 0 };
      this.bullets = [];
      this.enemies = [];
      this.enemyBullets = [];
      this.stars = [];
      for (let i = 0; i < 90; i++) {
        this.stars.push({
          x: Math.random() * this.W,
          y: Math.random() * this.H,
          z: Math.random() * 2 + 0.4
        });
      }
      this.spawnTimer = 0;
      this.spawnRate = 1.2;
    }

    update(dt) {
      const p = this.player;
      if (this.keys['arrowleft']  || this.keys['a']) p.x -= p.speed * dt;
      if (this.keys['arrowright'] || this.keys['d']) p.x += p.speed * dt;
      if (this.keys['arrowup']    || this.keys['w']) p.y -= p.speed * dt;
      if (this.keys['arrowdown']  || this.keys['s']) p.y += p.speed * dt;
      p.x = Math.max(22, Math.min(this.W - 22, p.x));
      p.y = Math.max(this.H / 2, Math.min(this.H - 32, p.y));

      p.cooldown -= dt;
      p.invuln = Math.max(0, p.invuln - dt);
      if (this.keys[' '] && p.cooldown <= 0) {
        this.bullets.push({ x: p.x - 8, y: p.y - 18, vy: -680 });
        this.bullets.push({ x: p.x + 8, y: p.y - 18, vy: -680 });
        p.cooldown = 0.22;
      }

      // bullets
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        b.y += b.vy * dt;
        if (b.y < -10) this.bullets.splice(i, 1);
      }

      // enemy bullets
      for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
        const b = this.enemyBullets[i];
        b.y += b.vy * dt;
        if (b.y > this.H + 10) { this.enemyBullets.splice(i, 1); continue; }
        if (p.invuln <= 0 && Math.abs(b.x - p.x) < 16 && Math.abs(b.y - p.y) < 18) {
          this.enemyBullets.splice(i, 1);
          this._hitPlayer();
        }
      }

      // spawn
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = this.spawnRate;
        this.enemies.push({
          x: 40 + Math.random() * (this.W - 80),
          y: -28,
          vy: 65 + Math.random() * 50 + this.level * 12,
          vx: (Math.random() - 0.5) * 110,
          shootTimer: 1 + Math.random() * 2,
        });
      }

      // enemies
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        e.y += e.vy * dt;
        e.x += e.vx * dt;
        if (e.x < 25 || e.x > this.W - 25) e.vx *= -1;
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && e.y > 30 && e.y < this.H - 80) {
          this.enemyBullets.push({ x: e.x, y: e.y + 14, vy: 260 + this.level * 8 });
          e.shootTimer = 2 + Math.random() * 2.2;
        }
        if (e.y > this.H + 30) { this.enemies.splice(i, 1); continue; }

        // bullet collisions
        for (let j = this.bullets.length - 1; j >= 0; j--) {
          const b = this.bullets[j];
          if (Math.abs(b.x - e.x) < 20 && Math.abs(b.y - e.y) < 18) {
            this.bullets.splice(j, 1);
            this.enemies.splice(i, 1);
            this.score += 50;
            if (this.score >= this.level * 500) {
              this.level++;
              this.spawnRate = Math.max(0.4, this.spawnRate - 0.1);
            }
            this.updateUI();
            break;
          }
        }
        // player collision
        if (p.invuln <= 0 && this.enemies[i] === e &&
            Math.abs(e.x - p.x) < 24 && Math.abs(e.y - p.y) < 22) {
          this.enemies.splice(i, 1);
          this._hitPlayer();
        }
      }

      // stars (parallax)
      for (const s of this.stars) {
        s.y += 50 * s.z * dt;
        if (s.y > this.H) { s.y = -2; s.x = Math.random() * this.W; }
      }
    }

    _hitPlayer() {
      this.player.lives--;
      this.player.invuln = 1.5;
      if (this.player.lives <= 0) this.gameOver = true;
    }

    render() {
      const ctx = this.ctx;
      const bg = ctx.createLinearGradient(0, 0, 0, this.H);
      bg.addColorStop(0, '#0a0a30');
      bg.addColorStop(1, '#020208');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, this.W, this.H);

      for (const s of this.stars) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.3 + s.z * 0.3})`;
        ctx.fillRect(s.x, s.y, s.z, s.z + 1);
      }

      // bullets
      ctx.fillStyle = '#50fa7b';
      ctx.shadowColor = '#50fa7b'; ctx.shadowBlur = 8;
      for (const b of this.bullets) ctx.fillRect(b.x - 2, b.y - 8, 4, 12);
      ctx.fillStyle = '#ff5555';
      ctx.shadowColor = '#ff5555';
      for (const b of this.enemyBullets) ctx.fillRect(b.x - 2, b.y - 6, 4, 10);
      ctx.shadowBlur = 0;

      // enemies (UFOs)
      for (const e of this.enemies) this._drawUFO(e.x, e.y);

      // player ship
      const p = this.player;
      const visible = p.invuln <= 0 || Math.floor(p.invuln * 12) % 2 === 0;
      if (visible) this._drawShip(p.x, p.y);

      // HUD
      ctx.fillStyle = '#f0f0fa';
      ctx.font = '700 14px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`LIVES`, 16, 24);
      for (let i = 0; i < p.lives; i++) {
        ctx.fillStyle = '#ff6b9d';
        ctx.beginPath();
        const cx = 70 + i * 18, cy = 20;
        ctx.moveTo(cx, cy + 4);
        ctx.bezierCurveTo(cx - 10, cy - 6, cx - 14, cy + 4, cx, cy + 12);
        ctx.bezierCurveTo(cx + 14, cy + 4, cx + 10, cy - 6, cx, cy + 4);
        ctx.fill();
      }
    }

    _drawShip(x, y) {
      const ctx = this.ctx;
      // flame
      ctx.fillStyle = '#ffb86c';
      ctx.beginPath();
      ctx.moveTo(x - 6, y + 10);
      ctx.lineTo(x + 6, y + 10);
      ctx.lineTo(x, y + 22 + Math.random() * 5);
      ctx.closePath();
      ctx.fill();
      // body
      ctx.fillStyle = '#00d4ff';
      ctx.shadowColor = '#00d4ff'; ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(x, y - 22);
      ctx.lineTo(x - 18, y + 14);
      ctx.lineTo(x, y + 6);
      ctx.lineTo(x + 18, y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      // cockpit
      ctx.fillStyle = '#f0f0fa';
      ctx.beginPath();
      ctx.arc(x, y - 4, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawUFO(x, y) {
      const ctx = this.ctx;
      ctx.fillStyle = '#bd4abf';
      ctx.beginPath();
      ctx.ellipse(x, y + 6, 20, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(0, 212, 255, 0.85)';
      ctx.beginPath();
      ctx.ellipse(x, y, 11, 9, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f1fa8c';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(x + i * 9, y + 8, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /* ============================================================
     3. ROAD DODGE
     ============================================================ */
  class RoadDodge extends GameBase {
    init() {
      this.lanes = 4;
      this.roadW = 420;
      this.roadX = (this.W - this.roadW) / 2;
      this.laneW = this.roadW / this.lanes;
      this.player = { lane: 1, y: this.H - 110, w: 54, h: 84, x: 0, targetX: 0 };
      this._setLaneX();
      this.player.x = this.player.targetX;
      this.obstacles = [];
      this.spawnTimer = 0;
      this.spawnRate = 1.4;
      this.scrollOffset = 0;
      this.distance = 0;
      this.speed = 280;
    }

    _setLaneX() {
      this.player.targetX = this.roadX + this.player.lane * this.laneW + this.laneW / 2 - this.player.w / 2;
    }

    onKey(key) {
      if (this.gameOver || this.paused) return;
      if (key === 'arrowleft' || key === 'a') {
        if (this.player.lane > 0) { this.player.lane--; this._setLaneX(); }
      } else if (key === 'arrowright' || key === 'd') {
        if (this.player.lane < this.lanes - 1) { this.player.lane++; this._setLaneX(); }
      }
    }

    update(dt) {
      this.player.x += (this.player.targetX - this.player.x) * 14 * dt;

      this.scrollOffset = (this.scrollOffset + this.speed * dt) % 50;
      this.distance += this.speed * dt;
      this.score = Math.floor(this.distance / 10);
      const newLevel = 1 + Math.floor(this.distance / 1500);
      if (newLevel > this.level) {
        this.level = newLevel;
        this.speed += 35;
        this.spawnRate = Math.max(0.5, this.spawnRate - 0.1);
      }
      this.updateUI();

      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = this.spawnRate;
        const lane = Math.floor(Math.random() * this.lanes);
        const colors = ['#ff5555', '#f1fa8c', '#50fa7b', '#bd4abf', '#00d4ff', '#ffb86c'];
        // ensure no impossible double-block: if last spawn was different lane and just above, this is fine.
        this.obstacles.push({
          lane, y: -84, w: 50, h: 80,
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }

      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const o = this.obstacles[i];
        o.y += this.speed * dt;
        if (o.y > this.H + 100) { this.obstacles.splice(i, 1); continue; }

        if (o.lane === this.player.lane) {
          const ox = this.roadX + o.lane * this.laneW + this.laneW / 2 - o.w / 2;
          if (ox < this.player.x + this.player.w &&
              ox + o.w > this.player.x &&
              o.y < this.player.y + this.player.h &&
              o.y + o.h > this.player.y) {
            this.gameOver = true;
          }
        }
      }
    }

    render() {
      const ctx = this.ctx;
      // off-road / grass
      ctx.fillStyle = '#0c1a14';
      ctx.fillRect(0, 0, this.W, this.H);

      // road
      ctx.fillStyle = '#15151f';
      ctx.fillRect(this.roadX, 0, this.roadW, this.H);

      // road edges
      ctx.fillStyle = '#bd4abf';
      ctx.fillRect(this.roadX - 5, 0, 4, this.H);
      ctx.fillRect(this.roadX + this.roadW + 1, 0, 4, this.H);
      ctx.fillStyle = 'rgba(189, 74, 191, 0.5)';
      ctx.fillRect(this.roadX - 5, 0, 4, this.H);  // glow base

      // lane dashes
      ctx.fillStyle = 'rgba(240, 240, 250, 0.85)';
      const dashH = 30, gap = 20, period = dashH + gap;
      for (let i = 1; i < this.lanes; i++) {
        const x = this.roadX + i * this.laneW - 2;
        for (let y = (this.scrollOffset % period) - period; y < this.H; y += period) {
          ctx.fillRect(x, y, 4, dashH);
        }
      }

      // obstacles
      for (const o of this.obstacles) {
        const ox = this.roadX + o.lane * this.laneW + this.laneW / 2 - o.w / 2;
        this._drawCar(ox, o.y, o.w, o.h, o.color, false);
      }

      // player
      this._drawCar(this.player.x, this.player.y, this.player.w, this.player.h, '#00d4ff', true);

      // HUD
      ctx.fillStyle = '#9ea0c4';
      ctx.font = '600 12px "Space Grotesk", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.floor(this.speed)} px/s · ${this.score} m`, this.W - 16, this.H - 16);
    }

    _drawCar(x, y, w, h, color, isPlayer) {
      const ctx = this.ctx;
      ctx.shadowColor = isPlayer ? color : 'transparent';
      ctx.shadowBlur = isPlayer ? 18 : 0;
      ctx.fillStyle = color;
      this._roundedRect(x, y, w, h, 8);
      ctx.fill();
      ctx.shadowBlur = 0;
      // windows
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(x + 8, y + 14, w - 16, 18);
      ctx.fillRect(x + 8, y + h - 32, w - 16, 18);
      // lights
      ctx.fillStyle = '#f1fa8c';
      ctx.fillRect(x + 6, y + h - 6, 8, 4);
      ctx.fillRect(x + w - 14, y + h - 6, 8, 4);
      ctx.fillStyle = '#ff5555';
      ctx.fillRect(x + 6, y + 2, 8, 4);
      ctx.fillRect(x + w - 14, y + 2, 8, 4);
    }

    _roundedRect(x, y, w, h, r) {
      const ctx = this.ctx;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  /* ============================================================
     4. SLOP DROP  (Tetris-style — original name to avoid trademark)
     ============================================================ */
  class SlopDrop extends GameBase {
    init() {
      this.cols = 10;
      this.rows = 20;
      this.cell = 26;
      this.boardX = (this.W - this.cols * this.cell) / 2;
      this.boardY = 20;
      this.grid = Array.from({ length: this.rows }, () => Array(this.cols).fill(null));
      this.pieces = [
        { shape: [[1, 1, 1, 1]],                color: '#00d4ff' },
        { shape: [[1, 1], [1, 1]],              color: '#f1fa8c' },
        { shape: [[0, 1, 0], [1, 1, 1]],        color: '#bd4abf' },
        { shape: [[1, 0, 0], [1, 1, 1]],        color: '#6b5ce7' },
        { shape: [[0, 0, 1], [1, 1, 1]],        color: '#ffb86c' },
        { shape: [[0, 1, 1], [1, 1, 0]],        color: '#50fa7b' },
        { shape: [[1, 1, 0], [0, 1, 1]],        color: '#ff5555' },
      ];
      this.dropTimer = 0;
      this.dropInterval = 0.6;
      this._spawn();
    }

    _spawn() {
      const p = this.pieces[Math.floor(Math.random() * this.pieces.length)];
      this.cur = {
        shape: p.shape.map(r => r.slice()),
        color: p.color,
        x: Math.floor((this.cols - p.shape[0].length) / 2),
        y: 0
      };
      if (this._collides(0, 0)) this.gameOver = true;
    }

    _collides(dx, dy, shape) {
      const s = shape || this.cur.shape;
      for (let r = 0; r < s.length; r++) {
        for (let c = 0; c < s[r].length; c++) {
          if (!s[r][c]) continue;
          const nx = this.cur.x + c + dx;
          const ny = this.cur.y + r + dy;
          if (nx < 0 || nx >= this.cols || ny >= this.rows) return true;
          if (ny < 0) continue;
          if (this.grid[ny][nx]) return true;
        }
      }
      return false;
    }

    _merge() {
      for (let r = 0; r < this.cur.shape.length; r++) {
        for (let c = 0; c < this.cur.shape[r].length; c++) {
          if (this.cur.shape[r][c]) {
            const ny = this.cur.y + r;
            if (ny >= 0) this.grid[ny][this.cur.x + c] = this.cur.color;
          }
        }
      }
    }

    _clearLines() {
      let cleared = 0;
      for (let r = this.rows - 1; r >= 0; r--) {
        if (this.grid[r].every(cell => cell)) {
          this.grid.splice(r, 1);
          this.grid.unshift(Array(this.cols).fill(null));
          cleared++;
          r++;
        }
      }
      if (cleared > 0) {
        this.score += [0, 100, 300, 500, 800][cleared] * this.level;
        const newL = 1 + Math.floor(this.score / 1000);
        if (newL > this.level) {
          this.level = newL;
          this.dropInterval = Math.max(0.1, 0.6 - (this.level - 1) * 0.05);
        }
        this.updateUI();
      }
    }

    _rotate() {
      const s = this.cur.shape;
      const rotated = Array.from({ length: s[0].length }, (_, i) =>
        Array.from({ length: s.length }, (_, j) => s[s.length - 1 - j][i])
      );
      if (!this._collides(0, 0, rotated)) this.cur.shape = rotated;
    }

    onKey(key) {
      if (this.gameOver || this.paused || !this.cur) return;
      if (key === 'arrowleft'  || key === 'a') { if (!this._collides(-1, 0)) this.cur.x--; }
      else if (key === 'arrowright' || key === 'd') { if (!this._collides(1, 0)) this.cur.x++; }
      else if (key === 'arrowdown'  || key === 's') { if (!this._collides(0, 1)) this.cur.y++; }
      else if (key === 'arrowup'    || key === 'w') { this._rotate(); }
      else if (key === ' ') {
        while (!this._collides(0, 1)) this.cur.y++;
        this._merge();
        this._clearLines();
        this._spawn();
      }
    }

    update(dt) {
      this.dropTimer += dt;
      if (this.dropTimer >= this.dropInterval) {
        this.dropTimer = 0;
        if (!this._collides(0, 1)) this.cur.y++;
        else {
          this._merge();
          this._clearLines();
          this._spawn();
        }
      }
    }

    render() {
      this.bgGrid('rgba(255,255,255,0.025)', 40);
      const ctx = this.ctx;

      // board frame
      ctx.strokeStyle = 'rgba(107, 92, 231, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(this.boardX - 2, this.boardY - 2,
        this.cols * this.cell + 4, this.rows * this.cell + 4);

      // board cells
      for (let r = 0; r < this.rows; r++) {
        for (let c = 0; c < this.cols; c++) {
          if (this.grid[r][c]) this._drawCell(c, r, this.grid[r][c]);
          else {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
            ctx.strokeRect(this.boardX + c * this.cell, this.boardY + r * this.cell, this.cell, this.cell);
          }
        }
      }

      // ghost piece (where it'd land)
      if (this.cur) {
        let gy = 0;
        while (!this._collides(0, gy + 1)) gy++;
        ctx.globalAlpha = 0.18;
        for (let r = 0; r < this.cur.shape.length; r++) {
          for (let c = 0; c < this.cur.shape[r].length; c++) {
            if (this.cur.shape[r][c]) {
              this._drawCell(this.cur.x + c, this.cur.y + r + gy, this.cur.color);
            }
          }
        }
        ctx.globalAlpha = 1;

        // current piece
        for (let r = 0; r < this.cur.shape.length; r++) {
          for (let c = 0; c < this.cur.shape[r].length; c++) {
            if (this.cur.shape[r][c]) {
              this._drawCell(this.cur.x + c, this.cur.y + r, this.cur.color);
            }
          }
        }
      }
    }

    _drawCell(c, r, color) {
      const ctx = this.ctx;
      const x = this.boardX + c * this.cell;
      const y = this.boardY + r * this.cell;
      ctx.fillStyle = color;
      ctx.fillRect(x + 1, y + 1, this.cell - 2, this.cell - 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.fillRect(x + 1, y + 1, this.cell - 2, 3);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(x + 1, y + this.cell - 4, this.cell - 2, 3);
    }
  }

  /* ============================================================
     5. SNAKE
     ============================================================ */
  class Snake extends GameBase {
    init() {
      this.cell = 24;
      this.cols = Math.floor(this.W / this.cell);
      this.rows = Math.floor(this.H / this.cell);
      this.snake = [{ x: Math.floor(this.cols / 2), y: Math.floor(this.rows / 2) }];
      this.dir = { x: 1, y: 0 };
      this.pending = { x: 1, y: 0 };
      this._placeFood();
      this.moveTimer = 0;
      this.moveInterval = 0.12;
    }

    _placeFood() {
      while (true) {
        const f = {
          x: Math.floor(Math.random() * this.cols),
          y: Math.floor(Math.random() * this.rows)
        };
        if (!this.snake.some(s => s.x === f.x && s.y === f.y)) {
          this.food = f;
          return;
        }
      }
    }

    onKey(key) {
      if (this.gameOver || this.paused) return;
      let nd = null;
      if (key === 'arrowleft'  || key === 'a') nd = { x: -1, y:  0 };
      if (key === 'arrowright' || key === 'd') nd = { x:  1, y:  0 };
      if (key === 'arrowup'    || key === 'w') nd = { x:  0, y: -1 };
      if (key === 'arrowdown'  || key === 's') nd = { x:  0, y:  1 };
      if (nd && (nd.x !== -this.dir.x || nd.y !== -this.dir.y)) this.pending = nd;
    }

    update(dt) {
      this.moveTimer += dt;
      if (this.moveTimer < this.moveInterval) return;
      this.moveTimer = 0;
      this.dir = this.pending;
      const head = this.snake[0];
      const next = { x: head.x + this.dir.x, y: head.y + this.dir.y };

      if (next.x < 0 || next.x >= this.cols || next.y < 0 || next.y >= this.rows ||
          this.snake.some(s => s.x === next.x && s.y === next.y)) {
        this.gameOver = true;
        return;
      }

      this.snake.unshift(next);
      if (next.x === this.food.x && next.y === this.food.y) {
        this.score += 10 * this.level;
        if (this.snake.length % 5 === 0) {
          this.level++;
          this.moveInterval = Math.max(0.05, this.moveInterval - 0.008);
        }
        this.updateUI();
        this._placeFood();
      } else {
        this.snake.pop();
      }
    }

    render() {
      this.bgGrid();
      const ctx = this.ctx;

      // food
      const fx = this.food.x * this.cell;
      const fy = this.food.y * this.cell;
      ctx.fillStyle = '#ff5555';
      ctx.shadowColor = '#ff5555'; ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(fx + this.cell / 2, fy + this.cell / 2, this.cell / 2 - 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // body
      for (let i = 0; i < this.snake.length; i++) {
        const s = this.snake[i];
        const t = i / Math.max(this.snake.length, 1);
        ctx.fillStyle = i === 0 ? '#00d4ff' : `hsl(${190 - t * 70}, 75%, ${58 - t * 18}%)`;
        ctx.fillRect(s.x * this.cell + 2, s.y * this.cell + 2, this.cell - 4, this.cell - 4);
      }

      // eyes on head
      const h = this.snake[0];
      ctx.fillStyle = '#050510';
      const eyeOffsets = [
        { x: 6, y: 6 }, { x: this.cell - 10, y: 6 }
      ];
      for (const o of eyeOffsets) {
        ctx.fillRect(h.x * this.cell + o.x, h.y * this.cell + o.y, 3, 3);
      }
    }
  }

  /* ============================================================
     6. BUG SQUASH  (mouse-only)
     ============================================================ */
  class BugSquash extends GameBase {
    init() {
      this.bugs = [];
      this.particles = [];
      this.lives = 5;
      this.spawnTimer = 0.6;
      this.spawnRate = 1.4;
      this.canvas.style.cursor = 'crosshair';
    }

    destroy() {
      this.canvas.style.cursor = '';
      super.destroy();
    }

    _spawnBug() {
      const side = Math.floor(Math.random() * 4);
      const speed = 70 + this.level * 14 + Math.random() * 40;
      let x, y, vx, vy;
      if (side === 0)      { x = Math.random() * this.W; y = -24;        vx = (Math.random()-0.5)*60; vy = speed; }
      else if (side === 1) { x = this.W + 24; y = Math.random() * this.H; vx = -speed;                 vy = (Math.random()-0.5)*60; }
      else if (side === 2) { x = Math.random() * this.W; y = this.H + 24; vx = (Math.random()-0.5)*60; vy = -speed; }
      else                 { x = -24; y = Math.random() * this.H;          vx = speed;                  vy = (Math.random()-0.5)*60; }
      this.bugs.push({
        x, y, vx, vy, r: 18,
        hue: Math.floor(Math.random() * 60) + 280,
        wiggle: Math.random() * Math.PI * 2,
        entered: false
      });
    }

    onClick(x, y) {
      for (let i = this.bugs.length - 1; i >= 0; i--) {
        const b = this.bugs[i];
        const dx = x - b.x, dy = y - b.y;
        if (dx*dx + dy*dy < (b.r + 6) * (b.r + 6)) {
          this.bugs.splice(i, 1);
          this.score += 10 * this.level;
          for (let k = 0; k < 14; k++) {
            this.particles.push({
              x: b.x, y: b.y,
              vx: (Math.random()-0.5) * 320,
              vy: (Math.random()-0.5) * 320 - 60,
              g: 480,
              life: 0.6 + Math.random()*0.3,
              max: 0.9,
              hue: b.hue,
              size: 2 + Math.random() * 4
            });
          }
          const newLv = 1 + Math.floor(this.score / 250);
          if (newLv > this.level) {
            this.level = newLv;
            this.spawnRate = Math.max(0.45, this.spawnRate - 0.08);
          }
          this.updateUI();
          return;
        }
      }
    }

    update(dt) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = this.spawnRate;
        this._spawnBug();
      }
      for (let i = this.bugs.length - 1; i >= 0; i--) {
        const b = this.bugs[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.wiggle += dt * 14;
        // gentle wiggle on movement
        const ang = Math.atan2(b.vy, b.vx);
        const speed = Math.hypot(b.vx, b.vy);
        const wig = Math.sin(b.wiggle) * 0.3;
        b.vx = Math.cos(ang + wig * dt) * speed;
        b.vy = Math.sin(ang + wig * dt) * speed;

        if (!b.entered && b.x > 0 && b.x < this.W && b.y > 0 && b.y < this.H) b.entered = true;

        if (b.x < -40 || b.x > this.W + 40 || b.y < -40 || b.y > this.H + 40) {
          this.bugs.splice(i, 1);
          if (b.entered) {
            this.lives--;
            if (this.lives <= 0) this.gameOver = true;
          }
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.g * dt;
        p.vx *= 0.97;
      }
    }

    render() {
      this.bgGrid('rgba(255,255,255,0.03)', 30);
      const ctx = this.ctx;

      // splash particles
      for (const p of this.particles) {
        const a = Math.max(0, p.life / p.max);
        ctx.fillStyle = `hsla(${p.hue}, 70%, 55%, ${a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a + 1, 0, Math.PI * 2);
        ctx.fill();
      }

      // bugs
      for (const b of this.bugs) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);

        // shadow
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(2, 3, b.r * 0.8, b.r, 0, 0, Math.PI*2);
        ctx.fill();

        // legs
        ctx.strokeStyle = `hsl(${b.hue}, 70%, 35%)`;
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          const yOff = -b.r * 0.4 + i * 6;
          const wob = Math.sin(b.wiggle + i) * 5;
          ctx.beginPath();
          ctx.moveTo(-b.r * 0.4, yOff);
          ctx.lineTo(-b.r * 1.4, yOff + wob);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(b.r * 0.4, yOff);
          ctx.lineTo(b.r * 1.4, yOff - wob);
          ctx.stroke();
        }

        // body
        ctx.fillStyle = `hsl(${b.hue}, 75%, 58%)`;
        ctx.beginPath();
        ctx.ellipse(0, 0, b.r * 0.78, b.r, 0, 0, Math.PI*2);
        ctx.fill();

        // back-line
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -b.r * 0.8);
        ctx.lineTo(0, b.r * 0.85);
        ctx.stroke();

        // spots
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        const spots = [[-5,-4],[5,-2],[-4,5],[5,6]];
        for (const [sx, sy] of spots) {
          ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, Math.PI*2); ctx.fill();
        }

        // head
        ctx.fillStyle = `hsl(${b.hue}, 50%, 25%)`;
        ctx.beginPath();
        ctx.ellipse(0, -b.r * 0.85, b.r * 0.55, b.r * 0.42, 0, 0, Math.PI*2);
        ctx.fill();

        // antennae
        ctx.strokeStyle = `hsl(${b.hue}, 50%, 25%)`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-3, -b.r * 1.05);
        ctx.quadraticCurveTo(-7, -b.r * 1.4, -9, -b.r * 1.55);
        ctx.moveTo(3, -b.r * 1.05);
        ctx.quadraticCurveTo(7, -b.r * 1.4, 9, -b.r * 1.55);
        ctx.stroke();

        ctx.restore();
      }

      // HUD
      ctx.fillStyle = '#f0f0fa';
      ctx.font = '700 14px "Space Grotesk", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('LIVES', 16, 24);
      for (let i = 0; i < this.lives; i++) {
        ctx.fillStyle = '#ff6b9d';
        const cx = 70 + i * 18, cy = 20;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 4);
        ctx.bezierCurveTo(cx - 10, cy - 6, cx - 14, cy + 4, cx, cy + 12);
        ctx.bezierCurveTo(cx + 14, cy + 4, cx + 10, cy - 6, cx, cy + 4);
        ctx.fill();
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = '#9ea0c4';
      ctx.font = '600 12px "Space Grotesk", monospace';
      ctx.fillText('click to squash', this.W - 16, this.H - 16);
    }
  }

  /* ============================================================
     7. REACTOR PONG  (vs AI, first to 10)
     ============================================================ */
  class ReactorPong extends GameBase {
    init() {
      this.paddleW = 14;
      this.paddleH = 92;
      this.paddleSpeed = 520;
      this.player = { x: 28, y: this.H / 2 - this.paddleH / 2 };
      this.ai     = { x: this.W - 28 - this.paddleW, y: this.H / 2 - this.paddleH / 2 };
      this.playerScore = 0;
      this.aiScore = 0;
      this.winScore = 10;
      this._resetBall(Math.random() < 0.5 ? 1 : -1);
    }

    _resetBall(dir) {
      const speed = 320 + this.level * 22;
      const ang = (Math.random() - 0.5) * 0.6;
      this.ball = {
        x: this.W / 2, y: this.H / 2, r: 9,
        vx: dir * Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed
      };
    }

    update(dt) {
      if (this.keys['arrowup']   || this.keys['w']) this.player.y -= this.paddleSpeed * dt;
      if (this.keys['arrowdown'] || this.keys['s']) this.player.y += this.paddleSpeed * dt;
      this.player.y = Math.max(0, Math.min(this.H - this.paddleH, this.player.y));

      // AI tracking — speed scales with level, deadzone for realism
      const aiCenter = this.ai.y + this.paddleH / 2;
      const target = this.ball.y;
      const diff = target - aiCenter;
      const aiSpeed = this.paddleSpeed * Math.min(0.55 + this.level * 0.04, 0.95);
      if (Math.abs(diff) > 8) {
        this.ai.y += Math.sign(diff) * Math.min(aiSpeed * dt, Math.abs(diff));
      }
      this.ai.y = Math.max(0, Math.min(this.H - this.paddleH, this.ai.y));

      // ball
      this.ball.x += this.ball.vx * dt;
      this.ball.y += this.ball.vy * dt;
      if (this.ball.y - this.ball.r < 0)        { this.ball.y = this.ball.r;        this.ball.vy = Math.abs(this.ball.vy); }
      if (this.ball.y + this.ball.r > this.H)   { this.ball.y = this.H - this.ball.r; this.ball.vy = -Math.abs(this.ball.vy); }

      // player paddle
      if (this.ball.vx < 0 &&
          this.ball.x - this.ball.r < this.player.x + this.paddleW &&
          this.ball.x + this.ball.r > this.player.x &&
          this.ball.y + this.ball.r > this.player.y &&
          this.ball.y - this.ball.r < this.player.y + this.paddleH) {
        this.ball.x = this.player.x + this.paddleW + this.ball.r;
        const hit = (this.ball.y - (this.player.y + this.paddleH / 2)) / (this.paddleH / 2);
        const speed = Math.min(Math.hypot(this.ball.vx, this.ball.vy) * 1.06, 760);
        const ang = hit * 1.0;
        this.ball.vx = Math.cos(ang) * speed;
        this.ball.vy = Math.sin(ang) * speed;
      }
      // ai paddle
      if (this.ball.vx > 0 &&
          this.ball.x + this.ball.r > this.ai.x &&
          this.ball.x - this.ball.r < this.ai.x + this.paddleW &&
          this.ball.y + this.ball.r > this.ai.y &&
          this.ball.y - this.ball.r < this.ai.y + this.paddleH) {
        this.ball.x = this.ai.x - this.ball.r;
        const hit = (this.ball.y - (this.ai.y + this.paddleH / 2)) / (this.paddleH / 2);
        const speed = Math.min(Math.hypot(this.ball.vx, this.ball.vy) * 1.06, 760);
        const ang = hit * 1.0;
        this.ball.vx = -Math.cos(ang) * speed;
        this.ball.vy = Math.sin(ang) * speed;
      }

      // scoring
      if (this.ball.x < -30) {
        this.aiScore++;
        if (this.aiScore >= this.winScore) this.gameOver = true;
        else this._resetBall(-1);
      } else if (this.ball.x > this.W + 30) {
        this.playerScore++;
        this.score = this.playerScore * 10;
        const newL = 1 + Math.floor(this.playerScore / 3);
        if (newL > this.level) this.level = newL;
        this.updateUI();
        if (this.playerScore >= this.winScore) this.gameOver = true;
        else this._resetBall(1);
      }
    }

    render() {
      const ctx = this.ctx;
      // bg with subtle gradient
      const g = ctx.createLinearGradient(0, 0, this.W, 0);
      g.addColorStop(0, 'rgba(0,212,255,0.06)');
      g.addColorStop(0.5, 'rgba(5,5,16,1)');
      g.addColorStop(1, 'rgba(189,74,191,0.06)');
      ctx.fillStyle = '#050510';
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.W, this.H);

      // center dashed line
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(this.W / 2, 0);
      ctx.lineTo(this.W / 2, this.H);
      ctx.stroke();
      ctx.setLineDash([]);

      // center circle
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.arc(this.W / 2, this.H / 2, 80, 0, Math.PI * 2);
      ctx.stroke();

      // scores
      ctx.font = '700 64px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0, 212, 255, 0.7)';
      ctx.fillText(this.playerScore, this.W / 4, 88);
      ctx.fillStyle = 'rgba(189, 74, 191, 0.7)';
      ctx.fillText(this.aiScore, this.W * 3 / 4, 88);

      ctx.font = '600 14px "Space Grotesk", monospace';
      ctx.fillStyle = '#00d4ff';
      ctx.fillText('YOU', this.W / 4, 108);
      ctx.fillStyle = '#bd4abf';
      ctx.fillText('AI',  this.W * 3 / 4, 108);

      // paddles
      ctx.fillStyle = '#00d4ff';
      ctx.shadowColor = '#00d4ff'; ctx.shadowBlur = 18;
      ctx.fillRect(this.player.x, this.player.y, this.paddleW, this.paddleH);
      ctx.fillStyle = '#bd4abf';
      ctx.shadowColor = '#bd4abf';
      ctx.fillRect(this.ai.x, this.ai.y, this.paddleW, this.paddleH);
      ctx.shadowBlur = 0;

      // ball
      ctx.fillStyle = '#f1fa8c';
      ctx.shadowColor = '#f1fa8c'; ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(this.ball.x, this.ball.y, this.ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // custom victory overlay (overrides base)
    drawGameOver() {
      const won = this.playerScore >= this.winScore;
      const ctx = this.ctx;
      ctx.fillStyle = 'rgba(5, 5, 16, 0.88)';
      ctx.fillRect(0, 0, this.W, this.H);
      ctx.textAlign = 'center';
      const grad = ctx.createLinearGradient(0, this.H/2 - 40, 0, this.H/2 + 10);
      grad.addColorStop(0, won ? '#50fa7b' : '#ff6b9d');
      grad.addColorStop(1, won ? '#00d4ff' : '#bd4abf');
      ctx.fillStyle = grad;
      ctx.font = '700 64px "Space Grotesk", sans-serif';
      ctx.fillText(won ? 'YOU WIN' : 'AI WINS', this.W / 2, this.H / 2 - 20);
      ctx.fillStyle = '#f0f0fa';
      ctx.font = '600 22px "Space Grotesk", sans-serif';
      ctx.fillText(`Final  ${this.playerScore} : ${this.aiScore}`, this.W / 2, this.H / 2 + 18);
      ctx.fillStyle = '#00d4ff';
      ctx.font = '600 16px "Space Grotesk", sans-serif';
      ctx.fillText('Press  R  to play again', this.W / 2, this.H / 2 + 56);
    }
  }

  /* ============================================================
     Game Manager / tab switcher
     ============================================================ */
  const REGISTRY = {
    brick: {
      name: 'Brick Breaker', icon: '🧱', cls: BrickBreaker,
      controls: [['Move paddle', '← →'], ['Pause', 'P'], ['Restart', 'R']]
    },
    space: {
      name: 'Space Shooter', icon: '🚀', cls: SpaceShooter,
      controls: [['Move', '← → ↑ ↓'], ['Shoot', 'Space'], ['Pause', 'P'], ['Restart', 'R']]
    },
    road: {
      name: 'Road Dodge', icon: '🚗', cls: RoadDodge,
      controls: [['Switch lane', '← →'], ['Pause', 'P'], ['Restart', 'R']]
    },
    slop: {
      name: 'Slop Drop', icon: '🟦', cls: SlopDrop,
      controls: [['Move', '← →'], ['Soft drop', '↓'], ['Rotate', '↑'], ['Hard drop', 'Space'], ['Restart', 'R']]
    },
    snake: {
      name: 'Snake', icon: '🐍', cls: Snake,
      controls: [['Direction', '← → ↑ ↓'], ['Pause', 'P'], ['Restart', 'R']]
    },
    bug: {
      name: 'Bug Squash', icon: '🐞', cls: BugSquash,
      controls: [['Squash bug', 'Click'], ['Pause', 'P'], ['Restart', 'R']]
    },
    pong: {
      name: 'Reactor Pong', icon: '🏓', cls: ReactorPong,
      controls: [['Move paddle', '↑ ↓'], ['First to', '10'], ['Pause', 'P'], ['Restart', 'R']]
    },
  };

  let current = null;
  let canvas, scoreEl, levelEl, controlsEl, tabsEl;

  function init() {
    canvas = document.getElementById('game-canvas');
    scoreEl = document.getElementById('game-score');
    levelEl = document.getElementById('game-level');
    controlsEl = document.getElementById('game-controls');
    tabsEl = document.getElementById('games-tabs');
    if (!canvas || !tabsEl) return;

    const ids = Object.keys(REGISTRY);
    tabsEl.innerHTML = ids.map((id, i) =>
      `<button class="game-tab${i === 0 ? ' active' : ''}" data-game="${id}">${REGISTRY[id].icon} ${REGISTRY[id].name}</button>`
    ).join('');

    tabsEl.querySelectorAll('.game-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        tabsEl.querySelectorAll('.game-tab').forEach(t => t.classList.remove('active'));
        btn.classList.add('active');
        startGame(btn.dataset.game);
      });
    });

    paintControls(ids[0]);

    // Start first game when canvas comes into view; track in-view for keyboard gating
    const io = new IntersectionObserver((entries) => {
      const visible = entries[0].isIntersecting;
      if (visible && !current) startGame(ids[0]);
      if (current) current._inView = visible;
    }, { threshold: 0.35 });
    io.observe(canvas);
  }

  function paintControls(id) {
    const g = REGISTRY[id];
    if (!g || !controlsEl) return;
    controlsEl.innerHTML = g.controls.map(([label, key]) => {
      const keys = key.split(' ').map(k =>
        `<span class="kbd">${k === 'Space' ? 'Space' : k}</span>`).join(' ');
      return `<div class="key-row"><span>${label}</span><span class="kbd-group">${keys}</span></div>`;
    }).join('');
  }

  function startGame(id) {
    if (current) current.destroy();
    paintControls(id);
    const G = REGISTRY[id].cls;
    current = new G(canvas, scoreEl, levelEl);
    current.start();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
