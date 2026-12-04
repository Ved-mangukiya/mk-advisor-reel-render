import os
import sys
import json
import wave
import asyncio
import argparse
import urllib.request
import urllib.error
import subprocess
import numpy as np
import edge_tts

SR = 48000
FPS = 60
TOTAL_DURATION_S = 60.0
TOTAL_FRAMES = int(TOTAL_DURATION_S * FPS)  # 3600 frames

FFMPEG_EXE = os.path.abspath(
    os.path.join("..", "node_modules", "@remotion", "compositor-win32-x64-msvc", "ffmpeg.exe")
)

# Load .env if present
def load_dotenv():
    for candidate in [".env", os.path.join("..", ".env")]:
        if os.path.exists(candidate):
            with open(candidate, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if not line or line.startswith("#") or "=" not in line:
                        continue
                    k, v = line.split("=", 1)
                    os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))

load_dotenv()

# Exact Section 2 Beats with Phonetic Gujarati TTS & Display Captions
BEATS = [
    {
        "id": "1A",
        "start_s": 0.0,
        "end_s": 4.5,
        "rate": "+58%",
        "tts": "ગુજરાતના વિદ્યાર્થીઓનું સૌથી મોટું દુઃખ ખબર છે? ફોટો ૨૦ કેબી માં સેટ કરો... ત્યાં પોર્ટલનું સર્વર ડાઉન!",
        "chunks": [
            {"text": "ગુજરાતના વિદ્યાર્થીઓનું સૌથી મોટું દુઃખ", "highlight": "સૌથી મોટું દુઃખ", "color": "crimson"},
            {"text": "ફોટો 20 KB માં સેટ કરો...", "highlight": "20 KB", "color": "crimson"},
            {"text": "ત્યાં પોર્ટલનું સર્વર ડાઉન!", "highlight": "સર્વર ડાઉન!", "color": "crimson"},
        ],
    },
    {
        "id": "1B",
        "start_s": 4.5,
        "end_s": 12.0,
        "rate": "+46%",
        "tts": "પછી તમે ભાગો એજન્ટ પાસે! અને એજન્ટ ભાઈ? ખાલી બે ક્લિક કરવાના પાંચસો થી બે હજાર રૂપિયા પડાવી લે—એ પણ એમ કહીને કે ભાઈ અર્જન્ટ છે, સર્વર મારા કાકાનું છે!",
        "chunks": [
            {"text": "પછી તમે ભાગો એજન્ટ પાસે!", "highlight": "એજન્ટ પાસે!", "color": "crimson"},
            {"text": "બે ક્લિકના ₹500 થી ₹2,000 પડાવી લે", "highlight": "₹500 થી ₹2,000", "color": "crimson"},
            {"text": "ભાઈ અર્જન્ટ છે, સર્વર મારા કાકાનું છે!", "highlight": "સર્વર મારા કાકાનું છે!", "color": "crimson"},
        ],
    },
    {
        "id": "2A",
        "start_s": 12.0,
        "end_s": 16.5,
        "rate": "+58%",
        "tts": "અરે ભાઈ... રોકાઈ જાઓ! પૈસા ઝાડ પર નથી ઉગતા. એક ફોર્મ ભરવાનો એક રૂપિયો પણ આપવાની જરૂર નથી!",
        "chunks": [
            {"text": "અરે ભાઈ... રોકાઈ જાઓ!", "highlight": "રોકાઈ જાઓ!", "color": "emerald"},
            {"text": "પૈસા ઝાડ પર નથી ઉગતા", "highlight": "ઝાડ પર", "color": "crimson"},
            {"text": "એક ફોર્મનો ₹1 પણ નહીં!", "highlight": "₹1 પણ નહીં!", "color": "emerald"},
        ],
    },
    {
        "id": "2B",
        "start_s": 16.5,
        "end_s": 23.0,
        "rate": "+22%",
        "tts": "મળો એમ એન્ડ કે એડવાઈઝર ને—૨૦૧૯ થી ગુજરાતના વિદ્યાર્થીઓ અને પરિવારો માટે ૧૦૦ ટકા ફ્રી હેલ્પડેસ્ક!",
        "chunks": [
            {"text": "મળો M&K Advisor ને", "highlight": "M&K Advisor", "color": "emerald"},
            {"text": "Since 2019 — ગુજરાતનો વિશ્વાસ", "highlight": "Since 2019", "color": "emerald"},
            {"text": "વિદ્યાર્થીઓ માટે 100% ફ્રી હેલ્પડેસ્ક!", "highlight": "100% ફ્રી", "color": "emerald"},
        ],
    },
    {
        "id": "3A",
        "start_s": 23.0,
        "end_s": 30.5,
        "rate": "+24%",
        "tts": "એમ વાય એસ વાય હોય, ડિજિટલ ગુજરાત હોય, એન એસ પી કે સાયન્સ ટ્યુશન સહાય—સ્કોલરશીપનું એકેય ફોર્મ હવે રિજેક્ટ નહીં થાય!",
        "chunks": [
            {"text": "MYSY હોય કે Digital Gujarat", "highlight": "MYSY", "color": "emerald"},
            {"text": "NSP કે 11-12 સાયન્સ ટ્યુશન સહાય", "highlight": "NSP", "color": "emerald"},
            {"text": "સ્કોલરશીપનું એકેય ફોર્મ રિજેક્ટ નહીં — ₹0 FEES", "highlight": "₹0 FEES", "color": "emerald"},
        ],
    },
    {
        "id": "3B",
        "start_s": 30.5,
        "end_s": 37.0,
        "rate": "+24%",
        "tts": "આર ટી ઈ એડમિશન હોય, કોલેજમાં જવું હોય કે જવાહર નવોદય—તમારા એડમિશનનો બોર્ડિંગ પાસ અહીંયાં સાવ ફ્રી માં બનશે!",
        "chunks": [
            {"text": "RTE એડમિશન હોય કે College Admission", "highlight": "RTE", "color": "emerald"},
            {"text": "કે જવાહર નવોદયની પૂરી માહિતી", "highlight": "Navodaya", "color": "emerald"},
            {"text": "તમારો એડમિશન પાસ સાવ ફ્રી માં બનશે!", "highlight": "સાવ ફ્રી", "color": "emerald"},
        ],
    },
    {
        "id": "3C",
        "start_s": 37.0,
        "end_s": 43.0,
        "rate": "+42%",
        "tts": "અને હા, ખાલી સ્ટુડન્ટ્સ નહીં—વ્હાલી દીકરી, કુંવરબાઈનું મામેરું, બેંક, જોબ અને પી એફ ના કામ પણ... બધું જ ઝીરો ફીસ!",
        "chunks": [
            {"text": "વ્હાલી દીકરી અને કુંવરબાઈનું મામેરું", "highlight": "વ્હાલી દીકરી", "color": "emerald"},
            {"text": "દિવ્યાંગ સહાય, Bank, Job & PF ના કામ", "highlight": "Bank/Job & PF", "color": "emerald"},
            {"text": "બધું જ ₹0 ફીસ!", "highlight": "₹0 ફીસ!", "color": "emerald"},
        ],
    },
    {
        "id": "4",
        "start_s": 43.0,
        "end_s": 49.5,
        "rate": "+52%",
        "tts": "મનમાં થતું હશે—અંદરથી કોઈ હિડન ચાર્જ તો નહીં હોય ને? ના ભાઈ! ફોર્મ પણ ફ્રી, અને સાચી સલાહ પણ ફ્રી! બસ જાઓ એમ કે એડવાઈઝર ડોટ ઇન પર.",
        "chunks": [
            {"text": "અંદરથી કોઈ હિડન ચાર્જ તો નહીં?", "highlight": "કોઈ હિડન ચાર્જ?", "color": "crimson"},
            {"text": "ના ભાઈ! ફોર્મ અને સલાહ બંને ફ્રી!", "highlight": "ના ભાઈ!", "color": "emerald"},
            {"text": "બસ જાઓ mkadvisor.in પર", "highlight": "mkadvisor.in", "color": "emerald"},
        ],
    },
    {
        "id": "5A",
        "start_s": 49.5,
        "end_s": 55.5,
        "rate": "+28%",
        "tts": "અત્યારે જ આ નંબરનો સ્ક્રીનશોટ લઈ લો—કૌશિક ધોળા, મહેશ માંગુકિયા અથવા ઓફિસ હેલ્પડેસ્ક પર સીધો સંપર્ક કરો!",
        "chunks": [
            {"text": "અત્યારે જ આ નંબરનો સ્ક્રીનશોટ લઈ લો", "highlight": "સ્ક્રીનશોટ લઈ લો", "color": "emerald"},
            {"text": "કૌશિક ઢોલા • મહેશ માંગુકિયા • ઓફિસ", "highlight": "સીધો સંપર્ક", "color": "emerald"},
        ],
    },
    {
        "id": "5B",
        "start_s": 55.5,
        "end_s": 59.35,
        "rate": "+54%",
        "tts": "અને આ રીલ તમારા કોલેજ કે ફેમિલી ગ્રુપમાં શેર કરો—કોઈના બે હજાર રૂપિયા બચી જશે, તો દુઆઓ તમને મળશે!",
        "chunks": [
            {"text": "કોલેજ કે ફેમિલી ગ્રુપમાં શેર કરો", "highlight": "ગ્રુપમાં શેર કરો", "color": "emerald"},
            {"text": "કોઈના ₹2,000 બચી જશે!", "highlight": "₹2,000 બચી જશે", "color": "emerald"},
        ],
    },
]


def load_wav_mono(path: str) -> np.ndarray:
    with wave.open(path, "rb") as wf:
        assert wf.getframerate() == SR
        raw = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
        if wf.getnchannels() == 2:
            raw = raw.reshape(-1, 2).mean(axis=1)
        return raw


def save_wav_stereo(path: str, left: np.ndarray, right: np.ndarray):
    stereo = np.stack([left, right], axis=1)
    peak = np.max(np.abs(stereo))
    if peak > 0.96:
        stereo = stereo * (0.94 / peak)
    pcm = (np.clip(stereo, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def trim_silence(audio: np.ndarray, thresh: float = 0.012) -> np.ndarray:
    idx = np.where(np.abs(audio) > thresh)[0]
    if len(idx) == 0:
        return audio
    pad = int(0.03 * SR)
    i0 = max(0, int(idx[0]) - pad)
    i1 = min(len(audio), int(idx[-1]) + pad)
    return audio[i0:i1]


def synth_elevenlabs_clip(text: str, out_mp3: str, voice_id: str, api_key: str):
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    payload = json.dumps({
        "text": text,
        "model_id": "eleven_multilingual_v2",
        "voice_settings": {
            "stability": 0.45,
            "similarity_boost": 0.78,
            "style": 0.35,
            "use_speaker_boost": True,
        },
    }).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = resp.read()
    with open(out_mp3, "wb") as f:
        f.write(data)


async def synth_and_align_voiceover(engine: str, voice_id: str):
    os.makedirs("audio", exist_ok=True)
    api_key = os.environ.get("ELEVENLABS_API_KEY") or os.environ.get("XI_API_KEY")

    if engine == "elevenlabs" and not api_key:
        raise RuntimeError(
            "ELEVENLABS_API_KEY not found in environment or .env. Set ELEVENLABS_API_KEY and re-run with --engine elevenlabs."
        )

    use_eleven = (engine == "elevenlabs") or (engine == "auto" and bool(api_key))
    print(f"[AGENT 1] Voice Engine: {'ElevenLabs (eleven_multilingual_v2)' if use_eleven else 'Edge-TTS (gu-IN-NiranjanNeural)'}")

    vo_track = np.zeros(int(TOTAL_DURATION_S * SR), dtype=np.float32)
    timeline_beats = []

    for b in BEATS:
        mp3_path = os.path.join("audio", f"vo_{b['id']}.mp3")
        wav_path = os.path.join("audio", f"vo_{b['id']}.wav")
        fit_wav = os.path.join("audio", f"vo_{b['id']}_fit.wav")

        if use_eleven:
            synth_elevenlabs_clip(b["tts"], mp3_path, voice_id, api_key)
        else:
            comm = edge_tts.Communicate(b["tts"], "gu-IN-NiranjanNeural", rate=b["rate"])
            await comm.save(mp3_path)

        subprocess.run(
            [FFMPEG_EXE, "-y", "-i", mp3_path, "-ar", str(SR), "-ac", "1", wav_path],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=True,
        )
        raw = trim_silence(load_wav_mono(wav_path))
        raw_dur = len(raw) / SR
        slot_dur = (b["end_s"] - b["start_s"]) - 0.14

        if raw_dur > slot_dur:
            tempo = min(1.55, raw_dur / max(0.5, slot_dur))
            subprocess.run(
                [FFMPEG_EXE, "-y", "-i", wav_path, "-filter:a", f"atempo={tempo:.4f}", "-ar", str(SR), "-ac", "1", fit_wav],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=True,
            )
            seg = trim_silence(load_wav_mono(fit_wav))
        else:
            seg = raw

        start_sample = int((b["start_s"] + 0.06) * SR)
        max_len = min(len(seg), int((b["end_s"] - 0.04) * SR) - start_sample)
        seg = seg[:max_len]
        vo_track[start_sample : start_sample + len(seg)] += seg
        actual_dur_s = len(seg) / SR

        chunks = b["chunks"]
        weights = [max(4.0, len(c["text"])) for c in chunks]
        total_w = sum(weights)
        t_cursor_ms = (b["start_s"] + 0.06) * 1000.0
        span_ms = actual_dur_s * 1000.0

        timed_chunks = []
        for c, w in zip(chunks, weights):
            c_ms = (w / total_w) * span_ms
            timed_chunks.append({
                "text": c["text"],
                "highlight": c["highlight"],
                "color": c["color"],
                "startMs": round(t_cursor_ms),
                "endMs": round(t_cursor_ms + c_ms),
            })
            t_cursor_ms += c_ms

        print(f"[AGENT 1 | Beat {b['id']}] slot=[{b['start_s']:.1f}s..{b['end_s']:.1f}s] spoken={actual_dur_s:.2f}s (raw={raw_dur:.2f}s)")
        timeline_beats.append({
            "id": b["id"],
            "startMs": round(b["start_s"] * 1000),
            "endMs": round(b["end_s"] * 1000),
            "startFrame": round(b["start_s"] * FPS),
            "endFrame": round(b["end_s"] * FPS),
            "spokenEndMs": round((b["start_s"] + 0.06 + actual_dur_s) * 1000),
            "chunks": timed_chunks,
        })

    sync_data = {
        "fps": FPS,
        "engine": "elevenlabs" if use_eleven else "edge-tts",
        "durationSec": TOTAL_DURATION_S,
        "totalFrames": TOTAL_FRAMES,
        "beats": timeline_beats,
    }
    with open("sync_timeline.json", "w", encoding="utf-8") as f:
        json.dump(sync_data, f, ensure_ascii=False, indent=2)
    print("[AGENT 1] Saved sync_timeline.json")
    return vo_track


def bp_noise(n: int, lo_hz: float, hi_hz: float, seed: int = 1) -> np.ndarray:
    rng = np.random.default_rng(seed)
    noise = rng.standard_normal(n)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    spec = np.fft.rfft(noise)
    mask = (freqs >= lo_hz) & (freqs <= hi_hz)
    filt = np.zeros_like(freqs)
    filt[mask] = 1.0
    return np.fft.irfft(spec * filt, n=n)


def add_event(buf_l: np.ndarray, buf_r: np.ndarray, at_s: float, sig: np.ndarray, gain: float = 1.0, pan: float = 0.0):
    i0 = int(at_s * SR)
    if i0 >= len(buf_l):
        return
    m = min(len(sig), len(buf_l) - i0)
    if m <= 0:
        return
    gl = gain * np.cos((pan + 1.0) * np.pi / 4.0) * np.sqrt(2.0)
    gr = gain * np.sin((pan + 1.0) * np.pi / 4.0) * np.sqrt(2.0)
    buf_l[i0 : i0 + m] += sig[:m] * gl
    buf_r[i0 : i0 + m] += sig[:m] * gr


def synth_sfx_and_bgm(vo_track: np.ndarray):
    n_total = int(TOTAL_DURATION_S * SR)
    sfx_l = np.zeros(n_total, dtype=np.float32)
    sfx_r = np.zeros(n_total, dtype=np.float32)

    # 0:00.20 — iOS Dynamic Island Pop + Glass Alert Ping
    t_ping = np.linspace(0, 0.35, int(0.35 * SR), endpoint=False)
    ping = (np.sin(2 * np.pi * 1480 * t_ping) * 0.4 + np.sin(2 * np.pi * 1975 * t_ping) * 0.45) * np.exp(-t_ping * 14.0)
    add_event(sfx_l, sfx_r, 0.20, ping, gain=0.45)

    # 0:00.55..0:02.70 — Frantic phone/keyboard taps + box wobble creak
    for k, ts in enumerate(np.arange(0.55, 2.70, 0.14)):
        t_tap = np.linspace(0, 0.035, int(0.035 * SR), endpoint=False)
        tap = bp_noise(len(t_tap), 1500, 5200, 10 + k) * np.exp(-t_tap * 110.0) * 0.35
        add_event(sfx_l, sfx_r, float(ts), tap, gain=0.34, pan=-0.15)

    # 0:02.80 — Error Buzz / Glitch Static
    t_err = np.linspace(0, 0.14, int(0.14 * SR), endpoint=False)
    saw = 2.0 * (t_err * 110.0 - np.floor(0.5 + t_err * 110.0))
    err_buzz = (saw * 0.35 + bp_noise(len(t_err), 900, 4800, 12) * 0.25) * np.exp(-t_err * 12.0)
    add_event(sfx_l, sfx_r, 2.80, err_buzz, gain=0.52)

    # 0:04.80..0:09.80 — Thermal Receipt Printer Clicks
    for idx, ts in enumerate(np.arange(4.80, 9.75, 0.19)):
        t_c = np.linspace(0, 0.045, int(0.045 * SR), endpoint=False)
        clk = (np.sin(2 * np.pi * (1600 + (idx % 3) * 280) * t_c) * 0.35 + bp_noise(len(t_c), 1800, 6200, 30 + idx) * 0.45) * np.exp(-t_c * 95.0)
        add_event(sfx_l, sfx_r, float(ts), clk, gain=0.38, pan=-0.1)

    # 0:09.80 — Odometer Tick-Roll into ₹2,000
    for k in range(6):
        t_tk = np.linspace(0, 0.04, int(0.04 * SR), endpoint=False)
        tk = np.sin(2 * np.pi * (2100 + k * 140) * t_tk) * np.exp(-t_tk * 90.0) * 0.32
        add_event(sfx_l, sfx_r, 9.80 + k * 0.085, tk, gain=0.42)

    # 0:10.40 — Heavy Wooden Rubber Stamp THUD
    t_st = np.linspace(0, 0.50, int(0.50 * SR), endpoint=False)
    f_st = 52.0 + 110.0 * np.exp(-t_st * 30.0)
    thud = np.sin(2 * np.pi * np.cumsum(f_st) / SR) * np.exp(-t_st * 10.5) * 0.9 + bp_noise(len(t_st), 500, 3200, 44) * np.exp(-t_st * 44.0) * 0.45
    add_event(sfx_l, sfx_r, 10.40, thud, gain=0.78)

    # 0:10.75 & 0:11.20 — Comic Box-Tip Crash & Bounce Thuds!
    t_cr = np.linspace(0, 0.35, int(0.35 * SR), endpoint=False)
    crash = np.sin(2 * np.pi * np.cumsum(65.0 + 90.0 * np.exp(-t_cr * 22.0)) / SR) * np.exp(-t_cr * 12.0) * 0.7 + bp_noise(len(t_cr), 200, 1800, 88) * np.exp(-t_cr * 18.0) * 0.4
    add_event(sfx_l, sfx_r, 10.85, crash, gain=0.58, pan=-0.25)
    add_event(sfx_l, sfx_r, 11.25, crash * 0.5, gain=0.42, pan=-0.25)

    # 0:12.00 — Vinyl Tape-Stop Brake
    t_ts = np.linspace(0, 0.42, int(0.42 * SR), endpoint=False)
    f_ts = 280.0 * np.exp(-t_ts * 7.5) + 28.0
    tape_stop = np.sin(2 * np.pi * np.cumsum(f_ts) / SR) * np.exp(-t_ts * 5.2) * 0.55
    add_event(sfx_l, sfx_r, 12.00, tape_stop, gain=0.60)

    # 0:14.20 — Razor-Sharp Katana / Laser Slice Whoosh
    t_sl = np.linspace(0, 0.36, int(0.36 * SR), endpoint=False)
    env_sl = np.sin(np.pi * t_sl / 0.36) ** 1.1
    slice_sfx = bp_noise(len(t_sl), 1600, 9500, 55) * env_sl * 0.6 + np.sin(2 * np.pi * 2900 * t_sl) * np.exp(-t_sl * 14.0) * 0.25
    add_event(sfx_l, sfx_r, 14.20, slice_sfx, gain=0.62)

    # 0:16.20 — Cinematic Sub-Bass Drop + Crystal Shimmer Chime
    t_dr = np.linspace(0, 1.35, int(1.35 * SR), endpoint=False)
    sub_drop = np.sin(2 * np.pi * np.cumsum(38.0 + 82.0 * np.exp(-t_dr * 9.0)) / SR) * np.exp(-t_dr * 2.8) * 0.72
    chime = sum(np.sin(2 * np.pi * f * t_dr) * np.exp(-t_dr * 3.4) * 0.16 for f in [880.0, 1318.5, 1760.0, 2637.0])
    add_event(sfx_l, sfx_r, 16.20, sub_drop + chime, gain=0.68)

    # 0:18.50 — Metallic Coin Spin & Ring
    t_cn = np.linspace(0, 0.75, int(0.75 * SR), endpoint=False)
    coin = (np.sin(2 * np.pi * 3200 * t_cn) * 0.32 + np.sin(2 * np.pi * 4800 * t_cn) * 0.22) * np.exp(-t_cn * 6.5)
    add_event(sfx_l, sfx_r, 18.50, coin, gain=0.45, pan=0.15)

    # 0:23.00, 0:30.50, 0:37.00 — Velvet Card Swooshes + Haptic Ticks
    for base_t in [23.00, 30.50, 37.00]:
        t_sw = np.linspace(0, 0.34, int(0.34 * SR), endpoint=False)
        sw = bp_noise(len(t_sw), 320, 2400, 66) * (np.sin(np.pi * t_sw / 0.34) ** 1.4) * 0.45
        add_event(sfx_l, sfx_r, base_t, sw, gain=0.52)
        for j in range(3):
            t_gt = np.linspace(0, 0.08, int(0.08 * SR), endpoint=False)
            gt = np.sin(2 * np.pi * (1500 + j * 250) * t_gt) * np.exp(-t_gt * 55.0) * 0.32
            add_event(sfx_l, sfx_r, base_t + 0.8 + j * 1.15, gt, gain=0.35)

    # 0:33.50 — Barcode Laser Beep
    t_bp = np.linspace(0, 0.06, int(0.06 * SR), endpoint=False)
    beep = np.sin(2 * np.pi * 2400 * t_bp) * np.exp(-t_bp * 22.0) * 0.24
    add_event(sfx_l, sfx_r, 33.50, beep, gain=0.38)

    # 0:43.20 — WhatsApp Pop + Seal Stamp Pop
    t_wa = np.linspace(0, 0.18, int(0.18 * SR), endpoint=False)
    wa_pop = np.sin(2 * np.pi * np.cumsum(420.0 + 460.0 * (t_wa / 0.18)) / SR) * np.exp(-t_wa * 24.0) * 0.5
    add_event(sfx_l, sfx_r, 43.20, wa_pop, gain=0.48)
    add_event(sfx_l, sfx_r, 45.20, wa_pop * 1.1, gain=0.52)

    # 0:46.80..0:48.50 — Mechanical Keyboard Clicks + Enter Thock + Success Chime
    for idx, ts in enumerate(np.linspace(46.80, 48.20, 12)):
        t_kb = np.linspace(0, 0.04, int(0.04 * SR), endpoint=False)
        kb = (np.sin(2 * np.pi * (1900 + (idx % 3) * 180) * t_kb) * 0.3 + bp_noise(len(t_kb), 1600, 5800, 90 + idx) * 0.45) * np.exp(-t_kb * 95.0)
        add_event(sfx_l, sfx_r, float(ts), kb, gain=0.40)
    t_ent = np.linspace(0, 0.14, int(0.14 * SR), endpoint=False)
    ent = (np.sin(2 * np.pi * 160 * t_ent) * 0.55 + bp_noise(len(t_ent), 800, 3200, 120) * 0.35) * np.exp(-t_ent * 28.0)
    add_event(sfx_l, sfx_r, 48.35, ent, gain=0.55)
    add_event(sfx_l, sfx_r, 48.55, chime * 0.45, gain=0.48)

    # 0:51.60 — Authentic iPhone Camera Shutter Click
    t_sh = np.linspace(0, 0.16, int(0.16 * SR), endpoint=False)
    shutter = np.zeros(len(t_sh))
    sh1 = int(0.04 * SR)
    shutter[:sh1] = bp_noise(sh1, 2200, 8800, 200) * np.exp(-np.linspace(0, 0.04, sh1) * 120.0) * 0.75
    sh2_i = int(0.055 * SR)
    shutter[sh2_i:] = bp_noise(len(t_sh) - sh2_i, 1800, 7200, 201) * np.exp(-np.linspace(0, 0.105, len(t_sh) - sh2_i) * 85.0) * 0.6
    add_event(sfx_l, sfx_r, 51.60, shutter, gain=0.68)

    # 0:56.00 — Soft Airy Paper-Plane Whoosh
    t_pp = np.linspace(0, 0.55, int(0.55 * SR), endpoint=False)
    pp_whoosh = bp_noise(len(t_pp), 450, 3400, 222) * (np.sin(np.pi * t_pp / 0.55) ** 1.3) * 0.48
    add_event(sfx_l, sfx_r, 56.00, pp_whoosh, gain=0.48, pan=0.2)

    # 112 BPM Minimal Groove (Hard-cut 12.0s..16.2s)
    bgm_l = np.zeros(n_total, dtype=np.float32)
    bgm_r = np.zeros(n_total, dtype=np.float32)
    bpm = 112.0
    beat_s = 60.0 / bpm
    total_beats = int(TOTAL_DURATION_S / beat_s)

    chords = [
        (55.0, [220.0, 261.63, 329.63, 440.0]),
        (43.65, [174.61, 220.0, 261.63, 349.23]),
        (65.41, [196.0, 261.63, 329.63, 392.0]),
        (49.0, [196.0, 246.94, 293.66, 392.0]),
    ]

    for b_idx in range(total_beats):
        ts = b_idx * beat_s
        if 12.00 <= ts < 16.20:
            continue
        bar = (b_idx // 4) % len(chords)
        bass_f, arp = chords[bar]
        beat_in_bar = b_idx % 4
        if beat_in_bar in (0, 2):
            m = int(0.22 * SR)
            t_k = np.linspace(0, 0.22, m, endpoint=False)
            kick = np.sin(2 * np.pi * np.cumsum(48.0 + 75.0 * np.exp(-t_k * 35.0)) / SR) * np.exp(-t_k * 16.0) * 0.28
            add_event(bgm_l, bgm_r, ts, kick, gain=1.0)
        m_b = int(0.42 * SR)
        t_b = np.linspace(0, 0.42, m_b, endpoint=False)
        bass = np.sin(2 * np.pi * bass_f * 2.0 * t_b) * np.exp(-t_b * 5.2) * 0.16
        add_event(bgm_l, bgm_r, ts, bass, gain=1.0)
        pluck_gain = 0.14 if ts < 16.2 else 0.18
        for sub in range(2):
            f_p = arp[(b_idx * 2 + sub) % len(arp)]
            m_p = int(0.26 * SR)
            t_p = np.linspace(0, 0.26, m_p, endpoint=False)
            pluck = (np.sin(2 * np.pi * f_p * t_p) * 0.8 + np.sin(2 * np.pi * f_p * 2.0 * t_p) * 0.15) * np.exp(-t_p * 9.0) * pluck_gain
            add_event(bgm_l, bgm_r, ts + sub * (beat_s * 0.5), pluck, gain=1.0, pan=(0.25 if sub == 0 else -0.25))

    bgm_l[int(12.0 * SR) : int(16.2 * SR)] = 0.0
    bgm_r[int(12.0 * SR) : int(16.2 * SR)] = 0.0
    fade_start = int(59.3 * SR)
    fade_len = n_total - fade_start
    bgm_l[fade_start:] *= np.linspace(1.0, 0.0, fade_len)
    bgm_r[fade_start:] *= np.linspace(1.0, 0.0, fade_len)

    vo_env = np.convolve(np.abs(vo_track), np.ones(int(0.15 * SR)) / (0.15 * SR), mode="same")
    duck = np.where(vo_env > 0.015, 0.12, 0.26).astype(np.float32)

    mix_l = vo_track * 0.92 + bgm_l * duck + sfx_l * 0.55
    mix_r = vo_track * 0.92 + bgm_r * duck + sfx_r * 0.55

    raw_master = os.path.join("audio", "master_raw.wav")
    save_wav_stereo(raw_master, mix_l, mix_r)

    subprocess.run(
        [
            FFMPEG_EXE, "-y", "-i", raw_master,
            "-af", "loudnorm=I=-14:TP=-1.0:LRA=7",
            "-ar", str(SR), "-ac", "2",
            "master_audio.wav",
        ],
        check=True,
    )
    print("[AGENT 2] Mastered stereo 48kHz audio (-14 LUFS / -1.0 dBTP) -> master_audio.wav")


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", default="auto", choices=["auto", "edge", "elevenlabs"])
    parser.add_argument("--voice-id", default="pNInz6obpgDQGcFmaJgB", help="ElevenLabs Voice ID (Adam/Antoni/custom)")
    args = parser.parse_args()

    vo_track = await synth_and_align_voiceover(args.engine, args.voice_id)
    synth_sfx_and_bgm(vo_track)


if __name__ == "__main__":
    asyncio.run(main())
