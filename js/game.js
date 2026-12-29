/* Main game controller: loop, mouse & keyboard controls, HUD sync, progression */
(function () {
  const SAVE_KEY = 'horology_pantograph_progress_v1';

  class HorologyGame {
    constructor() {
      this.canvas = document.getElementById('gameCanvas');
      this.renderer = new HorologyRenderer(this.canvas);
      this.audio = new HorologyAudio();
      this.levels = window.HOROLOGY_LEVELS;
      this.levelIndex = 0;

      this.progress = this._loadProgress();
      this.state = null;

      this.ui = {
        activeNode: 'A',
        hoverNode: null,
        draggingNode: null,
        showGuide: true,
        hasInteracted: false,
        feedbackState: 'idle',
        completionAnim: 0, // 0..1 celebratory animation progress before victory screen opens
        time: 0,
        shake: 0,
        trail: [],
        particles: [],
        trajectory: [],
        winShown: false,
      };
      this.pendingWin = null;

      this.keys = new Set();
      this.attempts = 0;
      this.lastTickAudio = 0;
      this.lastFrameTime = performance.now();
      this.trajectoryDirty = true;

      this._bindDOM();
      this._buildLevelStrip();
      this.loadLevel(0, false);
      this._bindEvents();
      requestAnimationFrame((t) => this._loop(t));
    }

    _loadProgress() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    }

    _saveProgress() {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(this.progress));
      } catch {
        // Ignore storage errors in restricted environments
      }
    }

    _bindDOM() {
      this.elCaliber = document.getElementById('levelCaliber');
      this.elObjective = document.getElementById('objectiveText');
      this.elLevelStrip = document.getElementById('levelStrip');
      this.elTrace = document.getElementById('hudTrace');
      this.elAcc = document.getElementById('hudAcc');
      this.elPins = document.getElementById('hudPins');
      this.elTicks = document.getElementById('hudTicks');
      this.elRatio = document.getElementById('hudRatio');
      this.elTilt = document.getElementById('hudTilt');
      this.elScaleSlider = document.getElementById('scaleSlider');
      this.elScaleVal = document.getElementById('hudScale');
      this.elMute = document.getElementById('btnMute');
      this.elMuteIcon = document.getElementById('muteIcon');
      this.elNodeA = document.getElementById('btnNodeA');
      this.elNodeB = document.getElementById('btnNodeB');
      this.elAction = document.getElementById('btnAction');
      this.elActionLabel = document.getElementById('btnActionLabel');
      this.elGuide = document.getElementById('btnGuide');
      this.elWinOverlay = document.getElementById('winOverlay');
      this.elWinCaliber = document.getElementById('winCaliber');
      this.elWinTitle = document.getElementById('winTitle');
      this.elWinStars = document.getElementById('winStars');
      this.elWinTrace = document.getElementById('winTrace');
      this.elWinPins = document.getElementById('winPins');
      this.elWinTime = document.getElementById('winTime');
      this.elNextLabel = document.getElementById('btnNextLabel');
    }

    _buildLevelStrip() {
      this.elLevelStrip.innerHTML = '';
      this.levels.forEach((lvl, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'lvl-pip';
        btn.dataset.idx = String(idx);
        btn.title = `${lvl.caliber}`;
        btn.innerHTML = `
          <span class="lvl-num">${lvl.roman}</span>
          <span class="lvl-dots">
            <span class="lvl-dot"></span>
            <span class="lvl-dot"></span>
            <span class="lvl-dot"></span>
          </span>
        `;
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.audio.playRatchet(10);
          this.loadLevel(idx, false);
        });
        this.elLevelStrip.appendChild(btn);
      });
    }

    loadLevel(idx, keepPantograph = false) {
      const clamped = Math.max(0, Math.min(this.levels.length - 1, idx));
      const changingLevel = clamped !== this.levelIndex || !this.state;
      this.levelIndex = clamped;
      const lvl = this.levels[clamped];

      let pantograph;
      if (keepPantograph && !changingLevel && this.state) {
        pantograph = this.state.pantograph;
        pantograph.pulseA = 0;
        pantograph.pulseB = 0;
      } else {
        pantograph = new EscapementPantograph(lvl.pantograph);
        this.attempts = 0;
        this.ui.hasInteracted = false;
      }

      this.state = {
        level: lvl,
        launch: { ...lvl.launch },
        ball: {
          x: lvl.launch.x,
          y: lvl.launch.y,
          vx: lvl.launch.vx,
          vy: lvl.launch.vy,
          r: lvl.ballRadius,
          angle: 0,
          spin: 0,
          launched: false,
          captured: false,
        },
        walls: lvl.walls.map((w) => ({ ...w })),
        gates: lvl.gates.map((g) => ({
          ...g,
          x: g.closedX,
          y: g.closedY,
          open: false,
          openProgress: 0,
        })),
        gears: lvl.gears.map((g) => ({ ...g, angle: 0 })),
        decorGears: lvl.decorGears.map((g) => ({ ...g, angle: 0 })),
        blueprints: lvl.blueprints.map((b) => ({ ...b })),
        springs: lvl.springs.map((s) => ({ ...s, bounceAnim: 0 })),
        detents: lvl.detents.map((d) => ({ ...d, triggered: false, pressAnim: 0, pulse: 0 })),
        pins: lvl.pins.map((p) => ({ ...p, collected: false })),
        pinsCollected: 0,
        goal: { ...lvl.goal },
        pantograph,
        tracer: lvl.blueprintShape
          ? new BlueprintTracer(lvl.blueprintShape, lvl.pantograph.anchor, lvl.pantograph.ratio)
          : null,
        flightTime: 0,
      };

      this.levelStartTime = this.ui.time;
      this.ui.feedbackState = 'idle';
      this.ui.completionAnim = 0;
      this.pendingWin = null;
      this.ui.trail = [];
      this.ui.winShown = false;
      this.trajectoryDirty = true;
      this.elWinOverlay.classList.add('hidden');
      this._syncHUD();
    }

    resetBall() {
      this.audio.unlock();
      this.audio.playRatchet(4);
      this.loadLevel(this.levelIndex, true);
    }

    resetLayout() {
      this.audio.unlock();
      this.audio.playDetentUnlock();
      this.state.pantograph.reset();
      if (this.state.tracer) this.state.tracer.reset();
      this.trajectoryDirty = true;
      this.loadLevel(this.levelIndex, true);
    }

    clearTrace() {
      this.audio.unlock();
      this.audio.playRatchet(6);
      this.state.pantograph.clearTrace();
      if (this.state.tracer) this.state.tracer.reset();
      this.ui.feedbackState = 'idle';
      this._syncHUD();
    }

    launchOrPulse() {
      this.audio.unlock();
      if (this.ui.winShown) {
        this.nextLevel();
        return;
      }
      if (!this.state.ball.launched) {
        this.state.ball.launched = true;
        this.state.ball.vx = this.state.launch.vx;
        this.state.ball.vy = this.state.launch.vy;
        this.attempts++;
        this.ui.hasInteracted = true;
        this.audio.playRelease();
        this._spawnSparks(this.state.launch.x, this.state.launch.y, '#f3d796', 14, 150);
        this._syncHUD();
      } else if (!this.state.ball.captured) {
        const res = HorologyPhysics.triggerEscapementPulse(this.state);
        this.audio.playRelease();
        if (res && res.hit) {
          this.ui.shake = 0.45;
          this._spawnSparks(res.x, res.y, '#74d4f7', 16, 210);
        } else {
          this._spawnSparks(this.state.pantograph.nodeA.x, this.state.pantograph.nodeA.y, '#74d4f7', 8, 90);
        }
      }
    }

    nextLevel() {
      this.audio.unlock();
      const next = (this.levelIndex + 1) % this.levels.length;
      this.loadLevel(next, false);
    }

    setActiveNode(which) {
      this.ui.activeNode = which;
      this._syncHUD();
    }

    tiltActive(deltaRad) {
      this.audio.unlock();
      this.state.pantograph.tiltActive(this.ui.activeNode, deltaRad);
      this.ui.hasInteracted = true;
      this.trajectoryDirty = true;
      this.audio.playRatchet(8);
      this._syncHUD();
    }

    adjustScale(delta) {
      this.audio.unlock();
      this.state.pantograph.adjustRatio(delta, false);
      this.ui.hasInteracted = true;
      this.trajectoryDirty = true;
      this.audio.playRatchet(10);
      this._syncHUD();
    }

    _syncHUD() {
      const lvl = this.state.level;
      const p = this.state.pantograph;
      this.elCaliber.textContent = lvl.caliber;
      this.elObjective.textContent = lvl.objective;
      if (this.elTrace) {
        this.elTrace.textContent = this.state.tracer
          ? `${Math.round(this.state.tracer.coverage * 100)}%`
          : '—';
      }
      if (this.elAcc) {
        this.elAcc.textContent = this.state.tracer ? `${this.state.tracer.accuracy}%` : '—';
      }
      this.elPins.textContent = `${this.state.pinsCollected}/${this.state.pins.length}`;
      this.elTicks.textContent = String(this.attempts);
      this.elRatio.textContent = p.getModeLabel();

      // Sync live SCALE ratio slider & readout
      if (this.elScaleSlider) {
        this.elScaleSlider.min = p.minRatioMag.toFixed(2);
        this.elScaleSlider.max = p.maxRatioMag.toFixed(2);
        this.elScaleSlider.value = Math.abs(p.targetRatio).toFixed(2);
      }
      if (this.elScaleVal) {
        this.elScaleVal.textContent = `${Math.abs(p.targetRatio).toFixed(2)}×`;
      }

      const ang = this.ui.activeNode === 'A' ? p.targetAngleA : p.targetAngleB;
      this.elTilt.textContent = `${Math.round((ang * 180) / Math.PI)}°`;

      this.elNodeA.classList.toggle('active', this.ui.activeNode === 'A');
      this.elNodeB.classList.toggle('active', this.ui.activeNode === 'B');
      this.elGuide.classList.toggle('toggle-on', this.ui.showGuide);
      this.elActionLabel.textContent = this.state.ball.launched ? 'PULSE' : 'RELEASE';

      // Level pips with star progress
      const pips = this.elLevelStrip.querySelectorAll('.lvl-pip');
      pips.forEach((pip, idx) => {
        const pData = this.progress[idx + 1] || { stars: 0 };
        pip.classList.toggle('active', idx === this.levelIndex);
        pip.classList.toggle('solved', pData.stars > 0);
        const dots = pip.querySelectorAll('.lvl-dot');
        dots.forEach((d, di) => d.classList.toggle('lit', di < pData.stars));
      });
    }

    _bindEvents() {
      window.addEventListener('resize', () => this.renderer.resize());

      this.elAction.addEventListener('click', () => this.launchOrPulse());
      document.getElementById('btnResetBall').addEventListener('click', () => this.resetBall());
      document.getElementById('btnResetLayout').addEventListener('click', () => this.resetLayout());
      document.getElementById('btnClearTrace').addEventListener('click', () => this.clearTrace());
      this.elGuide.addEventListener('click', () => {
        this.ui.showGuide = !this.ui.showGuide;
        this._syncHUD();
      });
      this.elNodeA.addEventListener('click', () => this.setActiveNode('A'));
      this.elNodeB.addEventListener('click', () => this.setActiveNode('B'));
      document.getElementById('btnTiltCCW').addEventListener('click', () => this.tiltActive(-0.08));
      document.getElementById('btnTiltCW').addEventListener('click', () => this.tiltActive(0.08));
      document.getElementById('btnScaleDown').addEventListener('click', () => this.adjustScale(-0.08));
      document.getElementById('btnScaleUp').addEventListener('click', () => this.adjustScale(0.08));
      this.elScaleSlider.addEventListener('input', (e) => {
        this.audio.unlock();
        this.state.pantograph.setRatio(parseFloat(e.target.value), false);
        this.ui.hasInteracted = true;
        this.trajectoryDirty = true;
        this.audio.playRatchet(8);
        this._syncHUD();
      });
      document.getElementById('btnReplay').addEventListener('click', () => this.resetBall());
      document.getElementById('btnNextLevel').addEventListener('click', () => this.nextLevel());
      this.elMute.addEventListener('click', () => {
        const muted = this.audio.toggleMute();
        this.elMute.classList.toggle('muted', muted);
        this.elMuteIcon.innerHTML = muted ? '&#128263;' : '&#9835;';
      });

      // Mouse / Pointer dragging on the Two-Node Pantograph
      this.canvas.addEventListener('pointerdown', (e) => {
        this.audio.unlock();
        const pt = this.renderer.screenToWorld(e.clientX, e.clientY);
        const hit = this.state.pantograph.hitTestNode(pt.x, pt.y, 38);
        if (hit) {
          this.ui.draggingNode = hit;
          this.ui.activeNode = hit;
          this.ui.hasInteracted = true;
          this.canvas.setPointerCapture(e.pointerId);
          this.canvas.style.cursor = 'grabbing';
          this.audio.playRatchet(6);
          this._syncHUD();
        } else if (Math.hypot(pt.x - this.state.launch.x, pt.y - this.state.launch.y) < 38) {
          this.launchOrPulse();
        }
      });

      this.canvas.addEventListener('pointermove', (e) => {
        const pt = this.renderer.screenToWorld(e.clientX, e.clientY);
        if (this.ui.draggingNode) {
          if (this.ui.draggingNode === 'A') {
            this.state.pantograph.setTargetA(pt.x, pt.y);
          } else {
            this.state.pantograph.setTargetB(pt.x, pt.y);
          }
          this.trajectoryDirty = true;
          this.audio.playRatchet(12);
        } else {
          const hit = this.state.pantograph.hitTestNode(pt.x, pt.y, 36);
          this.ui.hoverNode = hit;
          const overChute = Math.hypot(pt.x - this.state.launch.x, pt.y - this.state.launch.y) < 34;
          this.canvas.style.cursor = hit ? 'grab' : overChute ? 'pointer' : 'default';
        }
      });

      const endDrag = () => {
        if (this.ui.draggingNode) {
          this.ui.draggingNode = null;
          this.canvas.style.cursor = this.ui.hoverNode ? 'grab' : 'default';
        }
      };
      this.canvas.addEventListener('pointerup', endDrag);
      this.canvas.addEventListener('pointercancel', endDrag);

      // Mouse Wheel tilts active pallet stone blade (Shift+Wheel adjusts pantograph SCALE!)
      this.canvas.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          const dir = Math.sign(e.deltaY);
          if (e.shiftKey) {
            this.adjustScale(-dir * 0.06);
          } else {
            this.tiltActive(dir * 0.065);
          }
        },
        { passive: false }
      );

      // Keyboard Controls
      window.addEventListener('keydown', (e) => {
        const k = e.key.toLowerCase();
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) {
          e.preventDefault();
        }
        this.keys.add(k);

        if (k === ' ' || k === 'enter') {
          this.launchOrPulse();
        } else if (k === 'tab') {
          this.setActiveNode(this.ui.activeNode === 'A' ? 'B' : 'A');
          this.audio.playRatchet(5);
        } else if (k === 'r') {
          if (e.shiftKey) this.resetLayout();
          else this.resetBall();
        } else if (k === 'c') {
          this.clearTrace();
        } else if (k === 'g') {
          this.ui.showGuide = !this.ui.showGuide;
          this._syncHUD();
        } else if (k === 'm') {
          const muted = this.audio.toggleMute();
          this.elMute.classList.toggle('muted', muted);
          this.elMuteIcon.innerHTML = muted ? '&#128263;' : '&#9835;';
        } else if (k >= '1' && k <= '5') {
          this.loadLevel(parseInt(k, 10) - 1, false);
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.key.toLowerCase());
      });
    }

    _handleKeyboardMove(dt) {
      let mx = 0;
      let my = 0;
      if (this.keys.has('a') || this.keys.has('arrowleft')) mx -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) mx += 1;
      if (this.keys.has('w') || this.keys.has('arrowup')) my -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) my += 1;

      if (mx !== 0 || my !== 0) {
        const speed = 290 * dt;
        const mag = Math.hypot(mx, my);
        mx = (mx / mag) * speed;
        my = (my / mag) * speed;
        const p = this.state.pantograph;
        if (this.ui.activeNode === 'A') {
          p.setTargetA(p.targetA.x + mx, p.targetA.y + my);
        } else {
          const tbX = p.anchor.x + (p.targetA.x - p.anchor.x) * p.targetRatio;
          const tbY = p.anchor.y + (p.targetA.y - p.anchor.y) * p.targetRatio;
          p.setTargetB(tbX + mx, tbY + my);
        }
        this.ui.hasInteracted = true;
        this.trajectoryDirty = true;
      }

      if (this.keys.has('[')) {
        this.state.pantograph.adjustRatio(-0.85 * dt, false);
        this.ui.hasInteracted = true;
        this.trajectoryDirty = true;
        this._syncHUD();
      }
      if (this.keys.has(']')) {
        this.state.pantograph.adjustRatio(0.85 * dt, false);
        this.ui.hasInteracted = true;
        this.trajectoryDirty = true;
        this._syncHUD();
      }

      if (this.keys.has('q')) {
        this.state.pantograph.tiltActive(this.ui.activeNode, -1.65 * dt);
        this.ui.hasInteracted = true;
        this.trajectoryDirty = true;
        this._syncHUD();
      }
      if (this.keys.has('e')) {
        this.state.pantograph.tiltActive(this.ui.activeNode, 1.65 * dt);
        this.ui.hasInteracted = true;
        this.trajectoryDirty = true;
        this._syncHUD();
      }
    }

    _spawnSparks(x, y, color, count = 10, maxSpeed = 160) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 25 + Math.random() * maxSpeed;
        const maxLife = 0.28 + Math.random() * 0.42;
        this.ui.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 20,
          size: 1.8 + Math.random() * 2.8,
          color,
          life: maxLife,
          maxLife,
        });
      }
    }

    _startCompletionSequence(reason = 'trace') {
      if (this.pendingWin || this.ui.winShown) return;
      this.audio.playVictory();
      this.ui.shake = Math.max(this.ui.shake, 0.55);

      const tr = this.state.tracer;
      const cx = reason === 'trace' && tr ? tr.wallCenter.x : this.state.goal.x;
      const cy = reason === 'trace' && tr ? tr.wallCenter.y : this.state.goal.y;
      this._spawnSparks(cx, cy, '#ffd978', 36, 260);
      this._spawnSparks(cx, cy, '#5cf2b8', 24, 210);

      // Fountain sparks at every corner pin of the engraved blueprint!
      if (reason === 'trace' && tr) {
        for (const v of tr.wallVerts) {
          this._spawnSparks(v.x, v.y, '#ffe59c', 16, 185);
        }
        for (const v of tr.miniVerts) {
          this._spawnSparks(v.x, v.y, '#5cf2b8', 10, 120);
        }
      }

      this.pendingWin = {
        reason,
        elapsed: 0,
        duration: reason === 'trace' ? 1.15 : 0.75,
      };
      this.ui.completionAnim = 0.01;
    }

    _showVictory(reason = 'trace') {
      if (this.ui.winShown) return;
      this.ui.winShown = true;
      this.pendingWin = null;
      const tr = this.state.tracer;
      const pins = this.state.pinsCollected;
      const totalPins = this.state.pins.length;
      const stars =
        reason === 'trace' && tr
          ? tr.getStars(pins)
          : pins >= totalPins
            ? 3
            : pins >= 1 || this.attempts <= 2
              ? 2
              : 1;

      const lvlId = this.state.level.id;
      const prev = this.progress[lvlId] || { stars: 0 };
      if (stars > prev.stars) {
        this.progress[lvlId] = { stars, pins, accuracy: tr ? tr.accuracy : 100 };
        this._saveProgress();
      }

      const elapsed = Math.max(0.1, this.ui.time - (this.levelStartTime || 0));
      this.elWinCaliber.textContent = `CALIBER ${this.state.level.roman} COMPLETE`;
      this.elWinTitle.textContent =
        reason === 'trace'
          ? this.levelIndex === this.levels.length - 1
            ? 'MASTERPIECE ENGRAVED'
            : 'BLUEPRINT ENGRAVED'
          : this.levelIndex === this.levels.length - 1
            ? 'GRAND MASTERWORK'
            : 'ESCAPEMENT REGULATED';
      this.elWinStars.innerHTML = [1, 2, 3]
        .map((n) => `<span class="${n <= stars ? 'star-lit' : ''}">&#9733;</span>`)
        .join('');
      if (this.elWinTrace) {
        this.elWinTrace.textContent = tr ? `${Math.round(tr.coverage * 100)}%` : '—';
      }
      this.elWinPins.textContent = tr ? `${tr.accuracy}%` : `${pins}/${totalPins}`;
      this.elWinTime.textContent = `${elapsed.toFixed(1)}s`;
      this.elNextLabel.textContent =
        this.levelIndex === this.levels.length - 1 ? 'PLAY CALIBER I' : 'NEXT CALIBER';
      this.elWinOverlay.classList.remove('hidden');
      this._syncHUD();
    }

    _processEvents(events) {
      for (const ev of events) {
        switch (ev.type) {
          case 'wall':
          case 'gate':
            this.audio.playBrassHit(ev.intensity);
            if (ev.intensity > 0.35) {
              this._spawnSparks(ev.x, ev.y, '#f3d796', 5, 110);
              this.ui.shake = Math.max(this.ui.shake, ev.intensity * 0.28);
            }
            break;
          case 'gear':
            this.audio.playBrassHit(ev.intensity * 0.85);
            this._spawnSparks(ev.x, ev.y, '#ffe49e', 4, 95);
            break;
          case 'pallet':
            this.audio.playRubyStrike(ev.intensity);
            this._spawnSparks(ev.x, ev.y, ev.which === 'A' ? '#74d4f7' : '#ff8cb0', 10, 170);
            this.ui.shake = Math.max(this.ui.shake, ev.intensity * 0.22);
            break;
          case 'spring':
            this.audio.playSpring();
            this._spawnSparks(ev.x, ev.y, '#74d4f7', 16, 220);
            this.ui.shake = Math.max(this.ui.shake, 0.52);
            break;
          case 'detent':
            this.audio.playDetentUnlock();
            this._spawnSparks(ev.x, ev.y, '#7bf2c3', 18, 190);
            this.trajectoryDirty = true;
            break;
          case 'pin':
            this.audio.playPin(ev.index);
            this._spawnSparks(ev.x, ev.y, '#ffe391', 16, 170);
            this._syncHUD();
            break;
          case 'goal':
            this._startCompletionSequence('goal');
            break;
          case 'out':
            this.audio.playBrassHit(0.45);
            this.resetBall();
            break;
        }
      }
    }

    _loop(now) {
      const dt = Math.min((now - this.lastFrameTime) / 1000, 0.045);
      this.lastFrameTime = now;
      this.ui.time += dt;
      this.ui.shake = Math.max(0, this.ui.shake - dt * 2.8);

      // Gentle ambient pocket-watch tick pulse
      if (now - this.lastTickAudio > 580 && this.state.ball.launched && !this.ui.winShown) {
        this.lastTickAudio = now;
        this.audio.playTick();
      }

      // Smoothly update linked pantograph + resolve real wall collisions (Node A & B vs giant walls/gates)
      this._handleKeyboardMove(dt);
      const nodeColliders = [
        ...this.state.walls,
        ...this.state.gates.filter((g) => g.openProgress < 0.88),
      ];
      const bump = this.state.pantograph.stepSmooth(dt, nodeColliders);
      if (bump) {
        this.audio.playBrassHit(0.28);
        this._spawnSparks(bump.x, bump.y, '#ffe291', 5, 85);
        this.ui.shake = Math.max(this.ui.shake, 0.14);
        this.trajectoryDirty = true;
      }

      // Keep trajectory preview fresh while smooth linkage is still gliding toward target
      const p = this.state.pantograph;
      const gliding =
        Math.hypot(p.targetA.x - p.nodeA.x, p.targetA.y - p.nodeA.y) > 0.4 ||
        Math.abs(p.targetRatio - p.ratio) > 0.004 ||
        Math.abs(p.targetAngleA - p.angleA) > 0.003 ||
        Math.abs(p.targetAngleB - p.angleB) > 0.003;
      if (gliding && !this.state.ball.launched) {
        this.trajectoryDirty = true;
      }

      // Advance decorative parallax gears
      for (const dg of this.state.decorGears) {
        dg.angle += dg.omega * dt;
      }

      // Interactive blueprint outline tracing & live accuracy detection on giant walls!
      if (this.state.tracer && !this.ui.winShown) {
        const isMoving =
          this.ui.draggingNode !== null ||
          Math.hypot(p.velA.x, p.velA.y) > 8 ||
          Math.hypot(p.velB.x, p.velB.y) > 8;
        const trRes = this.state.tracer.sample(p.nodeA, p.nodeB, isMoving, this.ui.time);
        this.ui.feedbackState = trRes.state || 'idle';
        if (trRes.newlyLit > 0) {
          this.audio.playPin(Math.floor(this.state.tracer.coverage * 4));
          for (const hp of trRes.hitPoints || []) {
            this._spawnSparks(hp.x, hp.y, '#5cf2b8', 5, 110);
          }
          if (trRes.edgeCompleted) {
            this.audio.playDetentUnlock();
            this.ui.shake = Math.max(this.ui.shake, 0.22);
          }
          this._syncHUD();
        } else if (isMoving) {
          // Keep live accuracy readout responsive while tracing
          if (this.elAcc && this.state.tracer) {
            this.elAcc.textContent = `${this.state.tracer.accuracy}%`;
          }
          // Subtle off-line spark visual cue
          if (trRes.state === 'off' && Math.random() < 0.16) {
            this._spawnSparks(p.nodeB.x, p.nodeB.y, '#ff7c8f', 1, 55);
          }
        }
        if (trRes.completedNow) {
          this._startCompletionSequence('trace');
        }
      }

      // Advance celebratory completion animation before smoothly revealing Victory Screen
      if (this.pendingWin) {
        this.pendingWin.elapsed += dt;
        this.ui.completionAnim = Math.min(1, this.pendingWin.elapsed / this.pendingWin.duration);
        if (this.pendingWin.elapsed >= this.pendingWin.duration) {
          this._showVictory(this.pendingWin.reason);
        }
      }

      // Step physics simulation
      const events = HorologyPhysics.stepWorld(this.state, dt);
      if (events.length) this._processEvents(events);

      // Recompute live blueprint trajectory preview when needed
      if (this.trajectoryDirty && !this.state.ball.launched) {
        this.ui.trajectory = HorologyPhysics.predictTrajectory(this.state, 2.35);
        this.trajectoryDirty = false;
      }

      // Gently settle sphere into the exact center of the Ruby Jewel Socket on capture
      if (this.state.ball.captured) {
        this.state.ball.x += (this.state.goal.x - this.state.ball.x) * Math.min(1, dt * 8);
        this.state.ball.y += (this.state.goal.y - this.state.ball.y) * Math.min(1, dt * 8);
        this.state.ball.angle += dt * 1.8;
      }

      // Ball golden ribbon trail
      if (this.state.ball.launched && !this.state.ball.captured) {
        this.ui.trail.push({ x: this.state.ball.x, y: this.state.ball.y });
        if (this.ui.trail.length > 26) this.ui.trail.shift();
      } else if (this.ui.trail.length > 0) {
        this.ui.trail.shift();
      }

      // Update particles
      for (let i = this.ui.particles.length - 1; i >= 0; i--) {
        const pt = this.ui.particles[i];
        pt.life -= dt;
        pt.vy += 260 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) this.ui.particles.splice(i, 1);
      }

      this.renderer.render(this.state, this.ui);
      requestAnimationFrame((t) => this._loop(t));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.horologyGame = new HorologyGame();
  });
})();
