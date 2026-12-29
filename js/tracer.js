/* Interactive Blueprint Shape Tracer: projection, sampling, accuracy & completion detection */
(function (global) {
  function distToSegment(px, py, ax, ay, bx, by) {
    const vx = bx - ax;
    const vy = by - ay;
    const lenSq = vx * vx + vy * vy || 1;
    let t = ((px - ax) * vx + (py - ay) * vy) / lenSq;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cx = ax + t * vx;
    const cy = ay + t * vy;
    return { dist: Math.hypot(px - cx, py - cy), cx, cy, t };
  }

  class BlueprintTracer {
    constructor(shapeCfg, anchor, targetRatio) {
      this.name = shapeCfg.name || 'ENGRAVING';
      this.closed = shapeCfg.closed !== false;
      this.anchor = { x: anchor.x, y: anchor.y };
      this.targetRatio = targetRatio;
      this.tolerance = shapeCfg.tolerance || 28; // px radius around giant projected outline B
      this.winCoverage = shapeCfg.winCoverage !== undefined ? shapeCfg.winCoverage : 0.92;
      this.minAccuracy = shapeCfg.minAccuracy !== undefined ? shapeCfg.minAccuracy : 0; // optional strict accuracy gate
      this.accuracyBlocked = false;
      this.samplesPerEdge = shapeCfg.samplesPerEdge || 12;

      // Miniature blueprint vertices (in world coords sitting inside the Blueprint Pad under Node A)
      this.miniVerts = shapeCfg.miniVerts.map((v) => ({ x: v.x, y: v.y }));

      // Projected Giant Wall target vertices (anchored around Pivot O at calibrated targetRatio)
      this.wallVerts = this.miniVerts.map((v) => ({
        x: this.anchor.x + (v.x - this.anchor.x) * this.targetRatio,
        y: this.anchor.y + (v.y - this.anchor.y) * this.targetRatio,
      }));

      // Center of projected shape (used for diegetic completion ring & label)
      this.wallCenter = this._centroid(this.wallVerts);
      this.miniCenter = this._centroid(this.miniVerts);

      // Build edge list & dense checkpoint beads for smooth engraving coverage
      this.edges = [];
      this.checkpoints = [];
      this._buildSamples();

      // Accuracy & completion tracking
      this.litCount = 0;
      this.coverage = 0;
      this.accuracy = 100;
      this.onTargetSamples = 0;
      this.totalSamples = 0;
      this.streak = 0;
      this.maxStreak = 0;
      this.precisionBonus = 0;
      this.completed = false;
      this.accuracyBlocked = false;
      this.feedbackState = 'idle'; // 'idle' | 'perfect' | 'near' | 'off'
      this.lastDistB = 999;
      this.lastSamplePos = null;
      this.lastEdgeCompletedAt = -1;
      this.strokeSegments = []; // [{ x1, y1, x2, y2, state }] live color-coded engraving ink on giant wall
      this.strokeMiniSegments = []; // synchronized cyan/green/red stylus ink on miniature blueprint
      this.maxStrokes = 420;
    }

    _centroid(pts) {
      let sx = 0;
      let sy = 0;
      for (const p of pts) {
        sx += p.x;
        sy += p.y;
      }
      const n = pts.length || 1;
      return { x: sx / n, y: sy / n };
    }

    _buildSamples() {
      const n = this.miniVerts.length;
      const edgeCount = this.closed ? n : Math.max(0, n - 1);
      for (let e = 0; e < edgeCount; e++) {
        const i0 = e;
        const i1 = (e + 1) % n;
        const ma = this.miniVerts[i0];
        const mb = this.miniVerts[i1];
        const wa = this.wallVerts[i0];
        const wb = this.wallVerts[i1];
        const edgeLen = Math.hypot(wb.x - wa.x, wb.y - wa.y);
        const count = Math.max(6, Math.round(edgeLen / 22));
        const edgePoints = [];
        for (let k = 0; k <= count; k++) {
          if (e > 0 && k === 0) continue; // avoid duplicating shared corner vertex
          const t = k / count;
          const cp = {
            edgeIdx: e,
            mx: ma.x + (mb.x - ma.x) * t,
            my: ma.y + (mb.y - ma.y) * t,
            wx: wa.x + (wb.x - wa.x) * t,
            wy: wa.y + (wb.y - wa.y) * t,
            lit: false,
            litTime: 0,
            isCorner: k === 0 || k === count,
          };
          this.checkpoints.push(cp);
          edgePoints.push(cp);
        }
        this.edges.push({ i0, i1, done: false, checkpoints: edgePoints });
      }
      this.cornerStates = this.miniVerts.map(() => false);
    }

    reset() {
      for (const cp of this.checkpoints) {
        cp.lit = false;
        cp.litTime = 0;
      }
      for (const ed of this.edges) ed.done = false;
      this.cornerStates.fill(false);
      this.litCount = 0;
      this.coverage = 0;
      this.accuracy = 100;
      this.onTargetSamples = 0;
      this.totalSamples = 0;
      this.streak = 0;
      this.maxStreak = 0;
      this.precisionBonus = 0;
      this.completed = false;
      this.accuracyBlocked = false;
      this.feedbackState = 'idle';
      this.lastDistB = 999;
      this.lastSamplePos = null;
      this.strokeSegments = [];
      this.strokeMiniSegments = [];
    }

    /* Minimum distance from point (wx, wy) on giant wall to target shape polyline */
    distanceToOutline(wx, wy) {
      let best = { dist: Infinity, cx: wx, cy: wy, edgeIdx: 0 };
      const n = this.wallVerts.length;
      const edgeCount = this.closed ? n : Math.max(0, n - 1);
      for (let e = 0; e < edgeCount; e++) {
        const a = this.wallVerts[e];
        const b = this.wallVerts[(e + 1) % n];
        const d = distToSegment(wx, wy, a.x, a.y, b.x, b.y);
        if (d.dist < best.dist) {
          best = { dist: d.dist, cx: d.cx, cy: d.cy, edgeIdx: e };
        }
      }
      return best;
    }

    /* Update drawing state from current pantograph Node A & Node B positions */
    sample(nodeA, nodeB, isMoving, nowTime) {
      if (this.completed) return { newlyLit: 0, edgeCompleted: false, completedNow: false, state: 'perfect' };

      const nearest = this.distanceToOutline(nodeB.x, nodeB.y);
      this.lastDistB = nearest.dist;

      // Classify live drawing feedback accuracy band
      const perfectR = this.tolerance * 0.92;
      const nearR = this.tolerance * 1.95;
      let state = 'off';
      if (nearest.dist <= perfectR) state = 'perfect';
      else if (nearest.dist <= nearR) state = 'near';

      if (!isMoving) {
        this.feedbackState = nearest.dist <= perfectR ? 'perfect' : 'idle';
        return { newlyLit: 0, edgeCompleted: false, completedNow: false, state: this.feedbackState, dist: nearest.dist };
      }

      this.feedbackState = state;

      // Append color-coded live stroke segment when stylus travels enough distance
      if (this.lastSamplePos) {
        const step = Math.hypot(nodeB.x - this.lastSamplePos.bx, nodeB.y - this.lastSamplePos.by);
        if (step >= 3.2) {
          this.strokeSegments.push({
            x1: this.lastSamplePos.bx,
            y1: this.lastSamplePos.by,
            x2: nodeB.x,
            y2: nodeB.y,
            state,
          });
          this.strokeMiniSegments.push({
            x1: this.lastSamplePos.ax,
            y1: this.lastSamplePos.ay,
            x2: nodeA.x,
            y2: nodeA.y,
            state,
          });
          if (this.strokeSegments.length > this.maxStrokes) {
            this.strokeSegments.shift();
            this.strokeMiniSegments.shift();
          }
          // Count accuracy sample & precision combo streak while tracing around the shape
          if (nearest.dist <= this.tolerance * 3.8) {
            this.totalSamples++;
            if (state === 'perfect') {
              this.onTargetSamples += 1.0;
              this.streak++;
              if (this.streak > this.maxStreak) this.maxStreak = this.streak;
              this.precisionBonus += this.getMultiplier() * 4;
            } else if (state === 'near') {
              this.onTargetSamples += 0.45;
              this.streak = Math.max(0, this.streak - 1);
            } else {
              this.streak = 0;
            }
            this.accuracy = Math.round((this.onTargetSamples / Math.max(1, this.totalSamples)) * 100);
          }
          this.lastSamplePos = { ax: nodeA.x, ay: nodeA.y, bx: nodeB.x, by: nodeB.y };
        }
      } else {
        this.lastSamplePos = { ax: nodeA.x, ay: nodeA.y, bx: nodeB.x, by: nodeB.y };
      }

      // Light up any checkpoint beads within tolerance
      let newlyLit = 0;
      const hitPoints = [];
      for (let i = 0; i < this.checkpoints.length; i++) {
        const cp = this.checkpoints[i];
        if (!cp.lit) {
          const d = Math.hypot(nodeB.x - cp.wx, nodeB.y - cp.wy);
          if (d <= this.tolerance) {
            cp.lit = true;
            cp.litTime = nowTime || 0;
            this.litCount++;
            newlyLit++;
            hitPoints.push({ x: cp.wx, y: cp.wy });
          }
        }
      }

      // Check corner completion markers for clear visual progress
      for (let c = 0; c < this.wallVerts.length; c++) {
        if (!this.cornerStates[c]) {
          const v = this.wallVerts[c];
          if (Math.hypot(nodeB.x - v.x, nodeB.y - v.y) <= this.tolerance + 6) {
            this.cornerStates[c] = true;
          }
        }
      }

      // Check completed edges
      let edgeCompleted = false;
      for (const ed of this.edges) {
        if (!ed.done) {
          const litInEdge = ed.checkpoints.filter((cp) => cp.lit).length;
          if (litInEdge >= Math.ceil(ed.checkpoints.length * 0.9)) {
            ed.done = true;
            edgeCompleted = true;
          }
        }
      }

      this.coverage = this.checkpoints.length > 0 ? this.litCount / this.checkpoints.length : 0;

      // Auto-complete once winCoverage threshold is reached (and optional minAccuracy met!)
      let completedNow = false;
      let accuracyRejected = false;
      if (this.coverage >= this.winCoverage && !this.completed) {
        if (this.minAccuracy > 0 && this.accuracy < this.minAccuracy) {
          this.accuracyBlocked = true;
          accuracyRejected = true;
        } else {
          this.accuracyBlocked = false;
          this.completed = true;
          completedNow = true;
          for (const cp of this.checkpoints) cp.lit = true;
          for (const ed of this.edges) ed.done = true;
          this.cornerStates.fill(true);
          this.litCount = this.checkpoints.length;
          this.coverage = 1;
        }
      }

      return {
        newlyLit,
        hitPoints,
        edgeCompleted,
        completedNow,
        accuracyRejected,
        state,
        dist: nearest.dist,
        coveragePct: Math.round(this.coverage * 100),
      };
    }

    /* Next unlit corner index for pulsing visual guidance */
    getNextCornerIndex() {
      for (let i = 0; i < this.cornerStates.length; i++) {
        if (!this.cornerStates[i]) return i;
      }
      return -1;
    }

    getMultiplier() {
      if (this.streak >= 24) return 2.0;
      if (this.streak >= 10) return 1.5;
      return 1.0;
    }

    getGrade() {
      const a = this.accuracy;
      if (a >= 95) return 'S';
      if (a >= 88) return 'A';
      if (a >= 75) return 'B';
      if (a >= 60) return 'C';
      return 'D';
    }

    getScore(bonusPins = 0) {
      return Math.round(this.coverage * 1000 + this.accuracy * 15 + this.precisionBonus + bonusPins * 200);
    }

    getStars(bonusPins = 0) {
      if (!this.completed) return 0;
      if (this.accuracy >= 88 || bonusPins >= 2) return 3;
      if (this.accuracy >= 70 || bonusPins >= 1) return 2;
      return 1;
    }
  }

  /* Sequential multi-shape blueprint wrapper for advanced calibers (e.g., Level 2!) */
  class MultiBlueprintTracer {
    constructor(shapesCfg, anchor, targetRatio) {
      this.shapes = shapesCfg.map((cfg) => new BlueprintTracer(cfg, anchor, targetRatio));
      this.stageIndex = 0;
      this.completed = false;
      this._syncActive();
    }

    _syncActive() {
      const active = this.shapes[this.stageIndex] || this.shapes[this.shapes.length - 1];
      this.active = active;
      this.name = `${active.name} (${this.stageIndex + 1}/${this.shapes.length})`;
      this.closed = active.closed;
      this.tolerance = active.tolerance;
      this.miniVerts = active.miniVerts;
      this.wallVerts = active.wallVerts;
      this.wallCenter = active.wallCenter;
      this.miniCenter = active.miniCenter;
      this.edges = active.edges;
      this.checkpoints = active.checkpoints;
      this.cornerStates = active.cornerStates;
      this.strokeSegments = active.strokeSegments;
      this.strokeMiniSegments = active.strokeMiniSegments;
      this.feedbackState = active.feedbackState;
      this.minAccuracy = active.minAccuracy || 0;
      this.accuracyBlocked = !!active.accuracyBlocked;
      this.coverage = this.getOverallCoverage();
      this.accuracy = this.getOverallAccuracy();
    }

    getOverallCoverage() {
      if (!this.shapes.length) return 0;
      let sum = 0;
      for (const s of this.shapes) sum += s.coverage;
      return sum / this.shapes.length;
    }

    getOverallAccuracy() {
      let on = 0;
      let tot = 0;
      for (const s of this.shapes) {
        on += s.onTargetSamples;
        tot += s.totalSamples;
      }
      return tot > 0 ? Math.round((on / tot) * 100) : 100;
    }

    reset() {
      this.stageIndex = 0;
      this.completed = false;
      for (const s of this.shapes) s.reset();
      this._syncActive();
    }

    sample(nodeA, nodeB, isMoving, nowTime) {
      if (this.completed) return { newlyLit: 0, edgeCompleted: false, completedNow: false, state: 'perfect' };
      const res = this.active.sample(nodeA, nodeB, isMoving, nowTime);
      let stageAdvanced = false;
      let completedNow = false;
      if (res.completedNow) {
        if (this.stageIndex < this.shapes.length - 1) {
          this.stageIndex++;
          stageAdvanced = true;
          this.shapes[this.stageIndex].lastSamplePos = { ax: nodeA.x, ay: nodeA.y, bx: nodeB.x, by: nodeB.y };
        } else {
          this.completed = true;
          completedNow = true;
        }
      }
      this._syncActive();
      return {
        ...res,
        stageAdvanced,
        completedNow,
        coveragePct: Math.round(this.coverage * 100),
      };
    }

    getNextCornerIndex() {
      return this.active.getNextCornerIndex();
    }

    getMultiplier() {
      return this.active && this.active.getMultiplier ? this.active.getMultiplier() : 1.0;
    }

    getGrade() {
      const a = this.accuracy;
      if (a >= 94) return 'S';
      if (a >= 86) return 'A';
      if (a >= 74) return 'B';
      if (a >= 58) return 'C';
      return 'D';
    }

    getScore(bonusPins = 0) {
      const prec = this.shapes.reduce((s, sh) => s + (sh.precisionBonus || 0), 0);
      return Math.round(this.coverage * 1500 + this.accuracy * 18 + prec + bonusPins * 250 + this.shapes.length * 150);
    }

    getStars(bonusPins = 0) {
      if (!this.completed) return 0;
      if (this.accuracy >= 86 || bonusPins >= 2) return 3;
      if (this.accuracy >= 68 || bonusPins >= 1) return 2;
      return 1;
    }
  }

  const api = { BlueprintTracer, MultiBlueprintTracer };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.BlueprintTracer = BlueprintTracer;
  global.MultiBlueprintTracer = MultiBlueprintTracer;
})(typeof window !== 'undefined' ? window : globalThis);
