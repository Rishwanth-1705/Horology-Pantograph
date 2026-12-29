/* Five progressive pocket-watch puzzle levels for HOROLOGY PANTOGRAPH */
(function (global) {
  const LEVELS = [
    /* =====================================================================
       LEVEL I — FIRST TICK
       Clean introduction to the two-node escapement-pallet pantograph.
       Drag Node A (or Node B) to angle the twin ruby pallets so the sphere
       banks off Node A / Node B over the giant brass divider into the socket.
       ===================================================================== */
    {
      id: 1,
      roman: 'I',
      title: 'FIRST TICK',
      caliber: 'CAL. I · FIRST TICK',
      objective: 'Drag Control Node A around Pins 1 → 2 → 3 on the miniature blueprint to trace the giant triangle!',
      hintArrow: { x1: 302, y1: 268, x2: 336, y2: 262, label: 'DRAG TO PIN 1' },
      launch: { x: 205, y: 155, vx: 115, vy: 20 },
      ballRadius: 15,
      goal: { x: 1030, y: 472, r: 34 },
      blueprintPad: {
        x: 265, y: 225, w: 260, h: 195,
        title: 'MINI BLUEPRINT · TRACE 1→2→3',
        sub: 'MOVEMENT LIMITS · GIANT SYNC',
        targetA: { x: 340, y: 262 },
        showGhostTracer: true,
      },
      blueprintShape: {
        name: 'ESCAPEMENT TRIANGLE',
        closed: true,
        tolerance: 36,
        winCoverage: 0.90,
        miniVerts: [
          { x: 340, y: 262 },
          { x: 452, y: 262 },
          { x: 396, y: 342 },
        ],
      },
      pantograph: {
        anchor: { x: 230, y: 155 },
        ratio: 1.65,
        minRatioMag: 1.2,
        maxRatioMag: 2.35,
        armLength: 420,
        bendSign: -1,
        minA: 95,
        maxA: 340,
        boundsA: { xMin: 278, xMax: 512, yMin: 242, yMax: 398 },
        boundsB: { xMin: 280, xMax: 990, yMin: 200, yMax: 600 },
        palletALen: 88,
        palletBLen: 116,
        palletRadius: 9,
        angleA: 0.44,
        angleB: 0.18,
        coupleAngle: false,
        initA: { x: 300, y: 268 },
      },
      walls: [
        // Giant upper-left launch cradle bridge
        { x: 165, y: 215, w: 160, h: 24, angle: 0.22, label: 'MAINSPRING' },
        // Giant lower-left decorative bumper pillar
        { x: 135, y: 515, w: 110, h: 210, angle: 0, label: 'BARREL I' },
        // Giant central watch bridge wall (ball must arc cleanly over it!)
        { x: 645, y: 545, w: 130, h: 195, angle: 0, label: 'BRIDGE 1894' },
        // Giant right casing catch slope framing the Jewel Socket
        { x: 1095, y: 545, w: 220, h: 36, angle: -0.22, label: 'CAL. 01' },
        // Upper framing bridge corner
        { x: 1130, y: 140, w: 190, h: 34, angle: 0.35, label: '17 JEWELS' },
        // Floor catch slab under right side
        { x: 965, y: 585, w: 250, h: 30, angle: 0, label: 'PLATE IV' },
      ],
      gears: [
        // Gentle idle crown gear in bottom-left alcove for pocket-watch charm & soft bounce
        { x: 315, y: 590, r: 78, teeth: 18, omega: 0.45, color: 'brass', spokes: 5 },
      ],
      decorGears: [
        { x: 920, y: 210, r: 120, teeth: 28, omega: -0.14, alpha: 0.16, color: 'steel' },
        { x: 1085, y: 315, r: 72, teeth: 16, omega: 0.23, alpha: 0.18, color: 'brass' },
        { x: 460, y: 170, r: 85, teeth: 20, omega: 0.1, alpha: 0.11, color: 'steel' },
        { x: 650, y: 280, r: 155, teeth: 36, omega: -0.06, alpha: 0.09, color: 'brass' },
      ],
      blueprints: [
        { x: 185, y: 340, w: 195, h: 125, rot: -0.04, title: 'FIG. I — ENTRY PALLET', sub: 'RATIO 1:1.65 · ANCHOR O' },
        { x: 925, y: 170, w: 210, h: 120, rot: 0.03, title: 'CAL. 01 — ESCAPEMENT', sub: 'SCALE 12:1 · TOL ±0.02mm' },
      ],
      springs: [],
      detents: [],
      gates: [],
      pins: [
        { x: 540, y: 325, r: 11 },
        { x: 745, y: 305, r: 11 },
        { x: 920, y: 390, r: 11 },
      ],
    },

    /* =====================================================================
       LEVEL II — FLOODED CROWN (Larger 1560×880 Grand Interior!)
       Introduces the 3-NODE MULTI-LINKAGE PANTOGRAPH (A → Relay B → Output C),
       two sequential ADVANCED BLUEPRINT SHAPES (Chrono Hexagon → Maltese Star),
       and RISING WATER that surges and submerges lower control levers every 10s!
       ===================================================================== */
    {
      id: 2,
      roman: 'II',
      title: 'FLOODED CROWN',
      caliber: 'CAL. II · FLOODED CROWN',
      worldSize: { w: 1560, h: 880 },
      objective: 'Trace BOTH blueprints with the 3-node pantograph before rising water floods the chamber. Pull lower levers every 10s to drain!',
      launch: { x: 185, y: 145, vx: 215, vy: 10 },
      ballRadius: 16,
      goal: { x: 1320, y: 315, r: 40 },
      blueprintPad: {
        x: 270, y: 195, w: 380, h: 245,
        title: 'GRAND BLUEPRINT · 2 SHAPES',
        sub: '3-NODE MULTI-LINKAGE (A→B→C)',
        showGhostTracer: true,
      },
      blueprintShapes: [
        {
          name: 'CHRONO HEXAGON',
          closed: true,
          tolerance: 34,
          winCoverage: 0.90,
          miniVerts: [
            { x: 405, y: 245 },
            { x: 458, y: 276 },
            { x: 458, y: 338 },
            { x: 405, y: 369 },
            { x: 352, y: 338 },
            { x: 352, y: 276 },
          ],
        },
        {
          name: 'MALTESE STAR',
          closed: true,
          tolerance: 34,
          winCoverage: 0.90,
          miniVerts: [
            { x: 558, y: 244 },
            { x: 576, y: 282 },
            { x: 618, y: 304 },
            { x: 576, y: 326 },
            { x: 558, y: 366 },
            { x: 540, y: 326 },
            { x: 498, y: 304 },
            { x: 540, y: 282 },
          ],
        },
      ],
      pantograph: {
        anchor: { x: 245, y: 175 },
        worldW: 1560,
        worldH: 880,
        multiNode: true,
        midRatioFrac: 0.52,
        ratio: 1.92,
        minRatioMag: 1.4,
        maxRatioMag: 2.35,
        armLength: 620,
        bendSign: -1,
        minA: 90,
        maxA: 460,
        boundsA: { xMin: 282, xMax: 636, yMin: 215, yMax: 425 },
        boundsB: { xMin: 340, xMax: 1420, yMin: 165, yMax: 790 },
        palletALen: 84,
        palletBLen: 102,
        palletCLen: 118,
        palletRadius: 9,
        angleA: 0.25,
        angleB: 0.12,
        angleC: 0.18,
        coupleAngle: false,
        initA: { x: 308, y: 248 },
      },
      water: {
        enabled: true,
        startY: 848,
        surgeInterval: 10.0,
        surgeStep: 96,
        creepRate: 2.4,
        drainAmount: 98,
        criticalY: 185,
      },
      levers: [
        { id: 'L1', x: 365, y: 760, r: 22, label: 'LEVER I · DRAIN', drain: 98, active: true, submerged: false, pulled: false },
        { id: 'L2', x: 785, y: 670, r: 22, label: 'LEVER II · DRAIN', drain: 102, active: true, submerged: false, pulled: false },
        { id: 'L3', x: 1190, y: 580, r: 22, label: 'LEVER III · DRAIN', drain: 108, active: true, submerged: false, pulled: false },
      ],
      walls: [
        { x: 155, y: 205, w: 160, h: 26, angle: 0.18, label: 'CHUTE II' },
        // Lower cathedral piers framing the flooded drain basin
        { x: 195, y: 755, w: 140, h: 170, angle: 0, label: 'PIER W' },
        { x: 1390, y: 695, w: 165, h: 240, angle: 0, label: 'VAULT E' },
        // Tall grand divider far right keeping engraving chamber spacious & clear
        { x: 1140, y: 235, w: 58, h: 225, angle: 0, label: 'CATHEDRAL II' },
        // Upper right jewel shelf
        { x: 1345, y: 405, w: 255, h: 32, angle: -0.1, label: 'CROWN SEAT' },
        // Lower submerged foundation slab
        { x: 785, y: 832, w: 960, h: 34, angle: 0, label: 'SUMP PLATE' },
      ],
      gears: [
        { x: 520, y: 745, r: 88, teeth: 22, omega: 1.85, grip: 0.45, launchBoost: 420, color: 'brass', spokes: 6 },
        { x: 1010, y: 710, r: 96, teeth: 24, omega: -1.4, grip: 0.42, launchBoost: 380, color: 'steel', spokes: 6 },
        { x: 1210, y: 230, r: 62, teeth: 16, omega: 2.3, grip: 0.3, launchBoost: 240, color: 'brass', spokes: 5 },
      ],
      decorGears: [
        { x: 790, y: 420, r: 220, teeth: 42, omega: 0.08, alpha: 0.11, color: 'steel' },
        { x: 1265, y: 505, r: 140, teeth: 30, omega: -0.14, alpha: 0.14, color: 'brass' },
        { x: 265, y: 520, r: 128, teeth: 28, omega: 0.12, alpha: 0.12, color: 'steel' },
        { x: 1020, y: 210, r: 98, teeth: 22, omega: -0.18, alpha: 0.12, color: 'brass' },
      ],
      blueprints: [
        { x: 1185, y: 120, w: 230, h: 92, rot: 0.02, title: 'FIG. II — FLOODED CROWN', sub: '1560×880 · 3-NODE LINKAGE' },
        { x: 195, y: 560, w: 210, h: 105, rot: -0.04, title: 'BALLAST SURGE CYCLE', sub: 'SURGE: EVERY 10.0s' },
      ],
      springs: [],
      hazards: [
        // Active slipping mainspring coils patrolling clean brass tracks (staggered out-of-phase for fair timing!)
        {
          id: 'COIL I',
          label: 'COIL I',
          x1: 350, y1: 505,
          x2: 910, y2: 505,
          r: 25,
          restDuration: 1.8,
          warnDuration: 0.95,
          slipDuration: 0.85,
          rewindDuration: 1.6,
          disruptStrength: 58,
          phaseOffset: 0.2,
        },
        {
          id: 'COIL II',
          label: 'COIL II',
          x1: 725, y1: 315,
          x2: 1095, y2: 435,
          r: 24,
          restDuration: 2.0,
          warnDuration: 0.95,
          slipDuration: 0.88,
          rewindDuration: 1.7,
          disruptStrength: 56,
          phaseOffset: 2.4,
        },
      ],
      detents: [],
      gates: [],
      pins: [
        { x: 560, y: 315, r: 12 },
        { x: 860, y: 295, r: 12 },
        { x: 1190, y: 440, r: 12 },
      ],
    },

    /* =====================================================================
       LEVEL III — FORK & DETENT
       Introduces the INVERTED BALANCE-FORK pantograph (ratio < 0, anchor
       centered!) and a retractable Brass Gate controlled by a Detent Switch.
       Touch the Detent with Node A (or the sphere) to open the gate while
       simultaneously lining up Node B to deflect into the Jewel Socket!
       ===================================================================== */
    /* =====================================================================
       LEVEL III — CHRONOGRAPH LABYRINTH (1600×900 Complex Interior!)
       High-magnification 3-node pantograph (2.02×), 3 separate miniature
       blueprint stations, NARROW precision tracing paths (±22 → ±20 → ±19px),
       and 5 interactive gears including 2 translating planetary moving gears!
       ===================================================================== */
    {
      id: 3,
      roman: 'III',
      title: 'CHRONOGRAPH LABYRINTH',
      caliber: 'CAL. III · LABYRINTH',
      worldSize: { w: 1600, h: 900 },
      objective: 'Thread the 3-node pantograph across all 3 miniature blueprints along narrow precision paths (±19px)!',
      launch: { x: 175, y: 145, vx: 210, vy: 15 },
      ballRadius: 15,
      goal: { x: 1380, y: 315, r: 38 },
      blueprintPads: [
        {
          x: 235, y: 205, w: 175, h: 140,
          title: 'PAD I · SLOT',
          sub: 'PRECISION ±22px',
          showGhostTracer: true,
        },
        {
          x: 438, y: 205, w: 185, h: 140,
          title: 'PAD II · BRIDGE',
          sub: 'PRECISION ±20px',
          showGhostTracer: true,
        },
        {
          x: 325, y: 375, w: 200, h: 145,
          title: 'PAD III · ROSETTE',
          sub: 'PRECISION ±19px',
          showGhostTracer: true,
        },
      ],
      blueprintShapes: [
        {
          name: 'ESCAPEMENT SLOT',
          closed: true,
          tolerance: 22,
          winCoverage: 0.94,
          miniVerts: [
            { x: 266, y: 248 },
            { x: 380, y: 248 },
            { x: 380, y: 310 },
            { x: 266, y: 310 },
          ],
        },
        {
          name: 'ANCHOR BRIDGE',
          closed: false,
          tolerance: 20,
          winCoverage: 0.94,
          miniVerts: [
            { x: 466, y: 310 },
            { x: 498, y: 248 },
            { x: 562, y: 248 },
            { x: 594, y: 310 },
          ],
        },
        {
          name: 'RUBY ROSETTE',
          closed: true,
          tolerance: 19,
          winCoverage: 0.94,
          miniVerts: [
            { x: 425, y: 404 },
            { x: 468, y: 426 },
            { x: 468, y: 470 },
            { x: 425, y: 492 },
            { x: 382, y: 470 },
            { x: 382, y: 426 },
          ],
        },
      ],
      pantograph: {
        anchor: { x: 215, y: 185 },
        worldW: 1600,
        worldH: 900,
        multiNode: true,
        midRatioFrac: 0.44,
        ratio: 2.02,
        minRatioMag: 1.5,
        maxRatioMag: 2.4,
        armLength: 680,
        bendSign: -1,
        minA: 72,
        maxA: 420,
        minPivotAngle: 0.08, // ~4.6° lower sector stop-pin
        maxPivotAngle: 1.24, // ~71° upper sector stop-pin (covers all 3 pads cleanly!)
        boundsA: { xMin: 215, xMax: 655, yMin: 185, yMax: 525 },
        boundsB: { xMin: 290, xMax: 1495, yMin: 160, yMax: 845 },
        palletALen: 74,
        palletBLen: 92,
        palletCLen: 108,
        palletRadius: 8.5,
        angleA: 0.2,
        angleB: 0.12,
        angleC: 0.25,
        coupleAngle: false,
        initA: { x: 266, y: 248 },
      },
      walls: [
        { x: 145, y: 198, w: 150, h: 24, angle: 0.16, label: 'CHUTE III' },
        { x: 155, y: 695, w: 110, h: 260, angle: 0, label: 'TOWER W' },
        { x: 1110, y: 295, w: 54, h: 235, angle: 0, label: 'PILLAR III-A' },
        { x: 1215, y: 680, w: 68, h: 270, angle: 0, label: 'PILLAR III-B' },
        { x: 1405, y: 405, w: 250, h: 32, angle: -0.08, label: 'JEWEL BRIDGE' },
        { x: 820, y: 868, w: 1060, h: 28, angle: 0, label: 'CAL. 1894 BASE' },
        { x: 1345, y: 130, w: 260, h: 26, angle: 0.18, label: 'BEZEL ARCH' },
      ],
      gates: [
        { id: 'G3', closedX: 1215, closedY: 435, w: 32, h: 175, angle: 0, slideX: 0, slideY: -170, open: false, openProgress: 0, label: 'LOCK III' },
      ],
      detents: [
        { id: 'D3', x: 1045, y: 495, r: 22, acceptsPallet: true, triggered: false, gateIds: ['G3'], label: 'DETENT III' },
      ],
      gears: [
        // Balanced moving planetary gear #1 (slides horizontally along brass rail track!)
        { x: 880, y: 575, r: 62, teeth: 16, omega: 1.95, moveX: 88, moveY: 0, moveSpeed: 0.78, movePhase: 0, grip: 0.36, launchBoost: 300, color: 'brass', spokes: 5, hazard: true },
        // Balanced moving planetary gear #2 (slides vertically along brass rail track!)
        { x: 1320, y: 590, r: 58, teeth: 14, omega: -2.2, moveX: 0, moveY: 66, moveSpeed: 0.9, movePhase: 1.6, grip: 0.35, launchBoost: 290, color: 'steel', spokes: 5, hazard: true },
        // Interlocking fixed clockwork train
        { x: 265, y: 745, r: 78, teeth: 20, omega: -1.65, grip: 0.34, launchBoost: 280, color: 'steel', spokes: 6 },
        { x: 1015, y: 735, r: 84, teeth: 22, omega: 1.5, grip: 0.34, launchBoost: 310, color: 'brass', spokes: 6 },
        { x: 1225, y: 215, r: 54, teeth: 14, omega: -2.6, grip: 0.32, launchBoost: 260, color: 'brass', spokes: 4 },
      ],
      decorGears: [
        { x: 800, y: 430, r: 235, teeth: 44, omega: 0.06, alpha: 0.1, color: 'steel' },
        { x: 1365, y: 495, r: 145, teeth: 32, omega: -0.14, alpha: 0.13, color: 'brass' },
        { x: 465, y: 690, r: 150, teeth: 34, omega: 0.1, alpha: 0.11, color: 'steel' },
        { x: 1125, y: 175, r: 105, teeth: 24, omega: -0.18, alpha: 0.12, color: 'brass' },
      ],
      blueprints: [
        { x: 1410, y: 760, w: 225, h: 100, rot: -0.02, title: 'FIG. III — LABYRINTH', sub: '2.02× RATIO · 3 PADS · 5 GEARS' },
      ],
      springs: [],
      hazards: [
        {
          id: 'COIL III',
          label: 'COIL III',
          x1: 685, y1: 500,
          x2: 1015, y2: 500,
          r: 22,
          restDuration: 2.3,
          warnDuration: 0.95,
          slipDuration: 0.88,
          rewindDuration: 1.7,
          disruptStrength: 46,
          phaseOffset: 0.5,
        },
      ],
      pins: [
        { x: 580, y: 310, r: 11 },
        { x: 910, y: 340, r: 11 },
        { x: 1165, y: 420, r: 11 },
      ],
    },

    /* =====================================================================
       LEVEL IV — CATHEDRAL CLOCK (1680×940 Giant Mechanical Clock Interior!)
       4-NODE PANTOGRAPH (A → Relay B → Relay C → Output D), 3 COMPLEX
       blueprint patterns, 4 lower Drain Control Levers, FASTER rising water
       (7.5s surges!), 95s strict time limit, swinging cathedral pendulum,
       and 3 slipping mainspring coil hazards!
       ===================================================================== */
    {
      id: 4,
      roman: 'IV',
      title: 'CATHEDRAL CLOCK',
      caliber: 'CAL. IV · CATHEDRAL CLOCK',
      worldSize: { w: 1680, h: 940 },
      clockTower: true,
      timeLimit: 95,
      objective: 'Master the 4-node linkage to trace all 3 cathedral blueprints before the 7.5s surges or 95s timer expire!',
      launch: { x: 185, y: 150, vx: 195, vy: 15 },
      ballRadius: 16,
      goal: { x: 1455, y: 315, r: 40 },
      blueprintPads: [
        {
          x: 235, y: 205, w: 175, h: 140,
          title: 'PAD I · KITE',
          sub: 'PRECISION ±22px',
          showGhostTracer: true,
        },
        {
          x: 432, y: 205, w: 182, h: 140,
          title: 'PAD II · OCTAGON',
          sub: 'PRECISION ±20px',
          showGhostTracer: true,
        },
        {
          x: 325, y: 368, w: 195, h: 148,
          title: 'PAD III · STAR',
          sub: 'PRECISION ±19px',
          showGhostTracer: true,
        },
      ],
      blueprintShapes: [
        {
          name: 'PENDULUM KITE',
          closed: true,
          tolerance: 22,
          winCoverage: 0.94,
          miniVerts: [
            { x: 322, y: 238 },
            { x: 378, y: 274 },
            { x: 322, y: 322 },
            { x: 266, y: 274 },
          ],
        },
        {
          name: 'GEAR OCTAGON',
          closed: true,
          tolerance: 20,
          winCoverage: 0.94,
          miniVerts: [
            { x: 505, y: 240 },
            { x: 541, y: 240 },
            { x: 566, y: 265 },
            { x: 566, y: 295 },
            { x: 541, y: 320 },
            { x: 505, y: 320 },
            { x: 480, y: 295 },
            { x: 480, y: 265 },
          ],
        },
        {
          name: 'CATHEDRAL STAR',
          closed: true,
          tolerance: 19,
          winCoverage: 0.94,
          miniVerts: [
            { x: 422, y: 398 },
            { x: 438, y: 430 },
            { x: 472, y: 444 },
            { x: 438, y: 458 },
            { x: 422, y: 492 },
            { x: 406, y: 458 },
            { x: 372, y: 444 },
            { x: 406, y: 430 },
          ],
        },
      ],
      pantograph: {
        anchor: { x: 205, y: 185 },
        worldW: 1680,
        worldH: 940,
        fourNode: true,
        multiNode: true,
        midRatioFrac: 0.34,
        midRatioFrac2: 0.67,
        ratio: 2.1,
        minRatioMag: 1.55,
        maxRatioMag: 2.45,
        armLength: 720,
        bendSign: -1,
        minA: 72,
        maxA: 460,
        minPivotAngle: 0.08,
        maxPivotAngle: 1.38,
        boundsA: { xMin: 215, xMax: 650, yMin: 185, yMax: 530 },
        boundsB: { xMin: 290, xMax: 1565, yMin: 155, yMax: 880 },
        palletALen: 72,
        palletBLen: 84,
        palletCLen: 96,
        palletDLen: 112,
        palletRadius: 8.5,
        angleA: 0.2,
        angleB: 0.14,
        angleC: 0.18,
        angleD: 0.24,
        coupleAngle: false,
        initA: { x: 322, y: 238 },
      },
      water: {
        enabled: true,
        startY: 905,
        surgeInterval: 7.5, // Tighter cathedral flood surge!
        surgeStep: 108,
        creepRate: 3.4,
        drainAmount: 96,
        criticalY: 195,
      },
      levers: [
        { id: 'L1', x: 335, y: 815, r: 22, label: 'LEVER I · DRAIN', drain: 94, active: true, submerged: false, pulled: false },
        { id: 'L2', x: 660, y: 725, r: 22, label: 'LEVER II · DRAIN', drain: 96, active: true, submerged: false, pulled: false },
        { id: 'L3', x: 1005, y: 635, r: 22, label: 'LEVER III · DRAIN', drain: 98, active: true, submerged: false, pulled: false },
        { id: 'L4', x: 1335, y: 545, r: 22, label: 'LEVER IV · DRAIN', drain: 102, active: true, submerged: false, pulled: false },
      ],
      walls: [
        { x: 145, y: 205, w: 155, h: 26, angle: 0.16, label: 'BELFRY CHUTE' },
        { x: 145, y: 725, w: 115, h: 290, angle: 0, label: 'TOWER W' },
        { x: 1205, y: 285, w: 58, h: 230, angle: 0, label: 'BUTTRESS IV' },
        { x: 1485, y: 405, w: 255, h: 32, angle: -0.08, label: 'CLOCK SEAT' },
        { x: 865, y: 906, w: 1180, h: 28, angle: 0, label: 'SUMP PLATE IV' },
        { x: 1425, y: 125, w: 260, h: 26, angle: 0.14, label: 'ARCH IV' },
      ],
      springs: [
        { x: 265, y: 605, r: 42, power: 780, dirAngle: -0.88, label: 'CHIME COIL' },
      ],
      hazards: [
        {
          id: 'COIL IV-A',
          label: 'COIL IV-A',
          x1: 350, y1: 550,
          x2: 860, y2: 550,
          r: 23,
          restDuration: 1.7,
          warnDuration: 0.85,
          slipDuration: 0.78,
          rewindDuration: 1.4,
          disruptStrength: 58,
          phaseOffset: 0.1,
        },
        {
          id: 'COIL IV-B',
          label: 'COIL IV-B',
          x1: 790, y1: 270,
          x2: 1140, y2: 390,
          r: 22,
          restDuration: 1.9,
          warnDuration: 0.85,
          slipDuration: 0.8,
          rewindDuration: 1.45,
          disruptStrength: 56,
          phaseOffset: 1.8,
        },
        {
          id: 'COIL IV-C',
          label: 'COIL IV-C',
          x1: 990, y1: 685,
          x2: 1390, y2: 685,
          r: 23,
          restDuration: 1.65,
          warnDuration: 0.85,
          slipDuration: 0.76,
          rewindDuration: 1.4,
          disruptStrength: 58,
          phaseOffset: 2.9,
        },
      ],
      gears: [
        { x: 1095, y: 580, r: 64, teeth: 16, omega: 2.2, moveX: 0, moveY: 62, moveSpeed: 0.95, movePhase: 0, grip: 0.36, launchBoost: 310, color: 'brass', spokes: 6, hazard: true },
        { x: 1365, y: 760, r: 78, teeth: 20, omega: -1.75, grip: 0.35, launchBoost: 320, color: 'steel', spokes: 6 },
        { x: 1275, y: 200, r: 54, teeth: 14, omega: 2.4, grip: 0.32, launchBoost: 260, color: 'brass', spokes: 5 },
      ],
      decorGears: [
        { x: 840, y: 455, r: 275, teeth: 48, omega: 0.05, alpha: 0.1, color: 'steel' },
        { x: 1420, y: 565, r: 165, teeth: 36, omega: -0.11, alpha: 0.12, color: 'brass' },
        { x: 465, y: 755, r: 170, teeth: 36, omega: 0.09, alpha: 0.11, color: 'steel' },
        { x: 1120, y: 185, r: 110, teeth: 26, omega: -0.16, alpha: 0.12, color: 'brass' },
      ],
      blueprints: [
        { x: 1485, y: 805, w: 235, h: 102, rot: -0.02, title: 'FIG. IV — CATHEDRAL', sub: '4-NODE · 7.5s SURGE · 95s LIMIT' },
      ],
      safeZones: [
        { x: 322, y: 278, r: 62, label: 'SAFE I' },
        { x: 522, y: 278, r: 58, label: 'SAFE II' },
      ],
      detents: [],
      gates: [],
      pins: [
        { x: 525, y: 310, r: 11 },
        { x: 965, y: 320, r: 11 },
        { x: 1245, y: 460, r: 11 },
      ],
    },

    /* =====================================================================
       LEVEL V — GOLDEN TOURBILLON (1800×1000 Massive Golden Pocket Watch!)
       FIVE-NODE PANTOGRAPH (A → Relay B → Relay C → Relay D → Output E),
       4 COMPLEX blueprint patterns, FASTER rising water (6.5s surges!),
       4 slipping mainspring hazards, 3 moving gears, & 4 Safe Zones!
       ===================================================================== */
    {
      id: 5,
      roman: 'V',
      title: 'GOLDEN TOURBILLON',
      caliber: 'CAL. V · GOLDEN TOURBILLON',
      worldSize: { w: 1800, h: 1000 },
      goldenTheme: true,
      clockTower: true,
      timeLimit: 120,
      masterEscapement: {
        x: 1125,
        y: 475,
        r: 165,
        teeth: 28,
        targetRatio: 2.25,
        ratioTol: 0.1,
        label: 'MASTER ESCAPEMENT',
      },
      objective: 'Sync all 5 nodes at 2.25× to engage the Master Escapement, avoid springs/water, and finish all 4 blueprints!',
      launch: { x: 185, y: 150, vx: 215, vy: 15 },
      ballRadius: 16,
      goal: { x: 1575, y: 315, r: 42 },
      blueprintPads: [
        { x: 228, y: 205, w: 160, h: 132, title: 'PAD I · KEYHOLE', sub: 'PRECISION ±20px', showGhostTracer: true },
        { x: 410, y: 205, w: 160, h: 132, title: 'PAD II · CRESCENT', sub: 'PRECISION ±19px', showGhostTracer: true },
        { x: 228, y: 360, w: 160, h: 136, title: 'PAD III · CROSS', sub: 'PRECISION ±18px', showGhostTracer: true },
        { x: 410, y: 360, w: 168, h: 136, title: 'PAD IV · CROWN', sub: 'PRECISION ±17px', showGhostTracer: true },
      ],
      blueprintShapes: [
        {
          name: 'KEYHOLE ARCH',
          closed: true,
          tolerance: 19,
          winCoverage: 0.94,
          minAccuracy: 80,
          miniVerts: [
            { x: 308, y: 236 },
            { x: 356, y: 262 },
            { x: 344, y: 312 },
            { x: 272, y: 312 },
            { x: 260, y: 262 },
          ],
        },
        {
          name: 'BALANCE CRESCENT',
          closed: false,
          tolerance: 18,
          winCoverage: 0.94,
          minAccuracy: 80,
          miniVerts: [
            { x: 444, y: 244 },
            { x: 492, y: 236 },
            { x: 538, y: 264 },
            { x: 532, y: 306 },
            { x: 482, y: 314 },
          ],
        },
        {
          name: 'MALTESE CROSS',
          closed: true,
          tolerance: 17,
          winCoverage: 0.95,
          minAccuracy: 82,
          miniVerts: [
            { x: 308, y: 392 },
            { x: 326, y: 416 },
            { x: 358, y: 430 },
            { x: 326, y: 446 },
            { x: 308, y: 472 },
            { x: 290, y: 446 },
            { x: 258, y: 430 },
            { x: 290, y: 416 },
          ],
        },
        {
          name: 'GOLDEN TOURBILLON',
          closed: true,
          tolerance: 16,
          winCoverage: 0.95,
          minAccuracy: 84,
          miniVerts: [
            { x: 494, y: 388 },
            { x: 514, y: 412 },
            { x: 546, y: 408 },
            { x: 530, y: 436 },
            { x: 540, y: 468 },
            { x: 494, y: 454 },
            { x: 448, y: 468 },
            { x: 458, y: 436 },
            { x: 442, y: 408 },
            { x: 474, y: 412 },
          ],
        },
      ],
      safeZones: [
        // Disappearing rhythmic Safe Zones (phase in & out every ~9s!)
        { x: 308, y: 274, r: 48, label: 'SAFE I', cycleDuration: 9.0, activeDuration: 5.4, phaseOffset: 0.0 },
        { x: 492, y: 274, r: 48, label: 'SAFE II', cycleDuration: 9.0, activeDuration: 5.2, phaseOffset: 2.3 },
        { x: 308, y: 432, r: 48, label: 'SAFE III', cycleDuration: 8.8, activeDuration: 5.0, phaseOffset: 4.5 },
        { x: 494, y: 432, r: 48, label: 'SAFE IV', cycleDuration: 8.6, activeDuration: 4.8, phaseOffset: 6.4 },
      ],
      pantograph: {
        anchor: { x: 195, y: 185 },
        worldW: 1800,
        worldH: 1000,
        fiveNode: true,
        fourNode: true,
        multiNode: true,
        midRatioFrac: 0.25,
        midRatioFrac2: 0.50,
        midRatioFrac3: 0.75,
        ratio: 2.25,
        minRatioMag: 1.6,
        maxRatioMag: 2.55,
        armLength: 820,
        bendSign: -1,
        minA: 72,
        maxA: 510,
        minPivotAngle: 0.08,
        maxPivotAngle: 1.38,
        boundsA: { xMin: 205, xMax: 615, yMin: 185, yMax: 525 },
        boundsB: { xMin: 280, xMax: 1690, yMin: 155, yMax: 935 },
        palletALen: 64,
        palletBLen: 74,
        palletCLen: 84,
        palletDLen: 94,
        palletELen: 110,
        palletRadius: 8.5,
        angleA: 0.2,
        angleB: 0.14,
        angleC: 0.18,
        angleD: 0.22,
        angleE: 0.26,
        coupleAngle: false,
        initA: { x: 308, y: 236 },
      },
      water: {
        enabled: true,
        startY: 966,
        surgeInterval: 5.8, // Rapidly rising final-caliber flood surge!
        surgeStep: 118,
        creepRate: 4.1,
        drainAmount: 108,
        criticalY: 205,
      },
      levers: [
        { id: 'L1', x: 350, y: 875, r: 22, label: 'LEVER I · DRAIN', drain: 102, active: true, submerged: false, pulled: false },
        { id: 'L2', x: 720, y: 775, r: 22, label: 'LEVER II · DRAIN', drain: 104, active: true, submerged: false, pulled: false },
        { id: 'L3', x: 1100, y: 675, r: 22, label: 'LEVER III · DRAIN', drain: 106, active: true, submerged: false, pulled: false },
        { id: 'L4', x: 1455, y: 575, r: 22, label: 'LEVER IV · DRAIN', drain: 110, active: true, submerged: false, pulled: false },
      ],
      walls: [
        { x: 145, y: 205, w: 150, h: 26, angle: 0.16, label: 'GOLD CHUTE' },
        { x: 140, y: 785, w: 114, h: 290, angle: 0, label: 'TOWER V-W' },
        { x: 1320, y: 280, w: 58, h: 235, angle: 0, label: 'PILLAR V' },
        { x: 1600, y: 405, w: 260, h: 32, angle: -0.08, label: 'GOLD SEAT' },
        { x: 920, y: 968, w: 1280, h: 28, angle: 0, label: 'GOLDEN SUMP' },
        { x: 1525, y: 122, w: 265, h: 26, angle: 0.14, label: 'CROWN ARCH' },
      ],
      springs: [
        { x: 265, y: 660, r: 42, power: 820, dirAngle: -0.88, label: 'GOLD COIL' },
      ],
      hazards: [
        { id: 'COIL V-A', label: 'COIL V-A', x1: 355, y1: 585, x2: 960, y2: 585, r: 23, restDuration: 1.6, warnDuration: 0.82, slipDuration: 0.74, rewindDuration: 1.35, disruptStrength: 58, phaseOffset: 0.1 },
        { id: 'COIL V-B', label: 'COIL V-B', x1: 860, y1: 265, x2: 1245, y2: 395, r: 22, restDuration: 1.75, warnDuration: 0.82, slipDuration: 0.76, rewindDuration: 1.4, disruptStrength: 56, phaseOffset: 1.2 },
        { id: 'COIL V-C', label: 'COIL V-C', x1: 1060, y1: 725, x2: 1510, y2: 725, r: 23, restDuration: 1.6, warnDuration: 0.82, slipDuration: 0.74, rewindDuration: 1.35, disruptStrength: 58, phaseOffset: 2.3 },
        { id: 'COIL V-D', label: 'COIL V-D', x1: 680, y1: 425, x2: 1045, y2: 325, r: 22, restDuration: 1.85, warnDuration: 0.82, slipDuration: 0.76, rewindDuration: 1.4, disruptStrength: 54, phaseOffset: 3.1 },
      ],
      gears: [
        { x: 1190, y: 600, r: 64, teeth: 16, omega: 2.25, moveX: 0, moveY: 66, moveSpeed: 0.94, movePhase: 0, grip: 0.36, launchBoost: 315, color: 'brass', spokes: 6, hazard: true },
        { x: 1475, y: 795, r: 76, teeth: 20, omega: -1.85, moveX: 64, moveY: 0, moveSpeed: 0.84, movePhase: 1.4, grip: 0.35, launchBoost: 325, color: 'brass', spokes: 6, hazard: true },
        { x: 1385, y: 200, r: 54, teeth: 14, omega: 2.5, moveX: 0, moveY: 30, moveSpeed: 1.12, movePhase: 0.7, grip: 0.32, launchBoost: 265, color: 'brass', spokes: 5, hazard: true },
      ],
      decorGears: [
        { x: 900, y: 485, r: 305, teeth: 52, omega: 0.05, alpha: 0.14, color: 'brass' },
        { x: 1520, y: 585, r: 175, teeth: 36, omega: -0.11, alpha: 0.15, color: 'brass' },
        { x: 485, y: 805, r: 175, teeth: 36, omega: 0.09, alpha: 0.13, color: 'brass' },
        { x: 1200, y: 185, r: 120, teeth: 26, omega: -0.16, alpha: 0.14, color: 'brass' },
      ],
      blueprints: [
        { x: 1600, y: 865, w: 235, h: 102, rot: -0.02, title: 'FIG. V — GOLDEN 5-NODE', sub: '6.5s SURGE · 4 COILS · 4 STAGES' },
      ],
      detents: [
        { id: 'D5', x: 1185, y: 420, r: 24, acceptsPallet: true, triggered: false, gateIds: ['G5'], label: 'DETENT V' },
      ],
      gates: [
        { id: 'G5', closedX: 1320, closedY: 475, w: 36, h: 175, angle: 0, slideX: 0, slideY: -170, open: false, openProgress: 0, label: 'LOCK V' },
      ],
      pins: [
        { x: 560, y: 315, r: 11 },
        { x: 1060, y: 320, r: 11 },
        { x: 1365, y: 460, r: 11 },
      ],
    },
  ];

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LEVELS };
  }
  global.HOROLOGY_LEVELS = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
