/* Active slipping mainspring coils: telegraphed warning -> fast slip -> rewind & pantograph disruption */
(function (global) {
  class SlippingMainspringHazard {
    constructor(cfg) {
      this.id = cfg.id || 'COIL';
      this.label = cfg.label || 'MAINSPRING';
      this.x1 = cfg.x1;
      this.y1 = cfg.y1;
      this.x2 = cfg.x2;
      this.y2 = cfg.y2;
      this.r = cfg.r || 26;
      this.warnDuration = cfg.warnDuration !== undefined ? cfg.warnDuration : 0.9;
      this.slipDuration = cfg.slipDuration !== undefined ? cfg.slipDuration : 0.72;
      this.rewindDuration = cfg.rewindDuration !== undefined ? cfg.rewindDuration : 1.35;
      this.restDuration = cfg.restDuration !== undefined ? cfg.restDuration : 1.4;
      this.disruptStrength = cfg.disruptStrength !== undefined ? cfg.disruptStrength : 62;
      this.cooldownDuration = cfg.cooldownDuration !== undefined ? cfg.cooldownDuration : 0.65;

      this.phase = 'rest'; // 'rest' | 'warn' | 'slip' | 'rewind'
      this.phaseTimer = cfg.phaseOffset || 0;
      this.t = 0; // 0 = (x1,y1), 1 = (x2,y2)
      this.dir = 1; // +1 going 1->2, -1 going 2->1
      this.x = this.x1;
      this.y = this.y1;
      this.spinAngle = 0;
      this.warnLevel = 0; // 0..1 glow intensity during warning/slip
      this.hitCooldown = 0;
      this.flash = 0;
      this.trail = [];
    }

    reset() {
      this.phase = 'rest';
      this.phaseTimer = 0;
      this.t = 0;
      this.dir = 1;
      this.x = this.x1;
      this.y = this.y1;
      this.spinAngle = 0;
      this.warnLevel = 0;
      this.hitCooldown = 0;
      this.flash = 0;
      this.trail = [];
    }

    step(dt) {
      const safeDt = Math.min(dt, 0.05);
      this.phaseTimer += safeDt;
      this.hitCooldown = Math.max(0, this.hitCooldown - safeDt);
      this.flash = Math.max(0, this.flash - safeDt * 3.0);

      if (this.phase === 'rest') {
        this.warnLevel = Math.max(0, this.warnLevel - safeDt * 2.5);
        this.spinAngle += safeDt * 0.65;
        if (this.phaseTimer >= this.restDuration) {
          this.phase = 'warn';
          this.phaseTimer = 0;
        }
      } else if (this.phase === 'warn') {
        // Telegraphed winding tension!
        const p = Math.min(1, this.phaseTimer / this.warnDuration);
        this.warnLevel = p;
        this.spinAngle -= safeDt * (3.5 + p * 10); // tightens backward before snapping!
        if (this.phaseTimer >= this.warnDuration) {
          this.phase = 'slip';
          this.phaseTimer = 0;
        }
      } else if (this.phase === 'slip') {
        // Swift kinetic slip across the brass track!
        const p = Math.min(1, this.phaseTimer / this.slipDuration);
        const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        this.t = this.dir > 0 ? eased : 1 - eased;
        this.warnLevel = 1;
        this.spinAngle += safeDt * 22 * this.dir;

        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > 10) this.trail.shift();

        if (this.phaseTimer >= this.slipDuration) {
          this.phase = 'rewind';
          this.phaseTimer = 0;
          this.dir *= -1;
        }
      } else if (this.phase === 'rewind') {
        this.warnLevel = Math.max(0, 1 - this.phaseTimer / 0.45);
        this.spinAngle -= safeDt * 2.0 * this.dir;
        if (this.trail.length > 0) this.trail.shift();
        if (this.phaseTimer >= this.rewindDuration) {
          this.phase = 'rest';
          this.phaseTimer = 0;
        }
      }

      this.x = this.x1 + (this.x2 - this.x1) * this.t;
      this.y = this.y1 + (this.y2 - this.y1) * this.t;
    }

    /* Check & apply fair mechanical disruption against linked pantograph nodes */
    checkPantographCollision(pantograph, colliders, recoilMult = 1.0) {
      if (this.hitCooldown > 0) return null;
      // Only disrupt actively during slip (and soft bump on close direct rest touch)
      const activePower = this.phase === 'slip' ? 1.0 : this.phase === 'warn' ? 0.55 : 0.35;

      const checks = [{ key: 'B', node: pantograph.nodeB, r: 16 }];
      if (pantograph.multiNode) {
        checks.push({ key: 'C', node: pantograph.nodeC, r: 18 });
      }
      if (pantograph.fourNode) {
        checks.push({ key: 'D', node: pantograph.nodeD, r: 18 });
      }
      if (pantograph.fiveNode) {
        checks.push({ key: 'E', node: pantograph.nodeE, r: 18 });
      }
      checks.push({ key: 'A', node: pantograph.nodeA, r: 15 });

      for (const ch of checks) {
        const dx = ch.node.x - this.x;
        const dy = ch.node.y - this.y;
        const dist = Math.hypot(dx, dy);
        const minDist = this.r + ch.r;
        if (dist < minDist) {
          const nx = dist > 0.001 ? dx / dist : 0;
          const ny = dist > 0.001 ? dy / dist : -1;

          const ratioScale =
            ch.key === 'A'
              ? 1
              : ch.key === 'B' && pantograph.multiNode
                ? 1 / pantograph.getMidRatio()
                : ch.key === 'C' && pantograph.fourNode
                  ? 1 / pantograph.getMidRatio2()
                  : ch.key === 'D' && pantograph.fiveNode
                    ? 1 / pantograph.getMidRatio3()
                    : 1 / pantograph.ratio;

          const kick = this.disruptStrength * activePower * recoilMult;
          const shiftAX = nx * kick * ratioScale;
          const shiftAY = ny * kick * ratioScale;

          pantograph.setTargetA(pantograph.targetA.x + shiftAX, pantograph.targetA.y + shiftAY);
          pantograph.setNodeA(pantograph.nodeA.x + shiftAX * 0.55, pantograph.nodeA.y + shiftAY * 0.55);

          const jitter = (Math.random() < 0.5 ? -1 : 1) * 0.11 * activePower;
          pantograph.tiltActive(ch.key, jitter, false);

          if (ch.key === 'A') pantograph.pulseA = 1;
          else if (ch.key === 'E') pantograph.pulseE = 1;
          else if (ch.key === 'D') pantograph.pulseD = 1;
          else if (ch.key === 'C') pantograph.pulseC = 1;
          else pantograph.pulseB = 1;

          if (colliders && colliders.length) {
            pantograph.resolveWallCollisions(colliders);
          }

          this.hitCooldown = this.cooldownDuration;
          this.flash = 1.0;

          return {
            id: this.id,
            which: ch.key,
            x: this.x + nx * this.r,
            y: this.y + ny * this.r,
            nx,
            ny,
            phase: this.phase,
            kick: Math.round(kick),
          };
        }
      }
      return null;
    }

    /* Check & kick the Balance Sphere if launched */
    checkBallCollision(ball) {
      if (!ball || !ball.launched || ball.captured) return false;
      const dx = ball.x - this.x;
      const dy = ball.y - this.y;
      const dist = Math.hypot(dx, dy);
      const minDist = this.r + ball.r;
      if (dist >= minDist) return false;
      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : -1;
      ball.x += nx * (minDist - dist);
      ball.y += ny * (minDist - dist);
      const boost = this.phase === 'slip' ? 460 : 280;
      ball.vx = nx * boost;
      ball.vy = ny * boost - 80;
      this.flash = 1;
      return true;
    }
  }

  const api = { SlippingMainspringHazard };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.SlippingMainspringHazard = SlippingMainspringHazard;
})(typeof window !== 'undefined' ? window : globalThis);
