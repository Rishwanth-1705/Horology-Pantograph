/* Sub-stepped 2D horology physics engine (DOM-free for headless verification) */
(function (global) {
  const WORLD_W = 1280;
  const WORLD_H = 720;
  const GRAVITY = 560; // px/s^2
  const SUBSTEPS = 6;
  const AIR_DRAG = 0.06;
  const MAX_SPEED = 1150;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /* Closest point on oriented rounded rectangle (wall) */
  function collideCircleOBB(ball, wall, events, tag) {
    const angle = wall.angle || 0;
    const cos = Math.cos(-angle);
    const sin = Math.sin(-angle);
    const dx = ball.x - wall.x;
    const dy = ball.y - wall.y;
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;

    const hw = wall.w * 0.5;
    const hh = wall.h * 0.5;
    const cx = clamp(lx, -hw, hw);
    const cy = clamp(ly, -hh, hh);

    let ndx = lx - cx;
    let ndy = ly - cy;
    let distSq = ndx * ndx + ndy * ndy;

    let lnx = 0;
    let lny = 0;
    let pen = 0;

    if (distSq > 0.000001) {
      const dist = Math.sqrt(distSq);
      if (dist >= ball.r) return false;
      lnx = ndx / dist;
      lny = ndy / dist;
      pen = ball.r - dist;
    } else {
      // Ball center inside box — push along shallowest axis
      const px = hw - Math.abs(lx);
      const py = hh - Math.abs(ly);
      if (px < py) {
        lnx = lx < 0 ? -1 : 1;
        lny = 0;
        pen = px + ball.r;
      } else {
        lnx = 0;
        lny = ly < 0 ? -1 : 1;
        pen = py + ball.r;
      }
    }

    // Rotate normal back to world space
    const wcos = Math.cos(angle);
    const wsin = Math.sin(angle);
    const nx = lnx * wcos - lny * wsin;
    const ny = lnx * wsin + lny * wcos;

    ball.x += nx * pen;
    ball.y += ny * pen;

    const vn = ball.vx * nx + ball.vy * ny;
    if (vn < 0) {
      const rest = wall.restitution !== undefined ? wall.restitution : 0.62;
      const effRest = Math.abs(vn) < 55 ? 0.08 : rest;
      ball.vx -= (1 + effRest) * vn * nx;
      ball.vy -= (1 + effRest) * vn * ny;

      // Tangential rolling friction
      const tx = -ny;
      const ty = nx;
      const vt = ball.vx * tx + ball.vy * ty;
      const fric = wall.friction !== undefined ? wall.friction : 0.015;
      ball.vx -= vt * fric * tx;
      ball.vy -= vt * fric * ty;
      ball.spin = (vt / ball.r) * 0.65;

      if (events && Math.abs(vn) > 70) {
        events.push({
          type: tag || 'wall',
          x: ball.x - nx * ball.r,
          y: ball.y - ny * ball.r,
          intensity: clamp(Math.abs(vn) / 620, 0.15, 1),
        });
      }
    }
    return true;
  }

  /* Circle vs moving capsule blade (escapement pallet) */
  function collideCircleCapsule(ball, seg, restitution, events, which) {
    const vx = seg.x2 - seg.x1;
    const vy = seg.y2 - seg.y1;
    const lenSq = vx * vx + vy * vy || 1;
    const t = clamp(((ball.x - seg.x1) * vx + (ball.y - seg.y1) * vy) / lenSq, 0, 1);
    const cx = seg.x1 + t * vx;
    const cy = seg.y1 + t * vy;

    const dx = ball.x - cx;
    const dy = ball.y - cy;
    const dist = Math.hypot(dx, dy);
    const minDist = ball.r + seg.r;

    if (dist >= minDist) return false;

    let nx, ny;
    if (dist > 0.0001) {
      nx = dx / dist;
      ny = dy / dist;
    } else {
      nx = -Math.sin(seg.angle);
      ny = Math.cos(seg.angle);
    }

    const pen = minDist - dist;
    ball.x += nx * pen;
    ball.y += ny * pen;

    const svx = seg.vel ? seg.vel.x : 0;
    const svy = seg.vel ? seg.vel.y : 0;
    const rvx = ball.vx - svx;
    const rvy = ball.vy - svy;
    const rvn = rvx * nx + rvy * ny;

    if (rvn < 0) {
      const rest = Math.abs(rvn) < 55 ? 0.15 : restitution;
      const impulse = -(1 + rest) * rvn;
      ball.vx += impulse * nx;
      ball.vy += impulse * ny;

      // Slight ruby pallet smoothness (low friction)
      const tx = -ny;
      const ty = nx;
      const rvt = rvx * tx + rvy * ty;
      ball.vx -= rvt * 0.012 * tx;
      ball.vy -= rvt * 0.012 * ty;
      ball.spin = rvt / ball.r;

      if (events && Math.abs(rvn) > 45) {
        events.push({
          type: 'pallet',
          which,
          x: cx + nx * seg.r,
          y: cy + ny * seg.r,
          intensity: clamp(Math.abs(rvn) / 520, 0.2, 1),
        });
      }
    }
    return true;
  }

  /* Circle vs powered / idle horology gear (smooth tooth carry + bounce) */
  function collideCircleGear(ball, gear, events) {
    const dx = ball.x - gear.x;
    const dy = ball.y - gear.y;
    const dist = Math.hypot(dx, dy);
    const effectiveR = gear.r;
    const minDist = ball.r + effectiveR;

    if (dist >= minDist) return false;
    const nx = dist > 0.0001 ? dx / dist : 0;
    const ny = dist > 0.0001 ? dy / dist : -1;
    const pen = minDist - dist;

    ball.x += nx * pen;
    ball.y += ny * pen;

    // Tangential rim velocity (ω × r)
    const rimSpeed = gear.omega * effectiveR;
    const tx = -ny;
    const ty = nx;
    const gvx = tx * rimSpeed;
    const gvy = ty * rimSpeed;

    const rvx = ball.vx - gvx;
    const rvy = ball.vy - gvy;
    const rvn = rvx * nx + rvy * ny;

    if (rvn < 0) {
      const rest = gear.restitution !== undefined ? gear.restitution : 0.42;
      const effRest = Math.abs(rvn) < 70 ? 0.08 : rest;
      ball.vx -= (1 + effRest) * rvn * nx;
      ball.vy -= (1 + effRest) * rvn * ny;

      if (events && Math.abs(rvn) > 85) {
        events.push({
          type: 'gear',
          x: gear.x + nx * effectiveR,
          y: gear.y + ny * effectiveR,
          intensity: clamp(Math.abs(rvn) / 580, 0.18, 1),
        });
      }
    }

    // Smooth tooth-grip transfer along rotating gear rim
    const rvt = (ball.vx - gvx) * tx + (ball.vy - gvy) * ty;
    const grip = gear.grip !== undefined ? gear.grip : (Math.abs(gear.omega) > 0.05 ? 0.24 : 0.04);
    ball.vx -= rvt * grip * tx;
    ball.vy -= rvt * grip * ty;

    // Slight radial tooth lift on powered gears so the ball rolls over the crown smoothly
    if (Math.abs(gear.omega) > 0.2) {
      const toothBoost = gear.launchBoost || 0;
      if (toothBoost > 0) {
        ball.vx += (tx * Math.sign(gear.omega)) * toothBoost * 0.045;
        ball.vy += (ty * Math.sign(gear.omega)) * toothBoost * 0.045;
      }
      ball.spin = -gear.omega * 2.2;
    }

    return true;
  }

  /* Circle vs Coiled Hairspring elastic bumper */
  function collideCircleSpring(ball, spring, events) {
    const dx = ball.x - spring.x;
    const dy = ball.y - spring.y;
    const dist = Math.hypot(dx, dy);
    const minDist = ball.r + spring.r;
    if (dist >= minDist) return false;

    const nx = dist > 0.0001 ? dx / dist : 0;
    const ny = dist > 0.0001 ? dy / dist : -1;
    ball.x += nx * (minDist - dist);
    ball.y += ny * (minDist - dist);

    // Elastic launch: either along contact normal or directed boost vector if specified
    const power = spring.power || 680;
    if (spring.dirAngle !== undefined) {
      const bx = Math.cos(spring.dirAngle);
      const by = Math.sin(spring.dirAngle);
      ball.vx = bx * power * 0.72 + nx * power * 0.28;
      ball.vy = by * power * 0.72 + ny * power * 0.28;
    } else {
      const vn = ball.vx * nx + ball.vy * ny;
      const bounceSpeed = Math.max(power, Math.abs(vn) * 1.18);
      const tx = -ny;
      const ty = nx;
      const vt = ball.vx * tx + ball.vy * ty;
      ball.vx = nx * bounceSpeed + tx * vt * 0.45;
      ball.vy = ny * bounceSpeed + ty * vt * 0.45;
    }

    spring.bounceAnim = 1.0;
    if (events) {
      events.push({
        type: 'spring',
        x: spring.x + nx * spring.r,
        y: spring.y + ny * spring.r,
        intensity: 1,
      });
    }
    return true;
  }

  function stepWorld(state, dt) {
    const events = [];
    const safeDt = Math.min(dt, 0.04);
    const subDt = safeDt / SUBSTEPS;

    // Advance animated & translating (planetary) gears, springs, gates continuously
    state.simClock = (state.simClock || 0) + safeDt;
    for (let i = 0; i < state.gears.length; i++) {
      const g = state.gears[i];
      g.angle += g.omega * safeDt;
      if (g.moveX || g.moveY) {
        if (g.baseX === undefined) g.baseX = g.x;
        if (g.baseY === undefined) g.baseY = g.y;
        const osc = Math.sin(state.simClock * (g.moveSpeed || 0.85) + (g.movePhase || 0));
        g.x = g.baseX + (g.moveX || 0) * osc;
        g.y = g.baseY + (g.moveY || 0) * osc;
      }
    }
    for (let i = 0; i < state.springs.length; i++) {
      const sp = state.springs[i];
      sp.bounceAnim = Math.max(0, (sp.bounceAnim || 0) - safeDt * 3.8);
    }
    for (let i = 0; i < state.gates.length; i++) {
      const gate = state.gates[i];
      const target = gate.open ? 1 : 0;
      gate.openProgress += (target - gate.openProgress) * Math.min(1, safeDt * 8.5);
      // Compute active position along slide vector
      const sx = gate.slideX || 0;
      const sy = gate.slideY !== undefined ? gate.slideY : -gate.h;
      gate.x = gate.closedX + sx * gate.openProgress;
      gate.y = gate.closedY + sy * gate.openProgress;
    }

    // Pallet-activated detent switches work even before ball release!
    for (let i = 0; i < state.detents.length; i++) {
      const det = state.detents[i];
      det.pulse = (det.pulse || 0) + safeDt * 3.5;
      if (!det.triggered && det.acceptsPallet) {
        const p = state.pantograph;
        const nodes = [p.nodeA, p.nodeB];
        if (p.multiNode) nodes.push(p.nodeC);
        if (p.fourNode) nodes.push(p.nodeD);
        if (p.fiveNode) nodes.push(p.nodeE);
        const hitR = det.r + p.palletRadius + 18;
        if (nodes.some((n) => Math.hypot(n.x - det.x, n.y - det.y) <= hitR)) {
          det.triggered = true;
          det.pressAnim = 1;
          for (const gId of det.gateIds || []) {
            const gate = state.gates.find((g) => g.id === gId);
            if (gate) gate.open = true;
          }
          events.push({ type: 'detent', x: det.x, y: det.y, id: det.id });
        }
      }
      if (det.pressAnim > 0) det.pressAnim = Math.max(0, det.pressAnim - safeDt * 3);
    }

    const ball = state.ball;
    if (!ball.launched || ball.captured) {
      return events;
    }

    state.flightTime += safeDt;

    for (let s = 0; s < SUBSTEPS; s++) {
      // Gravity & subtle air drag
      ball.vy += GRAVITY * subDt;
      const dragFactor = Math.max(0, 1 - AIR_DRAG * subDt);
      ball.vx *= dragFactor;
      ball.vy *= dragFactor;

      // Clamp runaway speed
      const spd = Math.hypot(ball.vx, ball.vy);
      if (spd > MAX_SPEED) {
        ball.vx = (ball.vx / spd) * MAX_SPEED;
        ball.vy = (ball.vy / spd) * MAX_SPEED;
      }

      ball.x += ball.vx * subDt;
      ball.y += ball.vy * subDt;
      ball.angle += ball.spin * subDt;

      // Arena bezel outer walls (subtle safety frame respecting per-level worldSize)
      const wW = state.worldW || WORLD_W;
      const wH = state.worldH || WORLD_H;
      if (ball.x - ball.r < 48) {
        ball.x = 48 + ball.r;
        ball.vx = Math.abs(ball.vx) * 0.58;
      } else if (ball.x + ball.r > wW - 48) {
        ball.x = wW - 48 - ball.r;
        ball.vx = -Math.abs(ball.vx) * 0.58;
      }
      if (ball.y - ball.r < 48) {
        ball.y = 48 + ball.r;
        ball.vy = Math.abs(ball.vy) * 0.55;
      }

      // Giant brass walls
      for (let i = 0; i < state.walls.length; i++) {
        collideCircleOBB(ball, state.walls[i], events, 'wall');
      }

      // Retractable brass gates (only collide when mostly closed)
      for (let i = 0; i < state.gates.length; i++) {
        const gate = state.gates[i];
        if (gate.openProgress < 0.88) {
          collideCircleOBB(ball, gate, events, 'gate');
        }
      }

      // Pantograph pallet blades (Node A, Node B, and Node C on multi-node levels)
      const segA = state.pantograph.getPalletSegment('A');
      const segB = state.pantograph.getPalletSegment('B');
      if (collideCircleCapsule(ball, segA, 0.78, events, 'A')) {
        state.pantograph.pulseA = 1;
      }
      if (collideCircleCapsule(ball, segB, 0.82, events, 'B')) {
        state.pantograph.pulseB = 1;
      }
      if (state.pantograph.multiNode) {
        const segC = state.pantograph.getPalletSegment('C');
        if (collideCircleCapsule(ball, segC, 0.82, events, 'C')) {
          state.pantograph.pulseC = 1;
        }
      }
      if (state.pantograph.fourNode) {
        const segD = state.pantograph.getPalletSegment('D');
        if (collideCircleCapsule(ball, segD, 0.84, events, 'D')) {
          state.pantograph.pulseD = 1;
        }
      }
      if (state.pantograph.fiveNode) {
        const segE = state.pantograph.getPalletSegment('E');
        if (collideCircleCapsule(ball, segE, 0.86, events, 'E')) {
          state.pantograph.pulseE = 1;
        }
      }

      // Interactive gears
      for (let i = 0; i < state.gears.length; i++) {
        collideCircleGear(ball, state.gears[i], events);
      }

      // Coiled hairspring bumpers
      for (let i = 0; i < state.springs.length; i++) {
        collideCircleSpring(ball, state.springs[i], events);
      }

      // Ball-activated detent switches
      for (let i = 0; i < state.detents.length; i++) {
        const det = state.detents[i];
        if (!det.triggered) {
          const d = Math.hypot(ball.x - det.x, ball.y - det.y);
          if (d <= ball.r + det.r + 4) {
            det.triggered = true;
            det.pressAnim = 1;
            for (const gId of det.gateIds || []) {
              const gate = state.gates.find((g) => g.id === gId);
              if (gate) gate.open = true;
            }
            events.push({ type: 'detent', x: det.x, y: det.y, id: det.id });
          }
        }
      }

      // Collectible Balance Pins
      for (let i = 0; i < state.pins.length; i++) {
        const pin = state.pins[i];
        if (!pin.collected) {
          const d = Math.hypot(ball.x - pin.x, ball.y - pin.y);
          if (d <= ball.r + pin.r + 6) {
            pin.collected = true;
            state.pinsCollected++;
            events.push({ type: 'pin', x: pin.x, y: pin.y, index: state.pinsCollected - 1 });
          }
        }
      }

      // Goal Jewel Receptacle (gentle magnetic capture zone)
      const g = state.goal;
      const gd = Math.hypot(ball.x - g.x, ball.y - g.y);
      if (gd < g.r + 16) {
        // Gentle pull into ruby socket
        const pull = (1 - gd / (g.r + 16)) * 620;
        if (gd > 1) {
          ball.vx += ((g.x - ball.x) / gd) * pull * subDt;
          ball.vy += ((g.y - ball.y) / gd) * pull * subDt;
        }
        if (gd < g.r * 0.85) {
          ball.captured = true;
          ball.vx *= 0.2;
          ball.vy *= 0.2;
          events.push({ type: 'goal', x: g.x, y: g.y });
          break;
        }
      }

      // Out-of-bounds bottom chute
      if (ball.y > wH + 30) {
        events.push({ type: 'out', x: ball.x, y: wH });
        break;
      }
    }

    return events;
  }

  /* Trigger a crisp Escapement Impulse Tick when sphere is close to either pallet */
  function triggerEscapementPulse(state) {
    const ball = state.ball;
    if (!ball.launched || ball.captured) return false;
    state.pantograph.pulseA = 1;
    state.pantograph.pulseB = 1;

    const p = state.pantograph;
    const dA = Math.hypot(ball.x - p.nodeA.x, ball.y - p.nodeA.y);
    const dB = Math.hypot(ball.x - p.nodeB.x, ball.y - p.nodeB.y);
    const range = 115;

    let target = null;
    if (dA <= range && dA <= dB) target = p.getPalletSegment('A');
    else if (dB <= range) target = p.getPalletSegment('B');

    if (target) {
      // Impulse along the upward pallet normal
      let nx = -Math.sin(target.angle);
      let ny = Math.cos(target.angle);
      if (ny > 0) {
        nx = -nx;
        ny = -ny;
      }
      ball.vx += nx * 210;
      ball.vy += ny * 260 - 110;
      return { hit: true, x: ball.x, y: ball.y };
    }
    return { hit: false, x: p.nodeA.x, y: p.nodeA.y };
  }

  /* Simulate dotted blueprint trajectory preview from current launch & pantograph state */
  function predictTrajectory(state, maxSeconds = 2.4) {
    const sim = {
      ball: {
        x: state.launch.x,
        y: state.launch.y,
        vx: state.launch.vx,
        vy: state.launch.vy,
        r: state.ball.r,
        angle: 0,
        spin: 0,
        launched: true,
        captured: false,
      },
      walls: state.walls,
      gates: state.gates.map((g) => ({ ...g })),
      gears: state.gears.map((g) => ({ ...g })),
      springs: state.springs.map((s) => ({ ...s, bounceAnim: 0 })),
      detents: state.detents.map((d) => ({ ...d })),
      pins: [],
      pinsCollected: 0,
      goal: state.goal,
      pantograph: state.pantograph.cloneSnapshot(),
      flightTime: 0,
    };

    const points = [{ x: sim.ball.x, y: sim.ball.y }];
    const stepDt = 1 / 60;
    const steps = Math.floor(maxSeconds / stepDt);

    for (let i = 0; i < steps; i++) {
      const ev = stepWorld(sim, stepDt);
      if (i % 2 === 0) {
        points.push({ x: sim.ball.x, y: sim.ball.y });
      }
      if (sim.ball.captured || ev.some((e) => e.type === 'out')) break;
    }
    return points;
  }

  const api = {
    WORLD_W,
    WORLD_H,
    GRAVITY,
    stepWorld,
    triggerEscapementPulse,
    predictTrajectory,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  global.HorologyPhysics = api;
})(typeof window !== 'undefined' ? window : globalThis);
