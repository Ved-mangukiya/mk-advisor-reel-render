/**
 * ============================================================================
 * STICKMAN V3 — PROCEDURAL CHARACTER RIG, 2-BONE IK, BOX PHYSICS & 16 EMOTIONS
 * ============================================================================
 * Deterministic frame-driven character & prop renderer for M&K Advisor ("The Phone Hijack").
 * Features:
 *  - Analytic 2-Bone Law-of-Cosines IK + FK Spine/Neck/Head solver
 *  - 24 articulated joints + 5-finger articulated hands (9 gesture presets)
 *  - 16 rich facial emotion states + blink cycles + pupil tracking + talking lip-sync
 *  - Comic emotion VFX: flying sweat beads, stress veins, dizzy stars, joy sparkles, dust puffs
 *  - Rigid-body wobbling 3D cardboard form boxes + parabolic crash physics
 *  - Distinct Student & M&K Advisor Mentor styles (dark-mode rim lighting & ivory contrast)
 * ============================================================================
 */

(function (global) {
  'use strict';

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
  const deg2rad = (d) => (d * Math.PI) / 180;

  function easeOutCubic(t) {
    t = clamp(t, 0, 1);
    return 1 - Math.pow(1 - t, 3);
  }

  function easeInOutCubic(t) {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function springOvershoot(t) {
    t = clamp(t, 0, 1);
    if (t === 0 || t === 1) return t;
    return 1 - Math.exp(-6.0 * t) * Math.cos(t * Math.PI * 2.2);
  }

  function hash01(seed) {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  // =========================================================================
  // 1. ANALYTIC 2-BONE INVERSE KINEMATICS & FORWARD KINEMATICS SOLVER
  // =========================================================================
  function solveTwoBoneIK(root, target, l1, l2, bendSign = 1) {
    const dx = target.x - root.x;
    const dy = target.y - root.y;
    const rawDist = Math.hypot(dx, dy);
    const maxReach = Math.max(4, l1 + l2 - 0.5);
    const minReach = Math.abs(l1 - l2) + 1.0;
    const d = clamp(rawDist, minReach, maxReach);

    const baseAngle = Math.atan2(dy, dx);
    const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const angA = Math.acos(cosA);
    const jointAngle = baseAngle + bendSign * angA;

    const joint = {
      x: root.x + Math.cos(jointAngle) * l1,
      y: root.y + Math.sin(jointAngle) * l1,
    };
    const end = {
      x: root.x + (dx / (rawDist || 1)) * d,
      y: root.y + (dy / (rawDist || 1)) * d,
    };
    const lowerAngleRad = Math.atan2(end.y - joint.y, end.x - joint.x);
    return { joint, end, lowerAngleRad };
  }

  function solveLimbFK(origin, l1, l2, deg1, deg2Rel) {
    const r1 = deg2rad(deg1);
    const joint = {
      x: origin.x + Math.sin(r1) * l1,
      y: origin.y + Math.cos(r1) * l1,
    };
    const r2 = deg2rad(deg1 + deg2Rel);
    const end = {
      x: joint.x + Math.sin(r2) * l2,
      y: joint.y + Math.cos(r2) * l2,
    };
    return { joint, end, lowerAngleRad: Math.atan2(end.y - joint.y, end.x - joint.x) };
  }

  // =========================================================================
  // 2. 16 EMOTION PRESETS (EYEBROWS, EYES, PUPILS, MOUTH, VFX FLAGS)
  // =========================================================================
  const EMOTIONS = {
    panicked_sweating: {
      browL: [-12, -13, -4, -9],
      browR: [4, -9, 12, -13],
      eyeScaleY: 1.25,
      pupilScale: 0.72,
      mouthType: 'wavy_panic',
      sweat: true,
      stressVein: true,
    },
    typing_manic: {
      browL: [-11, -11, -3, -7],
      browR: [3, -7, 11, -11],
      eyeScaleY: 0.92,
      pupilScale: 0.88,
      mouthType: 'gritted',
      sweat: true,
      stressVein: false,
    },
    shocked_jawdrop: {
      browL: [-12, -16, -3, -15],
      browR: [3, -15, 12, -16],
      eyeScaleY: 1.4,
      pupilScale: 0.55,
      mouthType: 'jawdrop',
      sweat: true,
      stressVein: true,
    },
    terrified_falling: {
      browL: [-13, -17, -3, -14],
      browR: [3, -14, 13, -17],
      eyeScaleY: 1.45,
      pupilScale: 0.5,
      mouthType: 'scream',
      sweat: true,
      stressVein: true,
    },
    dizzy_concussed: {
      browL: [-11, -10, -3, -12],
      browR: [3, -12, 11, -10],
      eyeScaleY: 1.0,
      pupilScale: 1.0,
      mouthType: 'wavy_daze',
      spiralEyes: true,
      dizzyStars: true,
    },
    peeking_curious: {
      browL: [-11, -14, -3, -11],
      browR: [3, -8, 11, -9],
      eyeScaleY: 0.85,
      pupilScale: 0.95,
      mouthType: 'small_o',
      winkRight: true,
    },
    awe_amazed: {
      browL: [-12, -15, -3, -14],
      browR: [3, -14, 12, -15],
      eyeScaleY: 1.28,
      pupilScale: 1.15,
      mouthType: 'open_smile',
      sparkles: true,
    },
    cheering_ecstatic: {
      browL: [-12, -14, -3, -13],
      browR: [3, -13, 12, -14],
      eyeScaleY: 1.1,
      pupilScale: 1.1,
      mouthType: 'wide_cheer',
      sparkles: true,
      blush: true,
    },
    skeptical_squint: {
      browL: [-11, -12, -3, -12],
      browR: [3, -9, 11, -14],
      eyeScaleY: 0.62,
      pupilScale: 0.9,
      mouthType: 'smirk_flat',
    },
    confused_headscratch: {
      browL: [-11, -14, -3, -10],
      browR: [3, -11, 11, -14],
      eyeScaleY: 0.95,
      pupilScale: 0.9,
      mouthType: 'squiggly',
      questionMark: true,
    },
    confident_mentor: {
      browL: [-11, -11, -3, -12],
      browR: [3, -12, 11, -11],
      eyeScaleY: 0.95,
      pupilScale: 1.0,
      mouthType: 'warm_smile',
    },
    reassuring_smile: {
      browL: [-11, -13, -3, -12],
      browR: [3, -12, 11, -13],
      eyeScaleY: 1.0,
      pupilScale: 1.05,
      mouthType: 'warm_smile',
      blush: true,
    },
    proud_pointing: {
      browL: [-11, -13, -3, -13],
      browR: [3, -13, 11, -13],
      eyeScaleY: 1.05,
      pupilScale: 1.0,
      mouthType: 'open_smile',
    },
    selfie_pose: {
      browL: [-12, -13, -3, -13],
      browR: [3, -13, 12, -13],
      eyeScaleY: 1.05,
      pupilScale: 1.08,
      mouthType: 'wide_cheer',
      blush: true,
      sparkles: true,
    },
    waving_goodbye: {
      browL: [-11, -13, -3, -12],
      browR: [3, -12, 11, -13],
      eyeScaleY: 1.05,
      pupilScale: 1.05,
      mouthType: 'warm_smile',
      blush: true,
    },
    celebrating_victory: {
      browL: [-12, -15, -3, -14],
      browR: [3, -14, 12, -15],
      eyeScaleY: 1.15,
      pupilScale: 1.1,
      mouthType: 'wide_cheer',
      sparkles: true,
      blush: true,
    },
  };

  // =========================================================================
  // 3. POSE INTERPOLATION & DEFAULT REST POSE
  // =========================================================================
  const BASE_POSE = {
    x: 240,
    y: 1265,
    facing: 1,
    scale: 1.15,
    bodyRotDeg: 0,
    torsoLeanDeg: 0,
    headTiltDeg: 0,
    squashX: 1,
    squashY: 1,
    hipDrop: 0, // lowers pelvis for sitting/crouching
    // FK Arm angles (deg, 0 = down, + = forward/right in local facing space)
    lShoulder: -18,
    lElbow: -22,
    rShoulder: 22,
    rElbow: -24,
    // FK Leg angles (deg)
    lHip: -10,
    lKnee: -8,
    lFootPitch: 0,
    rHip: 12,
    rKnee: -8,
    rFootPitch: 0,
    // Optional exact IK target overrides in world space
    ikLeftFoot: null,
    ikRightFoot: null,
    ikLeftHand: null,
    ikRightHand: null,
    lHandGesture: 'open',
    rHandGesture: 'open',
    lookX: 0.3,
    lookY: 0.0,
    emotion: 'confident_mentor',
    isTalking: false,
  };

  function blendPose(a, b, t) {
    t = clamp(t, 0, 1);
    const out = { ...BASE_POSE, ...a };
    const numKeys = [
      'x', 'y', 'scale', 'bodyRotDeg', 'torsoLeanDeg', 'headTiltDeg',
      'squashX', 'squashY', 'hipDrop', 'lShoulder', 'lElbow',
      'rShoulder', 'rElbow', 'lHip', 'lKnee', 'lFootPitch', 'rHip', 'rKnee', 'rFootPitch', 'lookX', 'lookY',
    ];
    for (const k of numKeys) {
      out[k] = lerp(a[k] ?? BASE_POSE[k], b[k] ?? BASE_POSE[k], t);
    }
    out.facing = t < 0.5 ? (a.facing ?? 1) : (b.facing ?? 1);
    out.emotion = t < 0.5 ? (a.emotion ?? 'confident_mentor') : (b.emotion ?? 'confident_mentor');
    out.lHandGesture = t < 0.5 ? (a.lHandGesture ?? 'open') : (b.lHandGesture ?? 'open');
    out.rHandGesture = t < 0.5 ? (a.rHandGesture ?? 'open') : (b.rHandGesture ?? 'open');
    out.isTalking = t < 0.5 ? !!a.isTalking : !!b.isTalking;
    // Blend IK targets if both present
    for (const ik of ['ikLeftFoot', 'ikRightFoot', 'ikLeftHand', 'ikRightHand']) {
      if (a[ik] && b[ik]) {
        out[ik] = { x: lerp(a[ik].x, b[ik].x, t), y: lerp(a[ik].y, b[ik].y, t) };
      } else {
        out[ik] = t < 0.5 ? a[ik] : b[ik];
      }
    }
    return out;
  }

  // =========================================================================
  // 4. ANATOMICAL 2-PHALANX 5-FINGER ARTICULATED HAND RENDERER
  // =========================================================================
  function drawHand5Fingers(ctx, wrist, angleRad, gesture, strokeColor, lineWidth, fillCol) {
    ctx.save();
    ctx.translate(wrist.x, wrist.y);
    ctx.rotate(angleRad - Math.PI / 2);

    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = fillCol || '#FFFFFF';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Anatomical tapered palm (trapezoid with rounded knuckles)
    ctx.lineWidth = Math.max(2.0, lineWidth * 0.42);
    ctx.beginPath();
    ctx.moveTo(-4.2, 0);
    ctx.lineTo(-6.2, 7.5);
    ctx.quadraticCurveTo(0, 9.2, 6.2, 7.5);
    ctx.lineTo(4.2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gesture presets: [proximalAngle, distalCurl, lenScale] for [Thumb, Index, Middle, Ring, Pinky]
    const PRESETS = {
      open:         [[-0.78, 0.25, 0.85], [-0.28, 0.14, 1.0],  [0.0, 0.16, 1.08],  [0.24, 0.22, 1.0],  [0.48, 0.30, 0.82]],
      present:      [[-0.85, 0.18, 0.88], [-0.32, 0.08, 1.04], [-0.04, 0.10, 1.12], [0.22, 0.12, 1.02], [0.46, 0.16, 0.84]],
      open_panic:   [[-1.02, 0.08, 0.90], [-0.46, 0.06, 1.08], [-0.04, 0.05, 1.16], [0.38, 0.08, 1.06], [0.74, 0.12, 0.88]],
      typing:       [[-0.60, 0.45, 0.82], [-0.14, 0.62, 0.96], [0.06, 0.72, 1.02],  [0.22, 0.78, 0.94], [0.38, 0.82, 0.78]],
      grip:         [[-0.35, 0.85, 0.85], [0.15, 1.15, 0.88],  [0.25, 1.22, 0.92],  [0.32, 1.25, 0.86], [0.40, 1.28, 0.74]],
      point:        [[-0.45, 0.75, 0.84], [-0.05, 0.05, 1.15], [0.35, 1.22, 0.88],  [0.45, 1.25, 0.84], [0.55, 1.28, 0.72]],
      fist_pump:    [[-0.25, 1.05, 0.82], [0.22, 1.35, 0.82],  [0.30, 1.38, 0.84],  [0.36, 1.38, 0.80], [0.44, 1.38, 0.70]],
      thumbs_up:    [[-1.18, -0.10, 1.08],[0.30, 1.28, 0.82],  [0.36, 1.32, 0.84],  [0.42, 1.34, 0.80], [0.48, 1.34, 0.70]],
      scratch_head: [[-0.55, 0.35, 0.82], [-0.10, 0.68, 0.98], [0.12, 0.76, 1.04],  [0.32, 0.82, 0.96], [0.50, 0.88, 0.80]],
      wave:         [[-0.82, 0.16, 0.88], [-0.34, 0.12, 1.05], [-0.04, 0.14, 1.12], [0.24, 0.18, 1.04], [0.52, 0.24, 0.86]],
      throw:        [[-0.88, 0.12, 0.88], [-0.36, 0.10, 1.06], [-0.04, 0.12, 1.12], [0.26, 0.16, 1.04], [0.54, 0.20, 0.86]],
    };
    const spec = PRESETS[gesture] || PRESETS.open;
    const baseLens = [7.4, 9.6, 10.6, 9.5, 7.8];
    const anchors = [
      { x: -5.4, y: 3.4 },
      { x: -4.2, y: 7.4 },
      { x: -1.4, y: 8.1 },
      { x: 1.5,  y: 7.9 },
      { x: 4.3,  y: 7.2 },
    ];

    for (let i = 0; i < 5; i++) {
      const [a1, curl, sc] = spec[i];
      const totalLen = baseLens[i] * sc;
      const l1 = totalLen * 0.56;
      const l2 = totalLen * 0.44;
      const ax = anchors[i].x;
      const ay = anchors[i].y;

      // Proximal phalanx
      const jx = ax + Math.sin(a1) * l1;
      const jy = ay + Math.cos(a1) * l1;
      // Distal phalanx with realistic joint curl
      const a2 = a1 + curl;
      const tx = jx + Math.sin(a2) * l2;
      const ty = jy + Math.cos(a2) * l2;

      const isEmph = (i === 1 && gesture === 'point') || (i === 0 && gesture === 'thumbs_up');
      ctx.lineWidth = isEmph ? lineWidth * 0.44 : (i === 0 ? lineWidth * 0.38 : lineWidth * 0.33);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(jx, jy);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // 4B. BIOMECHANICAL WALK / RUN CYCLE SOLVER (NO ICE-SKATING!)
  // =========================================================================
  function solveWalkPose(stridePhase, intensity = 1.0, isRunning = false) {
    const p = stridePhase;
    const hipAmp = isRunning ? 46 : 30;
    const armAmp = isRunning ? 48 : 26;

    // Asymmetric gait: positive hip angle = leg forward, negative knee = bend backward
    const legCycle = (ph) => {
      const s = Math.sin(ph);
      const c = Math.cos(ph);
      const hip = s * hipAmp * intensity;
      // Swing phase happens when cos(ph) > 0 (leg moving backward->forward): bend knee sharply to lift foot!
      const swingLift = Math.max(0, c);
      const stanceCushion = Math.max(0, -c) * (isRunning ? 18 : 10);
      const knee = -(swingLift * (isRunning ? 88 : 60) + stanceCushion) * intensity;
      // Foot pitch: toe up at heel strike (s > 0), toe down at push-off (s < 0)
      const footPitch = (-s * 18 + swingLift * 14) * intensity;
      return { hip, knee, footPitch };
    };

    const L = legCycle(p);
    const R = legCycle(p + Math.PI);

    // Pelvis vertical bounce at 2x stride frequency (lowest on passing/impact, highest at mid-stance)
    const hipDrop = (-Math.cos(p * 2) * (isRunning ? 6.5 : 3.8) + (isRunning ? 4 : 1.5)) * intensity;
    const torsoLeanDeg = (isRunning ? 16 : 6) * intensity;

    // Opposite arm swings forward with natural forward elbow flexion (+angle)
    const lArmSwing = Math.sin(p + Math.PI) * armAmp * intensity;
    const rArmSwing = Math.sin(p) * armAmp * intensity;
    const lElbow = (isRunning ? 58 : 22 + Math.max(0, Math.sin(p + Math.PI)) * 22) * intensity;
    const rElbow = (isRunning ? 58 : 22 + Math.max(0, Math.sin(p)) * 22) * intensity;

    return {
      hipDrop,
      torsoLeanDeg,
      lHip: L.hip,
      lKnee: L.knee,
      lFootPitch: L.footPitch,
      rHip: R.hip,
      rKnee: R.knee,
      rFootPitch: R.footPitch,
      lShoulder: lArmSwing,
      lElbow,
      rShoulder: rArmSwing,
      rElbow,
    };
  }

  function drawSneaker(ctx, ankle, pitchDeg, strokeCol, accentCol) {
    ctx.save();
    ctx.translate(ankle.x, ankle.y);
    ctx.rotate(deg2rad(pitchDeg || 0));
    ctx.fillStyle = strokeCol;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, -2);
    ctx.lineTo(13, -1);
    ctx.quadraticCurveTo(18, 2, 16, 6);
    ctx.lineTo(-6, 6);
    ctx.quadraticCurveTo(-8, 2, -5, -2);
    ctx.closePath();
    ctx.fill();
    // Crisp white/accent sneaker sole strip
    ctx.strokeStyle = accentCol || '#FFFFFF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-5, 5.2);
    ctx.lineTo(15, 5.2);
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // 5. EXPRESSIVE HEAD, FACE, HAIR & EMOTION VFX RENDERER
  // =========================================================================
  function drawHeadAndEmotion(ctx, headPos, headTiltDeg, pose, role, darkTheme, frame, seedOffset) {
    const emo = EMOTIONS[pose.emotion] || EMOTIONS.confident_mentor;
    const isMentor = role === 'mentor';
    const strokeCol = darkTheme ? '#F8FAFC' : (isMentor ? '#0F172A' : '#1E293B');
    const headFill = darkTheme ? '#0F172A' : '#FFFFFF';
    const accentCol = isMentor ? '#0F766E' : '#F59E0B';

    ctx.save();
    ctx.translate(headPos.x, headPos.y);
    ctx.rotate(deg2rad(headTiltDeg));

    // Head Sphere with subtle rim shadow
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fillStyle = headFill;
    ctx.fill();
    ctx.lineWidth = 5.2;
    ctx.strokeStyle = strokeCol;
    ctx.stroke();

    // Cheek Blush (if happy/warm)
    if (emo.blush) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.beginPath();
      ctx.ellipse(-11, 7, 5.5, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(13, 7, 5.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hair & Character Silhouette Distinction
    if (isMentor) {
      // Sleek M&K Mentor swept hair + subtle executive glasses
      ctx.strokeStyle = '#12315D';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, -17);
      ctx.quadraticCurveTo(0, -32, 19, -15);
      ctx.stroke();
    } else {
      // Dynamic messy student hair strands with spring lag
      const lag = Math.sin((frame + seedOffset) * 0.22) * 3.5 + pose.torsoLeanDeg * 0.15;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-8, -25);
      ctx.quadraticCurveTo(-2, -40 + lag, 4, -25);
      ctx.quadraticCurveTo(10, -37 + lag * 1.2, 15, -22);
      ctx.stroke();
    }

    // Natural Eye Blink (~145 frames)
    const blinkFrame = (frame + seedOffset * 19) % 148;
    const isBlinking = blinkFrame >= 142 && blinkFrame <= 146 && !emo.spiralEyes;

    const lx = clamp(pose.lookX, -1, 1) * 3.2;
    const ly = clamp(pose.lookY, -1, 1) * 2.2;

    if (emo.spiralEyes) {
      // Concussed X / spiral eyes after falling off boxes!
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.6;
      [-6, 8].forEach((ex) => {
        ctx.beginPath();
        ctx.moveTo(ex - 4, -7);
        ctx.lineTo(ex + 4, 1);
        ctx.moveTo(ex + 4, -7);
        ctx.lineTo(ex - 4, 1);
        ctx.stroke();
      });
    } else if (isBlinking) {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-10, -3);
      ctx.lineTo(-2, -3);
      ctx.moveTo(4, -3);
      ctx.lineTo(12, -3);
      ctx.stroke();
    } else {
      const eyeRy = 4.6 * (emo.eyeScaleY || 1);
      const eyes = [
        { cx: -6, cy: -3, wink: false },
        { cx: 8, cy: -3, wink: !!emo.winkRight },
      ];
      eyes.forEach((e) => {
        if (e.wink) {
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(e.cx - 4, e.cy);
          ctx.lineTo(e.cx + 4, e.cy);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(e.cx, e.cy, 4.5, eyeRy, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = darkTheme ? '#0F172A' : strokeCol;
          ctx.beginPath();
          ctx.arc(e.cx + lx * 0.55, e.cy + ly * 0.55, 2.5 * (emo.pupilScale || 1), 0, Math.PI * 2);
          ctx.fill();

          // Tiny white catchlight
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(e.cx + lx * 0.55 - 0.9, e.cy + ly * 0.55 - 0.9, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    // Mentor executive glasses rim
    if (isMentor) {
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-12, -8, 11, 9);
      ctx.strokeRect(2, -8, 11, 9);
      ctx.beginPath();
      ctx.moveTo(-1, -4);
      ctx.lineTo(2, -4);
      ctx.stroke();
    }

    // Eyebrows
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(emo.browL[0], emo.browL[1]);
    ctx.lineTo(emo.browL[2], emo.browL[3]);
    ctx.moveTo(emo.browR[0], emo.browR[1]);
    ctx.lineTo(emo.browR[2], emo.browR[3]);
    ctx.stroke();

    // Mouth & Real Waveform Lip-Sync (uses timeline.lipSync[frame] when available!)
    const wfArr = window.TIMELINE && window.TIMELINE.lipSync;
    const wfAmp = wfArr && wfArr[frame] !== undefined ? (wfArr[frame] / 15) * 7.5 : null;
    const talkAmp = pose.isTalking
      ? (wfAmp !== null ? wfAmp : Math.abs(Math.sin(frame * 0.44)) * 5.2)
      : (wfAmp !== null && wfAmp > 1.2 ? wfAmp * 0.6 : 0);
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2.6;
    ctx.beginPath();

    switch (emo.mouthType) {
      case 'jawdrop':
      case 'scream':
        ctx.fillStyle = '#DC2626';
        ctx.ellipse(2, 12, emo.mouthType === 'scream' ? 7 : 5.5, emo.mouthType === 'scream' ? 8.5 : 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      case 'wavy_panic':
      case 'wavy_daze':
      case 'squiggly':
        ctx.moveTo(-7, 12);
        ctx.quadraticCurveTo(-2, 8, 2, 12);
        ctx.quadraticCurveTo(6, 16, 11, 11);
        ctx.stroke();
        break;
      case 'gritted':
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-7, 8, 18, 6);
        ctx.strokeRect(-7, 8, 18, 6);
        break;
      case 'smirk_flat':
        ctx.moveTo(-5, 12);
        ctx.quadraticCurveTo(4, 12, 10, 9);
        ctx.stroke();
        break;
      case 'small_o':
        ctx.fillStyle = accentCol;
        ctx.arc(2, 12, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      case 'wide_cheer':
      case 'open_smile':
      case 'warm_smile':
      default:
        if (talkAmp > 1.0 || emo.mouthType === 'wide_cheer') {
          const openH = Math.max(emo.mouthType === 'wide_cheer' ? 8.5 : 3.2, talkAmp + 2.5);
          ctx.fillStyle = isMentor ? '#0F766E' : '#DC2626';
          ctx.moveTo(-8, 8);
          ctx.quadraticCurveTo(2, 8 + openH * 1.4, 12, 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.moveTo(-7, 9);
          ctx.quadraticCurveTo(2, 16, 11, 9);
          ctx.stroke();
        }
        break;
    }

    // Comic Emotion VFX
    // 1. Flying Sweat Beads
    if (emo.sweat) {
      for (let s = 0; s < 3; s++) {
        const cyc = ((frame * 0.06 + s * 0.33) % 1);
        const sx = -26 - cyc * 18;
        const sy = -14 - Math.sin(cyc * Math.PI) * 16 + cyc * 24;
        ctx.fillStyle = `rgba(56, 189, 248, ${(1 - cyc).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 3.2, 5.2, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Pulsing Comic Stress Vein (💢)
    if (emo.stressVein) {
      const pulse = 0.85 + Math.sin(frame * 0.5) * 0.18;
      ctx.save();
      ctx.translate(22, -20);
      ctx.scale(pulse, pulse);
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-4, -2); ctx.quadraticCurveTo(-1, -1, -2, -5);
      ctx.moveTo(4, -2); ctx.quadraticCurveTo(1, -1, 2, -5);
      ctx.moveTo(-4, 4); ctx.quadraticCurveTo(-1, 2, -2, 6);
      ctx.moveTo(4, 4); ctx.quadraticCurveTo(1, 2, 2, 6);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Orbiting Dizzy Stars (when crashed off boxes!)
    if (emo.dizzyStars) {
      for (let k = 0; k < 3; k++) {
        const ang = frame * 0.12 + (k * Math.PI * 2) / 3;
        const dx = Math.cos(ang) * 28;
        const dy = -34 + Math.sin(ang) * 7;
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.arc(dx, dy, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Floating Question Mark (skeptical doubt!)
    if (emo.questionMark) {
      const qBob = Math.sin(frame * 0.15) * 4;
      ctx.fillStyle = '#DC2626';
      ctx.font = '900 28px Inter, sans-serif';
      ctx.fillText('?', 24, -20 + qBob);
    }

    // 5. Joy Sparkles
    if (emo.sparkles) {
      for (let sp = 0; sp < 2; sp++) {
        const ang = frame * 0.08 + sp * Math.PI;
        const sx = Math.cos(ang) * 38;
        const sy = -36 + Math.sin(frame * 0.1 + sp) * 6;
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 6); ctx.lineTo(sx + 2, sy - 2); ctx.lineTo(sx + 6, sy);
        ctx.lineTo(sx + 2, sy + 2); ctx.lineTo(sx, sy + 6); ctx.lineTo(sx - 2, sy + 2);
        ctx.lineTo(sx - 6, sy); ctx.lineTo(sx - 2, sy - 2);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // =========================================================================
  // 6. FULL 24-JOINT STICKMAN RENDERER (WITH SHOES, SUIT TIE & SHADOWS)
  // =========================================================================
  function renderStickmanV3(ctx, pose, role, darkTheme, frame, seedOffset = 0) {
    const isMentor = role === 'mentor';
    const strokeCol = darkTheme ? '#F8FAFC' : (isMentor ? '#0F172A' : '#1E293B');

    // Grounded Contact Shadow
    const floorDist = Math.max(0, 1265 - pose.y);
    const shadowScale = clamp(1 - floorDist / 380, 0.35, 1.0);
    ctx.save();
    ctx.fillStyle = darkTheme ? 'rgba(0, 0, 0, 0.55)' : `rgba(15, 23, 42, ${(0.2 * shadowScale).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(pose.x, 1268, 44 * pose.scale * shadowScale, 10 * pose.scale * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(pose.x, pose.y);
    ctx.rotate(deg2rad(pose.bodyRotDeg));
    ctx.scale(pose.scale * pose.facing * pose.squashX, pose.scale * pose.squashY);

    // Subtle organic breathing when idle/standing
    const breatheY = Math.sin((frame + seedOffset) * 0.085) * 1.4;
    // Skeletal Spine Geometry (feet at y=0, standing height ~185 local px)
    const hipY = -74 + (pose.hipDrop || 0) + breatheY * 0.4;
    const pelvis = { x: 0, y: hipY };
    const torsoLen = 58;
    const leanRad = deg2rad(pose.torsoLeanDeg);
    const shoulder = {
      x: pelvis.x + Math.sin(leanRad) * torsoLen,
      y: pelvis.y - Math.cos(leanRad) * torsoLen - breatheY * 0.5,
    };
    const spineCtrl = {
      x: (pelvis.x + shoulder.x) * 0.5 - pose.torsoLeanDeg * 0.25,
      y: (pelvis.y + shoulder.y) * 0.5,
    };
    const neckTop = {
      x: shoulder.x + Math.sin(leanRad * 1.1) * 12,
      y: shoulder.y - Math.cos(leanRad * 1.1) * 12,
    };
    const headPos = {
      x: neckTop.x + Math.sin(deg2rad(pose.torsoLeanDeg + pose.headTiltDeg)) * 22,
      y: neckTop.y - Math.cos(deg2rad(pose.torsoLeanDeg + pose.headTiltDeg)) * 22,
    };

    // Solve Legs (IK if planted/seated on box, else FK)
    const toLocal = (w) => ({
      x: (w.x - pose.x) / (pose.scale * pose.facing * pose.squashX),
      y: (w.y - pose.y) / (pose.scale * pose.squashY),
    });

    const lHipOrigin = { x: pelvis.x - 5, y: pelvis.y };
    const rHipOrigin = { x: pelvis.x + 5, y: pelvis.y };
    const lLeg = pose.ikLeftFoot
      ? solveTwoBoneIK(lHipOrigin, toLocal(pose.ikLeftFoot), 38, 38, -1)
      : solveLimbFK(lHipOrigin, 38, 38, pose.lHip, pose.lKnee);
    const rLeg = pose.ikRightFoot
      ? solveTwoBoneIK(rHipOrigin, toLocal(pose.ikRightFoot), 38, 38, -1)
      : solveLimbFK(rHipOrigin, 38, 38, pose.rHip, pose.rKnee);

    // Solve Arms (IK if gripping phone/scanner/box, else FK)
    const lShOrigin = { x: shoulder.x - 5, y: shoulder.y + 3 };
    const rShOrigin = { x: shoulder.x + 5, y: shoulder.y + 3 };
    const lArm = pose.ikLeftHand
      ? solveTwoBoneIK(lShOrigin, toLocal(pose.ikLeftHand), 32, 30, 1)
      : solveLimbFK(lShOrigin, 32, 30, pose.lShoulder, pose.lElbow);
    const rArm = pose.ikRightHand
      ? solveTwoBoneIK(rShOrigin, toLocal(pose.ikRightHand), 32, 30, 1)
      : solveLimbFK(rShOrigin, 32, 30, pose.rShoulder, pose.rElbow);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = strokeCol;

    // 1. Back Arm (smooth tapered segments + anatomical hand)
    ctx.lineWidth = 7.8;
    ctx.beginPath();
    ctx.moveTo(lShOrigin.x, lShOrigin.y);
    ctx.lineTo(lArm.joint.x, lArm.joint.y);
    ctx.stroke();
    ctx.lineWidth = 6.6;
    ctx.beginPath();
    ctx.moveTo(lArm.joint.x, lArm.joint.y);
    ctx.lineTo(lArm.end.x, lArm.end.y);
    ctx.stroke();
    drawHand5Fingers(ctx, lArm.end, lArm.lowerAngleRad, pose.lHandGesture, strokeCol, 7.5, darkTheme ? '#E2E8F0' : '#FFFFFF');

    // 2. Back Leg + Sneaker
    ctx.lineWidth = 9.0;
    ctx.beginPath();
    ctx.moveTo(lHipOrigin.x, lHipOrigin.y);
    ctx.lineTo(lLeg.joint.x, lLeg.joint.y);
    ctx.stroke();
    ctx.lineWidth = 7.6;
    ctx.beginPath();
    ctx.moveTo(lLeg.joint.x, lLeg.joint.y);
    ctx.lineTo(lLeg.end.x, lLeg.end.y);
    ctx.stroke();
    drawSneaker(ctx, lLeg.end, pose.lFootPitch || 0, strokeCol, isMentor ? '#FBBF24' : '#10B981');

    // 3. Curved Spine Torso
    ctx.lineWidth = 10.5;
    ctx.beginPath();
    ctx.moveTo(pelvis.x, pelvis.y);
    ctx.quadraticCurveTo(spineCtrl.x, spineCtrl.y, shoulder.x, shoulder.y);
    ctx.stroke();

    // 4. Wardrobe Distinction
    if (isMentor) {
      // M&K Navy Tie + Golden Lapel Pin + Crisp Collar
      const tieSwing = Math.sin((frame + seedOffset) * 0.14) * 4.5 + pose.torsoLeanDeg * 0.45;
      ctx.save();
      ctx.translate(shoulder.x, shoulder.y + 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-10, -2); ctx.lineTo(10, -2); ctx.lineTo(0, 7); ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.rotate(deg2rad(tieSwing));
      ctx.fillStyle = '#12315D';
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4, 4); ctx.lineTo(4, 4); ctx.lineTo(6, 32); ctx.lineTo(0, 40); ctx.lineTo(-6, 32);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();

      // Golden M&K Pin
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(shoulder.x + 11, shoulder.y + 14, 4.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Student subtle emerald/amber wristband
      ctx.strokeStyle = darkTheme ? '#38BDF8' : '#0F766E';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(rArm.end.x - 3, rArm.end.y - 3);
      ctx.lineTo(rArm.end.x + 2, rArm.end.y + 2);
      ctx.stroke();
    }

    // 5. Neck
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(shoulder.x, shoulder.y);
    ctx.lineTo(neckTop.x, neckTop.y);
    ctx.stroke();

    // 6. Front Leg + Sneaker
    ctx.lineWidth = 9.0;
    ctx.beginPath();
    ctx.moveTo(rHipOrigin.x, rHipOrigin.y);
    ctx.lineTo(rLeg.joint.x, rLeg.joint.y);
    ctx.stroke();
    ctx.lineWidth = 7.6;
    ctx.beginPath();
    ctx.moveTo(rLeg.joint.x, rLeg.joint.y);
    ctx.lineTo(rLeg.end.x, rLeg.end.y);
    ctx.stroke();
    drawSneaker(ctx, rLeg.end, pose.rFootPitch || 0, strokeCol, isMentor ? '#FBBF24' : '#10B981');

    // 7. Expressive Head & Face
    drawHeadAndEmotion(ctx, headPos, pose.headTiltDeg, pose, role, darkTheme, frame, seedOffset);

    // 8. Front Arm (smooth tapered segments + anatomical hand)
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 8.0;
    ctx.beginPath();
    ctx.moveTo(rShOrigin.x, rShOrigin.y);
    ctx.lineTo(rArm.joint.x, rArm.joint.y);
    ctx.stroke();
    ctx.lineWidth = 6.8;
    ctx.beginPath();
    ctx.moveTo(rArm.joint.x, rArm.joint.y);
    ctx.lineTo(rArm.end.x, rArm.end.y);
    ctx.stroke();
    drawHand5Fingers(ctx, rArm.end, rArm.lowerAngleRad, pose.rHandGesture, strokeCol, 7.8, darkTheme ? '#E2E8F0' : '#FFFFFF');

    ctx.restore();
  }

  // =========================================================================
  // 7. 3D STACKABLE CARDBOARD FORM BOXES & PROPS
  // =========================================================================
  function draw3DFormBox(ctx, cx, bottomY, w, h, tiltDeg, label, highlightCol) {
    ctx.save();
    ctx.translate(cx, bottomY);
    ctx.rotate(deg2rad(tiltDeg));

    // Front face
    const grad = ctx.createLinearGradient(0, -h, 0, 0);
    grad.addColorStop(0, '#D6B98C');
    grad.addColorStop(1, '#B38E5D');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // 3D Top bevel edge
    ctx.fillStyle = '#E8D2AF';
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 4, -h);
    ctx.lineTo(-w / 2 + 16, -h - 14);
    ctx.lineTo(w / 2 + 16, -h - 14);
    ctx.lineTo(w / 2 - 2, -h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3D Right side bevel
    ctx.fillStyle = '#926F42';
    ctx.beginPath();
    ctx.moveTo(w / 2, -h);
    ctx.lineTo(w / 2 + 16, -h - 14);
    ctx.lineTo(w / 2 + 16, -14);
    ctx.lineTo(w / 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Packing tape strip across top
    ctx.fillStyle = 'rgba(254, 243, 199, 0.65)';
    ctx.fillRect(-16, -h, 32, 20);

    // Label sticker on front
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(-w / 2 + 14, -h / 2 - 14, w - 28, 28);
    ctx.strokeStyle = highlightCol;
    ctx.lineWidth = 2;
    ctx.strokeRect(-w / 2 + 14, -h / 2 - 14, w - 28, 28);

    ctx.fillStyle = '#0F172A';
    ctx.font = '800 15px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -h / 2);

    ctx.restore();
  }

  function drawOverheatingPhone(ctx, x, y, rotDeg, isError, frame) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(deg2rad(rotDeg));

    // Phone shell
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = isError ? '#EF4444' : '#38BDF8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-16, -28, 32, 56, 6);
    ctx.fill();
    ctx.stroke();

    // Glowing screen
    ctx.fillStyle = isError ? '#FCA5A5' : '#BAE6FD';
    ctx.fillRect(-12, -22, 24, 42);

    // Thermal heat waves & electric sparks
    if (isError) {
      for (let i = 0; i < 3; i++) {
        const wy = -36 - ((frame * 1.4 + i * 14) % 24);
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-10 + i * 10, wy);
        ctx.quadraticCurveTo(-14 + i * 10, wy - 5, -10 + i * 10, wy - 10);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawCrashDust(ctx, x, y, progress) {
    if (progress <= 0 || progress >= 1) return;
    const alpha = clamp(1 - progress, 0, 1);
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const dist = (25 + (i % 4) * 18) * progress;
      const r = lerp(18, 6, progress);
      ctx.fillStyle = `rgba(148, 163, 184, ${(alpha * 0.55).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x + side * dist, y - progress * 22 - (i % 3) * 8, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMiniWifiRouter(ctx, x, y, frame, isDead) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = isDead ? '#EF4444' : '#0284C7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-18, -10, 36, 20, 5);
    ctx.fill();
    ctx.stroke();

    // Two antennas
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -10); ctx.lineTo(-14, -28);
    ctx.moveTo(10, -10); ctx.lineTo(14, -28);
    ctx.stroke();

    // Blinking LED
    ctx.fillStyle = isDead ? (frame % 12 < 6 ? '#EF4444' : '#7F1D1D') : (frame % 10 < 5 ? '#38BDF8' : '#0EA5E9');
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Faint signal arcs or red X
    if (!isDead) {
      for (let i = 0; i < 2; i++) {
        ctx.strokeStyle = `rgba(2, 132, 199, ${0.7 - i * 0.28})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -26, 10 + i * 9 + (frame % 8) * 0.5, -Math.PI * 0.8, -Math.PI * 0.2);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-7, -36); ctx.lineTo(7, -22);
      ctx.moveTo(7, -36); ctx.lineTo(-7, -22);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawEmptyWalletAndMoth(ctx, x, y, dt) {
    ctx.save();
    ctx.translate(x, y);
    // Upside down open brown leather wallet
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-20, -12, 40, 22, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#92400E';
    ctx.fillRect(-16, 4, 32, 8);

    // Flapping animated cartoon moth flying out
    const flap = Math.sin(dt * 38);
    const mx = Math.sin(dt * 7) * 26;
    const my = 18 - dt * 58;
    ctx.save();
    ctx.translate(mx, my);
    ctx.fillStyle = '#D6D3D1';
    ctx.strokeStyle = '#57534E';
    ctx.lineWidth = 1.6;
    // Left wing
    ctx.beginPath();
    ctx.ellipse(-7, 0, 8, Math.max(2, Math.abs(flap) * 6), -0.3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // Right wing
    ctx.beginPath();
    ctx.ellipse(7, 0, 8, Math.max(2, Math.abs(flap) * 6), 0.3, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // Body
    ctx.fillStyle = '#44403C';
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawLaserBlade(ctx, x, y, angleDeg) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(deg2rad(angleDeg));
    ctx.shadowColor = '#10B981';
    ctx.shadowBlur = 18;
    // Glowing emerald cursor katana
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0F766E';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(14, -95);
    ctx.lineTo(0, -135);
    ctx.lineTo(-8, -95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawGraduationCap(ctx, x, y, tiltDeg) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(deg2rad(tiltDeg));
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.fillRect(-18, -6, 36, 14);
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(32, -6);
    ctx.lineTo(0, 4);
    ctx.lineTo(-32, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gold tassel
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(4, -6);
    ctx.lineTo(24, 2);
    ctx.lineTo(24, 18);
    ctx.stroke();
    ctx.restore();
  }

  function drawPaperPlane(ctx, x, y, rotDeg, sc) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(deg2rad(rotDeg));
    ctx.scale(sc, sc);
    ctx.fillStyle = '#ECFDF5';
    ctx.strokeStyle = '#0F766E';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-16, -12);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-16, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawSmartphoneFlash(ctx, x, y, flashP) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-14, -24, 28, 48, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#A7F3D0';
    ctx.fillRect(-10, -18, 20, 34);
    if (flashP > 0 && flashP < 1) {
      const r = lerp(6, 56, easeOutCubic(flashP));
      ctx.strokeStyle = `rgba(250, 204, 21, ${(1 - flashP).toFixed(2)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.moveTo(Math.cos(a) * (r * 0.4), -16 + Math.sin(a) * (r * 0.4));
        ctx.lineTo(Math.cos(a) * r, -16 + Math.sin(a) * r);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // 8. FULL 60-SECOND STICKMAN CHOREOGRAPHY DIRECTOR ("ANIMATOR VS ANIMATION")
  // =========================================================================
  function renderStickmanDirector(ctx, frame, t, timeline) {
    const FLOOR_Y = 1255;
    const acts = (timeline && timeline.acts) || {
      act1:  { startSec: 0.0,   endSec: 10.45 },
      act2:  { startSec: 10.45, endSec: 18.54 },
      act3A: { startSec: 18.54, endSec: 24.97 },
      act3B: { startSec: 24.97, endSec: 31.50 },
      act4A: { startSec: 31.50, endSec: 35.79 },
      act4B: { startSec: 35.79, endSec: 37.20 },
      act4C: { startSec: 37.20, endSec: 43.63 },
      act5:  { startSec: 43.63, endSec: 49.80 },
      act6:  { startSec: 49.80, endSec: 60.0 },
    };
    const tr = (timeline && timeline.triggers) || {};
    const tSrvDown = tr.server_down || 8.6;
    const tMoth = tr.moth_wallet || 13.7;
    const tStamp = (tr.stamp_slam || 16.9) + 0.12;
    const tSprint = tr.advisor_sprint || 21.0;
    const tSlash = tr.blade_slash || 22.8;
    const tHighFive = (tr.high_five || 29.4) + 0.30;
    const tCap = (tr.tile_nsp_cap || 34.2) + 0.25;
    const tMind = tr.mind_blown || 41.2;
    const tSnap = (tr.screenshot_snap || 49.8) + 0.25;
    const tFwd = tr.forward_tray || 54.0;

    // Fade gently into seamless white loop during final 1.0s
    const loopStart = ((timeline && timeline.durationSec) || 60.0) - 1.0;
    if (t >= loopStart) {
      ctx.save();
      ctx.globalAlpha = clamp(1 - (t - loopStart) / 0.75, 0, 1);
    }

    // -----------------------------------------------------------------------
    // ACT 1 & ACT 2: WHITE LUXURY STAGE — ROUTER PANIC, EMPTY MOTH WALLET & BOX FALL!
    // -----------------------------------------------------------------------
    if (t < acts.act3A.startSec) {
      const wobbleAmp = t < tSrvDown ? 2.2 : t < tStamp ? 4.8 : 0;
      const wobble = Math.sin(t * 9.5) * wobbleAmp;
      const fallDt = Math.max(0, t - tStamp);
      const isFalling = t >= tStamp;

      draw3DFormBox(ctx, 200, FLOOR_Y, 154, 76, wobble * 0.25, 'COLLEGE FORMS', '#0F766E');
      draw3DFormBox(ctx, 204 + wobble * 0.5, FLOOR_Y - 76, 142, 74, wobble * 0.55, 'RTE / MYSY', '#DC2626');

      let topBoxX = 198 + wobble * 1.1;
      let topBoxY = FLOOR_Y - 150;
      let topBoxTilt = wobble;
      if (isFalling) {
        const tipP = easeOutCubic(clamp(fallDt / 0.35, 0, 1));
        topBoxTilt = lerp(wobble, -62, tipP);
        topBoxX = lerp(198, 138, tipP);
        topBoxY = Math.min(FLOOR_Y, FLOOR_Y - 150 + 0.5 * 1400 * fallDt * fallDt);
      }
      draw3DFormBox(ctx, topBoxX, topBoxY, 132, 72, topBoxTilt, '19.9KB PANIC', '#EF4444');

      let sPose;
      if (t < acts.act2.startSec) {
        // Seated frantically holding blinking Wi-Fi router high trying to catch 5G!
        const shiver = Math.sin(t * 20) * 3;
        const routerReachY = lerp(-40, -145, Math.sin(t * 4) * 0.5 + 0.5);
        sPose = {
          ...BASE_POSE,
          x: topBoxX - 4,
          y: topBoxY - 30,
          scale: 1.06,
          facing: 1,
          torsoLeanDeg: t < tSrvDown ? 10 : -8,
          headTiltDeg: -10,
          hipDrop: 24,
          lHip: -60, lKnee: 82,
          rHip: -52, rKnee: 76,
          lShoulder: -55 + shiver, lElbow: -42,
          rShoulder: 145 + shiver * 2, rElbow: -14, // arm high up holding router!
          rHandGesture: 'point',
          lookX: 0.7, lookY: -0.45,
          emotion: t < tSrvDown ? 'panicked_sweating' : 'shocked_jawdrop',
          isTalking: true,
        };
        renderStickmanV3(ctx, sPose, 'student', false, frame, 11);
        drawMiniWifiRouter(ctx, sPose.x + 34, sPose.y - 165 + routerReachY * 0.12, frame, t >= tSrvDown);
      } else if (t < tStamp) {
        // Act 2: Student flips empty brown wallet upside down -> moth flutters out!
        const shiver = Math.sin(t * 22) * 3;
        sPose = {
          ...BASE_POSE,
          x: topBoxX - 6,
          y: topBoxY - 30,
          scale: 1.06,
          facing: 1,
          torsoLeanDeg: -6 + wobble * 0.6,
          headTiltDeg: -8,
          hipDrop: 24,
          lHip: -58, lKnee: 80,
          rHip: -50, rKnee: 72,
          lShoulder: 78, lElbow: -25,
          rShoulder: 108 + shiver * 2, rElbow: 12,
          lHandGesture: 'open_panic',
          rHandGesture: 'open',
          lookX: 0.85, lookY: -0.25,
          emotion: 'panicked_sweating',
          isTalking: true,
        };
        renderStickmanV3(ctx, sPose, 'student', false, frame, 15);
        if (t >= tMoth) {
          drawEmptyWalletAndMoth(ctx, sPose.x + 82, sPose.y - 98, t - tMoth);
        } else {
          drawOverheatingPhone(ctx, sPose.x + 62, sPose.y - 84, -12, true, frame);
        }
      } else if (fallDt < 0.48) {
        const p = fallDt / 0.48;
        const flail = Math.sin(fallDt * 45) * 35;
        sPose = {
          ...BASE_POSE,
          x: lerp(topBoxX - 6, 315, p),
          y: lerp(topBoxY - 22, FLOOR_Y, p * p),
          scale: 1.08,
          facing: 1,
          bodyRotDeg: lerp(-15, 86, p),
          torsoLeanDeg: -18,
          headTiltDeg: -12,
          lHip: -35 + flail, lKnee: 45,
          rHip: 30 - flail, rKnee: 40,
          lShoulder: -125 + flail, lElbow: -15,
          rShoulder: 135 - flail, rElbow: 15,
          lHandGesture: 'open_panic', rHandGesture: 'open_panic',
          emotion: 'terrified_falling',
        };
        renderStickmanV3(ctx, sPose, 'student', false, frame, 19);
      } else {
        const impactDt = fallDt - 0.48;
        const bounceH = impactDt < 0.36 ? Math.abs(Math.sin((impactDt / 0.36) * Math.PI)) * 26 : 0;
        drawCrashDust(ctx, 325, FLOOR_Y, clamp(impactDt / 0.7, 0, 1));
        sPose = {
          ...BASE_POSE,
          x: 325,
          y: FLOOR_Y - bounceH - 10,
          scale: 1.08,
          facing: 1,
          bodyRotDeg: 82,
          squashX: impactDt < 0.16 ? 1.30 : 1.0,
          squashY: impactDt < 0.16 ? 0.74 : 1.0,
          lHip: -18, lKnee: 32,
          rHip: 16, rKnee: 22,
          lShoulder: -55, lElbow: -25,
          rShoulder: 75, rElbow: 20,
          emotion: 'dizzy_concussed',
        };
        renderStickmanV3(ctx, sPose, 'student', false, frame, 21);
      }
      return;
    }

    // -----------------------------------------------------------------------
    // ACT 3A (Matrix Freeze -> Advisor Sprints + Leaps with Laser Blade!)
    // -----------------------------------------------------------------------
    if (t >= acts.act3A.startSec && t < acts.act3B.startSec) {
      let sPose;
      if (t < acts.act3A.startSec + 1.35) {
        // Frozen mid-groan on the floor!
        sPose = {
          ...BASE_POSE,
          x: 325, y: FLOOR_Y - 10,
          scale: 1.08, facing: 1,
          bodyRotDeg: 82,
          lHip: -20, lKnee: 35, rHip: 18, rKnee: 25,
          lShoulder: -45, lElbow: -25, rShoulder: 65, rElbow: 20,
          emotion: 'peeking_curious',
        };
      } else if (t < tSlash) {
        const standP = easeOutCubic(clamp((t - (acts.act3A.startSec + 1.35)) / 0.6, 0, 1));
        sPose = blendPose(
          { x: 325, y: FLOOR_Y - 10, bodyRotDeg: 82, scale: 1.08, emotion: 'peeking_curious' },
          { x: 240, y: FLOOR_Y, bodyRotDeg: 0, scale: 1.12, lShoulder: -40, rShoulder: 85, rHandGesture: 'point', lookX: 0.7, lookY: -0.45, emotion: 'awe_amazed' },
          standP
        );
      } else {
        const jumpP = Math.abs(Math.sin((t - tSlash) * 5.2));
        sPose = {
          ...BASE_POSE,
          x: 240, y: FLOOR_Y - jumpP * 40,
          scale: 1.12, torsoLeanDeg: -6,
          lShoulder: -128, lElbow: -16,
          rShoulder: 132, rElbow: 16,
          lHandGesture: 'fist_pump', rHandGesture: 'fist_pump',
          lookX: 0.5, lookY: -0.4,
          emotion: 'cheering_ecstatic', isTalking: true,
        };
      }
      renderStickmanV3(ctx, sPose, 'student', false, frame, 23);

      // M&K Advisor sprints from left with realistic running gait -> leaps UP to slash receipt at tSlash!
      if (t >= tSprint) {
        const leapStart = tSlash - 0.35;
        const leapEnd = tSlash + 0.85;
        const inAir = t >= leapStart && t <= leapEnd;
        const leapProg = inAir ? clamp((t - leapStart) / 1.2, 0, 1) : 0;
        const leapArc = inAir ? Math.sin(leapProg * Math.PI) * 340 : 0;
        const mX = t < tSlash + 0.65
          ? lerp(-70, 560, easeOutCubic(clamp((t - tSprint) / Math.max(0.7, (tSlash - tSprint) + 0.4), 0, 1)))
          : lerp(560, 770, easeOutCubic(clamp((t - (tSlash + 0.65)) / 0.9, 0, 1)));

        const distTraveled = Math.abs(mX - (-70));
        const runWeight = inAir
          ? 0
          : t < tSlash + 0.65
            ? clamp(1 - (t - (tSlash + 0.45)) * 2, 0, 1)
            : clamp(1 - (t - (tSlash + 0.65)) / 0.9, 0, 1);
        const runGait = solveWalkPose(distTraveled * 0.048, runWeight, true);
        const airPose = {
          hipDrop: 6,
          torsoLeanDeg: lerp(24, -8, leapProg),
          lHip: -38, lKnee: -72, lFootPitch: 24,
          rHip: 44, rKnee: -48, rFootPitch: -10,
          lShoulder: -55, lElbow: 42,
        };
        const legs = inAir ? airPose : runGait;

        const mPose = {
          ...BASE_POSE,
          x: mX,
          y: FLOOR_Y - leapArc,
          scale: 1.16,
          facing: 1,
          ...legs,
          rShoulder: t < tSlash + 0.2 ? 128 : 42,
          rElbow: t < tSlash + 0.2 ? 18 : 28,
          rHandGesture: t < tSlash + 0.2 ? 'grip' : 'present',
          lHandGesture: 'open',
          lookX: 0.7, lookY: -0.35,
          emotion: 'confident_mentor',
          isTalking: true,
        };
        renderStickmanV3(ctx, mPose, 'mentor', false, frame, 29);
        if (t < tSlash + 0.55) {
          drawLaserBlade(ctx, mPose.x + 62, mPose.y - 120, t >= tSlash ? 65 : -24);
        }
      }
      return;
    }

    // -----------------------------------------------------------------------
    // ACT 3B -> ACT 7: CLEAN WHITE LUXURY STAGE — DUO WITH REALISTIC WALKING!
    // -----------------------------------------------------------------------
    let studentPose = {
      ...BASE_POSE,
      x: 245,
      y: FLOOR_Y,
      scale: 1.12,
      facing: 1,
      emotion: 'awe_amazed',
    };
    let mentorPose = {
      ...BASE_POSE,
      x: 770,
      y: FLOOR_Y,
      scale: 1.16,
      facing: -1,
      emotion: 'confident_mentor',
      isTalking: true,
    };

    // ACT 3B: Walk naturally to center -> High-Five Slap -> Walk smoothly back out!
    if (t >= acts.act3B.startSec && t < acts.act4A.startSec) {
      const dur3B = acts.act4A.startSec - acts.act3B.startSec;
      const walkInP = easeInOutCubic(clamp((t - acts.act3B.startSec) / 1.45, 0, 1));
      const walkOutStart = acts.act4A.startSec - 0.75;
      const walkOutP = easeInOutCubic(clamp((t - walkOutStart) / 0.75, 0, 1));

      const hfDt = t - tHighFive;
      const sx = walkOutP > 0 ? lerp(442, 245, walkOutP) : lerp(245, 442, walkInP);
      const mx = walkOutP > 0 ? lerp(582, 770, walkOutP) : lerp(770, 582, walkInP);

      const walkInBlend = Math.sin(clamp((t - acts.act3B.startSec) / 1.45, 0, 1) * Math.PI);
      const walkOutBlend = walkOutP > 0 ? Math.sin(clamp((t - walkOutStart) / 0.75, 0, 1) * Math.PI) : 0;
      const sWalkIntensity = Math.max(walkInBlend, walkOutBlend);
      const mWalkIntensity = Math.max(walkInBlend, walkOutBlend);

      const sStepPhase = (walkOutP > 0 ? (442 - sx) : (sx - 245)) * 0.055;
      const mStepPhase = (walkOutP > 0 ? (mx - 582) : (770 - mx)) * 0.055;
      const sGait = solveWalkPose(sStepPhase, sWalkIntensity, false);
      const mGait = solveWalkPose(mStepPhase, mWalkIntensity, false);

      const liftArm = hfDt > -0.45 && hfDt < 0.75 ? lerp(42, 138, easeOutCubic(clamp((hfDt + 0.45) / 0.45, 0, 1))) : null;

      studentPose = {
        ...studentPose,
        ...sGait,
        x: sx,
        facing: walkOutP > 0.15 && walkOutP < 0.92 ? -1 : 1,
        y: FLOOR_Y - (hfDt >= 0 && hfDt < 0.35 ? Math.sin((hfDt / 0.35) * Math.PI) * 18 : 0),
        torsoLeanDeg: sGait.torsoLeanDeg + (liftArm ? 6 : 0),
        rShoulder: liftArm !== null ? liftArm : sGait.rShoulder,
        rElbow: liftArm !== null ? 24 : sGait.rElbow,
        rHandGesture: liftArm !== null ? 'open' : 'present',
        lookX: 0.8,
        emotion: hfDt >= 0 ? 'cheering_ecstatic' : 'awe_amazed',
      };
      mentorPose = {
        ...mentorPose,
        ...mGait,
        x: mx,
        facing: walkOutP > 0.15 && walkOutP < 0.92 ? 1 : -1,
        y: FLOOR_Y - (hfDt >= 0 && hfDt < 0.35 ? Math.sin((hfDt / 0.35) * Math.PI) * 18 : 0),
        torsoLeanDeg: mGait.torsoLeanDeg + (liftArm ? 6 : 0),
        rShoulder: liftArm !== null ? liftArm : mGait.rShoulder,
        rElbow: liftArm !== null ? 24 : mGait.rElbow,
        rHandGesture: liftArm !== null ? 'open' : 'present',
        lookX: 0.8,
        emotion: 'confident_mentor',
      };

      // Emerald High-Five starburst between hands!
      if (hfDt >= 0 && hfDt < 0.75) {
        const bp = hfDt / 0.75;
        ctx.save();
        ctx.strokeStyle = `rgba(16, 185, 129, ${(1 - bp).toFixed(2)})`;
        ctx.lineWidth = 4;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(512 + Math.cos(a) * (10 + bp * 12), FLOOR_Y - 122 + Math.sin(a) * (10 + bp * 12));
          ctx.lineTo(512 + Math.cos(a) * (24 + bp * 46), FLOOR_Y - 122 + Math.sin(a) * (24 + bp * 46));
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // ACT 4A..4C: Pillar Micro-Skits (Grad Cap Drop, Paper Plane Toss, Mind-Blown Sparkles)
    else if (t >= acts.act4A.startSec && t < acts.act5.startSec) {
      studentPose.x = 245;
      mentorPose.x = 770;
      if (t < acts.act4B.startSec) {
        studentPose = { ...studentPose, y: FLOOR_Y - Math.abs(Math.sin(t * 4.5)) * 12, rShoulder: 104, rHandGesture: 'point', lookY: -0.5, emotion: 'cheering_ecstatic' };
        mentorPose = { ...mentorPose, rShoulder: 92, rHandGesture: 'point', lookY: -0.45, emotion: 'proud_pointing' };
      } else if (t < acts.act4C.startSec) {
        // Pillar 02: Mentor throws paper plane upward toward Boarding Pass!
        const throwP = clamp((t - acts.act4B.startSec) / 0.9, 0, 1);
        studentPose = { ...studentPose, rShoulder: 112, rHandGesture: 'point', lookY: -0.55, emotion: 'awe_amazed' };
        mentorPose = { ...mentorPose, rShoulder: lerp(-95, 118, easeOutCubic(throwP)), rHandGesture: 'throw', lookY: -0.55, emotion: 'confident_mentor' };
        if (throwP > 0.25) {
          const fp = (throwP - 0.25) / 0.75;
          drawPaperPlane(ctx, lerp(720, 480, fp), lerp(FLOOR_Y - 135, 790, fp), lerp(-35, -18, fp), 1.0);
        }
      } else {
        // Pillar 03: Mind-Blown gesture with golden sparkles!
        const mb = t >= tMind;
        studentPose = {
          ...studentPose,
          lShoulder: mb ? -145 : -25,
          rShoulder: mb ? 145 : 102,
          lHandGesture: 'open_panic',
          rHandGesture: mb ? 'open_panic' : 'point',
          emotion: mb ? 'cheering_ecstatic' : 'awe_amazed',
          lookY: -0.5,
        };
        mentorPose = { ...mentorPose, rShoulder: 92, rHandGesture: 'point', lookY: -0.45, emotion: 'proud_pointing' };
      }
    }

    // ACT 5: Skeptical Head-Scratch -> Live Browser Cheer!
    else if (t >= acts.act5.startSec && t < acts.act6.startSec) {
      studentPose.x = 245;
      mentorPose.x = 770;
      if (t < (tr.wa_reply || 46.2)) {
        studentPose = {
          ...studentPose,
          torsoLeanDeg: -5,
          headTiltDeg: 12,
          lShoulder: 35, lElbow: -65,
          rShoulder: -158, rElbow: 74,
          rHandGesture: 'scratch_head',
          lookX: 0.2, lookY: -0.35,
          emotion: 'confused_headscratch',
        };
        mentorPose = { ...mentorPose, rShoulder: 78, rHandGesture: 'point', emotion: 'reassuring_smile' };
      } else {
        studentPose = {
          ...studentPose,
          y: FLOOR_Y - Math.abs(Math.sin(t * 6)) * 18,
          lShoulder: -115, rShoulder: 120,
          lHandGesture: 'fist_pump', rHandGesture: 'fist_pump',
          lookX: 0.5, lookY: -0.4,
          emotion: 'awe_amazed',
        };
        mentorPose = { ...mentorPose, rShoulder: 95, rHandGesture: 'open', emotion: 'proud_pointing' };
      }
    }

    // ACT 6: Smartphone Screenshot Flash -> Paper-Plane Step & Launch -> ACT 7: Editor Promo!
    else if (t >= acts.act6.startSec && (!acts.act7 || t < acts.act7.startSec)) {
      if (t < tFwd) {
        const snapDt = t - tSnap;
        studentPose = {
          ...studentPose,
          x: 240,
          torsoLeanDeg: 6,
          lShoulder: -38,
          lElbow: 30,
          rShoulder: 126,
          rElbow: 24,
          rHandGesture: 'grip',
          lookX: 0.1, lookY: -0.1,
          emotion: 'selfie_pose',
        };
        mentorPose = {
          ...mentorPose,
          x: 775,
          torsoLeanDeg: 6,
          lShoulder: -30,
          lElbow: 26,
          rShoulder: 122,
          rElbow: 28,
          rHandGesture: 'thumbs_up',
          lookX: 0.1, lookY: -0.1,
          emotion: 'selfie_pose',
        };
        renderStickmanV3(ctx, studentPose, 'student', false, frame, 31);
        renderStickmanV3(ctx, mentorPose, 'mentor', false, frame, 57);
        drawSmartphoneFlash(ctx, studentPose.x + 56, studentPose.y - 128, snapDt >= 0 ? clamp(snapDt / 0.45, 0, 1) : -1);
        if (t >= loopStart) ctx.restore();
        return;
      } else {
        const throwP = clamp((t - tFwd) / 0.85, 0, 1);
        const stepBlend = Math.sin(throwP * Math.PI);
        const sx = lerp(240, 305, easeOutCubic(throwP));
        const sStep = solveWalkPose((sx - 240) * 0.06, stepBlend, false);
        studentPose = {
          ...studentPose,
          ...sStep,
          x: sx,
          torsoLeanDeg: lerp(-12, 16, throwP),
          rShoulder: lerp(-110, 118, easeOutCubic(throwP)),
          rElbow: lerp(40, 18, throwP),
          rHandGesture: throwP > 0.72 ? 'wave' : 'throw',
          emotion: 'celebrating_victory',
        };
        mentorPose = {
          ...mentorPose,
          x: 775,
          rShoulder: 124 + Math.sin(t * 10) * 16,
          rElbow: 32,
          rHandGesture: 'wave',
          emotion: 'waving_goodbye',
        };
      }
    }

    // ACT 7: Ved Mangukiya Editor Promo — Proud Presentation & Thumbs Up!
    else if (acts.act7 && t >= acts.act7.startSec) {
      const local7 = t - acts.act7.startSec;
      const walkBackP = easeOutCubic(clamp(local7 / 0.6, 0, 1));
      const sx = lerp(305, 228, walkBackP);
      const sStep = solveWalkPose((305 - sx) * 0.06, Math.sin(walkBackP * Math.PI), false);
      studentPose = {
        ...studentPose,
        ...sStep,
        x: sx,
        facing: 1,
        lShoulder: -24, lElbow: 26,
        rShoulder: 112 + Math.sin(t * 4) * 5, rElbow: 30,
        rHandGesture: 'thumbs_up',
        lHandGesture: 'present',
        lookX: 0.75, lookY: -0.35,
        emotion: 'celebrating_victory',
      };
      mentorPose = {
        ...mentorPose,
        x: 782,
        facing: -1,
        lShoulder: -26, lElbow: 28,
        rShoulder: 116 + Math.sin(t * 6) * 8, rElbow: 28,
        rHandGesture: 'wave',
        lHandGesture: 'thumbs_up',
        lookX: 0.75, lookY: -0.35,
        emotion: 'reassuring_smile',
      };
    }

    renderStickmanV3(ctx, studentPose, 'student', false, frame, 31);
    renderStickmanV3(ctx, mentorPose, 'mentor', false, frame, 57);

    // Draw Dropping Graduation Cap on Student's head in Act 4A
    if (t >= tCap && t < acts.act4B.startSec) {
      const dropP = easeOutCubic(clamp((t - tCap) / 0.42, 0, 1));
      const targetHeadY = studentPose.y - 182 * studentPose.scale;
      const capY = lerp(800, targetHeadY, dropP);
      drawGraduationCap(ctx, studentPose.x, capY, lerp(-18, -5, dropP));
    }

    if (t >= loopStart) ctx.restore();
  }

  global.StickmanV3 = {
    renderStickmanDirector,
    renderStickmanV3,
    EMOTIONS,
  };
})(window);
