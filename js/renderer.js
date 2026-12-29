/* Layered 2D HTML5 Canvas renderer for HOROLOGY PANTOGRAPH */
(function () {
  const WORLD_W = 1280;
  const WORLD_H = 720;
  const ROMANS = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

  class HorologyRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.worldW = WORLD_W;
      this.worldH = WORLD_H;
      this.goldenTheme = false;
      this.dpr = 1;
      this.viewScale = 1;
      this.viewOffsetX = 0;
      this.viewOffsetY = 0;
      this.bgCanvas = null;
      this.resize();
    }

    setWorldSize(w, h, goldenTheme = false) {
      if (this.worldW === w && this.worldH === h && this.goldenTheme === goldenTheme && this.bgCanvas) return;
      this.worldW = w;
      this.worldH = h;
      this.goldenTheme = !!goldenTheme;
      this.resize();
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';

      // Preserve level aspect ratio framed cleanly inside top & bottom HUD plaques
      const padTop = 52;
      const padBottom = 56;
      const availW = Math.max(320, w - 16);
      const availH = Math.max(200, h - padTop - padBottom);
      const scaleX = availW / this.worldW;
      const scaleY = availH / this.worldH;
      this.viewScale = Math.min(scaleX, scaleY);
      this.viewOffsetX = (w - this.worldW * this.viewScale) * 0.5;
      this.viewOffsetY = padTop + (availH - this.worldH * this.viewScale) * 0.5;
      this._buildBackdropCache();
    }

    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return {
        x: (sx - this.viewOffsetX) / this.viewScale,
        y: (sy - this.viewOffsetY) / this.viewScale,
      };
    }

    _buildBackdropCache() {
      const W = this.worldW;
      const H = this.worldH;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');

      const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.48, 40, W * 0.5, H * 0.5, Math.max(W, H) * 0.62);
      if (this.goldenTheme) {
        // Massive radiant antique golden pocket-watch mechanism plate!
        bgGrad.addColorStop(0, '#4a3514');
        bgGrad.addColorStop(0.55, '#2b1e0a');
        bgGrad.addColorStop(1, '#120c04');
      } else {
        bgGrad.addColorStop(0, '#162c42');
        bgGrad.addColorStop(0.55, '#0e1f30');
        bgGrad.addColorStop(1, '#07111b');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = this.goldenTheme ? 'rgba(255, 224, 140, 0.08)' : 'rgba(116, 212, 247, 0.045)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, H);
        ctx.stroke();
      }
      for (let y = 0; y <= H; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(W, y + 0.5);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(217, 174, 96, 0.055)';
      for (let x = 0; x <= W; x += 160) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, H);
        ctx.stroke();
      }
      for (let y = 0; y <= H; y += 160) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(W, y + 0.5);
        ctx.stroke();
      }

      const cx = W * 0.5;
      const cy = H * 0.5;
      const maxR = Math.max(W, H) * 0.52;

      for (let r = 80; r <= maxR; r += 36) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = r % 72 === 0 ? 'rgba(217, 174, 96, 0.085)' : 'rgba(116, 212, 247, 0.04)';
        ctx.lineWidth = r % 72 === 0 ? 1.2 : 0.8;
        ctx.stroke();
      }

      const dialR = Math.min(W, H) * 0.72;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, dialR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(217, 174, 96, 0.22)';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, dialR - 18, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(217, 174, 96, 0.12)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const isHour = i % 5 === 0;
        const r1 = dialR - (isHour ? 17 : 10);
        const r2 = dialR - 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.strokeStyle = isHour ? 'rgba(243, 215, 150, 0.34)' : 'rgba(243, 215, 150, 0.15)';
        ctx.lineWidth = isHour ? 2.4 : 1;
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(243, 215, 150, 0.14)';
      ctx.font = '700 26px Cinzel, Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const rx = cx + Math.cos(a) * (dialR - 46);
        const ry = cy + Math.sin(a) * (dialR - 46);
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillText(ROMANS[i], 0, 0);
        ctx.restore();
      }
      ctx.restore();

      ctx.strokeStyle = 'rgba(207, 162, 82, 0.42)';
      ctx.lineWidth = 4;
      ctx.strokeRect(46, 46, W - 92, H - 92);
      ctx.strokeStyle = 'rgba(243, 215, 150, 0.14)';
      ctx.lineWidth = 1;
      ctx.strokeRect(52, 52, W - 104, H - 104);

      const corners = [
        [62, 62],
        [W - 62, 62],
        [62, H - 62],
        [W - 62, H - 62],
      ];
      corners.forEach(([sx, sy], i) => this._drawScrew(ctx, sx, sy, 6.5, 0.6 + i * 0.9));

      ctx.fillStyle = 'rgba(243, 215, 150, 0.06)';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`SWISS MOVEMENT · ${W}×${H} · 17 JEWELS · CAL. 1894`, W - 72, H - 58);

      this.bgCanvas = c;
    }

    render(state, ui) {
      const ctx = this.ctx;
      const w = this.canvas.width / this.dpr;
      const h = this.canvas.height / this.dpr;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // Outer atelier table background
      ctx.fillStyle = '#060d14';
      ctx.fillRect(0, 0, w, h);

      // Transform into virtual 1280x720 world with subtle screen shake
      const shakeX = ui.shake > 0 ? (Math.random() - 0.5) * ui.shake * 8 : 0;
      const shakeY = ui.shake > 0 ? (Math.random() - 0.5) * ui.shake * 8 : 0;
      ctx.translate(this.viewOffsetX + shakeX, this.viewOffsetY + shakeY);
      ctx.scale(this.viewScale, this.viewScale);

      // 1. Static cached pocket-watch backdrop
      if (this.bgCanvas) ctx.drawImage(this.bgCanvas, 0, 0);

      // 1b. Monumental swinging cathedral pendulum silhouette on clock-tower levels
      if (state.level.clockTower) {
        this._drawPendulumBackdrop(ctx, this.worldW, this.worldH, ui.time);
      }

      // 1c. Giant Master Escapement Wheel & Rocking Anchor Fork (Level 5 Finale Centerpiece!)
      if (state.masterEscapement) {
        this._drawMasterEscapement(ctx, state.masterEscapement, ui.time);
      }

      // 2. Decorative drifting parallax gears
      for (const dg of state.decorGears) {
        this._drawGear(ctx, dg.x, dg.y, dg.r, dg.teeth, dg.angle, dg.color, 6, dg.alpha, false);
      }

      // 3. Miniature cyanotype blueprint schematics & interactive Blueprint Control Pad(s) under Node A
      for (const bp of state.blueprints) {
        this._drawBlueprint(ctx, bp, ui.time);
      }
      if (state.level.safeZones && state.level.safeZones.length) {
        this._drawSafeZones(ctx, state.level.safeZones, state.pantograph.nodeA, ui.time);
      }
      if (state.level.blueprintPads && state.level.blueprintPads.length) {
        // Dashed brass transfer rail connecting multiple miniature blueprint stations (I -> II -> III)
        ctx.save();
        ctx.strokeStyle = 'rgba(243, 215, 150, 0.28)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        state.level.blueprintPads.forEach((pd, i) => {
          const cx = pd.x + pd.w * 0.5;
          const cy = pd.y + pd.h * 0.5;
          if (i === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        });
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        state.level.blueprintPads.forEach((pd, idx) => {
          const activeStage = state.tracer && state.tracer.shapes ? state.tracer.stageIndex : 0;
          this._drawBlueprintPad(ctx, pd, state, ui.time, idx, activeStage);
        });
      } else if (state.level.blueprintPad) {
        this._drawBlueprintPad(ctx, state.level.blueprintPad, state, ui.time, -1, 0);
      }

      // 3b. Target Engraving Outline & Live Drawing Progress on the Giant Walls
      if (state.tracer) {
        if (state.tracer.shapes) {
          state.tracer.shapes.forEach((sh, idx) => {
            if (idx !== state.tracer.stageIndex) {
              this._drawGhostGiantShape(ctx, sh, idx < state.tracer.stageIndex);
            }
          });
        }
        this._drawGiantBlueprintShape(ctx, state.tracer, state.pantograph, ui.time);
        if (ui.completionAnim > 0) {
          this._drawCompletionAnimation(ctx, state.tracer, ui.completionAnim, ui.time);
        }
      }

      // 4. Detent-to-Gate blueprint wire links
      for (const det of state.detents) {
        for (const gId of det.gateIds || []) {
          const gate = state.gates.find((g) => g.id === gId);
          if (gate) this._drawLogicWire(ctx, det, gate, ui.time);
        }
      }

      // 5. Predicted trajectory blueprint preview (before launch or when Guide is on)
      if (ui.showGuide && !state.ball.launched && ui.trajectory && ui.trajectory.length > 2) {
        this._drawTrajectory(ctx, ui.trajectory, ui.time);
      }

      // 6. Interactive powered & translating planetary gears (with recessed brass rail tracks!)
      for (const g of state.gears) {
        if (g.moveX || g.moveY) {
          const bx = g.baseX !== undefined ? g.baseX : g.x;
          const by = g.baseY !== undefined ? g.baseY : g.y;
          ctx.save();
          ctx.strokeStyle = 'rgba(207, 162, 82, 0.34)';
          ctx.lineWidth = 8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(bx - (g.moveX || 0), by - (g.moveY || 0));
          ctx.lineTo(bx + (g.moveX || 0), by + (g.moveY || 0));
          ctx.stroke();
          ctx.strokeStyle = 'rgba(10, 20, 30, 0.65)';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }
        this._drawGear(ctx, g.x, g.y, g.r, g.teeth, g.angle, g.color, g.spokes || 5, 1, true, g.omega);
        if (g.hazard) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(g.x, g.y, g.r + 9, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 178, 92, ${0.28 + Math.sin(ui.time * 6) * 0.14})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([7, 7]);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }

      // 7. Coiled Hairspring Bumpers
      for (const sp of state.springs) {
        this._drawSpring(ctx, sp, ui.time);
      }

      // 8. Retractable Brass Gates & Giant Machined Walls
      for (const gate of state.gates) {
        this._drawGate(ctx, gate);
      }
      for (const wall of state.walls) {
        this._drawWall(ctx, wall);
      }

      // 9. Detent Switches
      for (const det of state.detents) {
        this._drawDetent(ctx, det, ui.time);
      }

      // 10. Mainspring Launch Chute
      this._drawChute(ctx, state.launch, state.ball, ui.time);

      // 11. Goal Jewel Receptacle
      this._drawGoal(ctx, state.goal, ui.time, state.ball.captured);

      // 12. Collectible Balance Pins
      for (const pin of state.pins) {
        if (!pin.collected) this._drawPin(ctx, pin, ui.time);
      }

      // 13. The Signature Two-Node / Three-Node Escapement-Pallet Pantograph!
      this._drawPantograph(ctx, state.pantograph, ui);

      // 13b. Lower Control Levers (drain flood before they submerge every 10s!)
      if (state.levers && state.levers.length) {
        for (const lv of state.levers) {
          this._drawLever(ctx, lv, ui.time);
        }
      }

      // 13c. Active Slipping Mainspring Coil Hazards (moving brass tracks + warning telegraphs!)
      if (state.hazards && state.hazards.length) {
        for (const hz of state.hazards) {
          this._drawSlippingMainspring(ctx, hz, ui.time);
        }
      }

      // 14. Level 1 Diegetic Hint Arrow
      if (state.level.hintArrow && !ui.hasInteracted && !state.ball.launched) {
        this._drawHintArrow(ctx, state.level.hintArrow, ui.time);
      }

      // 15. Balance Sphere & motion trail
      this._drawBallTrail(ctx, ui.trail);
      this._drawBall(ctx, state.ball);

      // 15b. Rising flood water overlay + Brass Sight-Glass depth gauge
      if (state.water && state.water.enabled) {
        this._drawWater(ctx, state.water, state, this.worldW, this.worldH, ui.time);
        this._drawWaterSightGlass(ctx, state.water, this.worldW, this.worldH, ui.time);
      }

      // 16b. Diegetic Progressive Objective Tracker for multi-blueprint calibers (Levels 2, 3, 4 & 5)
      if (state.tracer && state.tracer.shapes) {
        this._drawObjectiveTracker(ctx, state.tracer, state.pinsCollected, ui.time, !!(state.water && state.water.enabled));
      }

      // 16c. Unified Visual Warning Beacon (water surge, clock limit, active spring slip, submerged locks)
      this._drawWarningBeacon(ctx, state, ui);

      // 17. Victory/slip popup
      this._drawParticles(ctx, ui.particles);
      if (ui.slipBanner) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, ui.slipBanner.life));
        ctx.font = '700 10px "IBM Plex Mono", monospace';
        const bw = Math.max(116, ctx.measureText(ui.slipBanner.text).width + 24);
        ctx.fillStyle = 'rgba(58, 16, 20, 0.9)';
        this._roundRect(ctx, ui.slipBanner.x - bw * 0.5, ui.slipBanner.y - 11, bw, 22, 4);
        ctx.fill();
        ctx.strokeStyle = '#ff9466';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#ffe59c';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ui.slipBanner.text, ui.slipBanner.x, ui.slipBanner.y + 0.5);
        ctx.restore();
      }

      // 18. Subtle museum-grade radial vignette framing the pocket-watch movement
      const vig = ctx.createRadialGradient(
        this.worldW * 0.5, this.worldH * 0.5, Math.min(this.worldW, this.worldH) * 0.36,
        this.worldW * 0.5, this.worldH * 0.5, Math.max(this.worldW, this.worldH) * 0.68
      );
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, this.goldenTheme ? 'rgba(18, 10, 2, 0.34)' : 'rgba(2, 7, 14, 0.36)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, this.worldW, this.worldH);

      ctx.restore();
    }

    _drawScrew(ctx, x, y, r, angle) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#f5dd9f');
      grad.addColorStop(0.7, '#a87d35');
      grad.addColorStop(1, '#4c3413');
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-r * 0.72, 0);
      ctx.lineTo(r * 0.72, 0);
      ctx.strokeStyle = '#2d1e0a';
      ctx.lineWidth = Math.max(1.2, r * 0.24);
      ctx.stroke();
      ctx.restore();
    }

    _drawBlueprint(ctx, bp, time) {
      ctx.save();
      ctx.translate(bp.x, bp.y);
      ctx.rotate(bp.rot || 0);
      const hw = bp.w * 0.5;
      const hh = bp.h * 0.5;

      // Soft drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.fillRect(-hw + 4, -hh + 5, bp.w, bp.h);

      // Cyanotype blueprint paper
      const grad = ctx.createLinearGradient(-hw, -hh, hw, hh);
      grad.addColorStop(0, 'rgba(13, 52, 86, 0.72)');
      grad.addColorStop(1, 'rgba(9, 36, 62, 0.68)');
      ctx.fillStyle = grad;
      ctx.fillRect(-hw, -hh, bp.w, bp.h);

      // Inner grid
      ctx.strokeStyle = 'rgba(140, 224, 255, 0.14)';
      ctx.lineWidth = 0.8;
      for (let gx = -hw + 16; gx < hw; gx += 16) {
        ctx.beginPath();
        ctx.moveTo(gx, -hh);
        ctx.lineTo(gx, hh);
        ctx.stroke();
      }
      for (let gy = -hh + 16; gy < hh; gy += 16) {
        ctx.beginPath();
        ctx.moveTo(-hw, gy);
        ctx.lineTo(hw, gy);
        ctx.stroke();
      }

      // Crisp border
      ctx.strokeStyle = 'rgba(140, 224, 255, 0.38)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-hw + 3, -hh + 3, bp.w - 6, bp.h - 6);

      // Tiny schematic gear drawing inside the blueprint
      const sx = hw - 36;
      const sy = 4;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(time * 0.25);
      ctx.strokeStyle = 'rgba(170, 232, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
        ctx.lineTo(Math.cos(a) * 29, Math.sin(a) * 29);
        ctx.stroke();
      }
      ctx.restore();

      // Dimension line & callout text
      ctx.fillStyle = 'rgba(205, 240, 255, 0.78)';
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(bp.title, -hw + 12, -hh + 22);

      ctx.fillStyle = 'rgba(140, 210, 240, 0.62)';
      ctx.font = '400 9px "IBM Plex Mono", monospace';
      ctx.fillText(bp.sub || '', -hw + 12, hh - 14);

      // Tiny dimension caliper graphic
      ctx.strokeStyle = 'rgba(243, 215, 150, 0.36)';
      ctx.beginPath();
      ctx.moveTo(-hw + 14, hh - 30);
      ctx.lineTo(-hw + 88, hh - 30);
      ctx.moveTo(-hw + 14, hh - 34);
      ctx.lineTo(-hw + 14, hh - 26);
      ctx.moveTo(-hw + 88, hh - 34);
      ctx.lineTo(-hw + 88, hh - 26);
      ctx.stroke();

      // Brass thumbtacks at corners
      this._drawScrew(ctx, -hw + 9, -hh + 9, 3.2, 0.4);
      this._drawScrew(ctx, hw - 9, -hh + 9, 3.2, 1.8);
      ctx.restore();
    }

    _drawGear(ctx, x, y, r, teeth, angle, color, spokes, alpha, interactive, omega = 0) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);

      if (interactive) {
        // Recessed shadow under physical gear
        ctx.save();
        ctx.translate(5, 7);
        ctx.rotate(angle);
        this._traceGearPath(ctx, r + 5, r - 6, teeth);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.fill();
        ctx.restore();
      }

      ctx.rotate(angle);

      const outerR = r + (interactive ? 7 : 5);
      const innerR = r - (interactive ? 5 : 4);
      this._traceGearPath(ctx, outerR, innerR, teeth);

      const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, outerR);
      if (color === 'steel') {
        grad.addColorStop(0, '#9db9d1');
        grad.addColorStop(0.55, '#526f8a');
        grad.addColorStop(1, '#26394c');
      } else {
        grad.addColorStop(0, '#f4d996');
        grad.addColorStop(0.55, '#be8e3e');
        grad.addColorStop(1, '#6c4b1a');
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = interactive ? 'rgba(255, 240, 200, 0.48)' : 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = interactive ? 1.5 : 0.8;
      ctx.stroke();

      // Inner web cutouts between spokes
      const webOuter = r * 0.74;
      const webInner = r * 0.3;
      if (r > 32) {
        ctx.fillStyle = interactive ? 'rgba(11, 22, 34, 0.86)' : 'rgba(8, 17, 26, 0.5)';
        for (let i = 0; i < spokes; i++) {
          const a0 = (i / spokes) * Math.PI * 2 + 0.16;
          const a1 = ((i + 1) / spokes) * Math.PI * 2 - 0.16;
          ctx.beginPath();
          ctx.arc(0, 0, webOuter, a0, a1);
          ctx.arc(0, 0, webInner, a1, a0, true);
          ctx.closePath();
          ctx.fill();
          if (interactive) {
            ctx.strokeStyle = 'rgba(243, 215, 150, 0.25)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      // Direction chevrons on powered interactive gears
      if (interactive && Math.abs(omega) > 0.3) {
        const dir = omega > 0 ? 1 : -1;
        ctx.strokeStyle = 'rgba(255, 246, 210, 0.65)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          const cr = r * 0.83;
          ctx.save();
          ctx.rotate(a);
          ctx.beginPath();
          ctx.moveTo(-4 * dir, -cr - 4);
          ctx.lineTo(4 * dir, -cr);
          ctx.lineTo(-4 * dir, -cr + 4);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Center brass hub + ruby jewel bearing
      const hubR = Math.max(9, r * 0.2);
      const hubGrad = ctx.createRadialGradient(-hubR * 0.3, -hubR * 0.3, 1, 0, 0, hubR);
      hubGrad.addColorStop(0, '#f8e4b0');
      hubGrad.addColorStop(1, '#7a5520');
      ctx.beginPath();
      ctx.arc(0, 0, hubR, 0, Math.PI * 2);
      ctx.fillStyle = hubGrad;
      ctx.fill();

      const jewelR = hubR * 0.56;
      const jGrad = ctx.createRadialGradient(-jewelR * 0.3, -jewelR * 0.3, 1, 0, 0, jewelR);
      jGrad.addColorStop(0, '#ffa8bc');
      jGrad.addColorStop(0.5, '#d92852');
      jGrad.addColorStop(1, '#680b23');
      ctx.beginPath();
      ctx.arc(0, 0, jewelR, 0, Math.PI * 2);
      ctx.fillStyle = jGrad;
      ctx.fill();

      ctx.restore();
    }

    _traceGearPath(ctx, outerR, innerR, teeth) {
      const step = (Math.PI * 2) / teeth;
      ctx.beginPath();
      for (let i = 0; i < teeth; i++) {
        const a0 = i * step;
        const a1 = a0 + step * 0.2;
        const a2 = a0 + step * 0.38;
        const a3 = a0 + step * 0.62;
        const a4 = a0 + step * 0.8;
        if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
        else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
        ctx.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
        ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
        ctx.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
        ctx.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
      }
      ctx.closePath();
    }

    _drawWall(ctx, w) {
      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(w.angle || 0);
      const hw = w.w * 0.5;
      const hh = w.h * 0.5;
      const rad = Math.min(6, hw * 0.3, hh * 0.3);

      // Grounded shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      this._roundRect(ctx, -hw + 5, -hh + 7, w.w, w.h, rad);
      ctx.fill();

      // Machined antique brass gradient
      const grad = ctx.createLinearGradient(0, -hh, 0, hh);
      grad.addColorStop(0, '#e8c982');
      grad.addColorStop(0.22, '#c89b4e');
      grad.addColorStop(0.75, '#8c6326');
      grad.addColorStop(1, '#553a14');
      this._roundRect(ctx, -hw, -hh, w.w, w.h, rad);
      ctx.fillStyle = grad;
      ctx.fill();

      // Chamfer bevel highlight
      ctx.strokeStyle = 'rgba(255, 240, 198, 0.5)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Recessed inner plate panel
      if (w.w > 34 && w.h > 34) {
        this._roundRect(ctx, -hw + 6, -hh + 6, w.w - 12, w.h - 12, 3);
        ctx.fillStyle = 'rgba(60, 40, 14, 0.24)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 232, 175, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Slotted brass corner screws
      const sx = hw - 10;
      const sy = hh - 10;
      if (w.w >= 42 && w.h >= 22) {
        if (w.w >= 80 && w.h >= 60) {
          this._drawScrew(ctx, -sx, -sy, 4.5, 0.5);
          this._drawScrew(ctx, sx, -sy, 4.5, 1.4);
          this._drawScrew(ctx, -sx, sy, 4.5, 2.2);
          this._drawScrew(ctx, sx, sy, 4.5, 0.9);
        } else if (w.w > w.h) {
          this._drawScrew(ctx, -hw + 11, 0, 4, 0.7);
          this._drawScrew(ctx, hw - 11, 0, 4, 1.9);
        } else {
          this._drawScrew(ctx, 0, -hh + 11, 4, 0.4);
          this._drawScrew(ctx, 0, hh - 11, 4, 1.6);
        }
      }

      // Engraved bridge plate label
      if (w.label && (w.w > 78 || w.h > 90)) {
        ctx.save();
        if (w.h > w.w * 1.4) ctx.rotate(-Math.PI / 2);
        ctx.fillStyle = 'rgba(42, 26, 8, 0.62)';
        ctx.font = '600 9px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(w.label, 0, 0.5);
        ctx.restore();
      }

      ctx.restore();
    }

    _drawGate(ctx, g) {
      // Housing slot dashed outline at closed position
      ctx.save();
      ctx.translate(g.closedX, g.closedY);
      ctx.strokeStyle = 'rgba(116, 212, 247, 0.25)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-g.w * 0.5 - 2, -g.h * 0.5 - 2, g.w + 4, g.h + 4);
      ctx.setLineDash([]);
      ctx.restore();

      // Sliding blued-steel gate with hazard gold chevron stripes
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.globalAlpha = 1 - g.openProgress * 0.35;
      const hw = g.w * 0.5;
      const hh = g.h * 0.5;
      const grad = ctx.createLinearGradient(-hw, 0, hw, 0);
      grad.addColorStop(0, '#2a4d6e');
      grad.addColorStop(0.5, '#5889b2');
      grad.addColorStop(1, '#1d364d');
      this._roundRect(ctx, -hw, -hh, g.w, g.h, 4);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = g.open ? '#7bf2c3' : '#74d4f7';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Diagonal brass locking bars
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(243, 215, 150, 0.28)';
      ctx.lineWidth = 4;
      for (let y = -hh - 20; y < hh + 20; y += 22) {
        ctx.beginPath();
        ctx.moveTo(-hw - 4, y);
        ctx.lineTo(hw + 4, y + 14);
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }

    _drawLogicWire(ctx, det, gate, time) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(det.x, det.y);
      const midX = (det.x + gate.closedX) * 0.5;
      ctx.bezierCurveTo(midX, det.y, midX, gate.closedY, gate.closedX, gate.closedY);
      ctx.strokeStyle = det.triggered ? 'rgba(123, 242, 195, 0.55)' : 'rgba(116, 212, 247, 0.28)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -time * (det.triggered ? 40 : 18);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawDetent(ctx, det, time) {
      ctx.save();
      ctx.translate(det.x, det.y);

      const pulseR = det.r + 8 + Math.sin(time * 4) * 4;
      if (!det.triggered) {
        ctx.beginPath();
        ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(116, 212, 247, 0.36)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Outer brass bezel
      ctx.beginPath();
      ctx.arc(0, 0, det.r + 3, 0, Math.PI * 2);
      ctx.fillStyle = '#334d66';
      ctx.fill();
      ctx.strokeStyle = det.triggered ? '#7bf2c3' : '#f3d796';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner glowing cap
      const g = ctx.createRadialGradient(-5, -5, 2, 0, 0, det.r);
      if (det.triggered) {
        g.addColorStop(0, '#caffea');
        g.addColorStop(0.6, '#34d399');
        g.addColorStop(1, '#0c5c3f');
      } else {
        g.addColorStop(0, '#ccf2ff');
        g.addColorStop(0.55, '#3aaae0');
        g.addColorStop(1, '#12466a');
      }
      ctx.beginPath();
      ctx.arc(0, 0, det.r - (det.triggered ? 4 : 1), 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();

      // Center padlock / check icon
      ctx.fillStyle = '#071521';
      ctx.font = '700 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(det.triggered ? 'OPEN' : 'LOCK', 0, 0.5);

      ctx.fillStyle = det.triggered ? 'rgba(123,242,195,0.8)' : 'rgba(170,232,255,0.8)';
      ctx.font = '600 9px "IBM Plex Mono", monospace';
      ctx.fillText(det.label || 'DETENT', 0, det.r + 15);
      ctx.restore();
    }

    _drawSpring(ctx, sp, time) {
      ctx.save();
      ctx.translate(sp.x, sp.y);
      const bounce = sp.bounceAnim || 0;
      const scale = 1 + Math.sin(bounce * Math.PI * 4) * bounce * 0.2;
      ctx.scale(scale, scale);

      // Glow aura
      if (bounce > 0.05) {
        ctx.beginPath();
        ctx.arc(0, 0, sp.r + 16 * bounce, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(243, 215, 150, ${bounce * 0.35})`;
        ctx.fill();
      }

      // Base ring
      ctx.beginPath();
      ctx.arc(0, 0, sp.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 32, 48, 0.88)';
      ctx.fill();
      ctx.strokeStyle = '#f3d796';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Spiral coiled hairspring
      ctx.beginPath();
      const turns = 4.2;
      const steps = 90;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const a = t * Math.PI * 2 * turns + time * 1.4;
        const rr = 4 + t * (sp.r - 9);
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = bounce > 0.1 ? '#fff1b8' : '#74d4f7';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Center ruby stud
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#e03b60';
      ctx.fill();
      ctx.restore();

      // Direction indicator arrow
      if (sp.dirAngle !== undefined) {
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(sp.dirAngle);
        ctx.strokeStyle = 'rgba(243, 215, 150, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(sp.r + 6, 0);
        ctx.lineTo(sp.r + 30, 0);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(sp.r + 24, -6);
        ctx.lineTo(sp.r + 34, 0);
        ctx.lineTo(sp.r + 24, 6);
        ctx.stroke();
        ctx.restore();
      }
    }

    _drawChute(ctx, launch, ball, time) {
      ctx.save();
      ctx.translate(launch.x, launch.y);

      // Brass launcher ring halo
      const pulse = 26 + Math.sin(time * 3.5) * 3;
      if (!ball.launched) {
        ctx.beginPath();
        ctx.arc(0, 0, pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(243, 215, 150, 0.42)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Launcher collar
      const ang = Math.atan2(launch.vy, launch.vx);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(207, 162, 82, 0.25)';
      ctx.strokeStyle = '#f3d796';
      ctx.lineWidth = 2;
      this._roundRect(ctx, -28, -20, 44, 40, 8);
      ctx.fill();
      ctx.stroke();

      // Arrow nozzle tip
      ctx.beginPath();
      ctx.moveTo(18, -8);
      ctx.lineTo(30, 0);
      ctx.lineTo(18, 8);
      ctx.strokeStyle = '#f3d796';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.restore();
    }

    _drawGoal(ctx, g, time, captured) {
      ctx.save();
      ctx.translate(g.x, g.y);

      // Radiant ruby glow
      const glowR = g.r + 26 + Math.sin(time * 3.2) * 5 + (captured ? 25 : 0);
      const glow = ctx.createRadialGradient(0, 0, g.r * 0.2, 0, 0, glowR);
      glow.addColorStop(0, captured ? 'rgba(255, 180, 200, 0.85)' : 'rgba(224, 59, 96, 0.48)');
      glow.addColorStop(0.55, 'rgba(224, 59, 96, 0.18)');
      glow.addColorStop(1, 'rgba(224, 59, 96, 0)');
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();

      // Rotating gold chaton prong ring
      ctx.save();
      ctx.rotate(time * (captured ? 2.8 : 0.7));
      ctx.strokeStyle = 'rgba(243, 215, 150, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, g.r + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (g.r + 1), Math.sin(a) * (g.r + 1), 3.6, 0, Math.PI * 2);
        ctx.fillStyle = '#f3d796';
        ctx.fill();
      }
      ctx.restore();

      // Inner socket ring
      const sg = ctx.createRadialGradient(-8, -8, 4, 0, 0, g.r);
      sg.addColorStop(0, '#ff9fb8');
      sg.addColorStop(0.45, '#d62652');
      sg.addColorStop(1, '#5c0720');
      ctx.beginPath();
      ctx.arc(0, 0, g.r, 0, Math.PI * 2);
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.strokeStyle = '#f3d796';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Inner cross target ring
      ctx.beginPath();
      ctx.arc(0, 0, g.r * 0.56, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 240, 245, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = 'rgba(243, 215, 150, 0.85)';
      ctx.font = '600 9px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('JEWEL SOCKET', 0, g.r + 22);
      ctx.restore();
    }

    _drawPin(ctx, pin, time) {
      ctx.save();
      ctx.translate(pin.x, pin.y + Math.sin(time * 3.5 + pin.x * 0.05) * 3);
      ctx.rotate(time * 1.4);

      // Warm shimmer halo
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, pin.r * 2.2);
      glow.addColorStop(0, 'rgba(255, 232, 148, 0.55)');
      glow.addColorStop(1, 'rgba(255, 232, 148, 0)');
      ctx.beginPath();
      ctx.arc(0, 0, pin.r * 2.2, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();

      // 4-point brass star pin
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rr = i % 2 === 0 ? pin.r + 2 : pin.r * 0.45;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = '#ffe291';
      ctx.fill();
      ctx.strokeStyle = '#9c6e22';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.restore();
    }

    /* Interactive Miniature Blueprint Drafting Pad directly beneath Control Node A */
    _drawBlueprintPad(ctx, pad, state, time, padIdx = -1, activeStage = 0) {
      const p = state.pantograph;
      const isMultiPad = padIdx >= 0;
      const isActivePad = !isMultiPad || padIdx === activeStage;
      const isDonePad = isMultiPad && padIdx < activeStage;
      ctx.save();

      // Soft blueprint table drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      this._roundRect(ctx, pad.x + 5, pad.y + 6, pad.w, pad.h, 8);
      ctx.fill();

      // Deep cyanotype drafting surface
      const bg = ctx.createLinearGradient(pad.x, pad.y, pad.x + pad.w, pad.y + pad.h);
      bg.addColorStop(0, isDonePad ? 'rgba(12, 62, 52, 0.72)' : 'rgba(11, 48, 82, 0.74)');
      bg.addColorStop(1, isDonePad ? 'rgba(8, 36, 30, 0.68)' : 'rgba(7, 31, 56, 0.7)');
      this._roundRect(ctx, pad.x, pad.y, pad.w, pad.h, 8);
      ctx.fillStyle = bg;
      ctx.fill();

      // Crisp inner drafting grid
      ctx.save();
      this._roundRect(ctx, pad.x, pad.y, pad.w, pad.h, 8);
      ctx.clip();
      ctx.strokeStyle = 'rgba(128, 220, 255, 0.14)';
      ctx.lineWidth = 0.8;
      for (let gx = pad.x + 20; gx < pad.x + pad.w; gx += 20) {
        ctx.beginPath();
        ctx.moveTo(gx, pad.y);
        ctx.lineTo(gx, pad.y + pad.h);
        ctx.stroke();
      }
      for (let gy = pad.y + 20; gy < pad.y + pad.h; gy += 20) {
        ctx.beginPath();
        ctx.moveTo(pad.x, gy);
        ctx.lineTo(pad.x + pad.w, gy);
        ctx.stroke();
      }

      // Miniature projected silhouettes of the GIANT WALLS mapped inversely into Blueprint Space!
      const invR = 1 / p.ratio;
      const O = p.anchor;
      ctx.strokeStyle = 'rgba(243, 215, 150, 0.24)';
      ctx.fillStyle = 'rgba(243, 215, 150, 0.06)';
      ctx.lineWidth = 1;
      for (const w of state.walls) {
        const mx = O.x + (w.x - O.x) * invR;
        const my = O.y + (w.y - O.y) * invR;
        const mw = w.w * Math.abs(invR);
        const mh = w.h * Math.abs(invR);
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(w.angle || 0);
        ctx.fillRect(-mw * 0.5, -mh * 0.5, mw, mh);
        ctx.strokeRect(-mw * 0.5, -mh * 0.5, mw, mh);
        ctx.restore();
      }

      // Miniature target outline(s) inside Blueprint Pad
      if (state.tracer) {
        if (isMultiPad && state.tracer.shapes) {
          const sh = state.tracer.shapes[padIdx];
          if (sh) {
            if (padIdx === activeStage) {
              this._drawMiniBlueprintShape(ctx, state.tracer, time, !!pad.showGhostTracer);
            } else {
              this._drawGhostMiniShape(ctx, sh, padIdx < activeStage);
            }
          }
        } else {
          if (state.tracer.shapes) {
            state.tracer.shapes.forEach((sh, idx) => {
              if (idx !== state.tracer.stageIndex) {
                this._drawGhostMiniShape(ctx, sh, idx < state.tracer.stageIndex);
              }
            });
          }
          this._drawMiniBlueprintShape(ctx, state.tracer, time, !!pad.showGhostTracer);
        }
      } else if (pad.targetA) {
        const tx = pad.targetA.x;
        const ty = pad.targetA.y;
        const pr = 11 + Math.sin(time * 3.8) * 3;
        ctx.strokeStyle = 'rgba(116, 212, 247, 0.58)';
        ctx.lineWidth = 1.3;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(tx, ty, pr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(tx - 6, ty);
        ctx.lineTo(tx + 6, ty);
        ctx.moveTo(tx, ty - 6);
        ctx.lineTo(tx, ty + 6);
        ctx.stroke();
      }
      ctx.restore();

      // Brass-trimmed blueprint border & visible movement-limit boundary flash
      this._roundRect(ctx, pad.x, pad.y, pad.w, pad.h, 8);
      ctx.strokeStyle = isDonePad
        ? 'rgba(92, 242, 184, 0.72)'
        : isActivePad && p.limitFlash > 0.05
          ? `rgba(255, 200, 102, ${0.55 + p.limitFlash * 0.45})`
          : isActivePad
            ? 'rgba(116, 212, 247, 0.58)'
            : 'rgba(116, 212, 247, 0.25)';
      ctx.lineWidth = isActivePad ? (p.limitFlash > 0.05 ? 2.4 : 1.7) : 1.1;
      ctx.stroke();

      // Visible inner movement-limit frame matching boundsA
      if (p.boundsA) {
        const bx = p.boundsA.xMin;
        const by = p.boundsA.yMin;
        const bw = p.boundsA.xMax - p.boundsA.xMin;
        const bh = p.boundsA.yMax - p.boundsA.yMin;
        const insidePad =
          bx >= pad.x - 10 && by >= pad.y - 10 && bx + bw <= pad.x + pad.w + 10 && by + bh <= pad.y + pad.h + 10;
        if (insidePad) {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = p.limitFlash > 0.05
            ? `rgba(255, 198, 96, ${0.5 + p.limitFlash * 0.5})`
            : 'rgba(243, 215, 150, 0.28)';
          ctx.lineWidth = p.limitFlash > 0.05 ? 1.8 : 1.0;
          ctx.strokeRect(bx, by, bw, bh);
          ctx.setLineDash([]);
          ctx.restore();
        }
      }

      this._drawScrew(ctx, pad.x + 11, pad.y + 11, 3.6, 0.4);
      this._drawScrew(ctx, pad.x + pad.w - 11, pad.y + 11, 3.6, 1.3);
      this._drawScrew(ctx, pad.x + 11, pad.y + pad.h - 11, 3.6, 2.2);
      this._drawScrew(ctx, pad.x + pad.w - 11, pad.y + pad.h - 11, 3.6, 0.8);

      // Crisp header & live ratio footer
      ctx.fillStyle = 'rgba(195, 240, 255, 0.86)';
      ctx.font = '600 9.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(pad.title || 'MINI BLUEPRINT', pad.x + 22, pad.y + 16);

      ctx.fillStyle = 'rgba(243, 215, 150, 0.72)';
      ctx.font = '500 8.5px "IBM Plex Mono", monospace';
      ctx.fillText(`${pad.sub || ''}  [${p.getModeLabel()}]`, pad.x + 22, pad.y + pad.h - 9);

      ctx.restore();
    }

    _strokeColorForState(st, alpha = 1) {
      if (st === 'perfect') return `rgba(92, 242, 184, ${alpha})`;
      if (st === 'near') return `rgba(255, 214, 102, ${alpha})`;
      if (st === 'off') return `rgba(255, 112, 130, ${alpha})`;
      return `rgba(116, 212, 247, ${alpha})`;
    }

    _drawMiniBlueprintShape(ctx, tr, time, showGhost = false) {
      const verts = tr.miniVerts;
      const nextIdx = tr.getNextCornerIndex();

      // Dashed target outline
      ctx.save();
      ctx.beginPath();
      verts.forEach((v, i) => (i === 0 ? ctx.moveTo(v.x, v.y) : ctx.lineTo(v.x, v.y)));
      if (tr.closed) ctx.closePath();
      ctx.fillStyle = tr.completed ? 'rgba(92, 242, 184, 0.14)' : 'rgba(116, 212, 247, 0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(128, 224, 255, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Lit edges glow solid emerald/cyan
      for (const ed of tr.edges) {
        const a = verts[ed.i0];
        const b = verts[ed.i1];
        if (ed.done) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = '#5cf2b8';
          ctx.lineWidth = 2.8;
          ctx.stroke();
        }
      }

      // Live color-coded stylus ink inside miniature blueprint
      ctx.lineCap = 'round';
      for (const seg of tr.strokeMiniSegments) {
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.strokeStyle = this._strokeColorForState(seg.state, 0.72);
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Numbered corner pins (1, 2, 3...) with animated next-pin beacon
      verts.forEach((v, i) => {
        const done = tr.cornerStates[i];
        const isNext = i === nextIdx;
        if (isNext) {
          const r = 11 + Math.sin(time * 5.2) * 3.5;
          ctx.beginPath();
          ctx.arc(v.x, v.y, r, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(92, 242, 184, 0.75)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(v.x, v.y, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = done ? '#5cf2b8' : isNext ? '#0e2d40' : '#0b2236';
        ctx.fill();
        ctx.strokeStyle = done ? '#eafff5' : isNext ? '#5cf2b8' : '#74d4f7';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = done ? '#062018' : '#dff7ff';
        ctx.font = '700 8.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), v.x, v.y + 0.5);
      });

      // Beginner-friendly animated ghost tracer dot looping 1 → 2 → 3 → 1 before tracing starts
      if (showGhost && tr.coverage === 0 && !tr.completed && verts.length >= 2) {
        const edgeCount = tr.closed ? verts.length : verts.length - 1;
        const cycle = (time * 0.65) % edgeCount;
        const ei = Math.floor(cycle);
        const f = cycle - ei;
        const a = verts[ei];
        const b = verts[(ei + 1) % verts.length];
        const gx = a.x + (b.x - a.x) * f;
        const gy = a.y + (b.y - a.y) * f;

        ctx.beginPath();
        ctx.arc(gx, gy, 8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(92, 242, 184, 0.25)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(gx, gy, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = '#c8ffea';
        ctx.fill();
      }
      ctx.restore();
    }

    _drawGiantBlueprintShape(ctx, tr, p, time) {
      const verts = tr.wallVerts;
      const nextIdx = tr.getNextCornerIndex();
      const c = tr.wallCenter;

      ctx.save();
      // Subtle target plate halo matching the giant engraving zone
      ctx.beginPath();
      verts.forEach((v, i) => (i === 0 ? ctx.moveTo(v.x, v.y) : ctx.lineTo(v.x, v.y)));
      if (tr.closed) ctx.closePath();
      ctx.fillStyle = tr.completed ? 'rgba(243, 215, 150, 0.16)' : 'rgba(243, 215, 150, 0.05)';
      ctx.fill();

      // Target guide outline (dashed warm gold)
      ctx.strokeStyle = tr.completed ? '#ffe291' : 'rgba(243, 215, 150, 0.52)';
      ctx.lineWidth = tr.completed ? 4.2 : 2.2;
      if (!tr.completed) ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Solid tolerance band (shows player how generous the accuracy corridor is!)
      if (!tr.completed) {
        ctx.strokeStyle = 'rgba(243, 215, 150, 0.08)';
        ctx.lineWidth = tr.tolerance * 1.45;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }

      // Live color-coded engraving ink reproduced by Node B
      ctx.lineCap = 'round';
      for (const seg of tr.strokeSegments) {
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.strokeStyle = this._strokeColorForState(seg.state, 0.8);
        ctx.lineWidth = seg.state === 'perfect' ? 4.2 : 2.8;
        ctx.stroke();
      }

      // Lit checkpoint beads along edges (glow golden/emerald as you engrave!)
      for (const cp of tr.checkpoints) {
        if (cp.lit) {
          ctx.beginPath();
          ctx.arc(cp.wx, cp.wy, cp.isCorner ? 5.5 : 3.4, 0, Math.PI * 2);
          ctx.fillStyle = '#ffe59c';
          ctx.fill();
        } else if (!cp.isCorner) {
          ctx.beginPath();
          ctx.arc(cp.wx, cp.wy, 2.0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(243, 215, 150, 0.25)';
          ctx.fill();
        }
      }

      // Completed edges flare brightly
      for (const ed of tr.edges) {
        if (ed.done) {
          const a = verts[ed.i0];
          const b = verts[ed.i1];
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = 'rgba(255, 229, 148, 0.92)';
          ctx.lineWidth = 4.6;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      }

      // Numbered corner pins on giant wall projection
      verts.forEach((v, i) => {
        const done = tr.cornerStates[i];
        const isNext = i === nextIdx;
        if (isNext && !tr.completed) {
          const pulseR = 16 + Math.sin(time * 5.2) * 4;
          ctx.beginPath();
          ctx.arc(v.x, v.y, pulseR, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(92, 242, 184, 0.72)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(v.x, v.y, 10, 0, Math.PI * 2);
        ctx.fillStyle = done ? '#5cf2b8' : '#102131';
        ctx.fill();
        ctx.strokeStyle = done ? '#ffffff' : isNext ? '#5cf2b8' : '#f3d796';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = done ? '#072219' : '#f7e5b6';
        ctx.font = '700 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), v.x, v.y + 0.5);
      });

      // Diegetic Progress Ring + Accuracy badge centered in the engraved shape!
      const pct = Math.round(tr.coverage * 100);
      const ringR = 24;
      ctx.beginPath();
      ctx.arc(c.x, c.y, ringR + 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(9, 19, 29, 0.78)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(c.x, c.y, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(243, 215, 150, 0.22)';
      ctx.lineWidth = 4;
      ctx.stroke();

      if (pct > 0) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, ringR, -Math.PI / 2, -Math.PI / 2 + tr.coverage * Math.PI * 2);
        ctx.strokeStyle = tr.completed ? '#5cf2b8' : '#f3d796';
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      ctx.fillStyle = tr.completed ? '#5cf2b8' : '#fff0c2';
      ctx.font = '700 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tr.completed ? 'DONE' : `${pct}%`, c.x, c.y - 3);

      ctx.fillStyle = tr.feedbackState === 'perfect' ? '#5cf2b8' : tr.feedbackState === 'off' ? '#ff7c8f' : 'rgba(195, 224, 240, 0.78)';
      ctx.font = '600 8px "IBM Plex Mono", monospace';
      ctx.fillText(`${tr.accuracy}% ACC`, c.x, c.y + 10);

      // Name plaque & precision tolerance below progress ring
      ctx.fillStyle = 'rgba(243, 215, 150, 0.78)';
      ctx.font = '600 8.5px "IBM Plex Mono", monospace';
      ctx.fillText(tr.name, c.x, c.y + ringR + 14);
      if (tr.tolerance <= 24 && !tr.completed) {
        ctx.fillStyle = 'rgba(255, 196, 118, 0.78)';
        ctx.font = '600 7.5px "IBM Plex Mono", monospace';
        ctx.fillText(`PRECISION ±${tr.tolerance}px`, c.x, c.y + ringR + 24);
      }

      ctx.restore();
    }

    /* Celebratory shockwave & shimmering engraving banner before the Victory Screen opens */
    _drawCompletionAnimation(ctx, tr, progress, time) {
      const p = Math.min(1, progress);
      const easeOut = 1 - Math.pow(1 - p, 3);
      const c = tr.wallCenter;

      ctx.save();
      // Two expanding golden & emerald brass shockwave rings
      const r1 = 26 + easeOut * 165;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r1, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 226, 145, ${(1 - p) * 0.9})`;
      ctx.lineWidth = 4.5 * (1 - p * 0.6);
      ctx.stroke();

      if (p > 0.14) {
        const p2 = Math.min(1, (p - 0.14) / 0.86);
        const r2 = 20 + (1 - Math.pow(1 - p2, 3)) * 135;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r2, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(92, 242, 184, ${(1 - p2) * 0.8})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Rotating star burst glow inside the completed engraving
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(time * 2.2);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(30, 0);
        ctx.lineTo(48 + Math.sin(p * Math.PI) * 32, 0);
        ctx.strokeStyle = `rgba(255, 236, 175, ${(1 - p * 0.7) * 0.75})`;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      ctx.restore();

      // Rising diegetic banner
      const lift = easeOut * 58;
      const alpha = p < 0.2 ? p / 0.2 : p > 0.85 ? (1 - p) / 0.15 : 1;
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = 'rgba(10, 22, 34, 0.9)';
      this._roundRect(ctx, c.x - 108, c.y - 54 - lift, 216, 30, 6);
      ctx.fill();
      ctx.strokeStyle = '#5cf2b8';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = '#ffe59c';
      ctx.font = '700 12px Cinzel, Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ENGRAVING COMPLETE', c.x, c.y - 39 - lift);

      ctx.restore();
    }

    _drawGhostMiniShape(ctx, sh, completed) {
      ctx.save();
      ctx.beginPath();
      sh.miniVerts.forEach((v, i) => (i === 0 ? ctx.moveTo(v.x, v.y) : ctx.lineTo(v.x, v.y)));
      if (sh.closed) ctx.closePath();
      ctx.fillStyle = completed ? 'rgba(92, 242, 184, 0.14)' : 'rgba(116, 212, 247, 0.04)';
      ctx.fill();
      ctx.strokeStyle = completed ? 'rgba(92, 242, 184, 0.65)' : 'rgba(128, 224, 255, 0.24)';
      ctx.lineWidth = completed ? 2.2 : 1.2;
      if (!completed) ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawGhostGiantShape(ctx, sh, completed) {
      ctx.save();
      ctx.beginPath();
      sh.wallVerts.forEach((v, i) => (i === 0 ? ctx.moveTo(v.x, v.y) : ctx.lineTo(v.x, v.y)));
      if (sh.closed) ctx.closePath();
      ctx.fillStyle = completed ? 'rgba(243, 215, 150, 0.12)' : 'rgba(243, 215, 150, 0.025)';
      ctx.fill();
      ctx.strokeStyle = completed ? 'rgba(255, 226, 145, 0.85)' : 'rgba(243, 215, 150, 0.22)';
      ctx.lineWidth = completed ? 3.5 : 1.5;
      if (!completed) ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (completed) {
        ctx.fillStyle = 'rgba(92, 242, 184, 0.8)';
        ctx.font = '700 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('✓ ' + sh.name, sh.wallCenter.x, sh.wallCenter.y);
      }
      ctx.restore();
    }

    /* Active slipping mainspring coil hazard: track slot, warning telegraph, slip trail & spiral coil */
    _drawSlippingMainspring(ctx, hz, time) {
      const ang = Math.atan2(hz.y2 - hz.y1, hz.x2 - hz.x1);
      const len = Math.hypot(hz.x2 - hz.x1, hz.y2 - hz.y1);

      ctx.save();
      // 1. Recessed brass guide slot / travel track
      ctx.save();
      ctx.translate(hz.x1, hz.y1);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(8, 16, 26, 0.72)';
      this._roundRect(ctx, -10, -7, len + 20, 14, 7);
      ctx.fill();
      ctx.strokeStyle = hz.phase === 'warn' || hz.phase === 'slip'
        ? `rgba(255, 148, 102, ${0.45 + hz.warnLevel * 0.5})`
        : 'rgba(207, 162, 82, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Animated dashed telegraph arrows along upcoming slip path during warning phase!
      if (hz.phase === 'warn' || hz.phase === 'slip') {
        ctx.strokeStyle = hz.phase === 'slip' ? 'rgba(255, 112, 102, 0.85)' : 'rgba(255, 200, 96, 0.75)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -time * (hz.dir > 0 ? 70 : -70);
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(len - 8, 0);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // End bumper studs
      this._drawScrew(ctx, 0, 0, 5.5, 0.5);
      this._drawScrew(ctx, len, 0, 5.5, 1.4);
      ctx.restore();

      // 2. Fiery slip motion trail
      if (hz.trail && hz.trail.length > 1) {
        ctx.lineCap = 'round';
        for (let i = 0; i < hz.trail.length - 1; i++) {
          const t = i / hz.trail.length;
          ctx.beginPath();
          ctx.moveTo(hz.trail[i].x, hz.trail[i].y);
          ctx.lineTo(hz.trail[i + 1].x, hz.trail[i + 1].y);
          ctx.strokeStyle = `rgba(255, 136, 92, ${t * 0.65})`;
          ctx.lineWidth = t * hz.r * 1.1;
          ctx.stroke();
        }
      }

      // 3. Mainspring coil body (vibrates slightly during winding WARNING!)
      const jitterX = hz.phase === 'warn' ? (Math.random() - 0.5) * 4.5 * hz.warnLevel : 0;
      const jitterY = hz.phase === 'warn' ? (Math.random() - 0.5) * 4.5 * hz.warnLevel : 0;
      ctx.translate(hz.x + jitterX, hz.y + jitterY);

      // Pulsing warning danger halo
      if (hz.phase === 'warn' || hz.phase === 'slip' || hz.flash > 0.05) {
        const wr = hz.r + 12 + Math.sin(time * 18) * 5;
        ctx.beginPath();
        ctx.arc(0, 0, wr, 0, Math.PI * 2);
        ctx.strokeStyle = hz.phase === 'slip' || hz.flash > 0.1
          ? `rgba(255, 98, 108, ${0.55 + hz.flash * 0.4})`
          : `rgba(255, 198, 86, ${0.35 + hz.warnLevel * 0.5})`;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }

      // Coil drum shadow
      ctx.beginPath();
      ctx.arc(3, 5, hz.r + 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.fill();

      // Dark barrel casing
      ctx.beginPath();
      ctx.arc(0, 0, hz.r, 0, Math.PI * 2);
      ctx.fillStyle = '#0e1d2b';
      ctx.fill();
      ctx.strokeStyle = hz.phase === 'slip' ? '#ff8a66' : hz.phase === 'warn' ? '#ffd06e' : '#c89b4e';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Tightly wound Archimedean spiral steel mainspring ribbon
      ctx.save();
      ctx.rotate(hz.spinAngle);
      ctx.beginPath();
      const turns = 4.6;
      const steps = 80;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const a = t * Math.PI * 2 * turns;
        const rr = 3.5 + t * (hz.r - 6.5);
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle =
        hz.phase === 'slip' ? '#ff9d70' : hz.phase === 'warn' ? '#ffe08a' : '#7eaed4';
      ctx.lineWidth = 2.3;
      ctx.stroke();
      ctx.restore();

      // Center brass arbor & ruby warning stud
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#f3d796';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = hz.phase === 'warn' || hz.phase === 'slip' ? '#ff3b5c' : '#8c1732';
      ctx.fill();

      // Warning exclamation badge above coil while winding/slipping
      if (hz.phase === 'warn' || hz.phase === 'slip') {
        ctx.fillStyle = hz.phase === 'slip' ? '#ff8a66' : '#ffe08a';
        ctx.font = '700 8.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(hz.phase === 'slip' ? 'SLIP!' : 'WARN', 0, -hz.r - 12);
      }

      ctx.restore();
    }

    _drawLever(ctx, lv, time) {
      ctx.save();
      ctx.translate(lv.x, lv.y);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      this._roundRect(ctx, -26, -24, 56, 52, 6);
      ctx.fill();

      const bg = ctx.createLinearGradient(0, -24, 0, 24);
      if (lv.submerged) {
        bg.addColorStop(0, '#2a4d66');
        bg.addColorStop(1, '#122536');
      } else if (lv.pulled) {
        bg.addColorStop(0, '#255a4c');
        bg.addColorStop(1, '#103028');
      } else {
        bg.addColorStop(0, '#966d2e');
        bg.addColorStop(1, '#4a3210');
      }
      this._roundRect(ctx, -24, -24, 48, 48, 6);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = lv.submerged ? '#4d92b5' : lv.pulled ? '#5cf2b8' : '#ffe291';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (!lv.submerged && !lv.pulled) {
        const pr = 28 + Math.sin(time * 4.5) * 4;
        ctx.beginPath();
        ctx.arc(0, 0, pr, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 226, 145, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      const armAng = lv.pulled ? 0.58 : -0.58;
      ctx.save();
      ctx.rotate(armAng);
      ctx.strokeStyle = lv.submerged ? '#6aa0ba' : '#f7e0a0';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.lineTo(0, -20);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -22, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = lv.submerged ? '#497f9c' : lv.pulled ? '#5cf2b8' : '#e03b60';
      ctx.fill();
      ctx.strokeStyle = '#fff5da';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = lv.submerged ? '#7ec6e6' : lv.pulled ? '#5cf2b8' : '#ffe59c';
      ctx.font = '700 8.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(lv.label || 'LEVER', 0, 34);
      ctx.fillStyle = lv.submerged ? 'rgba(126,198,230,0.8)' : 'rgba(255,255,255,0.72)';
      ctx.font = '600 8px "IBM Plex Mono", monospace';
      ctx.fillText(lv.submerged ? 'SUBMERGED' : lv.pulled ? 'DRAINED' : 'PULL DRAIN', 0, 45);
      ctx.restore();
    }

    _drawWater(ctx, water, state, W, H, time) {
      const yBase = water.currentY;
      if (yBase >= H) return;

      ctx.save();
      // Back parallax wave crest for richer rolling depth
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 26) {
        const wy = yBase - 6 + Math.sin(x * 0.012 - time * 1.8) * 6.5 + Math.cos(x * 0.024 + time * 1.1) * 3;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = 'rgba(20, 128, 168, 0.25)';
      ctx.fill();

      // Main animated wave surface path
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, yBase);
      for (let x = 0; x <= W; x += 24) {
        const wy = yBase + Math.sin(x * 0.016 + time * 2.6) * 5.8 + Math.cos(x * 0.032 - time * 1.9) * 2.9;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(W, H);
      ctx.closePath();

      const wg = ctx.createLinearGradient(0, yBase, 0, H);
      wg.addColorStop(0, 'rgba(42, 168, 210, 0.44)');
      wg.addColorStop(0.22, 'rgba(16, 98, 146, 0.56)');
      wg.addColorStop(1, 'rgba(6, 42, 72, 0.75)');
      ctx.fillStyle = wg;
      ctx.fill();

      ctx.save();
      ctx.clip();
      // Animated caustic light shafts
      ctx.strokeStyle = 'rgba(170, 240, 255, 0.11)';
      ctx.lineWidth = 22;
      for (let i = -2; i < 12; i++) {
        const rx = i * 165 + Math.sin(time * 0.7 + i) * 35;
        ctx.beginPath();
        ctx.moveTo(rx, yBase - 12);
        ctx.lineTo(rx - 95, H + 20);
        ctx.stroke();
      }
      // Rising underwater bubbles
      for (let i = 0; i < 24; i++) {
        const bx = ((i * 83 + Math.sin(time * 0.9 + i) * 28) % (W - 120)) + 60;
        const speed = 28 + (i % 4) * 15;
        const span = Math.max(20, H - yBase);
        const by = H - ((time * speed + i * 53) % span);
        const br = 1.8 + (i % 3) * 1.6;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(205, 246, 255, 0.48)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.restore();

      // Surface foam crest line
      ctx.beginPath();
      for (let x = 0; x <= W; x += 20) {
        const wy = yBase + Math.sin(x * 0.016 + time * 2.6) * 5.8 + Math.cos(x * 0.032 - time * 1.9) * 2.9;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.strokeStyle = water.surgeFlash > 0.1 ? '#ff9fb0' : '#a8efff';
      ctx.lineWidth = 3.4;
      ctx.stroke();

      // Surface ripples around levers or pantograph nodes touching the waterline
      for (const lv of state.levers || []) {
        if (Math.abs(lv.y - yBase) < 38) {
          const rw = 24 + Math.sin(time * 6) * 6;
          ctx.beginPath();
          ctx.ellipse(lv.x, yBase + 1, rw, 4, 0, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(200, 248, 255, 0.5)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      // Diegetic countdown badge hugging the right waterline
      const secs = Math.max(0, Math.ceil(water.nextSurgeIn));
      const warn = secs <= 3;
      const bx = W - 268;
      const by = Math.max(85, yBase - 29);
      ctx.fillStyle = warn ? 'rgba(68, 16, 28, 0.9)' : 'rgba(8, 24, 38, 0.88)';
      this._roundRect(ctx, bx, by, 162, 22, 4);
      ctx.fill();
      ctx.strokeStyle = warn ? '#ff8ca0' : '#74d4f7';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = warn ? '#ffb5c2' : '#c6f1ff';
      ctx.font = '700 9.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`SURGE IN ${secs}s · ${Math.round(water.percent || 0)}%`, bx + 81, by + 11.5);
      ctx.restore();
    }

    /* Vertical Brass Sight-Glass Water Level Gauge along the right watch wall */
    _drawWaterSightGlass(ctx, water, W, H, time) {
      const gx = W - 88;
      const gy = 140;
      const gw = 26;
      const gh = H - 230;
      const pct = Math.max(0, Math.min(1, (water.percent || 0) / 100));
      const secs = Math.max(0, Math.ceil(water.nextSurgeIn));
      const warn = secs <= 3 || pct >= 0.78;

      ctx.save();
      // Housing shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      this._roundRect(ctx, gx - 5, gy - 14, gw + 14, gh + 32, 8);
      ctx.fill();

      // Brass frame
      const fg = ctx.createLinearGradient(gx, gy, gx + gw, gy);
      fg.addColorStop(0, '#c89b4e');
      fg.addColorStop(0.5, '#f4d996');
      fg.addColorStop(1, '#7a5520');
      this._roundRect(ctx, gx - 6, gy - 12, gw + 12, gh + 24, 7);
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.strokeStyle = warn && Math.sin(time * 8) > 0 ? '#ff8ca0' : 'rgba(255, 244, 214, 0.6)';
      ctx.lineWidth = warn ? 2.2 : 1.2;
      ctx.stroke();

      // Glass interior tube
      this._roundRect(ctx, gx, gy, gw, gh, 4);
      ctx.fillStyle = '#091824';
      ctx.fill();

      // Animated rising water column
      const fillH = Math.max(4, pct * gh);
      const fillY = gy + gh - fillH;
      const lg = ctx.createLinearGradient(gx, fillY, gx, gy + gh);
      lg.addColorStop(0, warn ? '#ff8ca0' : '#7be8ff');
      lg.addColorStop(0.18, '#26a6d1');
      lg.addColorStop(1, '#0d4a70');
      ctx.save();
      this._roundRect(ctx, gx + 1, gy + 1, gw - 2, gh - 2, 3);
      ctx.clip();
      ctx.fillStyle = lg;
      ctx.fillRect(gx, fillY, gw, fillH);
      // Meniscus wave shine
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.fillRect(gx, fillY + Math.sin(time * 4) * 1.5, gw, 2.5);
      ctx.restore();

      // Tick marks every 20% + red FLOOD line near top
      for (let i = 1; i < 5; i++) {
        const ty = gy + gh - (i / 5) * gh;
        ctx.beginPath();
        ctx.moveTo(gx, ty);
        ctx.lineTo(gx + 9, ty);
        ctx.strokeStyle = i === 4 ? '#ff7c8f' : 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = i === 4 ? 1.8 : 1;
        ctx.stroke();
      }

      // Labels
      ctx.fillStyle = '#ffe59c';
      ctx.font = '700 8px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DEPTH', gx + gw * 0.5, gy - 20);
      ctx.fillStyle = warn ? '#ff9eb0' : '#c6f1ff';
      ctx.font = '700 10px "IBM Plex Mono", monospace';
      ctx.fillText(`${Math.round(pct * 100)}%`, gx + gw * 0.5, gy + gh + 26);

      ctx.restore();
    }

    /* Diegetic Progressive Objective Tracker plaque (auto-offsets clear of Sight-Glass water tube!) */
    _drawObjectiveTracker(ctx, mtr, bonusPins, time, hasWater = false) {
      const pw = 216;
      const px = this.worldW - (hasWater ? 326 : 285);
      const py = 64;
      const rowH = 22;
      const ph = 46 + mtr.shapes.length * rowH + 22;

      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      this._roundRect(ctx, px + 3, py + 4, pw, ph, 7);
      ctx.fill();

      ctx.fillStyle = 'rgba(9, 20, 32, 0.88)';
      this._roundRect(ctx, px, py, pw, ph, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(243, 215, 150, 0.45)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      // Header + live Grade badge
      ctx.fillStyle = '#f3d796';
      ctx.font = '700 9px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('OBJECTIVES TRACKER', px + 12, py + 17);

      const grade = mtr.getGrade ? mtr.getGrade() : 'A';
      ctx.fillStyle = grade === 'S' ? '#5cf2b8' : '#ffe59c';
      ctx.textAlign = 'right';
      ctx.fillText(`GRADE ${grade}`, px + pw - 12, py + 17);

      // Overall progress bar
      const barW = pw - 24;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      this._roundRect(ctx, px + 12, py + 26, barW, 6, 3);
      ctx.fill();
      ctx.fillStyle = mtr.completed ? '#5cf2b8' : '#f3d796';
      this._roundRect(ctx, px + 12, py + 26, Math.max(4, barW * mtr.coverage), 6, 3);
      ctx.fill();

      // Per-blueprint stage checklist rows
      const romans = ['I', 'II', 'III', 'IV'];
      mtr.shapes.forEach((sh, i) => {
        const ry = py + 48 + i * rowH;
        const active = i === mtr.stageIndex && !mtr.completed;
        const done = sh.completed;
        const pct = Math.round(sh.coverage * 100);

        if (active) {
          ctx.fillStyle = `rgba(116, 212, 247, ${0.12 + Math.sin(time * 4) * 0.04})`;
          this._roundRect(ctx, px + 8, ry - 10, pw - 16, rowH - 2, 4);
          ctx.fill();
        }

        ctx.fillStyle = done ? '#5cf2b8' : active ? '#c8f1ff' : 'rgba(180, 200, 220, 0.55)';
        ctx.font = active || done ? '700 9px "IBM Plex Mono", monospace' : '500 9px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        const marker = done ? '✓' : active ? '▸' : '○';
        ctx.fillText(`${marker} ${romans[i] || i + 1}. ${sh.name}`, px + 12, ry + 3);

        ctx.textAlign = 'right';
        ctx.fillText(`${pct}%`, px + pw - 12, ry + 3);
      });

      // Live score & precision combo multiplier footer
      const fy = py + ph - 11;
      const score = mtr.getScore ? mtr.getScore(bonusPins) : 0;
      const mult = mtr.getMultiplier ? mtr.getMultiplier() : 1.0;
      ctx.fillStyle = mult > 1 ? '#5cf2b8' : 'rgba(200, 245, 226, 0.86)';
      ctx.font = '600 8.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`ACC ${mtr.accuracy}%${mult > 1 ? ` · ×${mult.toFixed(1)}` : ''}`, px + 12, fy);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffe59c';
      ctx.fillText(`${score.toLocaleString()} PTS`, px + pw - 12, fy);

      ctx.restore();
    }

    /* Unified diegetic warning beacon rendered cleanly when any hazard/surge/lock is imminent */
    _drawWarningBeacon(ctx, state, ui) {
      const alerts = [];
      if (state.water && state.water.enabled) {
        const secs = Math.max(0, Math.ceil(state.water.nextSurgeIn));
        if (secs <= 3) alerts.push({ text: `WATER SURGE ${secs}s`, color: '#ff8ca0' });
        const subCount = ['B', 'C', 'D', 'E'].filter((k) => ui.submergedNodes && ui.submergedNodes[k]).length;
        if (subCount > 0) alerts.push({ text: `${subCount} NODE${subCount > 1 ? 'S' : ''} SUBMERGED`, color: '#7be8ff' });
      }
      if (state.hazards && state.hazards.some((h) => h.phase === 'warn' || h.phase === 'slip')) {
        alerts.push({ text: 'MAINSPRING SLIP', color: '#ffae66' });
      }
      if (state.tracer && state.tracer.accuracyBlocked) {
        alerts.push({ text: `NEED ${state.tracer.minAccuracy}% ACC (C)`, color: '#ffcf70' });
      }
      if (state.masterEscapement && !state.masterEscapement.locked && state.tracer && state.tracer.completed) {
        alerts.push({ text: `SYNC SCALE ${state.masterEscapement.targetRatio.toFixed(2)}×`, color: '#ffe59c' });
      }
      if (state.timeRemaining !== null && state.timeRemaining <= 15 && state.timeRemaining > 0) {
        alerts.push({ text: `CLOCK ${Math.ceil(state.timeRemaining)}s`, color: '#ff8ca0' });
      }
      if (!alerts.length) return;

      const blink = 0.72 + Math.sin(ui.time * 10) * 0.28;
      ctx.save();
      ctx.globalAlpha = blink;
      let y = 64;
      const x = 68;
      for (const al of alerts) {
        const w = 158;
        ctx.fillStyle = 'rgba(42, 12, 20, 0.88)';
        this._roundRect(ctx, x, y, w, 22, 4);
        ctx.fill();
        ctx.strokeStyle = al.color;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = al.color;
        ctx.font = '700 9px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`⚠ ${al.text}`, x + w * 0.5, y + 11.5);
        y += 28;
      }
      ctx.restore();
    }

    /* Limited & Disappearing Safe Positioning Areas: cycles on/off with live radial countdown arc! */
    _drawSafeZones(ctx, zones, nodeA, time) {
      for (const z of zones) {
        let active = true;
        let fracLeft = 1;
        let warning = false;
        if (z.cycleDuration) {
          const ph = ((time + (z.phaseOffset || 0)) % z.cycleDuration);
          const act = z.activeDuration || z.cycleDuration * 0.6;
          active = ph < act;
          if (active) {
            fracLeft = (act - ph) / act;
            warning = (act - ph) < 1.8;
          } else {
            fracLeft = 0;
          }
        }
        const inside = active && Math.hypot(nodeA.x - z.x, nodeA.y - z.y) <= z.r;
        ctx.save();
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
        if (!active) {
          ctx.fillStyle = 'rgba(110, 130, 145, 0.03)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(120, 145, 165, 0.2)';
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 6]);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          const col = warning ? '255, 198, 96' : '92, 242, 184';
          ctx.fillStyle = inside
            ? `rgba(${col}, ${0.15 + Math.sin(time * (warning ? 12 : 4)) * 0.05})`
            : `rgba(${col}, 0.05)`;
          ctx.fill();
          ctx.strokeStyle = warning ? '#ffc660' : inside ? '#5cf2b8' : 'rgba(92, 242, 184, 0.36)';
          ctx.lineWidth = inside ? 2.2 : 1.2;
          ctx.setLineDash([5, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Radial countdown arc showing time left before zone disappears!
          if (z.cycleDuration) {
            ctx.beginPath();
            ctx.arc(z.x, z.y, z.r + 3, -Math.PI / 2, -Math.PI / 2 + fracLeft * Math.PI * 2);
            ctx.strokeStyle = warning ? '#ff9466' : 'rgba(92, 242, 184, 0.72)';
            ctx.lineWidth = 2.4;
            ctx.stroke();
          }
        }

        ctx.fillStyle = !active
          ? 'rgba(150, 175, 195, 0.38)'
          : warning
            ? '#ffd06e'
            : inside
              ? 'rgba(92, 242, 184, 0.95)'
              : 'rgba(92, 242, 184, 0.48)';
        ctx.font = '700 7.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(!active ? 'PHASED OUT' : inside ? (warning ? 'FADING!' : 'SHIELDED') : (z.label || 'SAFE'), z.x, z.y - z.r - 6);
        ctx.restore();
      }
    }

    _drawPantograph(ctx, p, ui) {
      const linkage = p.getLinkageJoints();
      const O = p.anchor;
      const A = p.nodeA;
      const out = p.getOutputNode();

      if (p.traceA && p.traceA.length > 1) {
        this._drawTraceRibbon(ctx, p.traceA, '116, 212, 247', 2.4);
        this._drawTraceRibbon(ctx, p.traceB, '243, 215, 150', 3.4);
      }

      // 2. Angular Pivot Protractor Sector & Mechanical Brass Stop-Pins around PIVOT O
      if (p.minPivotAngle !== null && p.maxPivotAngle !== null) {
        const arcR = 62;
        ctx.save();
        ctx.translate(O.x, O.y);
        ctx.beginPath();
        ctx.arc(0, 0, arcR, p.minPivotAngle, p.maxPivotAngle);
        ctx.strokeStyle = p.limitFlash > 0.05
          ? `rgba(255, 204, 102, ${0.55 + p.limitFlash * 0.45})`
          : 'rgba(243, 215, 150, 0.34)';
        ctx.lineWidth = p.limitFlash > 0.05 ? 3 : 2;
        ctx.stroke();

        const tickCount = 12;
        for (let i = 0; i <= tickCount; i++) {
          const a = p.minPivotAngle + ((p.maxPivotAngle - p.minPivotAngle) * i) / tickCount;
          const inner = i % 3 === 0 ? arcR - 9 : arcR - 5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
          ctx.lineTo(Math.cos(a) * (arcR + 2), Math.sin(a) * (arcR + 2));
          ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 232, 165, 0.65)' : 'rgba(116, 212, 247, 0.38)';
          ctx.lineWidth = i % 3 === 0 ? 1.5 : 1;
          ctx.stroke();
        }

        for (const lim of [p.minPivotAngle, p.maxPivotAngle]) {
          const sx = Math.cos(lim) * arcR;
          const sy = Math.sin(lim) * arcR;
          ctx.beginPath();
          ctx.arc(sx, sy, 4.8, 0, Math.PI * 2);
          ctx.fillStyle = p.limitFlash > 0.1 ? '#ffdf88' : '#b88836';
          ctx.fill();
          ctx.strokeStyle = '#fff3cf';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.restore();
      }

      if (linkage.pivotDeg !== undefined) {
        ctx.save();
        ctx.fillStyle = 'rgba(9, 19, 29, 0.82)';
        this._roundRect(ctx, O.x - 32, O.y - 48, 64, 16, 4);
        ctx.fill();
        ctx.strokeStyle = 'rgba(116, 212, 247, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#c8f1ff';
        ctx.font = '600 8.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`∠${linkage.pivotDeg}°`, O.x, O.y - 40);
        ctx.restore();
      }

      ctx.save();
      ctx.strokeStyle = p.ratioPulse > 0.05
        ? `rgba(243, 215, 150, ${0.35 + p.ratioPulse * 0.45})`
        : 'rgba(116, 212, 247, 0.34)';
      ctx.lineWidth = p.ratioPulse > 0.05 ? 2 : 1.3;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      if (p.ratio > 0) {
        ctx.moveTo(O.x, O.y);
        ctx.lineTo(out.x, out.y);
      } else {
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(out.x, out.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Live traveling synchronization pulse beads along collinear ray (shows linked motion A→B→C→D!)
      const startPt = p.ratio > 0 ? O : A;
      const pulseCount = p.fiveNode ? 5 : p.fourNode ? 4 : p.multiNode ? 3 : 2;
      for (let i = 0; i < pulseCount; i++) {
        const f = (ui.time * 0.9 + i / pulseCount) % 1;
        const px = startPt.x + (out.x - startPt.x) * f;
        const py = startPt.y + (out.y - startPt.y) * f;
        ctx.beginPath();
        ctx.arc(px, py, p.fourNode ? 3.2 : 2.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(195, 244, 255, ${0.28 + Math.sin(f * Math.PI) * 0.55})`;
        ctx.fill();
      }

      // Live scale ratio badge hovering near the midpoint of the projection ray (+ calibration cue!)
      const midX = (A.x + out.x) * 0.5;
      const midY = (A.y + out.y) * 0.5 - 14;
      const offScale = Math.abs(Math.abs(p.ratio) - Math.abs(p.defaultRatio)) > 0.14;
      const badgeTxt = offScale
        ? `×${Math.abs(p.ratio).toFixed(2)} → ${Math.abs(p.defaultRatio).toFixed(2)}`
        : `×${Math.abs(p.ratio).toFixed(2)}`;
      const bw = offScale ? 96 : 48;
      ctx.fillStyle = offScale ? 'rgba(58, 36, 10, 0.88)' : 'rgba(9, 19, 29, 0.8)';
      this._roundRect(ctx, midX - bw * 0.5, midY - 9, bw, 18, 4);
      ctx.fill();
      ctx.strokeStyle = offScale ? '#ffd06e' : p.ratioPulse > 0.05 ? '#ffe291' : 'rgba(243, 215, 150, 0.42)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = offScale ? '#ffe79e' : p.ratioPulse > 0.05 ? '#fff1be' : '#f3d796';
      ctx.font = '600 9.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeTxt, midX, midY + 0.5);
      ctx.restore();

      for (const bar of linkage.bars) {
        this._drawLinkageBar(ctx, bar.p1, bar.p2, bar.width, bar.role, bar.hasRuler);
      }
      if (linkage.collars) {
        for (const col of linkage.collars) {
          this._drawSlidingCollar(ctx, col, p.ratioPulse);
        }
      }
      for (const pvObj of linkage.pivots) {
        const pv = pvObj.pt || pvObj;
        const kind = pvObj.kind || 'elbow';
        this._drawPivotJoint(ctx, pv, kind);
      }
      if (p.lastBump) {
        const b = p.lastBump;
        ctx.save();
        const r = 10 + (1 - b.life) * 26;
        ctx.beginPath();
        ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 224, 140, ${b.life * 0.85})`;
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.restore();
      }

      const fb = ui.feedbackState || 'idle';
      const sub = ui.submergedNodes || {};
      this._drawPalletNode(ctx, p.getPalletSegment('A'), 'A', ui.activeNode === 'A', ui.hoverNode === 'A', p.pulseA, ui.time, fb, false, !!sub.A);
      this._drawPalletNode(ctx, p.getPalletSegment('B'), 'B', ui.activeNode === 'B', ui.hoverNode === 'B', p.pulseB, ui.time, p.multiNode ? 'idle' : fb, p.multiNode, !!sub.B);
      if (p.multiNode) {
        this._drawPalletNode(ctx, p.getPalletSegment('C'), 'C', ui.activeNode === 'C', ui.hoverNode === 'C', p.pulseC, ui.time, p.fourNode ? 'idle' : fb, p.fourNode, !!sub.C);
      }
      if (p.fourNode) {
        this._drawPalletNode(ctx, p.getPalletSegment('D'), 'D', ui.activeNode === 'D', ui.hoverNode === 'D', p.pulseD, ui.time, p.fiveNode ? 'idle' : fb, p.fiveNode, !!sub.D);
      }
      if (p.fiveNode) {
        this._drawPalletNode(ctx, p.getPalletSegment('E'), 'E', ui.activeNode === 'E', ui.hoverNode === 'E', p.pulseE, ui.time, fb, false, !!sub.E);
      }
    }

    _drawTraceRibbon(ctx, pts, rgb, maxWidth) {
      if (pts.length < 2) return;
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < pts.length - 1; i++) {
        const t = i / (pts.length - 1);
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
        ctx.strokeStyle = `rgba(${rgb}, ${t * 0.55})`;
        ctx.lineWidth = 0.8 + t * maxWidth;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawSlidingCollar(ctx, col, pulse) {
      const dx = col.barEnd.x - col.barStart.x;
      const dy = col.barEnd.y - col.barStart.y;
      const ang = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(col.pt.x, col.pt.y);
      ctx.rotate(ang);

      // Collar housing shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
      this._roundRect(ctx, -12, -10, 26, 22, 4);
      ctx.fill();

      // Machined brass clamping sleeve
      const g = ctx.createLinearGradient(0, -10, 0, 10);
      g.addColorStop(0, pulse > 0.1 ? '#fff0b8' : '#f2d58e');
      g.addColorStop(0.5, '#b68535');
      g.addColorStop(1, '#583b14');
      this._roundRect(ctx, -13, -10, 26, 20, 4);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = pulse > 0.1 ? '#ffffff' : 'rgba(255, 244, 210, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Knurled locking thumbscrew protruding off side of collar
      ctx.fillStyle = '#d4a652';
      ctx.fillRect(-3, -17, 6, 7);
      ctx.fillStyle = '#fae5ae';
      this._roundRect(ctx, -6, -21, 12, 5, 2);
      ctx.fill();
      ctx.strokeStyle = '#5c3e14';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      if (col.label) {
        ctx.fillStyle = '#241606';
        ctx.font = '700 6.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(col.label, 0, 0.5);
      }

      ctx.restore();
    }

    _drawPivotJoint(ctx, pv, kind) {
      const isAnchor = kind === 'anchor';
      const pr = isAnchor ? 16 : kind === 'elbow' ? 9.5 : 7;

      // Grounded cast shadow
      ctx.beginPath();
      ctx.arc(pv.x + 2, pv.y + 4, pr + (isAnchor ? 5 : 0), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.fill();

      // Bolted flange mounting plate for fixed Anchor Pivot O
      if (isAnchor) {
        ctx.beginPath();
        ctx.arc(pv.x, pv.y, pr + 6, 0, Math.PI * 2);
        const fg = ctx.createRadialGradient(pv.x - 5, pv.y - 5, 2, pv.x, pv.y, pr + 6);
        fg.addColorStop(0, '#6a8ba8');
        fg.addColorStop(1, '#1d3247');
        ctx.fillStyle = fg;
        ctx.fill();
        ctx.strokeStyle = '#f3d796';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // 4 tiny mounting bolts on flange ring
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          const bx = pv.x + Math.cos(a) * (pr + 2);
          const by = pv.y + Math.sin(a) * (pr + 2);
          ctx.beginPath();
          ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = '#f3d796';
          ctx.fill();
        }
      }

      // Outer stepped brass washer
      const pg = ctx.createRadialGradient(pv.x - 3, pv.y - 3, 1, pv.x, pv.y, pr);
      pg.addColorStop(0, '#fce9b8');
      pg.addColorStop(0.65, '#b88836');
      pg.addColorStop(1, '#5d3e14');
      ctx.beginPath();
      ctx.arc(pv.x, pv.y, pr, 0, Math.PI * 2);
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 246, 218, 0.6)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Inner steel bushing + ruby cap jewel
      if (isAnchor || kind === 'elbow') {
        const innerR = pr * 0.45;
        const jg = ctx.createRadialGradient(pv.x - 1.5, pv.y - 1.5, 0.5, pv.x, pv.y, innerR);
        jg.addColorStop(0, '#ffb4c6');
        jg.addColorStop(0.5, '#e0335d');
        jg.addColorStop(1, '#680822');
        ctx.beginPath();
        ctx.arc(pv.x, pv.y, innerR, 0, Math.PI * 2);
        ctx.fillStyle = jg;
        ctx.fill();
      } else {
        // Slotted steel retaining pin on collar pivot
        ctx.beginPath();
        ctx.arc(pv.x, pv.y, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = '#7ea3c2';
        ctx.fill();
        ctx.strokeStyle = '#182b3d';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pv.x - 2.6, pv.y - 1.2);
        ctx.lineTo(pv.x + 2.6, pv.y + 1.2);
        ctx.stroke();
      }

      if (isAnchor) {
        ctx.fillStyle = 'rgba(243, 215, 150, 0.88)';
        ctx.font = '600 9px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PIVOT O', pv.x, pv.y - 28);
      }
    }

    _drawLinkageBar(ctx, p1, p2, width, role, hasRuler) {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);

      ctx.save();
      ctx.translate(p1.x, p1.y);
      ctx.rotate(ang);

      // Recessed shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      this._roundRect(ctx, -width * 0.5 + 2, -width * 0.5 + 5, len + width, width, width * 0.5);
      ctx.fill();

      // Bar gradient
      const grad = ctx.createLinearGradient(0, -width * 0.5, 0, width * 0.5);
      if (role === 'primary') {
        grad.addColorStop(0, '#f3d997');
        grad.addColorStop(0.5, '#be8f3e');
        grad.addColorStop(1, '#5d3e15');
      } else if (role === 'tie') {
        grad.addColorStop(0, '#9bd2f2');
        grad.addColorStop(1, '#264f6d');
      } else if (role === 'relay') {
        grad.addColorStop(0, '#c8b8f5');
        grad.addColorStop(0.5, '#6e5ca8');
        grad.addColorStop(1, '#312654');
      } else if (role === 'relay2') {
        grad.addColorStop(0, '#f4bc9e');
        grad.addColorStop(0.5, '#a86545');
        grad.addColorStop(1, '#4f2a19');
      } else if (role === 'relay3') {
        grad.addColorStop(0, '#9ff2d8');
        grad.addColorStop(0.5, '#3b8f7a');
        grad.addColorStop(1, '#19473b');
      } else {
        grad.addColorStop(0, '#b3cee5');
        grad.addColorStop(0.5, '#5b7c98');
        grad.addColorStop(1, '#263c50');
      }
      this._roundRect(ctx, -width * 0.5, -width * 0.5, len + width, width, width * 0.5);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 245, 218, 0.38)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Central milled guide slot along bars
      if (role !== 'tie' && len > 46) {
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(len - 16, 0);
        ctx.strokeStyle = 'rgba(10, 20, 30, 0.42)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }

      // Calibrated vernier scale ruler ticks along primary pantograph arms!
      if (hasRuler && len > 70) {
        ctx.strokeStyle = 'rgba(42, 26, 8, 0.55)';
        ctx.lineWidth = 1;
        for (let rx = 24; rx < len - 22; rx += 14) {
          const major = ((rx - 24) / 14) % 3 === 0;
          ctx.beginPath();
          ctx.moveTo(rx, -width * 0.44);
          ctx.lineTo(rx, -width * 0.44 + (major ? 4.5 : 2.6));
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    /* Giant Master Escapement Wheel + Rocking Anchor Fork + 5-Node Sync Ring (Level 5 Finale!) */
    _drawMasterEscapement(ctx, me, time) {
      ctx.save();
      ctx.translate(me.x, me.y);

      // Radiant golden aura (flares emerald-gold once all 5 nodes synchronize!)
      const auraR = me.r + (me.locked ? 68 : 42);
      const aura = ctx.createRadialGradient(0, 0, me.r * 0.25, 0, 0, auraR);
      if (me.locked) {
        aura.addColorStop(0, 'rgba(92, 242, 184, 0.34)');
        aura.addColorStop(0.5, 'rgba(255, 224, 130, 0.22)');
        aura.addColorStop(1, 'rgba(255, 224, 130, 0)');
      } else {
        aura.addColorStop(0, 'rgba(243, 215, 150, 0.22)');
        aura.addColorStop(1, 'rgba(243, 215, 150, 0)');
      }
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fillStyle = aura;
      ctx.fill();

      // Rotating scalloped golden escapement wheel (28 club teeth!)
      ctx.save();
      ctx.rotate(me.wheelAngle);
      const outer = me.r + 12;
      const inner = me.r - 8;
      ctx.beginPath();
      for (let i = 0; i < me.teeth; i++) {
        const a0 = (i / me.teeth) * Math.PI * 2;
        const a1 = a0 + (Math.PI * 2) / me.teeth * 0.22;
        const a2 = a0 + (Math.PI * 2) / me.teeth * 0.45;
        if (i === 0) ctx.moveTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
        else ctx.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
        ctx.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
        ctx.lineTo(Math.cos(a2) * outer, Math.sin(a2) * outer);
      }
      ctx.closePath();
      const wg = ctx.createRadialGradient(-25, -25, 16, 0, 0, outer);
      wg.addColorStop(0, 'rgba(255, 240, 190, 0.65)');
      wg.addColorStop(0.65, 'rgba(196, 146, 56, 0.48)');
      wg.addColorStop(1, 'rgba(98, 66, 18, 0.4)');
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.strokeStyle = me.locked ? '#5cf2b8' : 'rgba(255, 229, 148, 0.65)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Hollow spoked inner cathedral rings
      ctx.beginPath();
      ctx.arc(0, 0, me.r * 0.72, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 234, 175, 0.42)';
      ctx.lineWidth = 2;
      ctx.stroke();
      for (let s = 0; s < 5; s++) {
        const sa = (s / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(sa) * 38, Math.sin(sa) * 38);
        ctx.lineTo(Math.cos(sa) * me.r * 0.72, Math.sin(sa) * me.r * 0.72);
        ctx.strokeStyle = 'rgba(243, 215, 150, 0.35)';
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      ctx.restore();

      // Rocking Blued-Steel & Ruby Anchor Escapement Fork above the wheel!
      ctx.save();
      ctx.translate(0, -me.r * 0.92);
      ctx.rotate(me.forkAngle);
      ctx.strokeStyle = '#9bd2f2';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-46, 26);
      ctx.lineTo(0, -10);
      ctx.lineTo(46, 26);
      ctx.stroke();
      for (const sx of [-46, 46]) {
        ctx.beginPath();
        ctx.arc(sx, 26, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = '#e6335e';
        ctx.fill();
        ctx.strokeStyle = '#ffe59c';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, -10, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#f3d796';
      ctx.fill();
      ctx.restore();

      // 5-Node Synchronization Engagement Receptors around hub (A, B, C, D, E!)
      const labels = ['A', 'B', 'C', 'D', 'E'];
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
        const rx = Math.cos(a) * 58;
        const ry = Math.sin(a) * 58;
        const lit = me.locked || i < me.syncedCount;
        ctx.beginPath();
        ctx.arc(rx, ry, 10.5, 0, Math.PI * 2);
        ctx.fillStyle = lit ? '#5cf2b8' : 'rgba(18, 30, 44, 0.85)';
        ctx.fill();
        ctx.strokeStyle = lit ? '#eafff5' : 'rgba(243, 215, 150, 0.55)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = lit ? '#072219' : '#f3d796';
        ctx.font = '700 9px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(labels[i], rx, ry + 0.5);
      }

      // Center ruby staff hub & live 0/5 -> 5/5 sync status
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(24, 16, 6, 0.88)';
      ctx.fill();
      ctx.strokeStyle = me.locked ? '#5cf2b8' : '#f3d796';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.fillStyle = me.locked ? '#5cf2b8' : '#ffe59c';
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(me.locked ? 'SYNCED' : `${me.syncedCount}/5`, 0, -4);

      ctx.fillStyle = 'rgba(243, 215, 150, 0.78)';
      ctx.font = '600 7px "IBM Plex Mono", monospace';
      ctx.fillText('MASTER ESC.', 0, 10);

      // Progress ring around hub
      if (me.syncCharge > 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 36, -Math.PI / 2, -Math.PI / 2 + me.syncCharge * Math.PI * 2);
        ctx.strokeStyle = me.locked ? '#5cf2b8' : '#ffe59c';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();
    }

    /* Giant swinging cathedral clock pendulum silhouette drifting behind the gears */
    _drawPendulumBackdrop(ctx, W, H, time) {
      const px = W * 0.5;
      const py = 40;
      const rodLen = H * 0.78;
      const swing = Math.sin(time * 1.15) * 0.24;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(swing);
      ctx.globalAlpha = 0.22;

      ctx.fillStyle = '#c89b4e';
      ctx.fillRect(-7, 0, 14, rodLen);

      const bg = ctx.createRadialGradient(-22, rodLen - 22, 8, 0, rodLen, 86);
      bg.addColorStop(0, '#ffecba');
      bg.addColorStop(0.55, '#bd8c3b');
      bg.addColorStop(1, '#4c3210');
      ctx.beginPath();
      ctx.arc(0, rodLen, 84, 0, Math.PI * 2);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = '#ffe59c';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, rodLen, 54, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    }

    _drawPalletNode(ctx, seg, which, isActive, isHover, pulse, time, feedbackState = 'idle', isRelay = false, isSubmerged = false) {
      const isA = which === 'A';
      const isC = which === 'C';
      const isD = which === 'D';
      const isE = which === 'E';
      const isOut = isE || (isD && !isRelay) || (isC && !isRelay) || (!isA && !isRelay && !isC && !isD && !isE);
      const fbAccent =
        feedbackState === 'perfect' ? '#5cf2b8' : feedbackState === 'off' ? '#ff7c8f' : null;
      const baseAccent = isSubmerged
        ? '#5fa7c9'
        : isA
          ? '#74d4f7'
          : isRelay && isD
            ? '#7cead0'
            : isRelay && isC
              ? '#f2a882'
              : isRelay
                ? '#bfa8ff'
                : isE
                  ? '#ffe680'
                  : '#f3d796';
      const baseRgb = isSubmerged
        ? '95, 167, 201'
        : isA
          ? '116, 212, 247'
          : isRelay && isD
            ? '124, 234, 208'
            : isRelay && isC
              ? '242, 168, 130'
              : isRelay
                ? '191, 168, 255'
                : isE
                  ? '255, 230, 128'
                  : '243, 215, 150';
      const accent = !isSubmerged && fbAccent && (isActive || isOut) ? fbAccent : baseAccent;
      const accentRgb =
        !isSubmerged && feedbackState === 'perfect' && isOut
          ? '92, 242, 184'
          : !isSubmerged && feedbackState === 'off' && isOut
            ? '255, 124, 143'
            : baseRgb;

      ctx.save();
      ctx.translate(seg.cx, seg.cy);
      ctx.rotate(seg.angle);

      // Blade shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
      this._roundRect(ctx, -seg.len * 0.5 + 3, -seg.r + 5, seg.len, seg.r * 2, seg.r);
      ctx.fill();

      // Pulse glow on ball hit or Escapement Impulse Tick
      if (pulse > 0.02 || isActive) {
        const glowAlpha = Math.max(pulse * 0.55, isActive ? 0.16 + Math.sin(time * 4) * 0.05 : 0);
        ctx.strokeStyle = `rgba(${accentRgb}, ${glowAlpha})`;
        ctx.lineWidth = 6 + pulse * 8;
        this._roundRect(ctx, -seg.len * 0.5 - 2, -seg.r - 2, seg.len + 4, seg.r * 2 + 4, seg.r + 2);
        ctx.stroke();
      }

      // Escapement pallet blade body
      const bGrad = ctx.createLinearGradient(0, -seg.r, 0, seg.r);
      if (isA) {
        bGrad.addColorStop(0, '#c6edff');
        bGrad.addColorStop(0.5, '#478cb0');
        bGrad.addColorStop(1, '#1d455c');
      } else {
        bGrad.addColorStop(0, '#ffecba');
        bGrad.addColorStop(0.5, '#cfa049');
        bGrad.addColorStop(1, '#6f4e1a');
      }
      this._roundRect(ctx, -seg.len * 0.5, -seg.r, seg.len, seg.r * 2, seg.r);
      ctx.fillStyle = bGrad;
      ctx.fill();
      ctx.strokeStyle = isActive || isHover ? '#ffffff' : 'rgba(255, 250, 232, 0.65)';
      ctx.lineWidth = isActive ? 2 : 1.3;
      ctx.stroke();

      // Ruby pallet stone caps on both tips!
      const tipX = seg.len * 0.5 - seg.r * 0.9;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(sgn * tipX, 0, seg.r * 0.58, 0, Math.PI * 2);
        ctx.fillStyle = '#e6335e';
        ctx.fill();
      }

      ctx.restore();

      // Interactive draggable Node Handle Ring
      ctx.save();
      ctx.translate(seg.cx, seg.cy);
      const handleR = isHover ? 20 : isActive ? 17 : 14;
      ctx.beginPath();
      ctx.arc(0, 0, handleR + 5, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${accentRgb}, ${isActive ? 0.72 : isHover ? 0.55 : 0.25})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#0e1d2c';
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(which, 0, 0.5);

      if (isSubmerged) {
        ctx.fillStyle = 'rgba(8, 30, 46, 0.9)';
        this._roundRect(ctx, -28, 18, 56, 15, 3);
        ctx.fill();
        ctx.strokeStyle = '#6ec2e6';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#a8e8ff';
        ctx.font = '700 7.5px "IBM Plex Mono", monospace';
        ctx.fillText('LOCKED', 0, 26);
      }
      ctx.restore();
    }

    _drawTrajectory(ctx, pts, time) {
      ctx.save();
      for (let i = 1; i < pts.length; i++) {
        const t = i / pts.length;
        const alpha = (1 - t) * 0.78;
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, 2.2 + (1 - t) * 1.4, 0, Math.PI * 2);
        const pulse = (i - Math.floor(time * 18)) % 6 === 0 ? 1 : 0.72;
        ctx.fillStyle = `rgba(116, 212, 247, ${alpha * pulse})`;
        ctx.fill();
      }
      ctx.restore();
    }

    _drawHintArrow(ctx, hint, time) {
      const { x1, y1, x2, y2, label } = hint;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const ang = Math.atan2(dy, dx);
      const bob = Math.sin(time * 4) * 5;
      const tx = x2 + Math.cos(ang) * bob;
      const ty = y2 + Math.sin(ang) * bob;

      ctx.save();
      ctx.strokeStyle = 'rgba(116, 212, 247, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.translate(tx, ty);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-11, -7);
      ctx.lineTo(0, 0);
      ctx.lineTo(-11, 7);
      ctx.stroke();
      ctx.restore();

      if (label) {
        ctx.save();
        ctx.fillStyle = 'rgba(9, 19, 29, 0.82)';
        const lx = x2 - 48;
        const ly = y2 + 34;
        this._roundRect(ctx, lx, ly - 11, 96, 22, 4);
        ctx.fill();
        ctx.strokeStyle = 'rgba(116, 212, 247, 0.65)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#c8f1ff';
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, lx + 48, ly + 0.5);
        ctx.restore();
      }
    }

    _drawBallTrail(ctx, trail) {
      if (!trail || trail.length < 2) return;
      ctx.save();
      for (let i = 0; i < trail.length - 1; i++) {
        const t = i / trail.length;
        ctx.beginPath();
        ctx.moveTo(trail[i].x, trail[i].y);
        ctx.lineTo(trail[i + 1].x, trail[i + 1].y);
        ctx.strokeStyle = `rgba(243, 215, 150, ${t * 0.42})`;
        ctx.lineWidth = t * 10;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawBall(ctx, ball) {
      ctx.save();
      ctx.translate(ball.x, ball.y);

      // Shadow
      ctx.beginPath();
      ctx.arc(3, 5, ball.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.fill();

      // Polished brass & steel Balance Sphere
      const grad = ctx.createRadialGradient(-ball.r * 0.35, -ball.r * 0.35, 2, 0, 0, ball.r);
      grad.addColorStop(0, '#fff7dc');
      grad.addColorStop(0.32, '#f0ce7f');
      grad.addColorStop(0.75, '#b6802b');
      grad.addColorStop(1, '#58380f');
      ctx.beginPath();
      ctx.arc(0, 0, ball.r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Spinning engraved balance cross so rotation is unmistakably readable!
      ctx.save();
      ctx.rotate(ball.angle);
      ctx.strokeStyle = 'rgba(65, 42, 12, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, ball.r * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-ball.r * 0.72, 0);
      ctx.lineTo(ball.r * 0.72, 0);
      ctx.stroke();
      ctx.restore();

      // Specular glint
      ctx.beginPath();
      ctx.arc(-ball.r * 0.32, -ball.r * 0.34, ball.r * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 240, 200, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, ball.r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    _drawParticles(ctx, particles) {
      if (!particles) return;
      for (const pt of particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }
  }

  window.HorologyRenderer = HorologyRenderer;
})();
