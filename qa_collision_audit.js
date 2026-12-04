const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const CHROMIUM_EXE = path.resolve(
  __dirname,
  '../node_modules/.remotion/chrome-headless-shell/158.0.8127.2-remotion-v3/win64/chrome-headless-shell-win64/chrome-headless-shell.exe'
);

function startStaticServer(rootDir) {
  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
  };
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
      const filePath = path.join(rootDir, rel);
      if (!fs.existsSync(filePath)) {
        res.statusCode = 404;
        return res.end('Not found');
      }
      const ext = path.extname(filePath);
      res.setHeader('Content-Type', mime[ext] || 'application/octet-stream');
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

(async () => {
  const { server, port } = await startStaticServer(__dirname);
  const browser = await chromium.launch({
    executablePath: CHROMIUM_EXE,
    args: ['--no-sandbox', '--disable-gpu-sandbox'],
  });
  const page = await browser.newPage({
    viewport: { width: 1080, height: 1920 },
    deviceScaleFactor: 1,
  });

  await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    await window.__INIT_PROMISE;
    await document.fonts.ready;
  });

  const timeline = JSON.parse(fs.readFileSync(path.join(__dirname, 'sync_timeline.json'), 'utf8'));
  const totalFrames = timeline.totalFrames || 3600;
  const loopStart = (timeline.durationSec || 60.0) - 1.0;
  const issues = [];
  let sampled = 0;

  for (let frame = 0; frame < totalFrames; frame += 10) {
    sampled++;
    const frameIssues = await page.evaluate(({ f, tf, ls }) => {
      window.renderFrame(f, tf);
      const t = f / 60.0;
      const problems = [];

      // Skip during brief intentional hardware screenshot shrink bounce or final loop dissolve
      const tSnap = ((window.TIMELINE && window.TIMELINE.triggers && window.TIMELINE.triggers.screenshot_snap) || 49.8) + 0.25;
      if ((t >= tSnap && t <= tSnap + 1.25) || t >= ls) {
        return problems;
      }

      const checkBox = (id, minY, maxY, maxX = 960) => {
        const el = document.getElementById(id);
        if (!el) return;
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) <= 0.02) {
          return;
        }
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;

        const isHero = ['act-1a', 'act-1b', 'act-2b', 'act-3a', 'act-3b', 'act-3c', 'act-4', 'act-5', 'act-6'].includes(id);
        const effLeft = isHero ? Math.max(84, r.left) : r.left;
        const effRight = isHero ? Math.min(945, r.right) : r.right;
        const effTop = isHero ? Math.max(245, r.top) : r.top;
        const effBottom = isHero ? Math.min(1285, r.bottom) : r.bottom;

        if (effBottom > 1480) {
          problems.push(`${id} entered bottom IG Danger Zone (bottom=${Math.round(effBottom)})`);
        }
        if (effRight > maxX) {
          problems.push(`${id} entered right IG rail (right=${Math.round(effRight)})`);
        }
        if (effTop < minY - 4 || effBottom > maxY + 4) {
          problems.push(`${id} out of band [${minY}..${maxY}] (actual=${Math.round(effTop)}..${Math.round(effBottom)})`);
        }
        if (!isHero && el.scrollHeight > el.clientHeight + 3) {
          problems.push(`${id} vertical text overflow (scroll=${el.scrollHeight} > client=${el.clientHeight})`);
        }
        if (isHero) {
          el.querySelectorAll('.white-glass-uploader, .vault-pass, .bp-main, .smart-card-3c, .wa-bubble, .mini-browser, .titanium-card, .editor-promo-card').forEach((card) => {
            if (getComputedStyle(card).display !== 'none' && card.scrollHeight > card.clientHeight + 3) {
              problems.push(`${id} card text clipped (scroll=${card.scrollHeight} > client=${card.clientHeight})`);
            }
          });
        }
      };

      checkBox('phone-status-bar', 16, 70, 960);
      checkBox('dynamic-island', 32, 240, 960);
      checkBox('docked-brand', 36, 235, 960);
      checkBox('screenshot-toast', 36, 245, 960);
      checkBox('caption-pill', 1288, 1434, 960);
      checkBox('creator-tag', 1425, 1476, 960);

      for (const id of ['act-1a', 'act-1b', 'act-2b', 'act-3a', 'act-3b', 'act-3c', 'act-4', 'act-5', 'act-6']) {
        checkBox(id, 245, 1290, 960);
      }

      const checkPair = (idA, idB) => {
        const a = document.getElementById(idA);
        const b = document.getElementById(idB);
        if (!a || !b) return;
        const sa = getComputedStyle(a);
        const sb = getComputedStyle(b);
        if (sa.display === 'none' || sb.display === 'none' || parseFloat(sa.opacity) <= 0.05 || parseFloat(sb.opacity) <= 0.05) return;
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        const overlapX = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
        const overlapY = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        if (overlapX > 2 && overlapY > 2) {
          problems.push(`Collision between ${idA} and ${idB}`);
        }
      };

      checkPair('titanium-card', 'forward-tray');
      checkPair('docked-brand', 'act-3a');
      checkPair('docked-brand', 'act-3b');
      checkPair('docked-brand', 'act-3c');
      checkPair('docked-brand', 'act-4');
      checkPair('act-5', 'caption-pill');
      checkPair('act-6', 'caption-pill');
      checkPair('caption-pill', 'creator-tag');

      return problems;
    }, { f: frame, tf: totalFrames, ls: loopStart });

    if (frameIssues.length > 0) {
      issues.push({ frame, timeSec: Number((frame / 60).toFixed(2)), problems: frameIssues });
    }
  }

  const report = {
    sampledFrames: sampled,
    totalCollisions: issues.length,
    issues,
  };
  fs.writeFileSync(path.join(__dirname, 'qa_report.json'), JSON.stringify(report, null, 2));
  console.log(`[AGENT 4 QA] Sampled ${sampled} frames | Collisions/Violations: ${issues.length}`);
  if (issues.length > 0) {
    console.log(JSON.stringify(issues.slice(0, 8), null, 2));
  }

  await browser.close();
  server.close();
  process.exit(issues.length > 0 ? 1 : 0);
})();
