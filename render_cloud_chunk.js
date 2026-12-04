const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const TIMELINE = JSON.parse(fs.readFileSync(path.join(__dirname, 'sync_timeline.json'), 'utf8'));
const TOTAL_FRAMES = TIMELINE.totalFrames || 6456;
const FPS = TIMELINE.fps || 60;

function argVal(name, def) {
  const idx = process.argv.indexOf(name);
  return idx >= 0 && process.argv[idx + 1] !== undefined ? Number(process.argv[idx + 1]) : def;
}

const WORKER_IDX = argVal('--worker', 0);
const TOTAL_WORKERS = argVal('--total-workers', 12);
const FFMPEG_EXE = process.env.FFMPEG_EXE || 'ffmpeg';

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
      res.setHeader('Content-Type', mime[path.extname(filePath)] || 'application/octet-stream');
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

(async () => {
  const chunkSize = Math.ceil(TOTAL_FRAMES / TOTAL_WORKERS);
  const startFrame = WORKER_IDX * chunkSize;
  const endFrame = Math.min(TOTAL_FRAMES, startFrame + chunkSize);
  if (startFrame >= TOTAL_FRAMES) {
    console.log(`[Cloud Worker ${WORKER_IDX}] Nothing to render.`);
    process.exit(0);
  }

  const outDir = path.join(__dirname, 'cloud_chunks');
  fs.mkdirSync(outDir, { recursive: true });
  const outMp4 = path.join(outDir, `chunk_${String(WORKER_IDX).padStart(2, '0')}.mp4`);

  const { server, port } = await startStaticServer(__dirname);
  const browser = await chromium.launch({
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--font-render-hinting=none',
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 1080, height: 1920 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);

  await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    await window.__INIT_PROMISE;
    await document.fonts.ready;
  });

  const ffmpeg = spawn(FFMPEG_EXE, [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-framerate', String(FPS),
    '-i', '-',
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '14',
    '-pix_fmt', 'yuv420p',
    '-g', '60',
    outMp4,
  ], { stdio: ['pipe', 'ignore', 'ignore'] });

  const count = endFrame - startFrame;
  const t0 = Date.now();
  console.log(`[Cloud Worker ${WORKER_IDX}/${TOTAL_WORKERS}] Rendering frames ${startFrame}..${endFrame - 1} (${count} frames)...`);

  for (let f = startFrame; f < endFrame; f++) {
    await page.evaluate(({ fr, tf }) => window.renderFrame(fr, tf), { fr: f, tf: TOTAL_FRAMES });
    const { data } = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 94,
      fromSurface: true,
    });
    const jpegBuf = Buffer.from(data, 'base64');
    if (!ffmpeg.stdin.write(jpegBuf)) {
      await new Promise((res) => ffmpeg.stdin.once('drain', res));
    }
    const done = f - startFrame + 1;
    if (done % 100 === 0 || done === count) {
      console.log(`[Cloud Worker ${WORKER_IDX}] ${done}/${count}`);
    }
  }

  ffmpeg.stdin.end();
  await new Promise((res, rej) => {
    ffmpeg.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exit ${code}`))));
  });
  await browser.close();
  server.close();
  console.log(`[Cloud Worker ${WORKER_IDX}] Done in ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${outMp4}`);
})();
