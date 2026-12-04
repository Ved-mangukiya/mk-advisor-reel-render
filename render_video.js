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
  const totalFrames = 3600;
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

  const outMp4 = path.join(__dirname, 'MK_Advisor_PEAK_60s_60fps.mp4');
  const audioWav = path.join(__dirname, 'master_audio.wav');

  // Stream raw JPEG/PNG frames directly over pipe into FFmpeg (zero 3,600-file disk thrashing!)
  const ff = spawn(
    FFMPEG_EXE,
    [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-r', '60',
      '-i', 'pipe:0',
      '-i', audioWav,
      '-c:v', 'libx264',
      '-preset', 'slow',
      '-crf', '15',
      '-pix_fmt', 'yuv420p',
      '-r', '60',
      '-c:a', 'aac',
      '-b:a', '320k',
      '-shortest',
      outMp4,
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] }
  );

  const t0 = Date.now();
  for (let frame = 0; frame < totalFrames; frame++) {
    await page.evaluate((f) => window.renderFrame(f, 3600), frame);
    const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
    const canWrite = ff.stdin.write(buf);
    if (!canWrite) {
      await new Promise((r) => ff.stdin.once('drain', r));
    }
    if (frame % 300 === 0 || frame === totalFrames - 1) {
      const sec = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`[AGENT 4 RENDER] Frame ${frame + 1}/${totalFrames} (${sec}s elapsed)`);
    }
  }
  ff.stdin.end();

  await new Promise((resolve, reject) => {
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`FFmpeg exited ${code}`))));
  });

  await browser.close();
  server.close();
  console.log(`[AGENT 4 RENDER] Complete -> ${outMp4}`);
})();
