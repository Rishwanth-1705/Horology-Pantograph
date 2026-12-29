/* Two-Node Escapement-Pallet Pantograph kinematics & geometry */
(function () {
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  class EscapementPantograph {
    constructor(cfg) {
      this.anchor = { x: cfg.anchor.x, y: cfg.anchor.y };
      this.ratio = cfg.ratio; // e.g., 1.6 (parallel Scheiner) or -1.1 (inverted balance fork)
      this.armLength = cfg.armLength || 360; // Rigid arm length for outer pantograph elbow
      this.bendSign = cfg.bendSign !== undefined ? cfg.bendSign : -1;
      this.minA = cfg.minA !== undefined ? cfg.minA : 75;
      this.maxA = cfg.maxA !== undefined ? cfg.maxA : 310;
      this.boundsA = cfg.boundsA || null; // optional {xMin,xMax,yMin,yMax}
      this.boundsB = cfg.boundsB || null;
      this.palletALen = cfg.palletALen || 76;
      this.palletBLen = cfg.palletBLen || 104;
      this.palletRadius = cfg.palletRadius || 9;
      this.baseAngleA = cfg.angleA || 0;
      this.baseAngleB = cfg.angleB || 0;
      this.angleA = this.baseAngleA;
      this.angleB = this.baseAngleB;
      this.coupleAngle = cfg.coupleAngle !== undefined ? cfg.coupleAngle : false;

      this.defaultA = { x: cfg.initA.x, y: cfg.initA.y };
      this.nodeA = { x: cfg.initA.x, y: cfg.initA.y };
      this.nodeB = { x: 0, y: 0 };
      this.prevA = { x: cfg.initA.x, y: cfg.initA.y };
      this.prevB = { x: 0, y: 0 };
      this.velA = { x: 0, y: 0 };
      this.velB = { x: 0, y: 0 };

      this.pulseA = 0; // visual glow 0..1 on hit/impulse
      this.pulseB = 0;

      this.syncFromA();
      this.prevA.x = this.nodeA.x;
      this.prevA.y = this.nodeA.y;
      this.prevB.x = this.nodeB.x;
      this.prevB.y = this.nodeB.y;
    }

    reset() {
      this.nodeA.x = this.defaultA.x;
      this.nodeA.y = this.defaultA.y;
      this.angleA = this.baseAngleA;
      this.angleB = this.baseAngleB;
      this.velA.x = this.velA.y = 0;
      this.velB.x = this.velB.y = 0;
      this.pulseA = this.pulseB = 0;
      this.syncFromA();
      this.prevA.x = this.nodeA.x;
      this.prevA.y = this.nodeA.y;
      this.prevB.x = this.nodeB.x;
      this.prevB.y = this.nodeB.y;
    }

    getModeLabel() {
      const r = Math.abs(this.ratio).toFixed(2).replace(/\.?0+$/, '');
      return this.ratio < 0 ? `INV 1:${r}` : `1:${r}`;
    }

    _constrainNodeA(ax, ay) {
      let x = ax;
      let y = ay;
      if (this.boundsA) {
        x = clamp(x, this.boundsA.xMin, this.boundsA.xMax);
        y = clamp(y, this.boundsA.yMin, this.boundsA.yMax);
      }
      // Keep inside safe arena bounds
      x = clamp(x, 82, 1198);
      y = clamp(y, 82, 638);

      // Distance from anchor constrained so arms never over-extend or collapse
      const dx = x - this.anchor.x;
      const dy = y - this.anchor.y;
      const dist = Math.hypot(dx, dy) || 1;
      const absRatio = Math.abs(this.ratio);
      const maxReachByArm = this.ratio > 0
        ? (this.armLength * 1.92) / absRatio
        : (this.armLength * 1.88);
      const maxDist = Math.min(this.maxA, maxReachByArm);
      const clampedDist = clamp(dist, this.minA, maxDist);

      x = this.anchor.x + (dx / dist) * clampedDist;
      y = this.anchor.y + (dy / dist) * clampedDist;

      // Also check projected B against arena & boundsB
      let bx = this.anchor.x + (x - this.anchor.x) * this.ratio;
      let by = this.anchor.y + (y - this.anchor.y) * this.ratio;
      if (this.boundsB) {
        bx = clamp(bx, this.boundsB.xMin, this.boundsB.xMax);
        by = clamp(by, this.boundsB.yMin, this.boundsB.yMax);
      }
      bx = clamp(bx, 82, 1198);
      by = clamp(by, 82, 638);

      // Pull A back proportionally if B hit a wall limit
      x = this.anchor.x + (bx - this.anchor.x) / this.ratio;
      y = this.anchor.y + (by - this.anchor.y) / this.ratio;

      return { x, y };
    }

    setNodeA(ax, ay) {
      const c = this._constrainNodeA(ax, ay);
      this.nodeA.x = c.x;
      this.nodeA.y = c.y;
      this.syncFromA();
    }

    setNodeB(bx, by) {
      const ax = this.anchor.x + (bx - this.anchor.x) / this.ratio;
      const ay = this.anchor.y + (by - this.anchor.y) / this.ratio;
      this.setNodeA(ax, ay);
    }

    syncFromA() {
      this.nodeB.x = this.anchor.x + (this.nodeA.x - this.anchor.x) * this.ratio;
      this.nodeB.y = this.anchor.y + (this.nodeA.y - this.anchor.y) * this.ratio;
    }

    tiltActive(which, deltaRad) {
      const maxTilt = Math.PI * 0.44;
      if (which === 'A') {
        this.angleA = clamp(this.angleA + deltaRad, -maxTilt, maxTilt);
        if (this.coupleAngle) {
          this.angleB = clamp(this.angleB + deltaRad * (this.ratio < 0 ? -0.6 : 0.6), -maxTilt, maxTilt);
        }
      } else {
        this.angleB = clamp(this.angleB + deltaRad, -maxTilt, maxTilt);
        if (this.coupleAngle) {
          this.angleA = clamp(this.angleA + deltaRad * (this.ratio < 0 ? -0.6 : 0.6), -maxTilt, maxTilt);
        }
      }
    }

    updateVelocities(dt) {
      if (dt <= 0) return;
      const vxA = (this.nodeA.x - this.prevA.x) / dt;
      const vyA = (this.nodeA.y - this.prevA.y) / dt;
      const vxB = (this.nodeB.x - this.prevB.x) / dt;
      const vyB = (this.nodeB.y - this.prevB.y) / dt;

      // Smooth & cap so rapid mouse whips transfer satisfying punch without exploding physics
      const maxV = 420;
      const cap = (vx, vy) => {
        const m = Math.hypot(vx, vy);
        if (m > maxV) return { x: (vx / m) * maxV, y: (vy / m) * maxV };
        return { x: vx, y: vy };
      };
      const cA = cap(vxA, vyA);
      const cB = cap(vxB, vyB);
      this.velA.x = this.velA.x * 0.45 + cA.x * 0.55;
      this.velA.y = this.velA.y * 0.45 + cA.y * 0.55;
      this.velB.x = this.velB.x * 0.45 + cB.x * 0.55;
      this.velB.y = this.velB.y * 0.45 + cB.y * 0.55;

      this.prevA.x = this.nodeA.x;
      this.prevA.y = this.nodeA.y;
      this.prevB.x = this.nodeB.x;
      this.prevB.y = this.nodeB.y;

      this.pulseA = Math.max(0, this.pulseA - dt * 3.0);
      this.pulseB = Math.max(0, this.pulseB - dt * 3.0);
    }

    /* Returns capsule segment endpoints for pallet A or B */
    getPalletSegment(which) {
      const node = which === 'A' ? this.nodeA : this.nodeB;
      const len = which === 'A' ? this.palletALen : this.palletBLen;
      const ang = which === 'A' ? this.angleA : this.angleB;
      const half = len * 0.5;
      const dx = Math.cos(ang) * half;
      const dy = Math.sin(ang) * half;
      return {
        x1: node.x - dx,
        y1: node.y - dy,
        x2: node.x + dx,
        y2: node.y + dy,
        cx: node.x,
        cy: node.y,
        angle: ang,
        len,
        r: this.palletRadius,
        vel: which === 'A' ? this.velA : this.velB,
      };
    }

    /* Solves exact rigid-length 4-bar linkage joint coordinates for drawing */
    getLinkageJoints() {
      const O = this.anchor;
      const A = this.nodeA;
      const B = this.nodeB;

      if (this.ratio > 0) {
        // Classic Scheiner parallel pantograph: O -> C -> B, D on O->C, E on C->B, D-A-E forms inner parallelogram
        const s = 1 / this.ratio;
        const vx = B.x - O.x;
        const vy = B.y - O.y;
        const d = Math.hypot(vx, vy) || 1;
        const L = Math.max(this.armLength, d * 0.54);
        const h = Math.sqrt(Math.max(0, L * L - (d * 0.5) * (d * 0.5)));
        const nx = (-vy / d) * this.bendSign;
        const ny = (vx / d) * this.bendSign;
        const C = {
          x: O.x + vx * 0.5 + nx * h,
          y: O.y + vy * 0.5 + ny * h,
        };
        const D = {
          x: O.x + s * (C.x - O.x),
          y: O.y + s * (C.y - O.y),
        };
        const E = {
          x: C.x + s * (B.x - C.x),
          y: C.y + s * (B.y - C.y),
        };
        return {
          mode: 'parallel',
          bars: [
            { p1: O, p2: C, width: 10, role: 'primary' },
            { p1: C, p2: B, width: 10, role: 'primary' },
            { p1: D, p2: A, width: 8, role: 'secondary' },
            { p1: A, p2: E, width: 8, role: 'secondary' },
          ],
          pivots: [O, C, D, E],
        };
      } else {
        // Inverted balance-fork pantograph (ratio < 0): O sits between A and B
        const absR = Math.abs(this.ratio);
        const vAx = A.x - O.x;
        const vAy = A.y - O.y;
        const dA = Math.hypot(vAx, vAy) || 1;
        const LA = Math.max(this.armLength * 0.62, dA * 0.56);
        const hA = Math.sqrt(Math.max(0, LA * LA - (dA * 0.5) * (dA * 0.5)));
        const nAx = (-vAy / dA) * this.bendSign;
        const nAy = (vAx / dA) * this.bendSign;
        const JA = {
          x: O.x + vAx * 0.5 + nAx * hA,
          y: O.y + vAy * 0.5 + nAy * hA,
        };
        // Opposite mirrored arm through central fulcrum O
        const JB = {
          x: O.x + (O.x - JA.x) * absR,
          y: O.y + (O.y - JA.y) * absR,
        };
        return {
          mode: 'inverted',
          bars: [
            { p1: O, p2: JA, width: 9, role: 'secondary' },
            { p1: JA, p2: A, width: 9, role: 'secondary' },
            { p1: O, p2: JB, width: 10, role: 'primary' },
            { p1: JB, p2: B, width: 10, role: 'primary' },
            { p1: JA, p2: JB, width: 5, role: 'tie' },
          ],
          pivots: [O, JA, JB],
        };
      }
    }

    hitTestNode(x, y, radius = 34) {
      const dA = Math.hypot(x - this.nodeA.x, y - this.nodeA.y);
      const dB = Math.hypot(x - this.nodeB.x, y - this.nodeB.y);
      if (dA <= radius && dA <= dB) return 'A';
      if (dB <= radius) return 'B';
      // Also allow grabbing pallet blades directly
      if (this._distToSegment(x, y, this.getPalletSegment('A')) <= 22) return 'A';
      if (this._distToSegment(x, y, this.getPalletSegment('B')) <= 22) return 'B';
      return null;
    }

    _distToSegment(px, py, seg) {
      const vx = seg.x2 - seg.x1;
      const vy = seg.y2 - seg.y1;
      const lenSq = vx * vx + vy * vy || 1;
      const t = clamp(((px - seg.x1) * vx + (py - seg.y1) * vy) / lenSq, 0, 1);
      const cx = seg.x1 + t * vx;
      const cy = seg.y1 + t * vy;
      return Math.hypot(px - cx, py - cy);
    }

    cloneSnapshot() {
      const clone = new EscapementPantograph({
        anchor: this.anchor,
        ratio: this.ratio,
        armLength: this.armLength,
        bendSign: this.bendSign,
        minA: this.minA,
        maxA: this.maxA,
        boundsA: this.boundsA,
        boundsB: this.boundsB,
        palletALen: this.palletALen,
        palletBLen: this.palletBLen,
        palletRadius: this.palletRadius,
        angleA: this.angleA,
        angleB: this.angleB,
        initA: { x: this.nodeA.x, y: this.nodeA.y },
      });
      clone.velA = { x: 0, y: 0 };
      clone.velB = { x: 0, y: 0 };
      return clone;
    }
  }

  window.EscapementPantograph = EscapementPantograph;
})();
