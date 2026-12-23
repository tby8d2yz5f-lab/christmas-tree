/**
 * Lightweight 2D firework layer for the "return to tree" moment.
 * Adapted from the Fireworks section of Starlit Christmas Tree
 * (site/dream-gold.html), Copyright 2026 wangxj26, Apache-2.0.
 * Modified 2026-12-24: theme-driven colours, cancellable scheduling,
 * delta-time updates and reduced-motion support.
 */

import { rgbString } from './themes.js';

const random = (min, max) => Math.random() * (max - min) + min;
const SPEED_MOD = 0.7;

class Smoke {
  constructor(owner, x, y) {
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.vx = random(-0.25, 0.25) * owner.scale;
    this.vy = random(-0.15, 0.15) * owner.scale;
    this.size = random(20, 45) * owner.scale;
    this.growth = random(0.15, 0.3) * owner.scale;
    this.life = random(60, 100);
    this.maxLife = this.life;
    this.alphaStart = random(0.15, 0.3);
  }

  update(step) {
    this.x += this.vx * step;
    this.y += this.vy * step;
    this.size += this.growth * step * SPEED_MOD;
    this.life -= step;
    return this.life > 0;
  }

  draw(ctx) {
    const progress = Math.max(0, this.life / this.maxLife);
    const alpha = this.alphaStart * progress * progress;
    if (alpha < 0.005) return;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha;
    const size = this.size * 2;
    ctx.drawImage(this.owner.smokeSprite, this.x - size / 2, this.y - size / 2, size, size);
    ctx.restore();
  }
}

class Spark {
  constructor(owner, x, y, vx, vy) {
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.vx = (vx * 0.1 + random(-0.5, 0.5) * owner.scale) * SPEED_MOD;
    this.vy = (vy * 0.1 + random(-0.5, 0.5) * owner.scale) * SPEED_MOD;
    this.friction = 0.92;
    this.gravity = 0.015 * owner.scale * SPEED_MOD;
    this.life = random(60, 100);
    this.maxLife = this.life;
    this.size = random(1, 2.5) * owner.scale;
    this.flickerSpeed = random(0.3, 0.6);
    this.phase = random(0, 100);
  }

  update(step, time) {
    const ease = Math.pow(this.friction, step);
    this.vx *= ease;
    this.vy = this.vy * ease + this.gravity * step;
    this.x += this.vx * step;
    this.y += this.vy * step;
    this.life -= step;
    this.phase = time;
    return this.life > 0;
  }

  draw(ctx) {
    const progress = Math.max(0, this.life / this.maxLife);
    const flicker = Math.abs(Math.sin(this.life * this.flickerSpeed + this.maxLife));
    const alpha = progress * (0.3 + flicker * 0.7);
    ctx.fillStyle = rgbString(this.owner.theme.spark, alpha);
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

class WillowParticle {
  constructor(owner, x, y, angle, speed, color, depthScale) {
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * speed * SPEED_MOD;
    this.vy = Math.sin(angle) * speed * SPEED_MOD;
    this.friction = 0.94;
    this.gravity = 0.07 * owner.scale * SPEED_MOD;
    this.life = random(180, 250);
    this.maxLife = this.life;
    this.trail = [];
    this.maxTrail = 20;
    this.color = color;
    this.depthScale = depthScale;
    this.width = (color.name === 'champagne' || color.name === 'blush' ? 3.0 : 2.0) * owner.scale * depthScale;
  }

  update(step) {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > this.maxTrail) this.trail.shift();
    const ease = Math.pow(this.friction, step);
    this.vx *= ease;
    this.vy = this.vy * ease + this.gravity * step;
    this.x += this.vx * step;
    this.y += this.vy * step;
    this.life -= step;
    this.owner.addSmoke(this.x, this.y);
    return this.life > 0;
  }

  draw(ctx) {
    if (this.trail.length < 2) return;
    const progress = Math.max(0, this.life / this.maxLife);
    const alpha = Math.min(1, progress * 3) * 0.9;
    ctx.beginPath();
    ctx.moveTo(this.trail[0].x, this.trail[0].y);
    for (let i = 1; i < this.trail.length; i++) ctx.lineTo(this.trail[i].x, this.trail[i].y);
    ctx.lineTo(this.x, this.y);
    ctx.lineCap = 'round';
    ctx.lineWidth = this.width * alpha;
    ctx.strokeStyle = `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, ${alpha})`;
    ctx.stroke();
    if (progress > 0.05) {
      const size = this.width * 2.6;
      ctx.drawImage(this.owner.glowSprite, this.x - size / 2, this.y - size / 2, size, size);
    }
  }
}

class Shell {
  constructor(owner, x, y, targetX, targetY, type, depthScale) {
    this.owner = owner;
    this.x = x;
    this.y = y;
    this.type = type;
    this.depthScale = depthScale;
    const gravity = 0.15 * owner.scale * SPEED_MOD;
    const rise = y - targetY;
    const v = Math.sqrt(2 * gravity * rise);
    const duration = v / gravity;
    this.vx = (targetX - x) / duration;
    this.vy = -v;
    this.gravity = gravity;
    this.dead = false;
  }

  update(step) {
    this.vy += this.gravity * step;
    this.x += this.vx * step;
    this.y += this.vy * step;
    this.owner.addSmoke(this.x, this.y, 0.3);
    if (this.vy >= 0) {
      this.dead = true;
      if (this.type === 'willow') this.owner.explodeWillow(this.x, this.y, this.depthScale);
      else this.owner.explodeComet(this.x, this.y);
      for (let i = 0; i < 5; i++) {
        this.owner.addSmoke(this.x + random(-10, 10), this.y + random(-10, 10));
      }
    }
    return !this.dead;
  }

  draw(ctx) {
    const owner = this.owner;
    const size = 6 * owner.scale * this.depthScale;
    ctx.drawImage(owner.glowSprite, this.x - size, this.y - size, size * 2, size * 2);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 2.5, this.y - this.vy * 2.5);
    ctx.strokeStyle = rgbString(owner.theme.shellTrail, 0.28);
    ctx.lineWidth = 8 * owner.scale;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 2.5, this.y - this.vy * 2.5);
    ctx.strokeStyle = rgbString(owner.theme.shellCore, 0.95);
    ctx.lineWidth = 3 * owner.scale;
    ctx.stroke();
  }
}

export class Fireworks {
  constructor(canvas, theme) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.theme = theme.fireworks;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.scale = 1;
    this.reducedMotion = false;
    this.particles = [];
    this.smokes = [];
    this.queue = [];
    this.elapsed = 0;
    this.lastTime = 0;
    this.raf = 0;
    this.smokeBudget = 0;
    this.glowSprite = this.makeSprite(32, (gradient) => {
      gradient.addColorStop(0, 'rgba(255,255,255,1)');
      gradient.addColorStop(0.4, 'rgba(255,255,255,0.2)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
    });
    this.smokeSprite = this.makeSprite(128, (gradient) => {
      gradient.addColorStop(0, 'rgba(222,194,225,0.65)');
      gradient.addColorStop(0.3, 'rgba(172,146,190,0.25)');
      gradient.addColorStop(1, 'rgba(110,93,140,0)');
    });
    this.frame = this.frame.bind(this);
  }

  makeSprite(size, stops) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops(gradient);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    return canvas;
  }

  resize(width, height, dpr = 1) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.dpr = Math.max(1, Math.min(dpr, 2));
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.scale = Math.max(0.52, Math.min(this.width, this.height) / 900);
    // Coordinates of already flying particles belong to the old viewport.
    if (!this.raf) this.ctx.clearRect(0, 0, this.width, this.height);
  }

  setReducedMotion(reduced) {
    this.reducedMotion = reduced;
    if (reduced) this.cancelShow();
  }

  addSmoke(x, y, chance = 0.3) {
    if (this.smokes.length >= 150 || Math.random() > chance) return;
    this.smokes.push(new Smoke(this, x, y));
  }

  explodeWillow(x, y, depthScale) {
    for (let i = 0; i < 84; i++) {
      const color = this.theme.colors[Math.floor(Math.random() * this.theme.colors.length)];
      this.particles.push(new WillowParticle(
        this, x, y, random(0, Math.PI * 2), random(5, 22) * this.scale * depthScale, color, depthScale,
      ));
    }
  }

  explodeComet(x, y) {
    for (let i = 0; i < 15; i++) {
      const angle = random(0, Math.PI * 2);
      const speed = random(2, 8) * this.scale;
      this.particles.push(new Spark(this, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed));
    }
  }

  queueShell(delay, x, targetX, targetY, type, depthScale) {
    this.queue.push({
      at: this.elapsed + delay,
      x,
      targetX,
      targetY,
      type,
      depthScale,
    });
  }

  /** Five golden/pink willows, a quick comet volley, then three closing blooms. */
  triggerShow() {
    if (this.reducedMotion || this.width < 2) return;
    const cx = this.width / 2;
    const spread = this.width * 0.62;
    const startX = cx - spread / 2;
    const stepX = spread / 4;
    for (let i = 0; i < 5; i++) {
      const targetY = this.height * 0.22 + random(-50, 50) * this.scale;
      this.queueShell(i * 0.2, cx, startX + stepX * i, targetY, 'willow', random(0.8, 1.2));
    }
    this.elapsed = Math.max(this.elapsed, 0);
    for (let i = 0; i < 6; i++) {
      const fromLeft = i < 3;
      const x = fromLeft ? this.width * 0.15 + i * 30 * this.scale : this.width * 0.85 - (i - 3) * 30 * this.scale;
      const targetX = x + (fromLeft ? 50 : -50) * this.scale;
      this.queueShell(1.2 + i * 0.15, x, targetX, this.height * 0.6, 'comet', 0.8);
    }
    for (let i = 0; i < 3; i++) {
      const x = cx + (i - 1) * 200 * this.scale;
      this.queueShell(2.0 + i * 0.3, x, x, this.height * 0.3, 'willow', 1.0);
    }
    if (!this.raf) {
      this.lastTime = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
  }

  cancelShow() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.elapsed = 0;
    this.queue.length = 0;
    this.particles.length = 0;
    this.smokes.length = 0;
    if (this.width > 0) this.ctx.clearRect(0, 0, this.width, this.height);
  }

  frame(now) {
    this.raf = 0;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;
    const step = dt * 60;
    this.elapsed += dt;

    while (this.queue.length && this.queue[0].at <= this.elapsed) {
      const launch = this.queue.shift();
      this.particles.push(new Shell(
        this, launch.x, this.height + 8, launch.targetX, launch.targetY, launch.type, launch.depthScale,
      ));
    }

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.smokes.length - 1; i >= 0; i--) {
      if (!this.smokes[i].update(step)) this.smokes.splice(i, 1);
      else this.smokes[i].draw(ctx);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      if (!this.particles[i].update(step, this.elapsed)) this.particles.splice(i, 1);
      else this.particles[i].draw(ctx);
    }
    ctx.globalCompositeOperation = 'source-over';

    if (this.queue.length || this.particles.length || this.smokes.length) {
      this.raf = requestAnimationFrame(this.frame);
    } else {
      this.elapsed = 0;
    }
  }
}
