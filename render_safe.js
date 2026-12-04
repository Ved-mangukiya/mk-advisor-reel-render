const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const CHROMIUM_EXE = path.resolve(
  __dirname,
  '../node_modules/.remotion/chrome-headless-shell/158.0.8127.2-remotion-v3/win64/chrome-headless-shell-win64/chrome-headless-shell.exe'
);
const FFMPEG_EXE = path.resolve(
  __dirname,
  '../node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'
);

const TIMELINE = JSON.parse(fs.readFileSync(path.join(__dirname, 'sync_timeline.json'), 'utf8'));
const TOTAL_FRAMES = TIMELINE.totalFrames || 5715;
const FPS = TIMELINE.fps || 60;
const CHUNK_FRAMES = 600; // Restart browser every 10s (600 frames) to keep RAM < 400MB and auto-save progress!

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

async function renderSafeChunk(chunkIdx, startFrame, endFrame, port, outMp4) {
  const tmpMp4 = outMp4 + '.tmp.mp4';
  if (fs.existsSync(tmpMp4)) fs.unlinkSync(tmpMp4);

  const browser = await chromium.launch({
    executablePath: CHROMIUM_EXE,
    args: [
      '--no-sandbox',
      '--disable-gpu',
      '--disable-gpu-sandbox',
      '--disable-dev-shm-usage',
      '--font-render-hinting=none',
      '--js-flags=--max-old-space-size=512',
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
    '-preset', 'superfast',
    '-crf', '15',
    '-pix_fmt', 'yuv420p',
    '-threads', '2', // Leave 2 cores free so PC never freezes/crashes!
    '-g', '60',
    tmpMp4,
  ], { stdio: ['pipe', 'ignore', 'ignore'] });

  const totalInChunk = endFrame - startFrame;
  for (let f = startFrame; f < endFrame; f++) {
    await page.evaluate(({ fr, tf }) => window.renderFrame(fr, tf), { fr: f, tf: TOTAL_FRAMES });
    const { data } = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality: 92,
      fromSurface: true,
    });
    const jpegBuf = Buffer.from(data, 'base64');
    if (!ffmpeg.stdin.write(jpegBuf)) {
      await new Promise((res) => ffmpeg.stdin.once('drain', res));
    }
    const done = f - startFrame + 1;
    if (done % 150 === 0 || done === totalInChunk) {
      console.log(`[Chunk ${chunkIdx}] ${done}/${totalInChunk} frames (Global ${f + 1}/${TOTAL_FRAMES})`);
    }
  }

  ffmpeg.stdin.end();
  await new Promise((res, rej) => {
    ffmpeg.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg chunk ${chunkIdx} exit ${code}`))));
  });
  await browser.close();
  fs.renameSync(tmpMp4, outMp4);
}

(async () => {
  const t0 = Date.now();
  const { server, port } = await startStaticServer(__dirname);
  const tmpDir = path.join(__dirname, 'audio', 'chunks_safe');
  fs.mkdirSync(tmpDir, { recursive: true });

  const totalChunks = Math.ceil(TOTAL_FRAMES / CHUNK_FRAMES);
  const chunkFiles = [];

  console.log(`[SAFE CDP RENDER] ${TOTAL_FRAMES} frames @ ${FPS}fps in ${totalChunks} resumable chunks (threads=2)...`);
  for (let c = 0; c < totalChunks; c++) {
    const s = c * CHUNK_FRAMES;
    const e = Math.min(TOTAL_FRAMES, s + CHUNK_FRAMES);
    const chunkMp4 = path.join(tmpDir, `chunk_${String(c).padStart(2, '0')}.mp4`);
    chunkFiles.push(chunkMp4);
    if (fs.existsSync(chunkMp4) && fs.statSync(chunkMp4).size > 50000) {
      console.log(`[Chunk ${c}] Skipping already completed (${s}..${e})`);
      continue;
    }
    await renderSafeChunk(c, s, e, port, chunkMp4);
  }

  server.close();

  const listFile = path.join(tmpDir, 'chunks.txt');
  fs.writeFileSync(listFile, chunkFiles.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'));

  const finalOut = path.join(__dirname, 'MK_Advisor_PEAK_60s_60fps.mp4');
  const audioWav = path.join(__dirname, 'master_audio.wav');

  console.log('[MUX] Lossless concat + AAC 320kbps audio mux...');
  await new Promise((res, rej) => {
    const mux = spawn(FFMPEG_EXE, [
      '-y',
      '-f', 'concat',
      '-safe', '0',
      '-i', listFile,
      '-i', audioWav,
      '-c:v', 'copy',
      '-c:a', 'aac',
      '-b:a', '320k',
      '-shortest',
      '-movflags', '+faststart',
      finalOut,
    ], { stdio: 'inherit' });
    mux.on('close', (code) => (code === 0 ? res() : rej(new Error(`Mux failed ${code}`))));
  });

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`[DONE] Rendered ${finalOut} in ${elapsed}s!`);
})();
