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
        submergedNodes: { A: false, B: false, C: false, D: false, E: false },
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
      this.elTimerPill = document.getElementById('timerPill');
      this.elTimerVal = document.getElementById('hudTimer');
      this.elWaterPill = document.getElementById('waterPill');
      this.elWaterBarFill = document.getElementById('waterBarFill');
      this.elWaterPct = document.getElementById('hudWaterPct');
      this.elWaterVal = document.getElementById('hudWater');
      this.elTrace = document.getElementById('hudTrace');
      this.elAcc = document.getElementById('hudAcc');
      this.elScore = document.getElementById('hudScore');
      this.elPins = document.getElementById('hudPins');
      this.elTicks = document.getElementById('hudTicks');
      this.elRatio = document.getElementById('hudRatio');
      this.elTilt = document.getElementById('hudTilt');
      this.elScaleSlider = document.getElementById('scaleSlider');
      this.elScaleVal = document.getElementById('hudScale');
      this.elMusic = document.getElementById('btnMusic');
      this.elMute = document.getElementById('btnMute');
      this.elMuteIcon = document.getElementById('muteIcon');
      this.elLevelsBtn = document.getElementById('btnLevels');
      this.elPauseBtn = document.getElementById('btnPause');
      this.elPauseOverlay = document.getElementById('pauseOverlay');
      this.elPauseCaliber = document.getElementById('pauseCaliber');
      this.elPauseMusicBtn = document.getElementById('pauseMusicBtn');
      this.elPauseSfxBtn = document.getElementById('pauseSfxBtn');
      this.elSelectOverlay = document.getElementById('levelSelectOverlay');
      this.elSelectGrid = document.getElementById('levelSelectGrid');
      this.elCatalogTotal = document.getElementById('catalogTotalScore');
      this.elNodeA = document.getElementById('btnNodeA');
      this.elNodeB = document.getElementById('btnNodeB');
      this.elNodeC = document.getElementById('btnNodeC');
      this.elNodeD = document.getElementById('btnNodeD');
      this.elNodeE = document.getElementById('btnNodeE');
      this.elLabelNodeB = document.getElementById('labelNodeB');
      this.elLabelNodeC = document.getElementById('labelNodeC');
      this.elLabelNodeD = document.getElementById('labelNodeD');
      this.elAction = document.getElementById('btnAction');
      this.elActionLabel = document.getElementById('btnActionLabel');
      this.elGuide = document.getElementById('btnGuide');
      this.elWinOverlay = document.getElementById('winOverlay');
      this.elWinCaliber = document.getElementById('winCaliber');
      this.elWinTitle = document.getElementById('winTitle');
      this.elWinStars = document.getElementById('winStars');
      this.elWinGrade = document.getElementById('winGrade');
      this.elWinScore = document.getElementById('winScore');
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

      let worldW = lvl.worldSize ? lvl.worldSize.w : 1280;
      let worldH = lvl.worldSize ? lvl.worldSize.h : 720;
      this.renderer.setWorldSize(worldW, worldH, !!lvl.goldenTheme);

      let pantograph;
      if (keepPantograph && !changingLevel && this.state) {
        pantograph = this.state.pantograph;
        pantograph.pulseA = 0;
        pantograph.pulseB = 0;
        pantograph.pulseC = 0;
      } else {
        pantograph = new EscapementPantograph({ ...lvl.pantograph, worldW, worldH });
        this.attempts = 0;
        this.ui.hasInteracted = false;
        this.ui.activeNode = 'A';
      }

      const tracer = lvl.blueprintShapes
        ? new MultiBlueprintTracer(lvl.blueprintShapes, lvl.pantograph.anchor, lvl.pantograph.ratio)
        : lvl.blueprintShape
          ? new BlueprintTracer(lvl.blueprintShape, lvl.pantograph.anchor, lvl.pantograph.ratio)
          : null;

      this.state = {
        level: lvl,
        worldW,
        worldH,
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
        gears: lvl.gears.map((g) => ({
          ...g,
          angle: 0,
          baseX: g.x,
          baseY: g.y,
        })),
        decorGears: lvl.decorGears.map((g) => ({ ...g, angle: 0 })),
        blueprints: lvl.blueprints.map((b) => ({ ...b })),
        springs: lvl.springs.map((s) => ({ ...s, bounceAnim: 0 })),
        hazards: (lvl.hazards || []).map((h) => new SlippingMainspringHazard(h)),
        detents: lvl.detents.map((d) => ({ ...d, triggered: false, pressAnim: 0, pulse: 0 })),
        levers: (lvl.levers || []).map((lv) => ({ ...lv, active: true, submerged: false, pulled: false })),
        water: lvl.water && lvl.water.enabled
          ? {
              enabled: true,
              currentY: lvl.water.startY,
              targetY: lvl.water.startY,
              startY: lvl.water.startY,
              surgeInterval: lvl.water.surgeInterval || 10.0,
              nextSurgeIn: lvl.water.surgeInterval || 10.0,
              surgeStep: lvl.water.surgeStep || 92,
              creepRate: lvl.water.creepRate || 2.2,
              criticalY: lvl.water.criticalY || 180,
              surgeCount: 0,
              surgeFlash: 0,
              percent: 0,
              flooded: false,
            }
          : null,
        pins: lvl.pins.map((p) => ({ ...p, collected: false })),
        pinsCollected: 0,
        goal: { ...lvl.goal },
        pantograph,
        tracer,
        masterEscapement: lvl.masterEscapement
          ? {
              ...lvl.masterEscapement,
              wheelAngle: 0,
              forkAngle: 0,
              syncCharge: 0, // 0..1 locks into full 5-node escapement synchronization!
              syncedCount: 0,
              locked: false,
            }
          : null,
        timeRemaining: lvl.timeLimit || null,
        timedOut: false,
        simClock: 0,
        flightTime: 0,
      };

      this.paused = false;
      this.selectOpen = false;
      this.levelStartTime = this.ui.time;
      this._lastWaterWarnSec = null;
      this._lastClockWarnSec = null;
      this.ui.slipBanner = null;
      this.ui.feedbackState = 'idle';
      this.ui.submergedNodes = { A: false, B: false, C: false, D: false, E: false };
      this.ui.completionAnim = 0;
      this.pendingWin = null;
      this.ui.trail = [];
      this.ui.winShown = false;
      this.trajectoryDirty = true;
      this.elWinOverlay.classList.add('hidden');
      if (this.elPauseOverlay) this.elPauseOverlay.classList.add('hidden');
      if (this.elSelectOverlay) this.elSelectOverlay.classList.add('hidden');
      this._syncHUD();
    }

    resetBall() {
      this.audio.unlock();
      this.audio.playRatchet(4);
      // After win, flood, or timeout, perform a full clean restart so nothing remains displaced
      const fullRestart =
        this.ui.winShown ||
        (this.state.water && this.state.water.flooded) ||
        this.state.timedOut;
      this.loadLevel(this.levelIndex, !fullRestart);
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
        if ((this.state.water && this.state.water.flooded) || this.state.timedOut) {
          this.loadLevel(this.levelIndex, false);
        } else {
          this.nextLevel();
        }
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
      if (this.ui.submergedNodes && this.ui.submergedNodes[which]) {
        this.audio.playBrassHit(0.2);
        this.elObjective.textContent = `Node ${which} is submerged & temporarily disabled! Drain water or lift with Node A.`;
        return;
      }
      this.ui.activeNode = which;
      this._syncHUD();
    }

    tiltActive(deltaRad) {
      if (this.ui.submergedNodes && this.ui.submergedNodes[this.ui.activeNode]) {
        this.audio.playBrassHit(0.18);
        return;
      }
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

    togglePause(force) {
      if (this.ui.winShown) return;
      this.paused = force !== undefined ? force : !this.paused;
      if (this.paused && this.selectOpen) {
        this.selectOpen = false;
        this.elSelectOverlay.classList.add('hidden');
      }
      if (this.elPauseOverlay) {
        this.elPauseOverlay.classList.toggle('hidden', !this.paused);
      }
      if (this.elPauseCaliber) {
        this.elPauseCaliber.textContent = this.state.level.caliber;
      }
      if (!this.paused) {
        this.lastFrameTime = performance.now();
      }
      this._syncAudioButtons();
    }

    toggleLevelSelect(force) {
      this.selectOpen = force !== undefined ? force : !this.selectOpen;
      if (this.selectOpen) {
        this.paused = true;
        if (this.elPauseOverlay) this.elPauseOverlay.classList.add('hidden');
        this._buildLevelSelectGrid();
      } else {
        this.paused = false;
        this.lastFrameTime = performance.now();
      }
      if (this.elSelectOverlay) {
        this.elSelectOverlay.classList.toggle('hidden', !this.selectOpen);
      }
    }

    _buildLevelSelectGrid() {
      if (!this.elSelectGrid) return;
      let total = 0;
      this.elSelectGrid.innerHTML = '';
      this.levels.forEach((lvl, idx) => {
        const pd = this.progress[lvl.id] || { stars: 0, bestScore: 0 };
        total += pd.bestScore || 0;
        const nodes = lvl.pantograph.fiveNode ? 5 : lvl.pantograph.fourNode ? 4 : lvl.pantograph.multiNode ? 3 : 2;
        const stages = lvl.blueprintShapes ? lvl.blueprintShapes.length : 1;
        const w = lvl.worldSize ? lvl.worldSize.w : 1280;
        const h = lvl.worldSize ? lvl.worldSize.h : 720;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `level-card${idx === this.levelIndex ? ' active' : ''}${lvl.goldenTheme ? ' golden' : ''}`;
        const starsHtml = [1, 2, 3].map((n) => `<span class="${n <= pd.stars ? 'lit' : ''}">&#9733;</span>`).join('');
        btn.innerHTML = `
          <span class="lc-roman">${lvl.roman}</span>
          <span class="lc-title">${lvl.title}</span>
          <span class="lc-meta">${nodes}-Node · ${stages} Stage${stages > 1 ? 's' : ''}</span>
          <span class="lc-meta">${w}×${h}</span>
          <span class="lc-stars">${starsHtml}</span>
          <span class="lc-score">${pd.bestScore ? pd.bestScore.toLocaleString() + ' PTS' : (pd.grade ? 'GRADE ' + pd.grade : '—')}</span>
        `;
        btn.addEventListener('click', () => {
          this.audio.unlock();
          this.audio.playDetentUnlock();
          this.loadLevel(idx, false);
        });
        this.elSelectGrid.appendChild(btn);
      });
      if (this.elCatalogTotal) {
        this.elCatalogTotal.textContent = total.toLocaleString();
      }
    }

    _syncAudioButtons() {
      const musicOff = !this.audio.musicEnabled || this.audio.muted;
      if (this.elMusic) this.elMusic.classList.toggle('muted', musicOff);
      if (this.elMute) this.elMute.classList.toggle('muted', this.audio.muted);
      if (this.elMuteIcon) this.elMuteIcon.innerHTML = this.audio.muted ? '&#128263;' : '&#9835;';
      if (this.elPauseMusicBtn) this.elPauseMusicBtn.textContent = `MUSIC: ${this.audio.musicEnabled ? 'ON' : 'OFF'}`;
      if (this.elPauseSfxBtn) this.elPauseSfxBtn.textContent = `SFX: ${this.audio.muted ? 'OFF' : 'ON'}`;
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
      if (this.elScore) {
        const sc = this.state.tracer && this.state.tracer.getScore
          ? this.state.tracer.getScore(this.state.pinsCollected)
          : this.state.pinsCollected * 200;
        this.elScore.textContent = sc.toLocaleString();
      }
      this.elPins.textContent = `${this.state.pinsCollected}/${this.state.pins.length}`;
      if (this.elTicks) this.elTicks.textContent = String(this.attempts);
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

      const ang = this.ui.activeNode === 'A' ? p.targetAngleA : this.ui.activeNode === 'E' ? p.targetAngleE : this.ui.activeNode === 'D' ? p.targetAngleD : this.ui.activeNode === 'C' ? p.targetAngleC : p.targetAngleB;
      this.elTilt.textContent = `${Math.round((ang * 180) / Math.PI)}°`;

      const sub = this.ui.submergedNodes || {};
      this.elNodeA.classList.toggle('active', this.ui.activeNode === 'A');
      this.elNodeB.classList.toggle('active', this.ui.activeNode === 'B');
      this.elNodeB.classList.toggle('submerged-lock', !!sub.B);
      this.elNodeB.disabled = !!sub.B;
      if (this.elNodeC) {
        this.elNodeC.classList.toggle('hidden', !p.multiNode);
        this.elNodeC.classList.toggle('active', this.ui.activeNode === 'C');
        this.elNodeC.classList.toggle('submerged-lock', !!sub.C);
        this.elNodeC.disabled = !!sub.C;
      }
      if (this.elLabelNodeC) {
        this.elLabelNodeC.textContent = p.fourNode ? 'C · RELAY 2' : 'C · OUTPUT';
      }
      if (this.elNodeD) {
        this.elNodeD.classList.toggle('hidden', !p.fourNode);
        this.elNodeD.classList.toggle('active', this.ui.activeNode === 'D');
        this.elNodeD.classList.toggle('submerged-lock', !!sub.D);
        this.elNodeD.disabled = !!sub.D;
      }
      if (this.elLabelNodeD) {
        this.elLabelNodeD.textContent = p.fiveNode ? 'D · RELAY 3' : 'D · OUTPUT';
      }
      if (this.elNodeE) {
        this.elNodeE.classList.toggle('hidden', !p.fiveNode);
        this.elNodeE.classList.toggle('active', this.ui.activeNode === 'E');
        this.elNodeE.classList.toggle('submerged-lock', !!sub.E);
        this.elNodeE.disabled = !!sub.E;
      }
      if (this.elTimerPill) {
        const hasLimit = this.state.timeRemaining !== null;
        this.elTimerPill.classList.toggle('hidden', !hasLimit);
        if (hasLimit) {
          const secs = Math.max(0, Math.ceil(this.state.timeRemaining));
          this.elTimerVal.textContent = `${secs}s`;
          this.elTimerPill.classList.toggle('timer-warn', secs <= 15);
        }
      }
      if (this.elLabelNodeB) {
        this.elLabelNodeB.textContent = p.multiNode ? 'B · RELAY' : 'B · EXIT';
      }
      if (this.elWaterPill) {
        const w = this.state.water;
        this.elWaterPill.classList.toggle('hidden', !w || !w.enabled);
        if (w && w.enabled) {
          const secs = Math.max(0, Math.ceil(w.nextSurgeIn));
          const pct = Math.max(0, Math.min(100, Math.round(w.percent || 0)));
          this.elWaterVal.textContent = `${secs}s`;
          if (this.elWaterPct) this.elWaterPct.textContent = `${pct}%`;
          if (this.elWaterBarFill) this.elWaterBarFill.style.width = `${pct}%`;
          this.elWaterPill.classList.toggle('water-warn', secs <= 3 || pct >= 78);
        }
      }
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
      if (this.elNodeC) this.elNodeC.addEventListener('click', () => this.setActiveNode('C'));
      if (this.elNodeD) this.elNodeD.addEventListener('click', () => this.setActiveNode('D'));
      if (this.elNodeE) this.elNodeE.addEventListener('click', () => this.setActiveNode('E'));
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
      document.getElementById('btnReplay').addEventListener('click', () => {
        this.audio.unlock();
        this.audio.playDetentUnlock();
        this.loadLevel(this.levelIndex, false);
      });
      document.getElementById('btnNextLevel').addEventListener('click', () => this.nextLevel());
      this.elMute.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.toggleMute();
        this._syncAudioButtons();
      });
      if (this.elMusic) {
        this.elMusic.addEventListener('click', () => {
          this.audio.unlock();
          this.audio.toggleMusic();
          this._syncAudioButtons();
        });
      }
      if (this.elPauseBtn) this.elPauseBtn.addEventListener('click', () => this.togglePause());
      if (this.elLevelsBtn) this.elLevelsBtn.addEventListener('click', () => this.toggleLevelSelect());
      document.getElementById('btnResume').addEventListener('click', () => this.togglePause(false));
      document.getElementById('btnPauseRestart').addEventListener('click', () => this.loadLevel(this.levelIndex, false));
      document.getElementById('btnPauseLevels').addEventListener('click', () => this.toggleLevelSelect(true));
      document.getElementById('btnCloseSelect').addEventListener('click', () => this.toggleLevelSelect(false));
      if (this.elPauseMusicBtn) {
        this.elPauseMusicBtn.addEventListener('click', () => {
          this.audio.unlock();
          this.audio.toggleMusic();
          this._syncAudioButtons();
        });
      }
      if (this.elPauseSfxBtn) {
        this.elPauseSfxBtn.addEventListener('click', () => {
          this.audio.unlock();
          this.audio.toggleMute();
          this._syncAudioButtons();
        });
      }

      // Mouse / Pointer dragging on the Two-Node Pantograph
      this.canvas.addEventListener('pointerdown', (e) => {
        this.audio.unlock();
        const pt = this.renderer.screenToWorld(e.clientX, e.clientY);
        // Check clicking any dry lower control lever first!
        if (this.state.levers) {
          for (const lv of this.state.levers) {
            if (!lv.submerged && !lv.pulled && Math.hypot(pt.x - lv.x, pt.y - lv.y) <= lv.r + 14) {
              this._pullLever(lv);
              return;
            }
          }
        }
        const hit = this.state.pantograph.hitTestNode(pt.x, pt.y, 38);
        if (hit) {
          if (this.ui.submergedNodes && this.ui.submergedNodes[hit]) {
            this.audio.playBrassHit(0.25);
            this._spawnSparks(pt.x, pt.y, '#9eeaff', 8, 95);
            this.elObjective.textContent = `Node ${hit} is submerged & temporarily disabled! Use Node A or drain a lever.`;
            return;
          }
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
          } else if (this.ui.draggingNode === 'E') {
            this.state.pantograph.setTargetE(pt.x, pt.y);
          } else if (this.ui.draggingNode === 'D') {
            this.state.pantograph.setTargetD(pt.x, pt.y);
          } else if (this.ui.draggingNode === 'C') {
            this.state.pantograph.setTargetC(pt.x, pt.y);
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

        if (k === 'escape') {
          if (this.selectOpen) this.toggleLevelSelect(false);
          else this.togglePause();
        } else if (k === 'p') {
          this.togglePause();
        } else if (k === 'l') {
          this.toggleLevelSelect();
        } else if (k === 'n') {
          this.audio.unlock();
          this.audio.toggleMusic();
          this._syncAudioButtons();
        } else if (this.paused || this.selectOpen) {
          if (k === 'r') this.loadLevel(this.levelIndex, false);
          return;
        } else if (k === ' ' || k === 'enter') {
          this.launchOrPulse();
        } else if (k === 'tab') {
          const order = this.state.pantograph.fiveNode
            ? ['A', 'B', 'C', 'D', 'E']
            : this.state.pantograph.fourNode
              ? ['A', 'B', 'C', 'D']
              : this.state.pantograph.multiNode
                ? ['A', 'B', 'C']
                : ['A', 'B'];
          const startIdx = order.indexOf(this.ui.activeNode);
          for (let step = 1; step <= order.length; step++) {
            const cand = order[(startIdx + step) % order.length];
            if (!this.ui.submergedNodes || !this.ui.submergedNodes[cand]) {
              this.setActiveNode(cand);
              break;
            }
          }
          this.audio.playRatchet(5);
        } else if (k === 'r') {
          if (e.shiftKey) this.resetLayout();
          else this.resetBall();
        } else if (k === 'c') {
          this.clearTrace();
        } else if (k === 'f') {
          this.state.pantograph.flipElbow();
          this.audio.playDetentUnlock();
          this._spawnSparks(this.state.pantograph.anchor.x, this.state.pantograph.anchor.y, '#74d4f7', 10, 110);
        } else if (k === 'g') {
          this.ui.showGuide = !this.ui.showGuide;
          this._syncHUD();
        } else if (k === 'm') {
          this.audio.toggleMute();
          this._syncAudioButtons();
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
        const fine = this.keys.has('alt') || this.keys.has('z');
        const speed = (fine ? 115 : this.keys.has('shift') ? 400 : 320) * dt;
        const mag = Math.hypot(mx, my);
        mx = (mx / mag) * speed;
        my = (my / mag) * speed;
        const p = this.state.pantograph;
        if (this.ui.activeNode === 'A') {
          p.setTargetA(p.targetA.x + mx, p.targetA.y + my);
        } else if (this.ui.activeNode === 'E') {
          const teX = p.anchor.x + (p.targetA.x - p.anchor.x) * p.targetRatio;
          const teY = p.anchor.y + (p.targetA.y - p.anchor.y) * p.targetRatio;
          p.setTargetE(teX + mx, teY + my);
        } else if (this.ui.activeNode === 'D') {
          const rD = p.fiveNode ? p.getMidRatio3(p.targetRatio) : p.targetRatio;
          const tdX = p.anchor.x + (p.targetA.x - p.anchor.x) * rD;
          const tdY = p.anchor.y + (p.targetA.y - p.anchor.y) * rD;
          p.setTargetD(tdX + mx, tdY + my);
        } else if (this.ui.activeNode === 'C') {
          const rC = p.fourNode ? p.getMidRatio2(p.targetRatio) : p.targetRatio;
          const tcX = p.anchor.x + (p.targetA.x - p.anchor.x) * rC;
          const tcY = p.anchor.y + (p.targetA.y - p.anchor.y) * rC;
          p.setTargetC(tcX + mx, tcY + my);
        } else {
          const midR = p.multiNode ? p.getMidRatio(p.targetRatio) : p.targetRatio;
          const tbX = p.anchor.x + (p.targetA.x - p.anchor.x) * midR;
          const tbY = p.anchor.y + (p.targetA.y - p.anchor.y) * midR;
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
      const sc = tr && tr.getScore ? tr.getScore(pins) : pins * 300;
      const gr = tr && tr.getGrade ? tr.getGrade() : 'A';
      const prev = this.progress[lvlId] || { stars: 0, bestScore: 0 };
      if (stars > prev.stars || sc > (prev.bestScore || 0)) {
        this.progress[lvlId] = {
          stars: Math.max(stars, prev.stars),
          pins: Math.max(pins, prev.pins || 0),
          accuracy: Math.max(tr ? tr.accuracy : 100, prev.accuracy || 0),
          bestScore: Math.max(sc, prev.bestScore || 0),
          grade: gr,
        };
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
      if (this.elWinGrade) {
        this.elWinGrade.textContent = tr && tr.getGrade ? tr.getGrade() : 'A';
      }
      if (this.elWinScore) {
        const sc = tr && tr.getScore ? tr.getScore(pins) : pins * 300;
        this.elWinScore.textContent = `${sc.toLocaleString()} PTS`;
      }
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

    _pullLever(lv) {
      if (!lv || lv.submerged || lv.pulled) return;
      lv.pulled = true;
      this.audio.playDetentUnlock();
      this._spawnSparks(lv.x, lv.y, '#5cf2b8', 18, 175);
      if (this.state.water && this.state.water.enabled) {
        this.state.water.targetY = Math.min(this.state.water.startY, this.state.water.targetY + (lv.drain || 96));
        this.state.water.nextSurgeIn = this.state.water.surgeInterval;
        this.ui.shake = Math.max(this.ui.shake, 0.25);
        this.elObjective.textContent = `${lv.label} pulled! Water drained & surge reset to 10s.`;
        this._syncHUD();
      }
    }

    _spawnWaterSplash(y, count = 28) {
      const W = this.state.worldW || 1280;
      for (let i = 0; i < count; i++) {
        const x = 60 + Math.random() * (W - 120);
        const maxLife = 0.42 + Math.random() * 0.45;
        this.ui.particles.push({
          x,
          y: y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 90,
          vy: -90 - Math.random() * 145,
          size: 2.2 + Math.random() * 3.4,
          color: Math.random() < 0.45 ? '#e8fbff' : '#74d4f7',
          life: maxLife,
          maxLife,
        });
      }
    }

    _updateWaterAndLevers(dt) {
      const w = this.state.water;
      if (!w || !w.enabled || this.ui.winShown || this.pendingWin || w.flooded) return;

      // Ambient rising creep + dramatic pressurized surge every 10.0 seconds!
      w.targetY -= w.creepRate * dt;
      w.nextSurgeIn -= dt;
      w.surgeFlash = Math.max(0, w.surgeFlash - dt * 2.2);

      if (w.nextSurgeIn <= 0) {
        w.nextSurgeIn = w.surgeInterval;
        w.surgeCount++;
        w.targetY -= w.surgeStep;
        w.surgeFlash = 1.0;
        this.ui.shake = Math.max(this.ui.shake, 0.45);
        this._spawnWaterSplash(w.currentY, 34);
        this.audio.playSplash(0.9);
        this.elObjective.textContent = `SURGE ${w.surgeCount}! Water level rising — pull a dry lower lever to drain!`;
      } else {
        const curSec = Math.ceil(w.nextSurgeIn);
        if (curSec <= 3 && curSec !== this._lastWaterWarnSec) {
          this._lastWaterWarnSec = curSec;
          this.audio.playWarningBeep(curSec === 1);
        } else if (curSec > 3) {
          this._lastWaterWarnSec = null;
        }
      }

      // Smooth damped water level rise / drain
      w.currentY += (w.targetY - w.currentY) * Math.min(1, dt * 3.2);
      const span = Math.max(1, w.startY - w.criticalY);
      w.percent = Math.max(0, Math.min(100, ((w.startY - w.currentY) / span) * 100));

      // Temporarily disable / re-enable lower control levers as waterline crosses them
      const p = this.state.pantograph;
      for (const lv of this.state.levers || []) {
        if (!lv.submerged && w.currentY <= lv.y + 8) {
          lv.submerged = true;
          lv.active = false;
          this.audio.playSplash(0.65);
          this._spawnSparks(lv.x, lv.y, '#9eeaff', 16, 130);
          this.elObjective.textContent = `${lv.label} submerged & disabled! Drain water to restore it.`;
        } else if (lv.submerged && w.currentY > lv.y + 14) {
          lv.submerged = false;
          lv.active = !lv.pulled;
          this._spawnSparks(lv.x, lv.y, '#5cf2b8', 10, 95);
          if (!lv.pulled) {
            this.elObjective.textContent = `${lv.label} drained back online & ready!`;
          }
        }
        if (!lv.submerged && !lv.pulled) {
          const hitR = lv.r + 24;
          const dA = Math.hypot(p.nodeA.x - lv.x, p.nodeA.y - lv.y);
          const dB = Math.hypot(p.nodeB.x - lv.x, p.nodeB.y - lv.y);
          const dC = p.multiNode ? Math.hypot(p.nodeC.x - lv.x, p.nodeC.y - lv.y) : 9999;
          if (dA <= hitR || dB <= hitR || dC <= hitR) {
            this._pullLever(lv);
          }
        }
      }

      // Temporarily disable lower pantograph nodes (B / C) while submerged underwater (Node A stays dry to prevent soft-locks!)
      const prevSub = this.ui.submergedNodes || { A: false, B: false, C: false };
      const nowSub = {
        A: false,
        B: p.nodeB.y > w.currentY + 4,
        C: p.multiNode && p.nodeC.y > w.currentY + 4,
        D: p.fourNode && p.nodeD.y > w.currentY + 4,
        E: p.fiveNode && p.nodeE.y > w.currentY + 4,
      };
      let subChanged = false;
      for (const k of ['B', 'C', 'D', 'E']) {
        if (nowSub[k] !== prevSub[k]) {
          subChanged = true;
          const node = k === 'B' ? p.nodeB : k === 'E' ? p.nodeE : k === 'D' ? p.nodeD : p.nodeC;
          this._spawnSparks(node.x, w.currentY, nowSub[k] ? '#7be8ff' : '#ffe59c', 12, 110);
          if (nowSub[k] && this.ui.draggingNode === k) {
            this.ui.draggingNode = null;
          }
          if (nowSub[k] && this.ui.activeNode === k) {
            this.ui.activeNode = 'A';
          }
        }
      }
      this.ui.submergedNodes = nowSub;

      // Sync HUD water level indicator pill (percentage + bar + countdown)
      const secs = Math.max(0, Math.ceil(w.nextSurgeIn));
      const pct = Math.max(0, Math.min(100, Math.round(w.percent)));
      if (this.elWaterVal) this.elWaterVal.textContent = `${secs}s`;
      if (this.elWaterPct) this.elWaterPct.textContent = `${pct}%`;
      if (this.elWaterBarFill) this.elWaterBarFill.style.width = `${pct}%`;
      if (this.elWaterPill) this.elWaterPill.classList.toggle('water-warn', secs <= 3 || pct >= 78);
      if (subChanged) this._syncHUD();

      // Flood failure condition (gentle retry overlay)
      if (w.currentY <= w.criticalY) {
        w.flooded = true;
        this.ui.winShown = true;
        this.audio.playFail();
        this.elWinCaliber.textContent = `CALIBER ${this.state.level.roman}`;
        this.elWinTitle.textContent = 'CHAMBER FLOODED';
        this.elWinStars.innerHTML = '<span>&#9733;</span><span>&#9733;</span><span>&#9733;</span>';
        if (this.elWinTrace) this.elWinTrace.textContent = `${Math.round((this.state.tracer?.coverage || 0) * 100)}%`;
        this.elWinPins.textContent = `${this.state.tracer?.accuracy || 0}%`;
        this.elWinTime.textContent = `${Math.max(0.1, this.ui.time - (this.levelStartTime || 0)).toFixed(1)}s`;
        this.elNextLabel.textContent = 'DRAIN & RETRY';
        this.elWinOverlay.classList.remove('hidden');
      }
    }

    _loop(now) {
      const dt = Math.min((now - this.lastFrameTime) / 1000, 0.045);
      this.lastFrameTime = now;

      // Freeze simulation cleanly while Pause or Level Select overlay is open
      if (this.paused || this.selectOpen) {
        this.renderer.render(this.state, this.ui);
        requestAnimationFrame((t) => this._loop(t));
        return;
      }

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

      // Real physical gear-vs-pantograph collision (planetary & drive gears push linked nodes cleanly!)
      const gearBump = this.state.pantograph.resolveGearCollisions(this.state.gears, dt);
      if (gearBump) {
        this.audio.playBrassHit(0.24);
        this._spawnSparks(gearBump.x, gearBump.y, '#ffda80', 4, 80);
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

      // Update Giant Master Escapement synchronization (Level 5 5-node centerpiece!)
      if (this.state.masterEscapement) {
        const me = this.state.masterEscapement;
        const ratioErr = Math.abs(Math.abs(p.ratio) - me.targetRatio);
        const aligned = ratioErr <= me.ratioTol;
        const spinRate = me.locked ? 1.85 : aligned ? 0.95 : 0.35;
        me.wheelAngle += dt * spinRate;
        me.forkAngle = Math.sin(this.ui.time * (me.locked ? 6.5 : 3.2)) * (me.locked ? 0.24 : 0.14);

        if (aligned) {
          me.syncCharge = Math.min(1, me.syncCharge + dt * 0.42);
        } else {
          me.syncCharge = Math.max(0, me.syncCharge - dt * 0.18);
        }
        me.syncedCount = me.locked ? 5 : Math.min(5, Math.floor(me.syncCharge * 5));
        if (me.syncCharge >= 1 && !me.locked) {
          me.locked = true;
          this.audio.playDetentUnlock();
          this.audio.playPin(4);
          this._spawnSparks(me.x, me.y, '#ffe59c', 28, 230);
          this._spawnSparks(me.x, me.y, '#5cf2b8', 22, 195);
          this.ui.slipBanner = { x: me.x, y: me.y - 36, text: 'ESCAPEMENT SYNCED!', life: 1.4 };
          this.elObjective.textContent = 'Master Escapement synchronized (5/5)! Complete all 4 blueprints before time runs out!';
        }
      }

      // Interactive blueprint outline tracing & live accuracy detection on giant walls!
      if (this.state.tracer && !this.ui.winShown) {
        const outNode = p.getOutputNode();
        const isMoving =
          this.ui.draggingNode !== null ||
          Math.hypot(p.velA.x, p.velA.y) > 8 ||
          Math.hypot(p.velB.x, p.velB.y) > 8 ||
          (p.multiNode && Math.hypot(p.velC.x, p.velC.y) > 8);
        const trRes = this.state.tracer.sample(p.nodeA, outNode, isMoving, this.ui.time);
        this.ui.feedbackState = trRes.state || 'idle';
        if (trRes.stageAdvanced) {
          this.audio.playDetentUnlock();
          this.audio.playPin(this.state.tracer.stageIndex + 1);
          this._spawnSparks(outNode.x, outNode.y, '#5cf2b8', 28, 220);
          this._spawnSparks(outNode.x, outNode.y, '#ffe59c', 18, 175);
          this.ui.slipBanner = {
            x: outNode.x,
            y: outNode.y - 30,
            text: `STAGE ${this.state.tracer.stageIndex} CLEAR!`,
            life: 1.25,
          };
          this.ui.shake = Math.max(this.ui.shake, 0.35);
          this._syncHUD();
        } else if (trRes.newlyLit > 0) {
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
            this._spawnSparks(outNode.x, outNode.y, '#ff7c8f', 1, 55);
          }
        }
        if (trRes.accuracyRejected) {
          this.audio.playWarningBeep(true);
          this.elObjective.textContent = `Accuracy ${this.state.tracer.accuracy}% is below ${this.state.tracer.minAccuracy}% requirement! Press C to clear & re-trace precisely.`;
        } else if (trRes.completedNow) {
          if (this.state.masterEscapement && !this.state.masterEscapement.locked) {
            this.audio.playWarningBeep(true);
            this.elObjective.textContent = `Align SCALE to ${this.state.masterEscapement.targetRatio.toFixed(2)}× to synchronize all 5 nodes & lock the Master Escapement!`;
          } else {
            this._startCompletionSequence('trace');
          }
        }
      }
      // If blueprints are done and player then completes 5-node Master Escapement lock, trigger finale victory!
      if (
        this.state.tracer &&
        this.state.tracer.completed &&
        this.state.masterEscapement &&
        this.state.masterEscapement.locked &&
        !this.pendingWin &&
        !this.ui.winShown
      ) {
        this._startCompletionSequence('trace');
      }

      // Active slipping mainspring coil hazards: warning -> slip -> disrupt pantograph smoothly!
      if (this.state.hazards && this.state.hazards.length && !this.ui.winShown && !this.pendingWin) {
        const slipColliders = [
          ...this.state.walls,
          ...this.state.gates.filter((g) => g.openProgress < 0.88),
        ];
        for (const hz of this.state.hazards) {
          const prevPhase = hz.phase;
          hz.step(dt);
          if (prevPhase === 'rest' && hz.phase === 'warn') {
            this.audio.playRatchet(14);
          } else if (prevPhase === 'warn' && hz.phase === 'slip') {
            this.audio.playRelease();
          }

          const zones = this.state.level.safeZones || [];
          const inSafe = zones.some((z) => {
            if (z.cycleDuration) {
              const ph = (this.ui.time + (z.phaseOffset || 0)) % z.cycleDuration;
              if (ph >= (z.activeDuration || z.cycleDuration * 0.6)) return false;
            }
            return Math.hypot(this.state.pantograph.nodeA.x - z.x, this.state.pantograph.nodeA.y - z.y) <= z.r;
          });
          const hit = hz.checkPantographCollision(this.state.pantograph, slipColliders, inSafe ? 0.35 : 1.0);
          if (hit) {
            this.audio.playSpring();
            this.ui.shake = Math.max(this.ui.shake, inSafe ? 0.22 : 0.5);
            this._spawnSparks(hit.x, hit.y, inSafe ? '#5cf2b8' : '#ff9466', inSafe ? 12 : 18, inSafe ? 150 : 220);
            this._spawnSparks(hit.x, hit.y, '#ffe59c', 10, 150);
            this.ui.slipBanner = {
              x: hit.x,
              y: hit.y - 26,
              text: inSafe ? 'SAFE SHIELD!' : 'SPRING SLIP!',
              life: 1.0,
            };
            this.trajectoryDirty = true;
            this.elObjective.textContent = inSafe
              ? `${hz.id} deflected by Safe Zone shield! Keep tracing cleanly.`
              : `${hz.id} disrupted Node ${hit.which}! Re-align on the blueprint — progress kept.`;
          }
          if (hz.checkBallCollision(this.state.ball)) {
            this.audio.playSpring();
            this._spawnSparks(this.state.ball.x, this.state.ball.y, '#ffae66', 12, 180);
          }
        }
      }
      if (this.ui.slipBanner) {
        this.ui.slipBanner.life = Math.max(0, this.ui.slipBanner.life - dt * 1.4);
        this.ui.slipBanner.y -= dt * 28;
        if (this.ui.slipBanner.life <= 0) this.ui.slipBanner = null;
      }

      // Advance strict clock time limit (Level 4!)
      if (this.state.timeRemaining !== null && !this.ui.winShown && !this.pendingWin && !this.state.timedOut) {
        this.state.timeRemaining = Math.max(0, this.state.timeRemaining - dt);
        const secs = Math.ceil(this.state.timeRemaining);
        if (this.elTimerVal) this.elTimerVal.textContent = `${secs}s`;
        if (this.elTimerPill) this.elTimerPill.classList.toggle('timer-warn', secs <= 15);
        if (this.state.timeRemaining <= 10 && secs > 0 && secs !== this._lastClockWarnSec) {
          this._lastClockWarnSec = secs;
          this.audio.playWarningBeep(secs <= 3);
        }
        if (this.state.timeRemaining <= 0) {
          this.state.timedOut = true;
          this.ui.winShown = true;
          this.audio.playFail();
          this.elWinCaliber.textContent = `CALIBER ${this.state.level.roman}`;
          this.elWinTitle.textContent = 'TIME EXPIRED';
          this.elWinStars.innerHTML = '<span>&#9733;</span><span>&#9733;</span><span>&#9733;</span>';
          if (this.elWinGrade) this.elWinGrade.textContent = '—';
          if (this.elWinScore) this.elWinScore.textContent = '0 PTS';
          if (this.elWinTrace) this.elWinTrace.textContent = `${Math.round((this.state.tracer?.coverage || 0) * 100)}%`;
          this.elWinPins.textContent = `${this.state.tracer?.accuracy || 0}%`;
          this.elWinTime.textContent = `${this.state.level.timeLimit}s`;
          this.elNextLabel.textContent = 'RETRY CALIBER';
          this.elWinOverlay.classList.remove('hidden');
        }
      }

      // Advance rising water & check lower control lever submersion
      this._updateWaterAndLevers(dt);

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
