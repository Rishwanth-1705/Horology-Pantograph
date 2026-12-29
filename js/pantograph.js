/* Two-Node Escapement-Pallet Pantograph kinematics, smooth damping, live scaling & wall collision */
(function () {
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /* Returns minimum translation vector (nx, ny, pen) if circle (cx,cy,cr) intersects rotated rect (wall) */
  function circleVsOBB(cx, cy, cr, wall) {
    const angle = wall.angle || 0;
    const cos = Math.cos(-angle);
    const sin = Math.sin(-angle);
    const dx = cx - wall.x;
    const dy = cy - wall.y;
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;

    const hw = wall.w * 0.5;
    const hh = wall.h * 0.5;
    const qx = clamp(lx, -hw, hw);
    const qy = clamp(ly, -hh, hh);

    const ndx = lx - qx;
    const ndy = ly - qy;
    const distSq = ndx * ndx + ndy * ndy;

    let lnx = 0;
    let lny = 0;
    let pen = 0;

    if (distSq > 0.000001) {
      const dist = Math.sqrt(distSq);
      if (dist >= cr) return null;
      lnx = ndx / dist;
      lny = ndy / dist;
      pen = cr - dist;
    } else {
      const px = hw - Math.abs(lx);
      const py = hh - Math.abs(ly);
      if (px < py) {
        lnx = lx < 0 ? -1 : 1;
        lny = 0;
        pen = px + cr;
      } else {
        lnx = 0;
        lny = ly < 0 ? -1 : 1;
        pen = py + cr;
      }
    }

    const wcos = Math.cos(angle);
    const wsin = Math.sin(angle);
    const nx = lnx * wcos - lny * wsin;
    const ny = lnx * wsin + lny * wcos;
    return {
      nx,
      ny,
      pen,
      hitX: cx - nx * (cr - pen),
      hitY: cy - ny * (cr - pen),
    };
  }

  class EscapementPantograph {
    constructor(cfg) {
      this.anchor = { x: cfg.anchor.x, y: cfg.anchor.y };
      this.worldW = cfg.worldW || 1280;
      this.worldH = cfg.worldH || 720;
      this.fiveNode = !!cfg.fiveNode;
      this.fourNode = !!cfg.fourNode || this.fiveNode;
      this.multiNode = !!cfg.multiNode || this.fourNode;
      this.defaultRatio = cfg.ratio;
      this.ratio = cfg.ratio;
      this.targetRatio = cfg.ratio;
      this.midRatioFrac = cfg.midRatioFrac !== undefined ? cfg.midRatioFrac : (this.fiveNode ? 0.25 : this.fourNode ? 0.34 : 0.56);
      this.midRatioFrac2 = cfg.midRatioFrac2 !== undefined ? cfg.midRatioFrac2 : (this.fiveNode ? 0.50 : 0.67);
      this.midRatioFrac3 = cfg.midRatioFrac3 !== undefined ? cfg.midRatioFrac3 : 0.75;
      this.isInverted = cfg.ratio < 0;

      // Adjustable linkage scale bounds (keeps sign consistent with linkage topology)
      if (this.isInverted) {
        const absD = Math.abs(cfg.ratio);
        this.minRatioMag = cfg.minRatioMag !== undefined ? cfg.minRatioMag : Math.max(0.75, absD - 0.35);
        this.maxRatioMag = cfg.maxRatioMag !== undefined ? cfg.maxRatioMag : Math.min(1.85, absD + 0.55);
      } else {
        this.minRatioMag = cfg.minRatioMag !== undefined ? cfg.minRatioMag : 1.15;
        this.maxRatioMag = cfg.maxRatioMag !== undefined ? cfg.maxRatioMag : 2.35;
      }

      this.armLength = cfg.armLength || 390;
      this.bendSign = cfg.bendSign !== undefined ? cfg.bendSign : -1;
      this.minA = cfg.minA !== undefined ? cfg.minA : 75;
      this.maxA = cfg.maxA !== undefined ? cfg.maxA : 340;
      this.minPivotAngle = cfg.minPivotAngle !== undefined ? cfg.minPivotAngle : null; // radians around O
      this.maxPivotAngle = cfg.maxPivotAngle !== undefined ? cfg.maxPivotAngle : null;
      this.pivotAngle = 0;
      this.prevPivotAngle = 0;
      this.pivotVel = 0;
      this.boundsA = cfg.boundsA || null;
      this.boundsB = cfg.boundsB || null;

      this.palletALen = cfg.palletALen || 90;
      this.palletBLen = cfg.palletBLen || 120;
      this.palletCLen = cfg.palletCLen || 108;
      this.palletDLen = cfg.palletDLen || 114;
      this.palletELen = cfg.palletELen || 118;
      this.palletRadius = cfg.palletRadius || 9;
      this.nodeCollisionRadiusA = cfg.nodeCollisionRadiusA || 18;
      this.nodeCollisionRadiusB = cfg.nodeCollisionRadiusB || 20;
      this.nodeCollisionRadiusC = cfg.nodeCollisionRadiusC || 20;
      this.nodeCollisionRadiusD = cfg.nodeCollisionRadiusD || 20;
      this.nodeCollisionRadiusE = cfg.nodeCollisionRadiusE || 20;

      this.baseAngleA = cfg.angleA || 0;
      this.baseAngleB = cfg.angleB || 0;
      this.baseAngleC = cfg.angleC || 0;
      this.baseAngleD = cfg.angleD || 0;
      this.baseAngleE = cfg.angleE || 0;
      this.angleA = this.baseAngleA;
      this.angleB = this.baseAngleB;
      this.angleC = this.baseAngleC;
      this.angleD = this.baseAngleD;
      this.angleE = this.baseAngleE;
      this.targetAngleA = this.baseAngleA;
      this.targetAngleB = this.baseAngleB;
      this.targetAngleC = this.baseAngleC;
      this.targetAngleD = this.baseAngleD;
      this.targetAngleE = this.baseAngleE;
      this.coupleAngle = cfg.coupleAngle !== undefined ? cfg.coupleAngle : false;

      this.defaultA = { x: cfg.initA.x, y: cfg.initA.y };
      this.nodeA = { x: cfg.initA.x, y: cfg.initA.y };
      this.targetA = { x: cfg.initA.x, y: cfg.initA.y };
      this.nodeB = { x: 0, y: 0 };
      this.nodeC = { x: 0, y: 0 };
      this.nodeD = { x: 0, y: 0 };
      this.nodeE = { x: 0, y: 0 };
      this.prevA = { x: cfg.initA.x, y: cfg.initA.y };
      this.prevB = { x: 0, y: 0 };
      this.prevC = { x: 0, y: 0 };
      this.prevD = { x: 0, y: 0 };
      this.prevE = { x: 0, y: 0 };
      this.velA = { x: 0, y: 0 };
      this.velB = { x: 0, y: 0 };
      this.velC = { x: 0, y: 0 };
      this.velD = { x: 0, y: 0 };
      this.velE = { x: 0, y: 0 };

      // Synchronized miniature-blueprint -> giant-wall trace history
      this.traceA = [];
      this.traceB = [];
      this.maxTracePoints = 96;
      this.traceTimer = 0;

      // Visual pulses & collision/limit feedback
      this.pulseA = 0;
      this.pulseB = 0;
      this.pulseC = 0;
      this.pulseD = 0;
      this.pulseE = 0;
      this.ratioPulse = 0;
      this.limitFlash = 0;
      this.lastBump = null;
      this.lastBumpCooldown = 0;

      this.syncFromA();
      this._snapTargets();
      this.prevA.x = this.nodeA.x;
      this.prevA.y = this.nodeA.y;
      this.prevB.x = this.nodeB.x;
      this.prevB.y = this.nodeB.y;
      this.prevC.x = this.nodeC.x;
      this.prevC.y = this.nodeC.y;
      this.prevD.x = this.nodeD.x;
      this.prevD.y = this.nodeD.y;
      this.prevE.x = this.nodeE.x;
      this.prevE.y = this.nodeE.y;
    }

    getMidRatio(r) {
      const rr = r !== undefined ? r : this.ratio;
      return 1 + (rr - 1) * this.midRatioFrac;
    }

    getMidRatio2(r) {
      const rr = r !== undefined ? r : this.ratio;
      return 1 + (rr - 1) * this.midRatioFrac2;
    }

    getMidRatio3(r) {
      const rr = r !== undefined ? r : this.ratio;
      return 1 + (rr - 1) * this.midRatioFrac3;
    }

    getOutputNode() {
      return this.fiveNode ? this.nodeE : this.fourNode ? this.nodeD : this.multiNode ? this.nodeC : this.nodeB;
    }

    _snapTargets() {
      this.targetA.x = this.nodeA.x;
      this.targetA.y = this.nodeA.y;
      this.targetRatio = this.ratio;
      this.targetAngleA = this.angleA;
      this.targetAngleB = this.angleB;
      this.targetAngleC = this.angleC;
      this.targetAngleD = this.angleD;
      this.targetAngleE = this.angleE;
    }

    reset() {
      this.ratio = this.defaultRatio;
      this.targetRatio = this.defaultRatio;
      this.nodeA.x = this.defaultA.x;
      this.nodeA.y = this.defaultA.y;
      this.angleA = this.baseAngleA;
      this.angleB = this.baseAngleB;
      this.angleC = this.baseAngleC;
      this.angleD = this.baseAngleD;
      this.angleE = this.baseAngleE;
      this.velA.x = this.velA.y = 0;
      this.velB.x = this.velB.y = 0;
      this.velC.x = this.velC.y = 0;
      this.velD.x = this.velD.y = 0;
      this.velE.x = this.velE.y = 0;
      this.pulseA = this.pulseB = this.pulseC = this.pulseD = this.pulseE = this.ratioPulse = this.limitFlash = 0;
      this.lastBump = null;
      this.clearTrace();
      this.syncFromA();
      this._snapTargets();
      this.prevA.x = this.nodeA.x;
      this.prevA.y = this.nodeA.y;
      this.prevB.x = this.nodeB.x;
      this.prevB.y = this.nodeB.y;
      this.prevC.x = this.nodeC.x;
      this.prevC.y = this.nodeC.y;
      this.prevD.x = this.nodeD.x;
      this.prevD.y = this.nodeD.y;
      this.prevE.x = this.nodeE.x;
      this.prevE.y = this.nodeE.y;
    }

    clearTrace() {
      this.traceA = [];
      this.traceB = [];
    }

    getRatioMag() {
      return Math.abs(this.ratio);
    }

    getModeLabel() {
      const r = Math.abs(this.ratio).toFixed(2).replace(/\.?0+$/, '');
      return this.ratio < 0 ? `INV 1:${r}` : `1:${r}`;
    }

    /* Set target linkage scale ratio with subtle calibrated detent snap near defaultRatio */
    setRatio(mag, immediate = false) {
      let clampedMag = clamp(mag, this.minRatioMag, this.maxRatioMag);
      const defMag = Math.abs(this.defaultRatio);
      if (Math.abs(clampedMag - defMag) <= 0.025) {
        clampedMag = defMag;
      }
      const next = this.isInverted ? -clampedMag : clampedMag;
      this.targetRatio = next;
      this.ratioPulse = 1;
      if (immediate) {
        this.ratio = next;
        const c = this._constrainNodeA(this.nodeA.x, this.nodeA.y);
        this.nodeA.x = c.x;
        this.nodeA.y = c.y;
        this.targetA.x = c.x;
        this.targetA.y = c.y;
        this.syncFromA();
      }
      return this.targetRatio;
    }

    adjustRatio(deltaMag, immediate = false) {
      return this.setRatio(Math.abs(this.targetRatio) + deltaMag, immediate);
    }

    _constrainNodeA(ax, ay, ratioOverride) {
      const ratio = ratioOverride !== undefined ? ratioOverride : this.ratio;
      let x = ax;
      let y = ay;
      if (this.boundsA) {
        x = clamp(x, this.boundsA.xMin, this.boundsA.xMax);
        y = clamp(y, this.boundsA.yMin, this.boundsA.yMax);
      }
      x = clamp(x, 78, this.worldW - 78);
      y = clamp(y, 78, this.worldH - 78);

      // Distance from anchor constrained so rigid bars never fold flat or over-extend
      const dx = x - this.anchor.x;
      const dy = y - this.anchor.y;
      const dist = Math.hypot(dx, dy) || 1;
      const absRatio = Math.abs(ratio);
      const maxReachByArm = ratio > 0
        ? (this.armLength * 1.94) / absRatio
        : (this.armLength * 1.9);
      const maxDist = Math.min(this.maxA, maxReachByArm);
      const clampedDist = clamp(dist, this.minA, Math.max(this.minA, maxDist));

      // Enforce optional angular sector movement restriction around Anchor Pivot O
      let ang = Math.atan2(dy, dx);
      if (this.minPivotAngle !== null && this.maxPivotAngle !== null) {
        if (ang < this.minPivotAngle) ang = this.minPivotAngle;
        if (ang > this.maxPivotAngle) ang = this.maxPivotAngle;
      }

      x = this.anchor.x + Math.cos(ang) * clampedDist;
      y = this.anchor.y + Math.sin(ang) * clampedDist;

      // Also enforce outer output node workspace bounds, reflecting back through linkage
      let bx = this.anchor.x + (x - this.anchor.x) * ratio;
      let by = this.anchor.y + (y - this.anchor.y) * ratio;
      if (this.boundsB) {
        bx = clamp(bx, this.boundsB.xMin, this.boundsB.xMax);
        by = clamp(by, this.boundsB.yMin, this.boundsB.yMax);
      }
      bx = clamp(bx, 78, this.worldW - 78);
      by = clamp(by, 78, this.worldH - 78);

      x = this.anchor.x + (bx - this.anchor.x) / ratio;
      y = this.anchor.y + (by - this.anchor.y) / ratio;

      return { x, y };
    }

    /* Immediate set (used by headless tests & initialization) */
    setNodeA(ax, ay) {
      const c = this._constrainNodeA(ax, ay);
      this.nodeA.x = c.x;
      this.nodeA.y = c.y;
      this.targetA.x = c.x;
      this.targetA.y = c.y;
      this.syncFromA();
    }

    setNodeB(bx, by) {
      const rB = this.multiNode ? this.getMidRatio() : this.ratio;
      const ax = this.anchor.x + (bx - this.anchor.x) / rB;
      const ay = this.anchor.y + (by - this.anchor.y) / rB;
      this.setNodeA(ax, ay);
    }

    setNodeC(cx, cy) {
      const rC = this.fourNode ? this.getMidRatio2() : this.ratio;
      const ax = this.anchor.x + (cx - this.anchor.x) / rC;
      const ay = this.anchor.y + (cy - this.anchor.y) / rC;
      this.setNodeA(ax, ay);
    }

    setNodeD(dx, dy) {
      const rD = this.fiveNode ? this.getMidRatio3() : this.ratio;
      const ax = this.anchor.x + (dx - this.anchor.x) / rD;
      const ay = this.anchor.y + (dy - this.anchor.y) / rD;
      this.setNodeA(ax, ay);
    }

    setNodeE(ex, ey) {
      const ax = this.anchor.x + (ex - this.anchor.x) / this.ratio;
      const ay = this.anchor.y + (ey - this.anchor.y) / this.ratio;
      this.setNodeA(ax, ay);
    }

    /* Smooth damped targets (used by mouse drag & keyboard steering) */
    setTargetA(ax, ay) {
      const c = this._constrainNodeA(ax, ay, this.targetRatio);
      if (Math.hypot(c.x - ax, c.y - ay) > 4) {
        this.limitFlash = Math.min(1, this.limitFlash + 0.35);
      }
      this.targetA.x = c.x;
      this.targetA.y = c.y;
    }

    setTargetB(bx, by) {
      const rB = this.multiNode ? this.getMidRatio(this.targetRatio) : this.targetRatio;
      const ax = this.anchor.x + (bx - this.anchor.x) / rB;
      const ay = this.anchor.y + (by - this.anchor.y) / rB;
      this.setTargetA(ax, ay);
    }

    setTargetC(cx, cy) {
      const rC = this.fourNode ? this.getMidRatio2(this.targetRatio) : this.targetRatio;
      const ax = this.anchor.x + (cx - this.anchor.x) / rC;
      const ay = this.anchor.y + (cy - this.anchor.y) / rC;
      this.setTargetA(ax, ay);
    }

    setTargetD(dx, dy) {
      const rD = this.fiveNode ? this.getMidRatio3(this.targetRatio) : this.targetRatio;
      const ax = this.anchor.x + (dx - this.anchor.x) / rD;
      const ay = this.anchor.y + (dy - this.anchor.y) / rD;
      this.setTargetA(ax, ay);
    }

    setTargetE(ex, ey) {
      const ax = this.anchor.x + (ex - this.anchor.x) / this.targetRatio;
      const ay = this.anchor.y + (ey - this.anchor.y) / this.targetRatio;
      this.setTargetA(ax, ay);
    }

    syncFromA() {
      if (this.fiveNode) {
        const rB = this.getMidRatio();
        const rC = this.getMidRatio2();
        const rD = this.getMidRatio3();
        this.nodeB.x = this.anchor.x + (this.nodeA.x - this.anchor.x) * rB;
        this.nodeB.y = this.anchor.y + (this.nodeA.y - this.anchor.y) * rB;
        this.nodeC.x = this.anchor.x + (this.nodeA.x - this.anchor.x) * rC;
        this.nodeC.y = this.anchor.y + (this.nodeA.y - this.anchor.y) * rC;
        this.nodeD.x = this.anchor.x + (this.nodeA.x - this.anchor.x) * rD;
        this.nodeD.y = this.anchor.y + (this.nodeA.y - this.anchor.y) * rD;
        this.nodeE.x = this.anchor.x + (this.nodeA.x - this.anchor.x) * this.ratio;
        this.nodeE.y = this.anchor.y + (this.nodeA.y - this.anchor.y) * this.ratio;
      } else if (this.fourNode) {
        const rB = this.getMidRatio();
        const rC = this.getMidRatio2();
        this.nodeB.x = this.anchor.x + (this.nodeA.x - this.anchor.x) * rB;
        this.nodeB.y = this.anchor.y + (this.nodeA.y - this.anchor.y) * rB;
        this.nodeC.x = this.anchor.x + (this.nodeA.x - this.anchor.x) * rC;
        this.nodeC.y = this.anchor.y + (this.nodeA.y - this.anchor.y) * rC;
        this.nodeD.x = this.anchor.x + (this.nodeA.x - this.anchor.x) * this.ratio;
        this.nodeD.y = this.anchor.y + (this.nodeA.y - this.anchor.y) * this.ratio;
        this.nodeE.x = this.nodeD.x;
        this.nodeE.y = this.nodeD.y;
      } else if (this.multiNode) {
        const midR = this.getMidRatio();
        this.nodeB.x = this.anchor.x + (this.nodeA.x - this.anchor.x) * midR;
        this.nodeB.y = this.anchor.y + (this.nodeA.y - this.anchor.y) * midR;
        this.nodeC.x = this.anchor.x + (this.nodeA.x - this.anchor.x) * this.ratio;
        this.nodeC.y = this.anchor.y + (this.nodeA.y - this.anchor.y) * this.ratio;
        this.nodeD.x = this.nodeC.x;
        this.nodeD.y = this.nodeC.y;
        this.nodeE.x = this.nodeC.x;
        this.nodeE.y = this.nodeC.y;
      } else {
        this.nodeB.x = this.anchor.x + (this.nodeA.x - this.anchor.x) * this.ratio;
        this.nodeB.y = this.anchor.y + (this.nodeA.y - this.anchor.y) * this.ratio;
        this.nodeC.x = this.nodeB.x;
        this.nodeC.y = this.nodeB.y;
        this.nodeD.x = this.nodeB.x;
        this.nodeD.y = this.nodeB.y;
        this.nodeE.x = this.nodeB.x;
        this.nodeE.y = this.nodeB.y;
      }
    }

    tiltActive(which, deltaRad, immediate = false) {
      const maxTilt = Math.PI * 0.44;
      if (which === 'A') {
        this.targetAngleA = clamp(this.targetAngleA + deltaRad, -maxTilt, maxTilt);
        if (this.coupleAngle || this.fourNode) {
          const k = this.ratio < 0 ? -0.55 : 0.55;
          this.targetAngleB = clamp(this.targetAngleB + deltaRad * k, -maxTilt, maxTilt);
          if (this.multiNode) this.targetAngleC = clamp(this.targetAngleC + deltaRad * k * 0.85, -maxTilt, maxTilt);
          if (this.fourNode) this.targetAngleD = clamp(this.targetAngleD + deltaRad * k * 0.7, -maxTilt, maxTilt);
          if (this.fiveNode) this.targetAngleE = clamp(this.targetAngleE + deltaRad * k * 0.55, -maxTilt, maxTilt);
        }
      } else if (which === 'E') {
        this.targetAngleE = clamp(this.targetAngleE + deltaRad, -maxTilt, maxTilt);
        if (this.fiveNode) {
          this.targetAngleD = clamp(this.targetAngleD + deltaRad * 0.72, -maxTilt, maxTilt);
          this.targetAngleC = clamp(this.targetAngleC + deltaRad * 0.52, -maxTilt, maxTilt);
          this.targetAngleB = clamp(this.targetAngleB + deltaRad * 0.34, -maxTilt, maxTilt);
        }
      } else if (which === 'D') {
        this.targetAngleD = clamp(this.targetAngleD + deltaRad, -maxTilt, maxTilt);
        if (this.coupleAngle || this.fourNode) {
          this.targetAngleC = clamp(this.targetAngleC + deltaRad * 0.7, -maxTilt, maxTilt);
          this.targetAngleB = clamp(this.targetAngleB + deltaRad * 0.45, -maxTilt, maxTilt);
        }
      } else if (which === 'C') {
        this.targetAngleC = clamp(this.targetAngleC + deltaRad, -maxTilt, maxTilt);
      } else {
        this.targetAngleB = clamp(this.targetAngleB + deltaRad, -maxTilt, maxTilt);
        if (this.coupleAngle) {
          this.targetAngleA = clamp(this.targetAngleA + deltaRad * (this.ratio < 0 ? -0.6 : 0.6), -maxTilt, maxTilt);
        }
      }
      if (immediate) {
        this.angleA = this.targetAngleA;
        this.angleB = this.targetAngleB;
        this.angleC = this.targetAngleC;
        this.angleD = this.targetAngleD;
        this.angleE = this.targetAngleE;
      }
    }

    /* Smoothly advances linkage pose, ratio collar, and resolves real collisions with giant walls */
    stepSmooth(dt, colliders) {
      if (dt <= 0) return null;
      const safeDt = Math.min(dt, 0.05);

      // Responsive oil-damped Swiss precision smoothing
      const posBlend = 1 - Math.exp(-22 * safeDt);
      const ratioBlend = 1 - Math.exp(-13 * safeDt);
      const angBlend = 1 - Math.exp(-19 * safeDt);

      this.ratio += (this.targetRatio - this.ratio) * ratioBlend;
      this.angleA += (this.targetAngleA - this.angleA) * angBlend;
      this.angleB += (this.targetAngleB - this.angleB) * angBlend;
      this.angleC += (this.targetAngleC - this.angleC) * angBlend;
      this.angleD += (this.targetAngleD - this.angleD) * angBlend;
      this.angleE += (this.targetAngleE - this.angleE) * angBlend;

      const candX = this.nodeA.x + (this.targetA.x - this.nodeA.x) * posBlend;
      const candY = this.nodeA.y + (this.targetA.y - this.nodeA.y) * posBlend;
      const c = this._constrainNodeA(candX, candY, this.ratio);
      const hitLimit = Math.hypot(c.x - candX, c.y - candY) > 0.85;
      if (hitLimit) {
        this.limitFlash = Math.min(1, this.limitFlash + safeDt * 6);
      } else {
        this.limitFlash = Math.max(0, this.limitFlash - safeDt * 3.2);
      }
      this.nodeA.x = c.x;
      this.nodeA.y = c.y;
      this.syncFromA();
      this.pivotAngle = Math.atan2(this.nodeA.y - this.anchor.y, this.nodeA.x - this.anchor.x);
      this.pivotVel = (this.pivotAngle - this.prevPivotAngle) / safeDt;
      this.prevPivotAngle = this.pivotAngle;

      // Resolve physical collisions of ALL linked nodes against giant walls, closed gates & moving gears
      let bumpEvent = null;
      if (colliders && colliders.length) {
        const res = this.resolveWallCollisions(colliders);
        if (res && this.lastBumpCooldown <= 0) {
          bumpEvent = res;
          this.lastBump = { ...res, life: 1.0 };
          this.lastBumpCooldown = 0.14;
          this.targetA.x = this.targetA.x * 0.72 + this.nodeA.x * 0.28;
          this.targetA.y = this.targetA.y * 0.72 + this.nodeA.y * 0.28;
        }
      }

      this.lastBumpCooldown = Math.max(0, this.lastBumpCooldown - safeDt);
      if (this.lastBump) {
        this.lastBump.life = Math.max(0, this.lastBump.life - safeDt * 3.5);
        if (this.lastBump.life <= 0) this.lastBump = null;
      }

      // Record synchronized movement trace (blueprint stylus A -> giant output node)
      const outNode = this.getOutputNode();
      const moved = Math.hypot(this.nodeA.x - this.prevA.x, this.nodeA.y - this.prevA.y);
      this.traceTimer += safeDt;
      if (moved > 0.65 && this.traceTimer >= 0.025) {
        this.traceTimer = 0;
        this.traceA.push({ x: this.nodeA.x, y: this.nodeA.y });
        this.traceB.push({ x: outNode.x, y: outNode.y });
        if (this.traceA.length > this.maxTracePoints) {
          this.traceA.shift();
          this.traceB.shift();
        }
      }

      // Update smoothed physical velocities for dynamic ball hits
      const vxA = (this.nodeA.x - this.prevA.x) / safeDt;
      const vyA = (this.nodeA.y - this.prevA.y) / safeDt;
      const vxB = (this.nodeB.x - this.prevB.x) / safeDt;
      const vyB = (this.nodeB.y - this.prevB.y) / safeDt;
      const vxC = (this.nodeC.x - this.prevC.x) / safeDt;
      const vyC = (this.nodeC.y - this.prevC.y) / safeDt;
      const vxD = (this.nodeD.x - this.prevD.x) / safeDt;
      const vyD = (this.nodeD.y - this.prevD.y) / safeDt;
      const vxE = (this.nodeE.x - this.prevE.x) / safeDt;
      const vyE = (this.nodeE.y - this.prevE.y) / safeDt;

      const maxV = 420;
      const cap = (vx, vy) => {
        const m = Math.hypot(vx, vy);
        if (m > maxV) return { x: (vx / m) * maxV, y: (vy / m) * maxV };
        return { x: vx, y: vy };
      };
      const cA = cap(vxA, vyA);
      const cB = cap(vxB, vyB);
      const cC = cap(vxC, vyC);
      const cD = cap(vxD, vyD);
      const cE = cap(vxE, vyE);
      this.velA.x = this.velA.x * 0.45 + cA.x * 0.55;
      this.velA.y = this.velA.y * 0.45 + cA.y * 0.55;
      this.velB.x = this.velB.x * 0.45 + cB.x * 0.55;
      this.velB.y = this.velB.y * 0.45 + cB.y * 0.55;
      this.velC.x = this.velC.x * 0.45 + cC.x * 0.55;
      this.velC.y = this.velC.y * 0.45 + cC.y * 0.55;
      this.velD.x = this.velD.x * 0.45 + cD.x * 0.55;
      this.velD.y = this.velD.y * 0.45 + cD.y * 0.55;
      this.velE.x = this.velE.x * 0.45 + cE.x * 0.55;
      this.velE.y = this.velE.y * 0.45 + cE.y * 0.55;

      this.prevA.x = this.nodeA.x;
      this.prevA.y = this.nodeA.y;
      this.prevB.x = this.nodeB.x;
      this.prevB.y = this.nodeB.y;
      this.prevC.x = this.nodeC.x;
      this.prevC.y = this.nodeC.y;
      this.prevD.x = this.nodeD.x;
      this.prevD.y = this.nodeD.y;
      this.prevE.x = this.nodeE.x;
      this.prevE.y = this.nodeE.y;

      this.pulseA = Math.max(0, this.pulseA - safeDt * 3.0);
      this.pulseB = Math.max(0, this.pulseB - safeDt * 3.0);
      this.pulseC = Math.max(0, this.pulseC - safeDt * 3.0);
      this.pulseD = Math.max(0, this.pulseD - safeDt * 3.0);
      this.pulseE = Math.max(0, this.pulseE - safeDt * 3.0);
      this.ratioPulse = Math.max(0, this.ratioPulse - safeDt * 2.5);

      return bumpEvent;
    }

    /* Resolve real collision of linked nodes A, B (and C in multiNode mode) against giant walls / closed gates */
    resolveWallCollisions(colliders) {
      let strongest = null;
      const invRatio = 1 / this.ratio;
      const invMid = 1 / (this.multiNode ? this.getMidRatio() : this.ratio);

      for (let iter = 0; iter < 2; iter++) {
        // Test Node A (blueprint stylus hub)
        for (let i = 0; i < colliders.length; i++) {
          const wall = colliders[i];
          if (wall.allowStylus) continue;
          const hit = circleVsOBB(this.nodeA.x, this.nodeA.y, this.nodeCollisionRadiusA, wall);
          if (hit) {
            this.nodeA.x += hit.nx * hit.pen;
            this.nodeA.y += hit.ny * hit.pen;
            this.syncFromA();
            if (!strongest || hit.pen > strongest.pen) {
              strongest = { which: 'A', x: hit.hitX, y: hit.hitY, nx: hit.nx, ny: hit.ny, pen: hit.pen };
            }
          }
        }

        // Test Node B (intermediate relay or giant output pallet)
        for (let i = 0; i < colliders.length; i++) {
          const wall = colliders[i];
          const hit = circleVsOBB(this.nodeB.x, this.nodeB.y, this.nodeCollisionRadiusB, wall);
          if (hit) {
            this.nodeA.x += hit.nx * hit.pen * invMid;
            this.nodeA.y += hit.ny * hit.pen * invMid;
            this.syncFromA();
            if (!strongest || hit.pen > strongest.pen) {
              strongest = { which: 'B', x: hit.hitX, y: hit.hitY, nx: hit.nx, ny: hit.ny, pen: hit.pen };
            }
          }
        }

        // Test Node C & Node D in multi-node / 4-node pantographs
        if (this.multiNode) {
          const invC = 1 / (this.fourNode ? this.getMidRatio2() : this.ratio);
          for (let i = 0; i < colliders.length; i++) {
            const wall = colliders[i];
            const hit = circleVsOBB(this.nodeC.x, this.nodeC.y, this.nodeCollisionRadiusC, wall);
            if (hit) {
              this.nodeA.x += hit.nx * hit.pen * invC;
              this.nodeA.y += hit.ny * hit.pen * invC;
              this.syncFromA();
              if (!strongest || hit.pen > strongest.pen) {
                strongest = { which: 'C', x: hit.hitX, y: hit.hitY, nx: hit.nx, ny: hit.ny, pen: hit.pen };
              }
            }
          }
        }
        if (this.fourNode) {
          const invD = 1 / (this.fiveNode ? this.getMidRatio3() : this.ratio);
          for (let i = 0; i < colliders.length; i++) {
            const wall = colliders[i];
            const hit = circleVsOBB(this.nodeD.x, this.nodeD.y, this.nodeCollisionRadiusD, wall);
            if (hit) {
              this.nodeA.x += hit.nx * hit.pen * invD;
              this.nodeA.y += hit.ny * hit.pen * invD;
              this.syncFromA();
              if (!strongest || hit.pen > strongest.pen) {
                strongest = { which: 'D', x: hit.hitX, y: hit.hitY, nx: hit.nx, ny: hit.ny, pen: hit.pen };
              }
            }
          }
        }
        if (this.fiveNode) {
          for (let i = 0; i < colliders.length; i++) {
            const wall = colliders[i];
            const hit = circleVsOBB(this.nodeE.x, this.nodeE.y, this.nodeCollisionRadiusE, wall);
            if (hit) {
              this.nodeA.x += hit.nx * hit.pen * invRatio;
              this.nodeA.y += hit.ny * hit.pen * invRatio;
              this.syncFromA();
              if (!strongest || hit.pen > strongest.pen) {
                strongest = { which: 'E', x: hit.hitX, y: hit.hitY, nx: hit.nx, ny: hit.ny, pen: hit.pen };
              }
            }
          }
        }
      }

      if (strongest && strongest.pen > 0.65) {
        return strongest;
      }
      return null;
    }

    /* Real physical gear-vs-pantograph collision + subtle tangential tooth deflection */
    resolveGearCollisions(gears, dt = 1 / 60) {
      if (!gears || !gears.length) return null;
      let strongest = null;
      const invRatio = 1 / this.ratio;
      const invMid = 1 / (this.multiNode ? this.getMidRatio() : this.ratio);

      const nodes = [
        { key: 'A', node: this.nodeA, r: this.nodeCollisionRadiusA, scaleBack: 1 },
        { key: 'B', node: this.nodeB, r: this.nodeCollisionRadiusB, scaleBack: invMid },
      ];
      if (this.multiNode) {
        nodes.push({ key: 'C', node: this.nodeC, r: this.nodeCollisionRadiusC, scaleBack: 1 / (this.fourNode ? this.getMidRatio2() : this.ratio) });
      }
      if (this.fourNode) {
        nodes.push({ key: 'D', node: this.nodeD, r: this.nodeCollisionRadiusD, scaleBack: 1 / (this.fiveNode ? this.getMidRatio3() : this.ratio) });
      }
      if (this.fiveNode) {
        nodes.push({ key: 'E', node: this.nodeE, r: this.nodeCollisionRadiusE, scaleBack: invRatio });
      }

      for (const n of nodes) {
        for (let i = 0; i < gears.length; i++) {
          const g = gears[i];
          const gearOuterR = g.r + 5; // includes physical tooth crown
          const dx = n.node.x - g.x;
          const dy = n.node.y - g.y;
          const dist = Math.hypot(dx, dy);
          const minDist = gearOuterR + n.r;
          if (dist < minDist) {
            const nx = dist > 0.001 ? dx / dist : 0;
            const ny = dist > 0.001 ? dy / dist : -1;
            const pen = minDist - dist;

            // Gentle tangential tooth carry from spinning gear rim
            const tx = -ny;
            const ty = nx;
            const toothPush = clamp(g.omega * gearOuterR * dt * 0.35, -4, 4);

            const sx = (nx * pen + tx * toothPush) * n.scaleBack;
            const sy = (ny * pen + ty * toothPush) * n.scaleBack;
            this.nodeA.x += sx;
            this.nodeA.y += sy;
            this.targetA.x = this.targetA.x * 0.65 + this.nodeA.x * 0.35;
            this.targetA.y = this.targetA.y * 0.65 + this.nodeA.y * 0.35;
            this.syncFromA();

            if (!strongest || pen > strongest.pen) {
              strongest = {
                type: 'gearBump',
                which: n.key,
                x: g.x + nx * gearOuterR,
                y: g.y + ny * gearOuterR,
                nx,
                ny,
                pen,
              };
            }
          }
        }
      }

      if (strongest && strongest.pen > 0.5) {
        this.lastBump = { ...strongest, life: 1.0 };
        return strongest;
      }
      return null;
    }

    flipElbow() {
      this.bendSign *= -1;
    }

    /* Compatibility wrapper for any callers using updateVelocities(dt) */
    updateVelocities(dt) {
      return this.stepSmooth(dt, null);
    }

    getPalletSegment(which) {
      const node = which === 'A' ? this.nodeA : which === 'E' ? this.nodeE : which === 'D' ? this.nodeD : which === 'C' ? this.nodeC : this.nodeB;
      const len = which === 'A' ? this.palletALen : which === 'E' ? this.palletELen : which === 'D' ? this.palletDLen : which === 'C' ? this.palletCLen : this.palletBLen;
      const ang = which === 'A' ? this.angleA : which === 'E' ? this.angleE : which === 'D' ? this.angleD : which === 'C' ? this.angleC : this.angleB;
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
        vel: which === 'A' ? this.velA : which === 'E' ? this.velE : which === 'D' ? this.velD : which === 'C' ? this.velC : this.velB,
      };
    }

    /* Solves exact rigid-length 4-bar (or double-stage 3-node!) linkage with sliding ratio collars */
    getLinkageJoints() {
      const O = this.anchor;
      const A = this.nodeA;
      const out = this.getOutputNode();

      if (this.ratio > 0) {
        const s = 1 / this.ratio;
        const vx = out.x - O.x;
        const vy = out.y - O.y;
        const d = Math.hypot(vx, vy) || 1;
        const L = Math.max(this.armLength, d * 0.54);
        const h = Math.sqrt(Math.max(0, L * L - (d * 0.5) * (d * 0.5)));
        const nx = (-vy / d) * this.bendSign;
        const ny = (vx / d) * this.bendSign;
        const C_elbow = {
          x: O.x + vx * 0.5 + nx * h,
          y: O.y + vy * 0.5 + ny * h,
        };
        const pivotDeg = Math.round((Math.atan2(vy, vx) * 180) / Math.PI);
        const elbowAng = Math.abs(
          Math.atan2(O.y - C_elbow.y, O.x - C_elbow.x) -
          Math.atan2(out.y - C_elbow.y, out.x - C_elbow.x)
        );
        const elbowDeg = Math.round((Math.min(elbowAng, Math.PI * 2 - elbowAng) * 180) / Math.PI);
        const D = {
          x: O.x + s * (C_elbow.x - O.x),
          y: O.y + s * (C_elbow.y - O.y),
        };
        const E = {
          x: C_elbow.x + s * (out.x - C_elbow.x),
          y: C_elbow.y + s * (out.y - C_elbow.y),
        };

        const bars = [
          { p1: O, p2: C_elbow, width: 12, role: 'primary', hasRuler: true },
          { p1: C_elbow, p2: out, width: 12, role: 'primary', hasRuler: true },
          { p1: D, p2: A, width: 9, role: 'secondary', hasRuler: false },
          { p1: A, p2: E, width: 9, role: 'secondary', hasRuler: false },
        ];
        const collars = [
          { pt: D, barStart: O, barEnd: C_elbow, label: `1:${this.ratio.toFixed(1)}` },
          { pt: E, barStart: C_elbow, barEnd: out, label: '' },
        ];
        const pivots = [
          { pt: O, kind: 'anchor' },
          { pt: C_elbow, kind: 'elbow' },
          { pt: D, kind: 'collar' },
          { pt: E, kind: 'collar' },
        ];

        // Multi-node cascading intermediate stage for Node B (Relay) between A and C!
        if (this.multiNode) {
          const sMid = this.getMidRatio() / this.ratio;
          const Dm = {
            x: O.x + sMid * (C_elbow.x - O.x),
            y: O.y + sMid * (C_elbow.y - O.y),
          };
          const Em = {
            x: C_elbow.x + sMid * (out.x - C_elbow.x),
            y: C_elbow.y + sMid * (out.y - C_elbow.y),
          };
          bars.push(
            { p1: Dm, p2: this.nodeB, width: 9, role: 'relay', hasRuler: false },
            { p1: this.nodeB, p2: Em, width: 9, role: 'relay', hasRuler: false }
          );
          collars.push(
            { pt: Dm, barStart: O, barEnd: C_elbow, label: '' },
            { pt: Em, barStart: C_elbow, barEnd: out, label: '' }
          );
          pivots.push({ pt: Dm, kind: 'collar' }, { pt: Em, kind: 'collar' });
        }
        // Fourth-node cascading stage (Node C second relay -> Output D!)
        if (this.fourNode) {
          const sMid2 = this.getMidRatio2() / this.ratio;
          const Dm2 = {
            x: O.x + sMid2 * (C_elbow.x - O.x),
            y: O.y + sMid2 * (C_elbow.y - O.y),
          };
          const Em2 = {
            x: C_elbow.x + sMid2 * (out.x - C_elbow.x),
            y: C_elbow.y + sMid2 * (out.y - C_elbow.y),
          };
          bars.push(
            { p1: Dm2, p2: this.nodeC, width: 9, role: 'relay2', hasRuler: false },
            { p1: this.nodeC, p2: Em2, width: 9, role: 'relay2', hasRuler: false }
          );
          collars.push(
            { pt: Dm2, barStart: O, barEnd: C_elbow, label: '' },
            { pt: Em2, barStart: C_elbow, barEnd: out, label: '' }
          );
          pivots.push({ pt: Dm2, kind: 'collar' }, { pt: Em2, kind: 'collar' });
        }
        // Fifth-node grand cascading stage (Node D third relay -> Golden Output E!)
        if (this.fiveNode) {
          const sMid3 = this.getMidRatio3() / this.ratio;
          const Dm3 = {
            x: O.x + sMid3 * (C_elbow.x - O.x),
            y: O.y + sMid3 * (C_elbow.y - O.y),
          };
          const Em3 = {
            x: C_elbow.x + sMid3 * (out.x - C_elbow.x),
            y: C_elbow.y + sMid3 * (out.y - C_elbow.y),
          };
          bars.push(
            { p1: Dm3, p2: this.nodeD, width: 9, role: 'relay3', hasRuler: false },
            { p1: this.nodeD, p2: Em3, width: 9, role: 'relay3', hasRuler: false }
          );
          collars.push(
            { pt: Dm3, barStart: O, barEnd: C_elbow, label: '' },
            { pt: Em3, barStart: C_elbow, barEnd: out, label: '' }
          );
          pivots.push({ pt: Dm3, kind: 'collar' }, { pt: Em3, kind: 'collar' });
        }

        return {
          mode: this.fiveNode ? 'five' : this.fourNode ? 'four' : this.multiNode ? 'multi' : 'parallel',
          ratio: this.ratio,
          pivotDeg,
          elbowDeg,
          slideFrac: s,
          bars,
          collars,
          pivots,
        };
      } else {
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
        const JB = {
          x: O.x + (O.x - JA.x) * absR,
          y: O.y + (O.y - JA.y) * absR,
        };
        return {
          mode: 'inverted',
          ratio: this.ratio,
          slideFrac: 1 / absR,
          bars: [
            { p1: O, p2: JA, width: 11, role: 'secondary', hasRuler: true },
            { p1: JA, p2: A, width: 10, role: 'secondary', hasRuler: false },
            { p1: O, p2: JB, width: 12, role: 'primary', hasRuler: true },
            { p1: JB, p2: B, width: 11, role: 'primary', hasRuler: false },
            { p1: JA, p2: JB, width: 6, role: 'tie', hasRuler: false },
          ],
          collars: [
            { pt: JA, barStart: O, barEnd: JA, label: `-${absR.toFixed(1)}` },
            { pt: JB, barStart: O, barEnd: JB, label: '' },
          ],
          pivots: [
            { pt: O, kind: 'anchor' },
            { pt: JA, kind: 'collar' },
            { pt: JB, kind: 'collar' },
          ],
        };
      }
    }

    hitTestNode(x, y, radius = 38) {
      const candidates = [
        { k: 'A', d: Math.hypot(x - this.nodeA.x, y - this.nodeA.y) },
        { k: 'B', d: Math.hypot(x - this.nodeB.x, y - this.nodeB.y) },
      ];
      if (this.multiNode) {
        candidates.push({ k: 'C', d: Math.hypot(x - this.nodeC.x, y - this.nodeC.y) });
      }
      if (this.fourNode) {
        candidates.push({ k: 'D', d: Math.hypot(x - this.nodeD.x, y - this.nodeD.y) });
      }
      if (this.fiveNode) {
        candidates.push({ k: 'E', d: Math.hypot(x - this.nodeE.x, y - this.nodeE.y) });
      }
      candidates.sort((a, b) => a.d - b.d);
      if (candidates[0].d <= radius) return candidates[0].k;

      if (this._distToSegment(x, y, this.getPalletSegment('A')) <= 22) return 'A';
      if (this._distToSegment(x, y, this.getPalletSegment('B')) <= 22) return 'B';
      if (this.multiNode && this._distToSegment(x, y, this.getPalletSegment('C')) <= 22) return 'C';
      if (this.fourNode && this._distToSegment(x, y, this.getPalletSegment('D')) <= 22) return 'D';
      if (this.fiveNode && this._distToSegment(x, y, this.getPalletSegment('E')) <= 22) return 'E';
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
        worldW: this.worldW,
        worldH: this.worldH,
        fiveNode: this.fiveNode,
        fourNode: this.fourNode,
        multiNode: this.multiNode,
        midRatioFrac: this.midRatioFrac,
        midRatioFrac2: this.midRatioFrac2,
        midRatioFrac3: this.midRatioFrac3,
        ratio: this.ratio,
        minRatioMag: this.minRatioMag,
        maxRatioMag: this.maxRatioMag,
        armLength: this.armLength,
        bendSign: this.bendSign,
        minA: this.minA,
        maxA: this.maxA,
        minPivotAngle: this.minPivotAngle,
        maxPivotAngle: this.maxPivotAngle,
        boundsA: this.boundsA,
        boundsB: this.boundsB,
        palletALen: this.palletALen,
        palletBLen: this.palletBLen,
        palletCLen: this.palletCLen,
        palletRadius: this.palletRadius,
        nodeCollisionRadiusA: this.nodeCollisionRadiusA,
        nodeCollisionRadiusB: this.nodeCollisionRadiusB,
        nodeCollisionRadiusC: this.nodeCollisionRadiusC,
        angleA: this.angleA,
        angleB: this.angleB,
        angleC: this.angleC,
        initA: { x: this.nodeA.x, y: this.nodeA.y },
      });
      clone.targetA = { x: this.nodeA.x, y: this.nodeA.y };
      clone.targetRatio = this.ratio;
      clone.velA = { x: 0, y: 0 };
      clone.velB = { x: 0, y: 0 };
      return clone;
    }
  }

  window.EscapementPantograph = EscapementPantograph;
})();
