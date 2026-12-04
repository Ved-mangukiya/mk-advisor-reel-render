const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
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
const TOTAL_FRAMES = TIMELINE.totalFrames || 3600;
const FPS = TIMELINE.fps || 60;
const WORKERS = Math.min(2, Math.max(1, Number(process.env.RENDER_WORKERS) || 2));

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

async function renderChunk(workerId, startFrame, endFrame, port, outMp4) {
  const browser = await chromium.launch({
    executablePath: CHROMIUM_EXE,
    args: [
      '--no-sandbox',
      '--disable-gpu-sandbox',
      '--disable-dev-shm-usage',
      '--font-render-hinting=none',
    ],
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
    '-threads', '1',
    '-g', '60',
    outMp4,
  ], { stdio: ['pipe', 'ignore', 'ignore'] });

  const totalInChunk = endFrame - startFrame;
  for (let f = startFrame; f < endFrame; f++) {
    await page.evaluate(({ fr, tf }) => window.renderFrame(fr, tf), { fr: f, tf: TOTAL_FRAMES });
    const jpegBuf = await page.screenshot({ type: 'jpeg', quality: 95 });
    const canWrite = ffmpeg.stdin.write(jpegBuf);
    if (!canWrite) {
      await new Promise((res) => ffmpeg.stdin.once('drain', res));
    }
    const done = f - startFrame + 1;
    if (done % 180 === 0 || done === totalInChunk) {
      console.log(`[Worker ${workerId}] ${done}/${totalInChunk} frames`);
    }
  }

  ffmpeg.stdin.end();
  await new Promise((res, rej) => {
    ffmpeg.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg chunk ${workerId} exit ${code}`))));
  });
  await browser.close();
}

(async () => {
  const t0 = Date.now();
  const { server, port } = await startStaticServer(__dirname);
  const tmpDir = path.join(__dirname, 'audio', 'chunks');
  fs.mkdirSync(tmpDir, { recursive: true });

  const chunkSize = Math.ceil(TOTAL_FRAMES / WORKERS);
  const chunkFiles = [];
  const tasks = [];

  console.log(`[PARALLEL RENDER] Launching ${WORKERS} Chromium + FFmpeg pipelines (${TOTAL_FRAMES} frames @ ${FPS}fps)...`);
  for (let w = 0; w < WORKERS; w++) {
    const s = w * chunkSize;
    const e = Math.min(TOTAL_FRAMES, s + chunkSize);
    const chunkMp4 = path.join(tmpDir, `chunk_${w}.mp4`);
    chunkFiles.push(chunkMp4);
    tasks.push(renderChunk(w, s, e, port, chunkMp4));
  }

  await Promise.all(tasks);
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
