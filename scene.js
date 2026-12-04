// Deterministic 60fps 3D Spatial Motion & Micro-Detail Engine — M&K Advisor (1080x1920)
// Synced word/phrase-for-word against ElevenLabs Pratik Audio via sync_timeline.json

let TIMELINE = null;
let LAST_CUE_IDX = 0;

async function initEngine() {
  const res = await fetch('./sync_timeline.json');
  TIMELINE = await res.json();
  window.TIMELINE = TIMELINE;
  buildCoinLayers();
  const sTop = document.getElementById('slice-top');
  const sBot = document.getElementById('slice-bottom');
  const rawHtml = document.getElementById('thermal-receipt').innerHTML;
  sTop.innerHTML = rawHtml;
  sBot.innerHTML = rawHtml;
  window.__ENGINE_READY = true;
}

// Clean Zero-Z-Fighting 3D Coin Medallion (companion badge to 3D Gujarat No.1 Map)
function buildCoinLayers() {
  const wrap = document.getElementById('coin-3d-wrap');
  if (!wrap || wrap.children.length > 0) return;

  const edge = document.createElement('div');
  edge.className = 'coin-layer';
  edge.style.inset = '2px';
  edge.style.background = 'linear-gradient(135deg, #FDE68A 0%, #D97706 50%, #92400E 100%)';
  edge.style.transform = 'translateZ(0px)';
  wrap.appendChild(edge);

  const front = document.createElement('div');
  front.className = 'coin-layer';
  front.style.transform = 'translateZ(5px)';
  front.style.backfaceVisibility = 'hidden';
  front.style.webkitBackfaceVisibility = 'hidden';
  front.style.background = 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #F1F5F9 60%, #E2E8F0 100%)';
  front.style.border = '4px solid #D97706';
  front.style.boxShadow = '0 14px 28px rgba(15, 118, 110, 0.24), inset 0 0 12px rgba(245, 158, 11, 0.25)';
  front.style.display = 'flex';
  front.style.flexDirection = 'column';
  front.style.alignItems = 'center';
  front.style.justifyContent = 'center';
  front.style.padding = '8px';
  front.innerHTML = `
    <img src="./assets/mk-advisor-logo.png" style="width:54px;height:52px;object-fit:contain;" />
    <div class="tabular" style="margin-top:2px;background:#0F766E;color:#FFFFFF;padding:2px 8px;border-radius:999px;font-size:9px;font-weight:900;">NO.1 • ₹0</div>
  `;
  wrap.appendChild(front);

  const back = document.createElement('div');
  back.className = 'coin-layer';
  back.style.transform = 'translateZ(-5px) rotateY(180deg)';
  back.style.backfaceVisibility = 'hidden';
  back.style.webkitBackfaceVisibility = 'hidden';
  back.style.background = 'radial-gradient(circle at 35% 30%, #34D399 0%, #0F766E 65%, #064E3B 100%)';
  back.style.border = '4px solid #F59E0B';
  back.style.display = 'flex';
  back.style.flexDirection = 'column';
  back.style.alignItems = 'center';
  back.style.justifyContent = 'center';
  back.innerHTML = `
    <div class="tabular" style="font-size:36px;font-weight:900;color:#FFFFFF;line-height:1;">₹0</div>
    <div class="tabular" style="font-size:10px;font-weight:800;letter-spacing:0.06em;color:#A7F3D0;margin-top:2px;">વિના મૂલ્યે</div>
  `;
  wrap.appendChild(back);
}

const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);

function easeOutCubic(t) {
  t = clamp(t, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

function easeOutQuint(t) {
  t = clamp(t, 0, 1);
  return 1 - Math.pow(1 - t, 5);
}

function easeInOutCubic(t) {
  t = clamp(t, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function springPop(t) {
  t = clamp(t, 0, 1);
  if (t === 0 || t === 1) return t;
  return 1 - Math.exp(-7.2 * t) * Math.cos(t * Math.PI * 1.65);
}

function showEl(id, displayVal = 'flex') {
  const el = document.getElementById(id);
  if (el && el.style.display !== displayVal) el.style.display = displayVal;
  return el;
}

function hideEl(id) {
  const el = document.getElementById(id);
  if (el && el.style.display !== 'none') el.style.display = 'none';
  return el;
}

function hash01(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// ---------------------------------------------------------------------------
// CANVAS PARTICLES + STICKMAN V3 PHYSICS + MATRIX INK FREEZE
// ---------------------------------------------------------------------------
function drawCanvasFX(frame, t) {
  const canvas = document.getElementById('fx-canvas');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1080, 1920);

  const acts = TIMELINE.acts;
  const tr = TIMELINE.triggers;
  const tSrvDown = tr.server_down || 8.6;
  const tStamp = (tr.stamp_slam || 16.9) + 0.12;
  const tSlash = tr.blade_slash || 22.8;

  // 1. Crisp 2% architectural grain
  ctx.fillStyle = 'rgba(15, 23, 42, 0.025)';
  for (let i = 0; i < 85; i++) {
    ctx.fillRect(hash01(frame * 191 + i * 7) * 1080, hash01(frame * 313 + i * 11) * 1920, 2, 2);
  }

  // 2. Act 1 Electrical Error Zaps when Server 503 strikes!
  if (t >= tSrvDown && t < acts.act2.startSec) {
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.85)';
    ctx.lineWidth = 3;
    for (let b = 0; b < 4; b++) {
      const sx = 240 + hash01(frame * 17 + b) * 540;
      const sy = 380 + hash01(frame * 29 + b) * 180;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (hash01(frame * 41 + b) - 0.5) * 90, sy + (hash01(frame * 53 + b) - 0.5) * 90);
      ctx.lineTo(sx + (hash01(frame * 67 + b) - 0.5) * 130, sy + (hash01(frame * 79 + b) - 0.5) * 130);
      ctx.stroke();
    }
  }

  // 3. Act 2 Stamp Ink Droplets -> FROZEN MID-AIR during Matrix Freeze (Act 3A first 1.2s)!
  const freezeEnd = acts.act3A.startSec + 1.25;
  if (t >= tStamp && t <= freezeEnd + 0.5) {
    // Freeze particle time when entering Act 3A!
    const effDt = t < acts.act3A.startSec
      ? (t - tStamp)
      : t < freezeEnd
        ? (acts.act3A.startSec - tStamp)
        : (acts.act3A.startSec - tStamp) + (t - freezeEnd);
    const alpha = clamp(1 - effDt / 1.85, 0, 1);
    for (let i = 0; i < 22; i++) {
      const ang = (i / 22) * Math.PI * 2 + hash01(i * 31) * 0.4;
      const spd = 160 + hash01(i * 47) * 310;
      const px = 512 + Math.cos(ang) * spd * effDt;
      const py = 540 + Math.sin(ang) * spd * effDt + 210 * effDt * effDt;
      ctx.fillStyle = `rgba(220, 38, 38, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, 3.5 + hash01(i * 19) * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Act 3A Laser Slice Emerald Sparks
  if (t >= tSlash && t <= tSlash + 1.1) {
    const dt = t - tSlash;
    const prog = clamp(dt / 0.35, 0, 1);
    for (let i = 0; i < 26; i++) {
      const frac = hash01(i * 53);
      if (frac > prog) continue;
      const sx = lerp(780, 220, frac);
      const sy = lerp(490, 610, frac);
      const age = dt - frac * 0.35;
      if (age < 0 || age > 0.75) continue;
      const vx = (hash01(i * 71) - 0.5) * 260;
      const vy = (hash01(i * 89) - 0.8) * 260;
      ctx.fillStyle = `rgba(16, 185, 129, ${clamp(1 - age / 0.75, 0, 1).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx + vx * age, sy + vy * age + 320 * age * age, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5. Stickman V3 Physics & "Animator vs Animation" Director
  const stickCanvas = document.getElementById('stickman-canvas');
  if (stickCanvas && window.StickmanV3) {
    const sCtx = stickCanvas.getContext('2d');
    sCtx.clearRect(0, 0, 1080, 1920);
    window.StickmanV3.renderStickmanDirector(sCtx, frame, t, TIMELINE);
  }
}

// ---------------------------------------------------------------------------
// REAL-TIME PHRASE-LOCKED CAPTIONS (Driven directly by TIMELINE.cues)
// ---------------------------------------------------------------------------
function updateCaptions(tMs) {
  const pill = document.getElementById('caption-pill');
  const creator = document.getElementById('creator-tag');
  if (!TIMELINE || !TIMELINE.cues) return;

  const totalMs = (TIMELINE.durationSec || 60.0) * 1000;
  const endMs = totalMs - 850;
  const act7StartMs = (TIMELINE.acts && TIMELINE.acts.act7 ? TIMELINE.acts.act7.startSec : 999) * 1000;
  if (tMs >= endMs) {
    pill.style.opacity = '0';
    creator.style.opacity = '0';
    return;
  }
  creator.style.opacity = tMs >= act7StartMs ? clamp(1 - (tMs - act7StartMs) / 300, 0, 1).toFixed(3) : '1';

  const cues = TIMELINE.cues;
  let active = null;
  if (LAST_CUE_IDX < cues.length) {
    const c = cues[LAST_CUE_IDX];
    const nextStart = LAST_CUE_IDX < cues.length - 1 ? cues[LAST_CUE_IDX + 1].startMs : totalMs;
    if (tMs >= c.startMs - 50 && tMs < nextStart) active = c;
  }
  if (!active) {
    for (let i = 0; i < cues.length; i++) {
      const c = cues[i];
      const nextStart = i < cues.length - 1 ? cues[i + 1].startMs : totalMs;
      if (tMs >= c.startMs - 50 && tMs < nextStart) {
        active = c;
        LAST_CUE_IDX = i;
        break;
      }
    }
  }

  if (!active) {
    pill.style.opacity = '0';
    return;
  }

  const fadeIn = easeOutCubic((tMs - (active.startMs - 50)) / 110);
  pill.style.opacity = fadeIn.toFixed(3);
  pill.style.transform = `translateY(${lerp(8, 0, fadeIn).toFixed(1)}px)`;

  const hlClass = active.color === 'crimson' ? 'hl-crimson' : 'hl-emerald';
  const html = active.text.replace(
    active.highlight,
    `<span class="${hlClass}">${active.highlight}</span>`
  );
  if (pill.innerHTML !== html) pill.innerHTML = html;
}

// ===========================================================================
// MASTER DETERMINISTIC FRAME RENDERER (60 FPS, ZERO DRIFT)
// ===========================================================================
window.renderFrame = function renderFrame(frameIndex, totalFrames) {
  if (!TIMELINE) return;
  const maxFrames = totalFrames || TIMELINE.totalFrames || 3600;
  const loopStart = (TIMELINE.durationSec || 60.0) - 1.0;
  const f = clamp(frameIndex, 0, maxFrames - 1);
  const t = f / 60.0;
  const tMs = t * 1000.0;
  const acts = TIMELINE.acts;
  const tr = TIMELINE.triggers;
  const floatY = Math.sin(t * 2.0) * 6;
  const floatTiltX = Math.cos(t * 1.4) * 2.2;
  const floatTiltY = Math.sin(t * 1.1) * 3.0;

  drawCanvasFX(f, t);
  updateCaptions(tMs);

  // Ambient Stage Tint: White Luxury + subtle crimson danger glow during crisis -> emerald/gold aura
  const amb = document.getElementById('ambient-tint');
  if (t < acts.act3A.startSec) {
    amb.style.background = 'radial-gradient(circle at 512px 540px, rgba(239, 68, 68, 0.08) 0%, rgba(255, 255, 255, 0) 64%)';
  } else if (t < loopStart) {
    amb.style.background = 'radial-gradient(circle at 512px 620px, rgba(16, 185, 129, 0.085) 0%, rgba(255, 255, 255, 0) 66%)';
  } else {
    amb.style.background = 'radial-gradient(circle at 512px 540px, rgba(239, 68, 68, 0.03) 0%, rgba(255, 255, 255, 0) 64%)';
  }

  // Phone Status Bar micro-drama: 5G -> E -> NO SERVICE & 14% -> 3% red blink!
  const sbTime = document.getElementById('sb-time');
  const sbSig = document.getElementById('sb-signal');
  const sbBat = document.getElementById('sb-battery');
  const tSrvDown = tr.server_down || 8.6;
  if (t < acts.act2.startSec) {
    sbTime.textContent = t > 2.5 ? '11:59 PM' : '11:58 PM';
    if (t < tSrvDown - 0.8) {
      sbSig.textContent = '▐▐▐ 5G';
      sbSig.style.background = 'rgba(15,23,42,0.08)';
      sbSig.style.color = '#0F172A';
      sbBat.textContent = '🔋 14%';
      sbBat.style.color = '#0F172A';
    } else if (t < tSrvDown) {
      sbSig.textContent = '▐ E';
      sbSig.style.background = '#FEF3C7';
      sbSig.style.color = '#B45309';
      sbBat.textContent = '🪫 6%';
      sbBat.style.color = '#DC2626';
    } else {
      sbSig.textContent = '⚠ NO SERVICE';
      sbSig.style.background = '#FEE2E2';
      sbSig.style.color = '#DC2626';
      sbBat.textContent = (f % 14 < 7) ? '🪫 3%' : '⚠ 3%';
      sbBat.style.color = '#DC2626';
    }
  } else {
    sbTime.textContent = '12:00 AM';
    sbSig.textContent = '▐▐▐ 5G';
    sbSig.style.background = 'rgba(16,185,129,0.14)';
    sbSig.style.color = '#0F766E';
    sbBat.textContent = '🔋 100%';
    sbBat.style.color = '#0F766E';
  }

  // Ghost "2019" / "GUJARAT NO.1" Watermark
  const ghost = document.getElementById('ghost-watermark');
  if (t >= acts.act3B.startSec && t < acts.act6.startSec) {
    showEl('ghost-watermark', 'block');
    ghost.textContent = t >= acts.act4A.startSec ? 'GUJARAT NO.1' : '2019';
    ghost.style.fontSize = t >= acts.act4A.startSec ? '124px' : '240px';
  } else {
    hideEl('ghost-watermark');
  }

  // Top Header: Dynamic Island (Act 1..3A) <-> Docked Brand Pill (Act 3B..7)
  const di = document.getElementById('dynamic-island');
  const diText = document.getElementById('di-text');
  const diDot = document.getElementById('di-dot');
  const docked = document.getElementById('docked-brand');

  if (t < acts.act3B.startSec) {
    showEl('dynamic-island', 'flex');
    hideEl('docked-brand');
    if (t >= acts.act3A.startSec) {
      di.style.borderColor = 'rgba(52, 211, 153, 0.78)';
      diDot.style.background = '#34D399';
      diText.textContent = t >= tr.free_reveal ? '✓ ૧૦૦% વિના મૂલ્યે • FREE OF COST' : '⏸ EDITOR OVERRIDE • PAUSED';
    } else if (t >= acts.act2.startSec) {
      di.style.borderColor = 'rgba(239, 68, 68, 0.78)';
      diDot.style.background = '#EF4444';
      diText.textContent = '🧾 CYBER CAFE BILL TRAP • SURAT';
    } else {
      di.style.borderColor = 'rgba(239, 68, 68, 0.65)';
      diDot.style.background = '#EF4444';
      diText.textContent = '⚠️ SURAT 12TH & COLLEGE DEADLINE • 11:58 PM';
    }
    const diPop = springPop(clamp(t / 0.45, 0, 1));
    di.style.transform = `scale(${lerp(0.84, 1.0, diPop).toFixed(3)})`;
    di.style.opacity = t >= loopStart + 0.3 ? '0' : '1';
  } else if (t < loopStart) {
    hideEl('dynamic-island');
    showEl('docked-brand', 'flex');
    const dp = easeOutQuint(clamp((t - acts.act3B.startSec) / 0.48, 0, 1));
    docked.style.opacity = dp.toFixed(3);
    docked.style.transform = `translateY(${lerp(-18, 0, dp).toFixed(1)}px)`;
  } else {
    hideEl('docked-brand');
    showEl('dynamic-island', 'flex');
    const loopFade = clamp((t - loopStart) / 0.7, 0, 1);
    di.style.opacity = loopFade.toFixed(3);
    di.style.borderColor = 'rgba(239, 68, 68, 0.65)';
    diDot.style.background = '#EF4444';
    diText.textContent = '⚠️ SURAT 12TH & COLLEGE DEADLINE • 11:58 PM';
  }

  // Hide all act layers initially, then display smoothly with ZERO blank frames!
  ['act-1a', 'act-1b', 'act-2b', 'act-3a', 'act-3b', 'act-3c', 'act-4', 'act-5', 'act-6'].forEach(hideEl);
  hideEl('hw-btn-vol');
  hideEl('hw-btn-pwr');

  // -------------------------------------------------------------------------
  // ACT 1: WHITE PREMIUM UPLOADER + DEEP-FRIED PHOTO + EXPIRY + OTP TOAST
  // -------------------------------------------------------------------------
  if (t < acts.act2.startSec) {
    const l1 = showEl('act-1a', 'flex');
    const pIn = springPop(clamp(t / 0.42, 0, 1));
    const exitFrac = clamp((t - (acts.act2.startSec - 0.32)) / 0.32, 0, 1);
    const barEl = document.getElementById('uploader-bar');
    const errEl = document.getElementById('uploader-error-banner');
    const msgEl = document.getElementById('uploader-size-msg');
    const badgeEl = document.getElementById('uploader-badge');
    const expEl = document.getElementById('session-countdown');
    const fnameEl = document.getElementById('photo-filename');
    const kbEl = document.getElementById('photo-kb-tag');
    const pixOv = document.getElementById('photo-pixel-overlay');
    const otpEl = document.getElementById('otp-toast');

    const secTick = 52 + Math.floor(clamp(t / tSrvDown, 0, 1) * 7);
    badgeEl.textContent = t >= tSrvDown ? '11:59:59 PM' : `11:58:${String(secTick).padStart(2, '0')} PM`;
    const expSec = Math.max(0, 5 - Math.floor((t / tSrvDown) * 5));
    expEl.textContent = `Session expires: 00:0${expSec}`;

    // Progressive "Deep-Fried" Compression Jumps
    const pct = clamp(t / (tr.photo_compress_end || tSrvDown), 0, 1);
    if (pct < 0.36) {
      fnameEl.textContent = 'photo.jpg';
      kbEl.textContent = '2.4 MB';
      kbEl.style.background = '#0284C7';
      pixOv.style.display = 'none';
      barEl.style.width = `${lerp(14, 52, pct / 0.36).toFixed(1)}%`;
      barEl.style.background = 'linear-gradient(90deg, #0284C7, #2563EB)';
    } else if (pct < 0.72) {
      fnameEl.textContent = 'photo_small.jpg';
      kbEl.textContent = '48 KB';
      kbEl.style.background = '#D97706';
      pixOv.style.display = 'block';
      pixOv.style.opacity = '0.45';
      barEl.style.width = `${lerp(52, 84, (pct - 0.36) / 0.36).toFixed(1)}%`;
      barEl.style.background = '#F59E0B';
    } else {
      fnameEl.textContent = 'photo_final_final_v3.jpg';
      kbEl.textContent = '20.1 KB!';
      kbEl.style.background = '#DC2626';
      pixOv.style.display = 'block';
      pixOv.style.opacity = '0.92';
      barEl.style.width = '99%';
      barEl.style.background = '#EF4444';
    }

    otpEl.style.opacity = (t >= 3.2 && t < tSrvDown + 0.6) ? '1' : '0.45';

    if (t >= tSrvDown) {
      errEl.style.display = 'flex';
      msgEl.textContent = 'Error 503: MYSY Portal Gateway Timed Out!';
      msgEl.style.color = '#DC2626';
      const shakeX = Math.sin(t * 78) * Math.exp(-(t - tSrvDown) * 3.5) * 14;
      l1.style.transform = `translate3d(${shakeX.toFixed(1)}px, ${lerp(0, -34, easeOutQuint(exitFrac)).toFixed(1)}px, 0) scale(${lerp(1, 0.92, exitFrac).toFixed(3)}) rotateX(${lerp(0, 8, exitFrac).toFixed(1)}deg)`;
      l1.style.opacity = (1 - exitFrac).toFixed(3);
    } else {
      errEl.style.display = 'none';
      msgEl.textContent = 'Compressing for MYSY Portal (Max 20.0 KB)...';
      msgEl.style.color = '#475569';
      l1.style.transform = `scale(${lerp(0.88, 1.0, pIn).toFixed(3)}) translate3d(0, ${floatY.toFixed(1)}px, 0) rotateY(${floatTiltY.toFixed(2)}deg) rotateX(${floatTiltX.toFixed(2)}deg)`;
      l1.style.opacity = '1';
    }
  }

  // -------------------------------------------------------------------------
  // ACT 2 & 3A: THERMAL RECEIPT (CHAI STAIN), 3D WOODEN STAMP, MATRIX FREEZE & SLICE -> FREE HERO REVEAL
  // -------------------------------------------------------------------------
  else if (t >= acts.act2.startSec && t < acts.act3B.startSec) {
    const l2 = showEl('act-1b', 'flex');
    l2.style.opacity = '1';
    l2.style.transform = 'none';

    const receipt = document.getElementById('thermal-receipt');
    const rWin = document.getElementById('receipt-window');
    const pSlot = document.getElementById('printer-slot');
    const stamp = document.getElementById('rubber-stamp');
    const handle = document.getElementById('wooden-stamp-handle');
    const totalEl = document.getElementById('receipt-total');
    const pausedHud = document.getElementById('paused-hud');
    const sCont = document.getElementById('slice-container');
    const freeHero = document.getElementById('free-hero-reveal');

    const tMoth = tr.moth_wallet || (acts.act2.startSec + 3.2);
    const tStamp = (tr.stamp_slam || (acts.act2.startSec + 6.4)) + 0.12;
    const tSlash = tr.blade_slash || (acts.act3A.startSec + 3.8);
    const tFree = tr.free_reveal || (tSlash + 0.75);

    if (t < tSlash) {
      showEl('printer-slot', 'flex');
      showEl('receipt-window', 'block');
      hideEl('slice-container');
      hideEl('free-hero-reveal');

      const feedP = easeOutCubic(clamp((t - acts.act2.startSec) / 1.35, 0, 1));
      const amtP = easeOutCubic(clamp((t - (acts.act2.startSec + 0.5)) / Math.max(1.2, (tMoth - acts.act2.startSec)), 0, 1));
      const rupeeVal = Math.round(lerp(0, 2000, amtP));
      totalEl.textContent = `₹${rupeeVal.toLocaleString('en-IN')}`;

      let rY = lerp(-430, 0, feedP);
      // Slight paper compression recoil right when wooden stamp slams!
      if (t >= tStamp && t < tStamp + 0.25) {
        rY += Math.sin(((t - tStamp) / 0.25) * Math.PI) * 14;
      }
      receipt.style.transform = `translateY(${rY.toFixed(1)}px)`;

      // 3D Wooden Stamp Slamming Downward from Z-Space!
      if (t >= tStamp - 0.18 && t < tStamp + 0.55) {
        handle.style.display = 'block';
        const zProg = easeOutCubic(clamp((t - (tStamp - 0.18)) / 0.18, 0, 1));
        handle.style.transform = `translate(-50%, -50%) scale(${lerp(2.6, 1.0, zProg).toFixed(2)})`;
        handle.style.opacity = t < tStamp + 0.2 ? '1' : clamp(1 - (t - (tStamp + 0.2)) / 0.35, 0, 1).toFixed(2);
      } else {
        handle.style.display = 'none';
      }

      if (t >= tStamp) {
        stamp.style.display = 'block';
        const stP = springPop(clamp((t - tStamp) / 0.22, 0, 1));
        stamp.style.transform = `translate(-50%, -50%) rotate(-10deg) scale(${lerp(2.2, 1.0, stP).toFixed(3)})`;
      } else {
        stamp.style.display = 'none';
      }

      if (t >= acts.act3A.startSec && t < acts.act3A.startSec + 1.55) {
        pausedHud.style.display = 'block';
        pausedHud.textContent = `⏸ 00:${Math.floor(acts.act3A.startSec)}:00 • TIMELINE PAUSED`;
      } else {
        pausedHud.style.display = 'none';
      }
    } else if (t < tFree + 0.25) {
      // Fluttering Paper Halves Physics + Diagonal Blade Slash!
      hideEl('printer-slot');
      hideEl('receipt-window');
      hideEl('paused-hud');
      hideEl('free-hero-reveal');
      sCont.style.display = 'block';

      const sDt = t - tSlash;
      const cutP = easeOutCubic(clamp(sDt / 0.28, 0, 1));
      const flutterP = clamp((sDt - 0.22) / 0.9, 0, 1);

      const sTop = document.getElementById('slice-top');
      const sBot = document.getElementById('slice-bottom');
      const laser = document.getElementById('laser-line');
      const cursor = document.getElementById('laser-cursor');

      laser.style.opacity = flutterP > 0.35 ? '0' : '1';
      laser.style.transform = `rotate(-11deg) scaleX(${cutP.toFixed(3)})`;
      cursor.style.display = flutterP > 0.45 ? 'none' : 'block';
      cursor.style.left = `${lerp(660, -24, cutP).toFixed(1)}px`;
      cursor.style.top = `${lerp(135, 290, cutP).toFixed(1)}px`;

      const swayL = Math.sin(sDt * 7.2) * 26 * flutterP;
      const swayR = Math.cos(sDt * 6.5) * 26 * flutterP;
      const alphaOut = clamp(1 - (flutterP - 0.35) / 0.65, 0, 1);

      sTop.style.transform = `translate3d(${(-48 * flutterP + swayL).toFixed(1)}px, ${(-38 * flutterP).toFixed(1)}px, 0) rotate(${(-7 * flutterP).toFixed(1)}deg) rotateX(${(32 * flutterP).toFixed(1)}deg)`;
      sBot.style.transform = `translate3d(${(52 * flutterP + swayR).toFixed(1)}px, ${(65 * flutterP).toFixed(1)}px, 0) rotate(${(9 * flutterP).toFixed(1)}deg) rotateX(${(-28 * flutterP).toFixed(1)}deg)`;
      sTop.style.opacity = alphaOut.toFixed(3);
      sBot.style.opacity = alphaOut.toFixed(3);
    } else {
      // Dramatic "વિના મૂલ્યે અમે ભરીશું તમારું ફોર્મ!" Hero Reveal
      hideEl('printer-slot');
      hideEl('receipt-window');
      hideEl('paused-hud');
      hideEl('slice-container');
      freeHero.style.display = 'block';
      const pop = springPop(clamp((t - tFree) / 0.42, 0, 1));
      const exitF = clamp((t - (acts.act3B.startSec - 0.30)) / 0.30, 0, 1);
      freeHero.style.transform = `scale(${lerp(0.82, 1.0, pop).toFixed(3)}) translate3d(0, ${lerp(floatY, -28, easeInOutCubic(exitF)).toFixed(1)}px, 0) rotateY(${lerp(floatTiltY, -22, exitF).toFixed(1)}deg)`;
      freeHero.style.opacity = (1 - exitF).toFixed(3);
    }
  }

  // -------------------------------------------------------------------------
  // ACT 3B: 3D GUJARAT NO.1 SHOWCASE + MINI 3D COIN + ORBITAL RING + YEAR 2019->2026
  // -------------------------------------------------------------------------
  else if (t >= acts.act3B.startSec && t < acts.act4A.startSec) {
    const l2b = showEl('act-2b', 'flex');
    const localT = t - acts.act3B.startSec;
    const enterP = springPop(clamp(localT / 0.48, 0, 1));
    const exitF = clamp((t - (acts.act4A.startSec - 0.30)) / 0.30, 0, 1);

    const card3d = document.getElementById('guj-no1-card-3d');
    const wrap = document.getElementById('coin-3d-wrap');
    const ring = document.getElementById('coin-orbital-ring');
    const yrEl = document.getElementById('year-counter');

    const tiltY = Math.sin(localT * 1.45) * 14;
    const tiltX = Math.cos(localT * 1.15) * 6;
    if (card3d) {
      card3d.style.transform = `scale(${lerp(0.76, 1.0, enterP).toFixed(3)}) rotateY(${tiltY.toFixed(1)}deg) rotateX(${tiltX.toFixed(1)}deg)`;
    }

    const spinY = localT < 2.2
      ? lerp(-180, 360, easeOutCubic(clamp(localT / 2.2, 0, 1)))
      : Math.sin(localT * 1.8) * 18;
    wrap.style.transform = `translateZ(46px) rotateY(${spinY.toFixed(1)}deg) rotateX(8deg)`;
    ring.style.transform = `translateZ(8px) rotate(${(localT * 22).toFixed(1)}deg)`;

    const yr = Math.round(lerp(2019, 2026, easeOutCubic(clamp((localT - 0.7) / 1.6, 0, 1))));
    yrEl.textContent = yr === 2026 ? '2019 → 2026' : `${yr}`;

    l2b.style.transform = `translate3d(${lerp(0, -480, easeInOutCubic(exitF)).toFixed(1)}px, ${floatY.toFixed(1)}px, 0) rotateY(${lerp(0, -20, exitF).toFixed(1)}deg)`;
    l2b.style.opacity = (1 - exitF).toFixed(3);
  }

  // -------------------------------------------------------------------------
  // ACT 4A..4C: CONTINUOUS 3D CARD-DECK CONVEYOR (ZERO DEAD FRAMES!)
  // -------------------------------------------------------------------------
  else if (t >= acts.act4A.startSec && t < acts.act5.startSec) {
    const crossSec = 0.28;

    // PASS 1 (Scholarship Vault): renders up to act4B + 0.28s outgoing arc!
    if (t < acts.act4B.startSec + crossSec) {
      const l3a = showEl('act-3a', 'flex');
      const localT = t - acts.act4A.startSec;
      const inP = easeOutCubic(clamp(localT / 0.34, 0, 1));
      const outP = clamp((t - acts.act4B.startSec) / crossSec, 0, 1);
      const tiltY = Math.sin(localT * 1.4) * 5;
      const xShift = outP > 0 ? lerp(0, -520, easeOutCubic(outP)) : lerp(480, 0, inP);
      const yRot = outP > 0 ? lerp(0, -24, outP) : lerp(22, tiltY, inP);

      l3a.style.opacity = (outP > 0 ? (1 - outP) : inP).toFixed(3);
      l3a.style.transform = `translate3d(${xShift.toFixed(1)}px, ${floatY.toFixed(1)}px, 0) rotateY(${yRot.toFixed(1)}deg) scale(${outP > 0 ? lerp(1, 0.92, outP).toFixed(3) : '1'})`;

      document.getElementById('vault-dial').style.transform = `rotate(${(localT * 46).toFixed(1)}deg)`;

      // Sync tiles to spoken words (tile_mysy, tile_dg, tile_nsp_cap)!
      const t1 = acts.act4A.startSec;
      const t2 = tr.tile_mysy || (t1 + 1.4);
      const t3 = tr.tile_dg || (t1 + 2.2);
      const t4 = tr.tile_nsp_cap || (t1 + 2.9);
      const thresholds = [t1, t2, t3, t4];
      thresholds.forEach((th, idx) => {
        const chip = document.getElementById(`vc-${idx + 1}`);
        const on = t >= th;
        const pop = on ? springPop(clamp((t - th) / 0.22, 0, 1)) : 0;
        chip.style.transform = `translateZ(${(pop * 24).toFixed(1)}px) scale(${lerp(1, 1.04, pop).toFixed(3)})`;
        chip.style.background = on ? 'rgba(52, 211, 153, 0.28)' : 'rgba(255, 255, 255, 0.11)';
        chip.style.borderColor = on ? '#34D399' : 'rgba(255, 255, 255, 0.22)';
        chip.style.color = on ? '#FFFFFF' : '#A7F3D0';
      });

      // Early Split-Flap Flip + Piggy Bank Counter!
      const flap = document.getElementById('split-flap-price');
      const piggy = document.getElementById('piggy-saved');
      const flipAt = t3 + 0.2;
      if (t >= flipAt) {
        flap.textContent = '₹0 • વિના મૂલ્યે';
        flap.style.background = '#ECFDF5';
        flap.style.color = '#0F766E';
        const sv = Math.round(lerp(500, 1500, easeOutCubic(clamp((t - flipAt) / 0.9, 0, 1))));
        piggy.textContent = `🐷 SAVED: ₹${sv.toLocaleString('en-IN')}`;
      } else {
        flap.textContent = '₹1,500';
        flap.style.background = '#022C22';
        flap.style.color = '#34D399';
        piggy.textContent = '🐷 SAVED: ₹500';
      }
    }

    // PASS 2 (Tearable VIP Boarding Pass): overlaps cleanly with Pass 1 exit AND Pass 3 entry!
    if (t >= acts.act4B.startSec && t < acts.act4C.startSec + crossSec) {
      const l3b = showEl('act-3b', 'flex');
      const localT = t - acts.act4B.startSec;
      const inP = easeOutCubic(clamp(localT / 0.32, 0, 1));
      const outP = clamp((t - acts.act4C.startSec) / crossSec, 0, 1);

      const xShift = outP > 0 ? lerp(0, -520, easeOutCubic(outP)) : lerp(480, 0, inP);
      l3b.style.opacity = (outP > 0 ? (1 - outP) : inP).toFixed(3);
      l3b.style.transform = `translate3d(${xShift.toFixed(1)}px, ${floatY.toFixed(1)}px, 0) rotateY(${(Math.sin(localT * 2.2) * 5).toFixed(1)}deg)`;

      // Sweeping Laser Scanner Lighting Each APPROVED Row!
      const scan = document.getElementById('scanner-bar');
      const scanP = clamp(localT / 1.15, 0, 1);
      scan.style.opacity = scanP > 0 && scanP < 0.96 ? '1' : '0';
      scan.style.top = `${lerp(14, 210, scanP).toFixed(1)}px`;

      [0.25, 0.55, 0.85].forEach((th, idx) => {
        const badge = document.getElementById(`bp-${idx + 1}`);
        const lit = scanP >= th;
        badge.style.color = lit ? '#34D399' : '#64748B';
        badge.style.background = lit ? 'rgba(16, 185, 129, 0.22)' : 'rgba(255, 255, 255, 0.05)';
        badge.style.transform = lit ? 'scale(1.06)' : 'scale(1.0)';
      });

      // Physical Perforated Right Stub Tear!
      const tearP = clamp((t - (acts.act4C.startSec - 0.16)) / 0.34, 0, 1);
      const stub = document.getElementById('bp-tear-stub');
      stub.style.transform = `translate3d(${(tearP * 88).toFixed(1)}px, ${(tearP * 24).toFixed(1)}px, 0) rotate(${(tearP * 16).toFixed(1)}deg)`;
      stub.style.opacity = (1 - tearP * 0.85).toFixed(3);
    }

    // PASS 3 (Brushed Bronze EMV Smart Card with Gyro Sheen & Gold EMV Pulses)
    if (t >= acts.act4C.startSec) {
      const l3c = showEl('act-3c', 'flex');
      const localT = t - acts.act4C.startSec;
      const inP = easeOutCubic(clamp(localT / 0.32, 0, 1));
      const exitF = clamp((t - (acts.act5.startSec - 0.28)) / 0.28, 0, 1);

      const gyroY = Math.sin(localT * 1.45) * 8;
      const xShift = exitF > 0 ? lerp(0, -520, easeOutCubic(exitF)) : lerp(480, 0, inP);
      l3c.style.opacity = (exitF > 0 ? (1 - exitF) : inP).toFixed(3);
      l3c.style.transform = `translate3d(${xShift.toFixed(1)}px, ${floatY.toFixed(1)}px, 0) rotateY(${gyroY.toFixed(1)}deg)`;

      // Diagonal specular metallic glint across card
      document.getElementById('card-3c-sheen').style.transform = `translateX(${lerp(-220, 260, (Math.sin(localT * 1.45) + 1) * 0.5).toFixed(1)}px)`;

      // Gold EMV chip pulse + sequential left-bar glow on rows 1..3
      const rThresholds = [acts.act4C.startSec, tr.pass3_kuvar || (acts.act4C.startSec + 1.0), tr.pass3_divyang || (acts.act4C.startSec + 2.0)];
      let activeIdx = 0;
      rThresholds.forEach((th, idx) => {
        const row = document.getElementById(`emv-row-${idx + 1}`);
        const on = t >= th;
        if (on) activeIdx = idx;
        row.style.borderLeftColor = on ? '#FBBF24' : '#78350F';
        row.style.background = on ? 'rgba(245, 158, 11, 0.22)' : 'rgba(255, 255, 255, 0.06)';
        row.style.color = on ? '#FFFFFF' : '#CBD5E1';
      });
      const pulsePhase = ((t - rThresholds[activeIdx]) % 1.0);
      const ring = document.getElementById('emv-pulse-ring');
      ring.style.opacity = pulsePhase >= 0 && pulsePhase < 0.6 ? (1 - pulsePhase / 0.6).toFixed(2) : '0';
      ring.style.transform = `scale(${lerp(1, 1.38, pulsePhase).toFixed(2)})`;
    }
  }

  // -------------------------------------------------------------------------
  // ACT 5: WHATSAPP TYPING -> DOUBT BUBBLE -> EMERALD REPLY -> MORPH SAFARI LIVE PORTAL
  // -------------------------------------------------------------------------
  else if (t >= acts.act5.startSec && t < acts.act6.startSec) {
    const l4 = showEl('act-4', 'flex');
    l4.style.opacity = '1';
    l4.style.transform = 'none';
    const waStage = document.getElementById('wa-stage');
    const brStage = document.getElementById('browser-stage');
    const tReply = tr.wa_reply || (acts.act5.startSec + 2.2);
    const tBr = tr.browser_open || (acts.act5.startSec + 4.1);

    const tCross = 0.28;
    if (t < tBr + tCross) {
      waStage.style.display = 'flex';
      const localT = t - acts.act5.startSec;
      const waOutP = t >= tBr ? clamp((t - tBr) / tCross, 0, 1) : 0;

      const typPill = document.getElementById('wa-typing-pill');
      const bIn = document.getElementById('wa-bubble-in');
      const bRep = document.getElementById('wa-bubble-reply');
      const fire = document.getElementById('wa-fire-react');

      if (localT < 0.42) {
        typPill.style.display = 'block';
        bIn.style.display = 'none';
      } else {
        typPill.style.display = 'none';
        bIn.style.display = 'block';
        const pIn = springPop(clamp((localT - 0.42) / 0.35, 0, 1));
        bIn.style.transform = `scale(${lerp(0.84, 1.0, pIn).toFixed(3)})`;
      }

      if (t >= tReply) {
        bRep.style.display = 'block';
        const rp = springPop(clamp((t - tReply) / 0.35, 0, 1));
        bRep.style.transform = `scale(${lerp(0.82, 1.0, rp).toFixed(3)})`;
        const reactP = springPop(clamp((t - (tReply + 0.5)) / 0.25, 0, 1));
        fire.style.transform = `scale(${reactP.toFixed(2)})`;
      } else {
        bRep.style.display = 'none';
      }
      waStage.style.opacity = (1 - waOutP).toFixed(3);
      waStage.style.transform = `translate3d(0, ${(floatY - waOutP * 32).toFixed(1)}px, 0) scale(${lerp(1, 0.9, waOutP).toFixed(3)})`;
    } else {
      waStage.style.display = 'none';
    }

    if (t >= tBr) {
      brStage.style.display = 'block';
      const brT = t - tBr;
      const inP = springPop(clamp(brT / 0.38, 0, 1));
      const exitF = clamp((t - (acts.act6.startSec - 0.24)) / 0.24, 0, 1);

      const urlStr = 'mkadvisor.in';
      const chars = Math.min(urlStr.length, Math.floor((brT / 0.95) * (urlStr.length + 1)));
      document.getElementById('typed-url').textContent = urlStr.slice(0, chars);
      document.getElementById('url-caret').style.opacity = f % 26 < 13 ? '1' : '0';

      const loadP = clamp((brT - 0.8) / 0.45, 0, 1);
      document.getElementById('browser-load-bar').style.width = `${(loadP * 100).toFixed(0)}%`;

      const vp = document.getElementById('browser-viewport');
      if (brT >= 1.0) {
        vp.style.display = 'block';
        const unP = easeOutQuint(clamp((brT - 1.0) / 0.40, 0, 1));
        vp.style.opacity = unP.toFixed(3);
        const clickP = clamp((brT - 1.45) / 0.25, 0, 1);
        document.getElementById('browser-cursor').style.transform = `translate(${lerp(18, -95, clickP).toFixed(1)}px, ${lerp(10, -8, clickP).toFixed(1)}px)`;
        document.getElementById('browser-cta-btn').style.transform = clickP > 0.85 ? 'scale(0.95)' : 'scale(1)';
      } else {
        vp.style.display = 'none';
      }

      brStage.style.transform = `translate3d(0, 16px, 0) scale(${(lerp(0.88, 1.0, inP) * lerp(1.0, 0.72, exitF)).toFixed(3)}) rotateY(${lerp(0, 82, exitF).toFixed(1)}deg)`;
      brStage.style.opacity = (clamp(brT / 0.22, 0, 1) * (1 - exitF)).toFixed(3);
    } else {
      brStage.style.display = 'none';
    }
  }

  // -------------------------------------------------------------------------
  // ACT 6: OFFICE-ONLY TITANIUM CONTACT CARD, GUJARAT NO.1, SCREENSHOT & SHARE TRAY
  // -------------------------------------------------------------------------
  else if (t >= acts.act6.startSec && (!acts.act7 || t < acts.act7.startSec)) {
    const l5 = showEl('act-5', 'flex');
    const localT = t - acts.act6.startSec;
    const enterP = springPop(clamp(localT / 0.42, 0, 1));
    const exitF = acts.act7 ? clamp((t - (acts.act7.startSec - 0.28)) / 0.28, 0, 1) : 0;

    l5.style.opacity = (1 - exitF).toFixed(3);
    l5.style.transform = `rotateY(${(lerp(-78, 0, enterP) + lerp(0, 72, exitF) + floatTiltY * 0.6).toFixed(1)}deg) translate3d(0, ${floatY.toFixed(1)}px, 0) scale(${lerp(1, 0.88, exitF).toFixed(3)})`;

    // Interactive Copy-to-Clipboard Ping synced to Office Helpdesk (90996 55699)
    const ct = tr.copy_row3 || (acts.act6.startSec + 1.5);
    const row = document.getElementById('crow-3');
    const cp = document.getElementById('cp-3');
    if (row && cp) {
      const active = t >= ct && t < ct + 1.2;
      const done = t >= ct;
      row.style.borderColor = active ? '#34D399' : done ? 'rgba(52,211,153,0.65)' : 'rgba(52,211,153,0.38)';
      row.style.background = active ? 'rgba(16, 185, 129, 0.26)' : 'rgba(16, 185, 129, 0.12)';
      cp.textContent = done ? 'COPIED ✓' : '❐';
      cp.style.background = done ? '#0F766E' : 'rgba(255,255,255,0.10)';
      cp.style.color = done ? '#FFFFFF' : '#94A3B8';
    }

    // Hardware Screenshot Stunt + Button Indicators
    const tSnap = (tr.screenshot_snap || (acts.act6.startSec + 0.1)) + 0.25;
    const vp = document.getElementById('viewport');
    const flash = document.getElementById('shutter-flash');
    const snapToast = document.getElementById('screenshot-toast');

    if (t >= tSnap - 0.10 && t <= tSnap + 0.16) {
      showEl('hw-btn-vol', 'block');
      showEl('hw-btn-pwr', 'block');
    }

    if (t >= tSnap && t < tSnap + 0.18) {
      flash.style.opacity = clamp(1 - (t - tSnap) / 0.18, 0, 1).toFixed(2);
    } else {
      flash.style.opacity = '0';
    }

    if (t >= tSnap + 0.04 && t <= tSnap + 1.15) {
      const sDt = t - (tSnap + 0.04);
      const bump = Math.sin(clamp(sDt / 1.1, 0, 1) * Math.PI);
      vp.style.transform = `scale(${(1 - bump * 0.12).toFixed(4)}) rotateY(${(-bump * 4).toFixed(2)}deg)`;
      vp.style.borderRadius = `${(bump * 44).toFixed(1)}px`;
    } else {
      vp.style.transform = 'none';
      vp.style.borderRadius = '0px';
    }

    if (t >= tSnap + 0.15 && t <= tSnap + 3.0) {
      showEl('screenshot-toast', 'flex');
      const sp = springPop(clamp((t - (tSnap + 0.15)) / 0.3, 0, 1));
      snapToast.style.transform = `scale(${sp.toFixed(3)})`;
    } else {
      hideEl('screenshot-toast');
    }

    // Relatable 3-Group WhatsApp Forward Tray + Flying SVG Paper Plane
    const tFwd = tr.forward_tray || (acts.act6.startSec + 4.0);
    const fwd = document.getElementById('forward-tray');
    if (t >= tFwd && (!acts.act7 || t < acts.act7.startSec - 0.2)) {
      showEl('forward-tray', 'flex');
      const fP = springPop(clamp((t - tFwd) / 0.35, 0, 1));
      fwd.style.transform = `translateY(${lerp(24, 0, fP).toFixed(1)}px) scale(${lerp(0.92, 1.0, fP).toFixed(3)})`;
      fwd.style.opacity = fP.toFixed(3);

      [0.35, 0.77, 1.19].forEach((offset, idx) => {
        const grp = document.getElementById(`fw-${idx + 1}`);
        const chk = document.getElementById(`fwc-${idx + 1}`);
        const ticked = (t - tFwd) >= offset;
        grp.style.borderColor = ticked ? '#10B981' : '#CBD5E1';
        grp.style.background = ticked ? '#ECFDF5' : '#F1F5F9';
        chk.style.background = ticked ? '#0F766E' : '#CBD5E1';
      });

      const planeDt = Math.max(0, t - (tFwd + 0.8));
      const pProg = clamp(planeDt / 1.5, 0, 1);
      const plane = document.getElementById('paper-plane-svg');
      plane.style.transform = `translate(${(pProg * 280).toFixed(1)}px, ${(-Math.sin(pProg * Math.PI) * 180 - pProg * 80).toFixed(1)}px) rotate(${(-pProg * 22).toFixed(1)}deg)`;
    } else {
      hideEl('forward-tray');
    }
  }

  // -------------------------------------------------------------------------
  // ACT 7: VED MANGUKIYA EDITOR PROMOTION 3D CARD + SEAMLESS LOOP OUT
  // -------------------------------------------------------------------------
  else if (acts.act7 && t >= acts.act7.startSec) {
    hideEl('screenshot-toast');
    const l6 = showEl('act-6', 'flex');
    const localT = t - acts.act7.startSec;
    const enterP = springPop(clamp(localT / 0.44, 0, 1));
    const promoCard = document.getElementById('editor-promo-card');
    const promoInner = document.getElementById('promo-inner');
    const sheen = document.getElementById('promo-sheen');

    // Reset viewport scale cleanly
    const vp = document.getElementById('viewport');
    vp.style.transform = 'none';
    vp.style.borderRadius = '0px';

    if (sheen) {
      sheen.style.transform = `translateX(${lerp(-220, 320, (Math.sin(localT * 1.5) + 1) * 0.5).toFixed(1)}px)`;
    }

    // Highlight phone row then email row in sync with Ved's audio cues
    const tPhone = tr.promo_phone || (acts.act7.startSec + 4.8);
    const tEmail = tr.loop_dissolve || (acts.act7.startSec + 8.0);
    const phoneRow = document.getElementById('promo-phone-row');
    const emailRow = document.getElementById('promo-email-row');
    if (phoneRow && emailRow) {
      const phOn = t >= tPhone - 0.3;
      const emOn = t >= tEmail - 0.3;
      phoneRow.style.borderColor = phOn ? '#FBBF24' : 'rgba(255,255,255,0.14)';
      phoneRow.style.background = phOn ? 'rgba(251,191,36,0.16)' : 'rgba(255,255,255,0.06)';
      emailRow.style.borderColor = emOn ? '#34D399' : 'rgba(255,255,255,0.14)';
      emailRow.style.background = emOn ? 'rgba(52,211,153,0.14)' : 'rgba(255,255,255,0.06)';
    }

    if (t >= loopStart) {
      const lp = clamp((t - loopStart) / 0.85, 0, 1);
      if (promoInner) promoInner.style.opacity = clamp(1 - lp * 2.4, 0, 1).toFixed(3);
      if (promoCard) promoCard.style.opacity = clamp(1 - lp * 1.15, 0, 1).toFixed(3);
      l6.style.transform = `scale(${lerp(1.0, 0.94, easeInOutCubic(lp)).toFixed(3)})`;
      l6.style.opacity = clamp(1 - lp * 1.1, 0, 1).toFixed(3);
    } else {
      if (promoInner) promoInner.style.opacity = '1';
      if (promoCard) promoCard.style.opacity = '1';
      l6.style.opacity = clamp(enterP * 1.4, 0, 1).toFixed(3);
      l6.style.transform = `rotateY(${(lerp(-74, 0, enterP) + floatTiltY * 0.8).toFixed(1)}deg) rotateX(${floatTiltX.toFixed(1)}deg) translate3d(0, ${floatY.toFixed(1)}px, 0) scale(${lerp(0.86, 1.0, enterP).toFixed(3)})`;
    }
  }
};

window.__INIT_PROMISE = initEngine();
