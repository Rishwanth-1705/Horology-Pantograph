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
    {
      id: 3,
      roman: 'III',
      title: 'FORK & DETENT',
      caliber: 'CAL. III · FORK & DETENT',
      objective: 'Trace the Balance Fork outline on the left blueprint — the inverted linkage mirrors it onto the right wall!',
      launch: { x: 205, y: 138, vx: 195, vy: 15 },
      ballRadius: 15,
      goal: { x: 1055, y: 445, r: 36 },
      blueprintPad: {
        x: 280, y: 200, w: 305, h: 245,
        title: 'MINI BLUEPRINT · INV FORK',
        sub: 'MIRRORS LIVE ACROSS PIVOT O',
        targetA: { x: 492, y: 245 },
      },
      blueprintShape: {
        name: 'BALANCE LOZENGE',
        closed: true,
        tolerance: 27,
        winCoverage: 0.92,
        miniVerts: [
          { x: 492, y: 245 },
          { x: 556, y: 318 },
          { x: 492, y: 392 },
          { x: 428, y: 318 },
        ],
      },
      pantograph: {
        anchor: { x: 640, y: 355 },
        ratio: -1.08,
        minRatioMag: 0.8,
        maxRatioMag: 1.55,
        armLength: 360,
        bendSign: 1,
        minA: 80,
        maxA: 340,
        boundsA: { xMin: 180, xMax: 610, yMin: 150, yMax: 560 },
        boundsB: { xMin: 670, xMax: 1080, yMin: 150, yMax: 580 },
        palletALen: 96,
        palletBLen: 122,
        palletRadius: 9,
        angleA: 0.25,
        angleB: 0.38,
        coupleAngle: false,
        initA: { x: 455, y: 235 },
      },
      walls: [
        { x: 165, y: 196, w: 150, h: 24, angle: 0.16, label: 'GATE CHUTE' },
        // Lower ramp guiding sphere across the center
        { x: 410, y: 560, w: 330, h: 30, angle: 0.1, label: 'BRIDGE III' },
        // Giant upper wall protecting the socket chamber
        { x: 930, y: 190, w: 46, h: 225, angle: 0, label: 'GUARD' },
        // Socket floor shelf
        { x: 1055, y: 515, w: 235, h: 32, angle: -0.05, label: 'VAULT' },
        // Lower wall framing right chamber
        { x: 930, y: 575, w: 46, h: 105, angle: 0, label: 'JAMB' },
      ],
      gates: [
        // Retractable brass gate blocking entry into right socket chamber
        { id: 'G1', closedX: 930, closedY: 405, w: 34, h: 205, angle: 0, slideX: 0, slideY: -200, open: false, openProgress: 0, label: 'LOCK I' },
      ],
      detents: [
        // Sweep Node A here (or hit with the sphere!) to slide Lock I open!
        { id: 'D1', x: 315, y: 320, r: 22, acceptsPallet: true, triggered: false, gateIds: ['G1'], label: 'DETENT I' },
      ],
      gears: [
        { x: 640, y: 575, r: 72, teeth: 16, omega: 0.9, grip: 0.28, launchBoost: 240, color: 'brass', spokes: 5 },
      ],
      decorGears: [
        { x: 640, y: 355, r: 108, teeth: 24, omega: 0.12, alpha: 0.16, color: 'steel' },
        { x: 290, y: 470, r: 95, teeth: 22, omega: -0.15, alpha: 0.12, color: 'brass' },
        { x: 1045, y: 240, r: 88, teeth: 20, omega: 0.18, alpha: 0.14, color: 'brass' },
      ],
      blueprints: [
        { x: 525, y: 165, w: 230, h: 100, rot: 0.0, title: 'FIG. III — BALANCE FORK', sub: 'MIRROR RATIO -1:1.08 · PIVOT O' },
        { x: 210, y: 455, w: 185, h: 100, rot: -0.04, title: 'DETENT RELEASE', sub: 'PALLET A → LOCK I' },
      ],
      springs: [],
      pins: [
        { x: 470, y: 270, r: 11 },
        { x: 790, y: 355, r: 11 },
        { x: 965, y: 410, r: 11 },
      ],
    },

    /* =====================================================================
       LEVEL IV — REGULATOR LOOP
       Introduces Coiled Hairspring Bumpers and a counter-rotating twin
       gear train! Bounce off the golden hairspring across the giant canyon,
       let the pantograph pallets thread the sphere through the regulator gap.
       ===================================================================== */
    {
      id: 4,
      roman: 'IV',
      title: 'REGULATOR LOOP',
      caliber: 'CAL. IV · REGULATOR LOOP',
      objective: 'Trace the Regulator Bow outline across the blueprint to engrave it above the counter-rotating gears.',
      launch: { x: 195, y: 135, vx: 38, vy: 25 },
      ballRadius: 15,
      goal: { x: 1065, y: 295, r: 36 },
      blueprintPad: {
        x: 315, y: 205, w: 280, h: 195,
        title: 'MINI BLUEPRINT · CAL. IV',
        sub: 'TRACE REGULATOR BOW 1→4',
      },
      blueprintShape: {
        name: 'REGULATOR BOW',
        closed: true,
        tolerance: 26,
        winCoverage: 0.92,
        miniVerts: [
          { x: 365, y: 250 },
          { x: 545, y: 332 },
          { x: 545, y: 250 },
          { x: 365, y: 332 },
        ],
      },
      pantograph: {
        anchor: { x: 420, y: 150 },
        ratio: 1.48,
        minRatioMag: 1.15,
        maxRatioMag: 2.2,
        armLength: 430,
        bendSign: -1,
        minA: 85,
        maxA: 340,
        boundsA: { xMin: 260, xMax: 690, yMin: 180, yMax: 520 },
        boundsB: { xMin: 300, xMax: 1030, yMin: 165, yMax: 575 },
        palletALen: 92,
        palletBLen: 124,
        palletRadius: 9,
        angleA: 0.25,
        angleB: 0.22,
        coupleAngle: false,
        initA: { x: 605, y: 280 },
      },
      walls: [
        { x: 168, y: 195, w: 118, h: 24, angle: 0.42, label: 'FEED IV' },
        // Giant left canyon pillar guiding drop onto Hairspring
        { x: 105, y: 455, w: 56, h: 310, angle: 0, label: 'CASE W' },
        // Mid-high hanging divider creating a classic regulator slot
        { x: 645, y: 150, w: 52, h: 160, angle: 0, label: 'INDEX ARM' },
        // Lower giant divider protecting gear basin
        { x: 880, y: 545, w: 68, h: 195, angle: 0, label: 'COCK IV' },
        // Jewel receptacle cradle
        { x: 1080, y: 372, w: 225, h: 30, angle: -0.14, label: 'BALANCE IV' },
        // Sloped side wall to keep ball cycling playfully
        { x: 1175, y: 525, w: 46, h: 230, angle: 0.25, label: 'RIM E' },
      ],
      springs: [
        // Powerful coiled hairspring angled up-right across the chamber!
        { x: 255, y: 530, r: 46, power: 810, dirAngle: -0.92, label: 'HAIRSPRING I' },
        // Secondary catch spring below the right side
        { x: 1025, y: 585, r: 38, power: 720, dirAngle: -1.42, label: 'HAIRSPRING II' },
      ],
      hazards: [
        {
          id: 'COIL IV',
          label: 'COIL IV',
          x1: 410, y1: 415,
          x2: 760, y2: 335,
          r: 22,
          restDuration: 2.0,
          warnDuration: 0.95,
          slipDuration: 0.82,
          rewindDuration: 1.6,
          disruptStrength: 50,
          phaseOffset: 0.6,
        },
      ],
      gears: [
        // Interlocking counter-rotating gear train!
        { x: 525, y: 530, r: 74, teeth: 18, omega: 1.55, grip: 0.34, launchBoost: 300, color: 'brass', spokes: 5 },
        { x: 656, y: 530, r: 58, teeth: 14, omega: -1.99, grip: 0.34, launchBoost: 320, color: 'steel', spokes: 5 },
      ],
      decorGears: [
        { x: 350, y: 320, r: 105, teeth: 24, omega: -0.16, alpha: 0.12, color: 'steel' },
        { x: 960, y: 400, r: 120, teeth: 28, omega: 0.11, alpha: 0.14, color: 'brass' },
        { x: 810, y: 180, r: 82, teeth: 18, omega: -0.22, alpha: 0.12, color: 'steel' },
      ],
      blueprints: [
        { x: 230, y: 350, w: 180, h: 110, rot: 0.05, title: 'FIG. IV — COIL IMPULSE', sub: 'K = 760 · θ = -55°' },
        { x: 945, y: 140, w: 215, h: 95, rot: -0.02, title: 'COUNTER-MESH TRAIN', sub: '18T : 14T · ω₁/ω₂ = -1.29' },
      ],
      detents: [],
      gates: [],
      pins: [
        { x: 375, y: 365, r: 11 },
        { x: 600, y: 355, r: 11 },
        { x: 855, y: 245, r: 11 },
      ],
    },

    /* =====================================================================
       LEVEL V — GRAND COMPLICATION
       The Tourbillon finale! Combines every mechanic: Inverted Fork
       Pantograph, Detent Lock & Brass Gate, Coiled Hairspring, and a
       driven Great Wheel leading to the crowning center-right Tourbillon.
       ===================================================================== */
    {
      id: 5,
      roman: 'V',
      title: 'GRAND COMPLICATION',
      caliber: 'CAL. V · TOURBILLON FINALE',
      objective: 'Engrave the Tourbillon Crown Star across the inverted linkage to complete the Grand Complication!',
      launch: { x: 185, y: 132, vx: 115, vy: 15 },
      ballRadius: 15,
      goal: { x: 1055, y: 280, r: 36 },
      blueprintPad: {
        x: 345, y: 205, w: 245, h: 235,
        title: 'MINI BLUEPRINT · TOURBILLON',
        sub: 'MIRROR CROWN PENTAGON 1→5',
        targetA: { x: 468, y: 252 },
      },
      blueprintShape: {
        name: 'TOURBILLON CROWN',
        closed: true,
        tolerance: 25,
        winCoverage: 0.92,
        miniVerts: [
          { x: 468, y: 252 },
          { x: 536, y: 302 },
          { x: 510, y: 382 },
          { x: 426, y: 382 },
          { x: 400, y: 302 },
        ],
      },
      pantograph: {
        anchor: { x: 635, y: 350 },
        ratio: -1.12,
        minRatioMag: 0.82,
        maxRatioMag: 1.6,
        armLength: 390,
        bendSign: -1,
        minA: 82,
        maxA: 340,
        boundsA: { xMin: 180, xMax: 605, yMin: 155, yMax: 575 },
        boundsB: { xMin: 665, xMax: 1045, yMin: 155, yMax: 575 },
        palletALen: 88,
        palletBLen: 118,
        palletRadius: 9,
        angleA: -0.28,
        angleB: -0.3,
        coupleAngle: false,
        initA: { x: 405, y: 395 },
      },
      walls: [
        { x: 155, y: 188, w: 130, h: 24, angle: 0.22, label: 'MAIN V' },
        // Giant central bridge pillar forming upper & lower passes
        { x: 525, y: 165, w: 54, h: 175, angle: 0, label: 'TOURBILLON' },
        // Right vault walls surrounding Tourbillon Jewel Socket
        { x: 930, y: 150, w: 42, h: 160, angle: 0, label: 'CAP V' },
        { x: 1060, y: 358, w: 235, h: 30, angle: -0.1, label: 'CROWN V' },
        // Left sloped deflector protecting lower hairspring corner
        { x: 115, y: 505, w: 50, h: 215, angle: -0.14, label: 'CASE V' },
        // Lower catch slab
        { x: 760, y: 605, w: 460, h: 28, angle: 0, label: 'CAL. 1894 V' },
      ],
      gates: [
        { id: 'G5', closedX: 930, closedY: 295, w: 32, h: 165, angle: 0, slideX: 0, slideY: -165, open: false, openProgress: 0, label: 'LOCK V' },
      ],
      detents: [
        { id: 'D5', x: 315, y: 295, r: 22, acceptsPallet: true, triggered: false, gateIds: ['G5'], label: 'DETENT V' },
      ],
      springs: [
        { x: 255, y: 550, r: 42, power: 780, dirAngle: -0.92, label: 'COIL V' },
      ],
      hazards: [
        {
          id: 'COIL V',
          label: 'COIL V',
          x1: 685, y1: 410,
          x2: 965, y2: 295,
          r: 23,
          restDuration: 1.8,
          warnDuration: 0.9,
          slipDuration: 0.78,
          rewindDuration: 1.5,
          disruptStrength: 54,
          phaseOffset: 1.1,
        },
      ],
      gears: [
        { x: 635, y: 515, r: 78, teeth: 18, omega: -1.65, grip: 0.35, launchBoost: 330, color: 'brass', spokes: 6 },
        { x: 775, y: 530, r: 58, teeth: 14, omega: 2.1, grip: 0.32, launchBoost: 280, color: 'steel', spokes: 5 },
      ],
      decorGears: [
        { x: 635, y: 350, r: 165, teeth: 36, omega: 0.1, alpha: 0.13, color: 'brass' },
        { x: 1055, y: 280, r: 95, teeth: 24, omega: -0.25, alpha: 0.18, color: 'steel' },
        { x: 300, y: 400, r: 100, teeth: 24, omega: 0.14, alpha: 0.11, color: 'steel' },
        { x: 960, y: 510, r: 92, teeth: 22, omega: -0.18, alpha: 0.12, color: 'brass' },
      ],
      blueprints: [
        { x: 230, y: 395, w: 195, h: 105, rot: -0.04, title: 'FIG. V — TOURBILLON', sub: 'COMPLICATION · 32 JEWELS' },
        { x: 785, y: 155, w: 200, h: 95, rot: 0.03, title: 'CHRONOGRAPH LOCK', sub: 'DETENT V → LOCK V' },
      ],
      pins: [
        { x: 375, y: 350, r: 11 },
        { x: 675, y: 285, r: 11 },
        { x: 890, y: 270, r: 11 },
      ],
    },
  ];

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { LEVELS };
  }
  global.HOROLOGY_LEVELS = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
