import os
import json
import math
import wave
import asyncio
import subprocess
import numpy as np
import edge_tts

SR = 48000
FPS = 60
VOICE = "gu-IN-NiranjanNeural"
LOOP_TAIL_S = 1.0

FFMPEG_EXE = os.path.abspath(
    os.path.join("..", "node_modules", "@remotion", "compositor-win32-x64-msvc", "ffmpeg.exe")
)

# Phrase-locked script:
# - Replaces every "free / ફ્રી" with "વિના મૂલ્યે" + "Free of Cost" ("ફ્રી ઓફ કોસ્ટ")
# - Removes Kaushik & Mahesh completely — ONLY Office Helpdesk (90996 55699)
# - Adds aggressive "Gujarat No. 1" hard-marketing positioning
# - Adds Act 7 Ved Mangukiya Editor Promotion beat at the end
SEGMENTS = [
    # ACT 1: The 20.1 KB Tragedy
    (1,  "1",  "+24%", 0.08, "સુરતના બારમાં અને કોલેજના સ્ટુડન્ટ્સ", "સુરતના 12th & College સ્ટુડન્ટ્સ", "12th & College", "crimson", "hook_start"),
    (2,  "1",  "+22%", 0.04, "એક મિનિટ રોકાઓ!", "એક મિનિટ રોકાઓ!", "એક મિનિટ", "crimson", "stop_hand"),
    (3,  "1",  "+24%", 0.04, "રાતના બાર વાગ્યા છે, લાસ્ટ ડેટ!", "રાતના 12 વાગ્યા છે • LAST DATE", "રાતના 12", "crimson", "clock_panic"),
    (4,  "1",  "+24%", 0.03, "એમ વાય એસ વાય અને...", "MYSY અને...", "MYSY", "crimson", "mysy_tag"),
    (5,  "1",  "+26%", 0.03, "કોલેજ એડમિશનની છેલ્લી તારીખ!", "કોલેજ એડમિશનની છેલ્લી તારીખ!", "છેલ્લી તારીખ", "crimson", "deadline_flash"),
    (6,  "1",  "+24%", 0.04, "ફોટો વીસ કેબી માં સેટ થતો નથી...", "ફોટો 20 KB માં સેટ થતો નથી...", "20 KB", "crimson", "photo_compress"),
    (7,  "1",  "+24%", 0.20, "અને ત્યાં પોર્ટલનું સર્વર ડાઉન!", "અને ત્યાં પોર્ટલનું સર્વર ડાઉન!", "સર્વર ડાઉન!", "crimson", "server_down"),

    # ACT 2: Shree Jugadu Cyber Cafe
    (8,  "2",  "+26%", 0.06, "સવારે તમે ભાગો સાયબર કાફે કે એજન્ટ પાસે!", "સવારે તમે ભાગો સાયબર કાફે કે એજન્ટ પાસે!", "સાયબર કાફે", "crimson", "cafe_enter"),
    (9,  "2",  "+24%", 0.03, "અને એ એજન્ટ...", "અને એ એજન્ટ...", "એજન્ટ", "crimson", "agent_line1"),
    (10, "2",  "+24%", 0.03, "ખાલી બે ક્લિક કરવાના...", "ખાલી 2 ક્લિક કરવાના...", "2 ક્લિક", "crimson", "two_clicks"),
    (11, "2",  "+24%", 0.04, "પાંચસો થી બે હજાર રૂપિયા પડાવી લે!", "₹500 થી ₹2,000 પડાવી લે!", "₹500 – ₹2,000", "crimson", "moth_wallet"),
    (12, "2",  "+24%", 0.03, "એ પણ એમ કહીને...", "એ પણ એમ કહીને...", "₹2,000", "crimson", "bill_climb"),
    (13, "2",  "+22%", 0.03, "કે ભાઈ અર્જન્ટ છે...", "કે ભાઈ અર્જન્ટ છે...", "અર્જન્ટ", "crimson", "kaka_build"),
    (14, "2",  "+22%", 0.21, "સર્વર તો મારા કાકાનું છે!", "સર્વર તો મારા કાકાનું છે!", "મારા કાકાનું છે!", "crimson", "stamp_slam"),

    # ACT 3A: 4th-Wall Editor Freeze + Character Slice + Vinamulya Reveal
    (15, "3A", "+18%", 0.26, "અરે ભાઈ...", "અરે ભાઈ...", "અરે ભાઈ", "emerald", "matrix_freeze"),
    (16, "3A", "+18%", 0.05, "બસ કરો!", "બસ કરો!", "બસ કરો!", "emerald", "freeze_hold"),
    (17, "3A", "+24%", 0.05, "એક રૂપિયો પણ આપવાની જરૂર નથી!", "₹1 પણ આપવાની જરૂર નથી!", "₹1 પણ નહીં", "emerald", "zero_rupee"),
    (18, "3A", "+26%", 0.04, "સુરતના સ્ટુડન્ટ્સ —", "સુરતના સ્ટુડન્ટ્સ —", "સુરતના સ્ટુડન્ટ્સ", "emerald", "advisor_sprint"),
    (19, "3A", "+24%", 0.03, "તમારું દરેક ફોર્મ...", "તમારું દરેક ફોર્મ...", "દરેક ફોર્મ", "emerald", "blade_slash"),
    (20, "3A", "+22%", 0.03, "વિના મૂલ્યે અમે ભરીશું!", "વિના મૂલ્યે અમે ભરીશું!", "વિના મૂલ્યે!", "emerald", "free_reveal"),
    (21, "3A", "+24%", 0.02, "સો ટકા વિના મૂલ્યે, ફ્રી ઓફ કોસ્ટ!", "100% વિના મૂલ્યે • Free of Cost!", "Free of Cost", "emerald", "free_burst"),

    # ACT 3B: Gujarat No. 1 Hard Marketing Showcase + High-Five
    (22, "3B", "+24%", 0.05, "મળો એમ એન્ડ કે એડવાઈઝર ને — ગુજરાતનું નંબર વન!", "મળો M&K Advisor ને — ગુજરાત NO.1!", "ગુજરાત NO.1!", "emerald", "coin_enter"),
    (23, "3B", "+26%", 0.03, "બે હજાર ઓગણીસ થી સુરતના વિદ્યાર્થીઓ માટે આખા ગુજરાતમાં નંબર વન!", "2019 થી ગુજરાતમાં NO.1 વિશ્વાસ!", "ગુજરાતમાં NO.1", "emerald", "year_count"),
    (24, "3B", "+24%", 0.03, "સો ટકા વિના મૂલ્યે, ફ્રી ઓફ કોસ્ટ હેલ્પડેસ્ક!", "100% વિના મૂલ્યે • Free of Cost હેલ્પડેસ્ક!", "વિના મૂલ્યે", "emerald", "high_five"),

    # ACT 4A: Pillar 01 — Scholarship Vault
    (25, "4A", "+26%", 0.05, "બારમાં પછી કોલેજ એડમિશન હોય,", "12th પછી College Admission હોય,", "College Admission", "emerald", "pass1_enter"),
    (26, "4A", "+24%", 0.03, "એમ વાય એસ વાય સ્કોલરશીપ,", "MYSY સ્કોલરશીપ,", "MYSY", "emerald", "tile_mysy"),
    (27, "4A", "+24%", 0.03, "ડિજિટલ ગુજરાત,", "Digital Gujarat,", "Digital Gujarat", "emerald", "tile_dg"),
    (28, "4A", "+26%", 0.03, "એન એસ પી કે અગિયાર બાર સાયન્સ ટ્યુશન સહાય...", "NSP કે 11-12 સાયન્સ ટ્યુશન સહાય...", "NSP & Sci Tuition", "emerald", "tile_nsp_cap"),

    # ACT 4B: Pillar 02 — Tearable VIP Boarding Pass
    (29, "4B", "+24%", 0.05, "આર ટી ઈ એડમિશન ફોર્મ,", "RTE એડમિશન ફોર્મ,", "RTE", "emerald", "pass2_rte"),
    (30, "4B", "+24%", 0.03, "જવાહર નવોદયની પૂરી માહિતી — સાવ વિના મૂલ્યે!", "જવાહર નવોદયની માહિતી — વિના મૂલ્યે!", "વિના મૂલ્યે!", "emerald", "pass2_tear"),

    # ACT 4C: Pillar 03 — Brushed Metal EMV Smart Card
    (31, "4C", "+26%", 0.05, "વ્હાલી દીકરી યોજના,", "વ્હાલી દીકરી યોજના,", "વ્હાલી દીકરી", "emerald", "pass3_vhali"),
    (32, "4C", "+26%", 0.03, "કુંવરબાઈનું મામેરું,", "કુંવરબાઈનું મામેરું,", "કુંવરબાઈનું મામેરું", "emerald", "pass3_kuvar"),
    (33, "4C", "+26%", 0.03, "દિવ્યાંગ સહાય કે બેંક,", "દિવ્યાંગ સહાય કે બેંક,", "દિવ્યાંગ સહાય", "emerald", "pass3_divyang"),
    (34, "4C", "+26%", 0.03, "જોબ અને પી એફ ના કામ —", "Job અને PF ના કામ —", "Job & PF", "emerald", "pass3_bankjob"),
    (35, "4C", "+24%", 0.03, "બધું જ સંપૂર્ણ વિના મૂલ્યે!", "બધું જ સંપૂર્ણ વિના મૂલ્યે!", "વિના મૂલ્યે", "emerald", "mind_blown"),
    (36, "4C", "+24%", 0.02, "સો ટકા ફ્રી ઓફ કોસ્ટ!", "100% Free of Cost!", "Free of Cost", "emerald", "all_12_free"),
    (37, "4C", "+24%", 0.02, "ઝીરો ફીસ!", "ઝીરો ફીસ • ₹0 COST!", "₹0 COST", "emerald", "zero_badge"),

    # ACT 5: Authentic WhatsApp Doubt + Expanding Live Browser
    (38, "5",  "+24%", 0.06, "મનમાં થતું હશે કે...", "મનમાં થતું હશે કે...", "મનમાં થતું હશે", "crimson", "wa_typing"),
    (39, "5",  "+24%", 0.03, "અંદરથી કોઈ હિડન ચાર્જ હશે?", "અંદરથી કોઈ હિડન ચાર્જ હશે?", "હિડન ચાર્જ?", "crimson", "wa_doubt"),
    (40, "5",  "+20%", 0.20, "ના ભાઈ ના!", "ના ભાઈ ના!", "ના ભાઈ ના!", "emerald", "wa_reply"),
    (41, "5",  "+24%", 0.04, "ફોર્મ પણ વિના મૂલ્યે, અને સાચી ગાઈડન્સ પણ ફ્રી ઓફ કોસ્ટ!", "ફોર્મ પણ વિના મૂલ્યે • ગાઈડન્સ પણ Free of Cost!", "વિના મૂલ્યે", "emerald", "wa_react"),
    (42, "5",  "+24%", 0.04, "જાઓ એમ કે એડવાઈઝર ડોટ ઇન પર!", "જાઓ mkadvisor.in પર!", "mkadvisor.in", "emerald", "browser_open"),

    # ACT 6: Office-Only Contact Card + Screenshot + Gujarat No.1 Share
    (43, "6",  "+24%", 0.06, "અત્યારે જ સ્ક્રીનશોટ લઈ લો!", "અત્યારે જ સ્ક્રીનશોટ લઈ લો 📸", "સ્ક્રીનશોટ લઈ લો", "emerald", "screenshot_snap"),
    (44, "6",  "+24%", 0.04, "સીધા એમ એન્ડ કે એડવાઈઝર ની ઓફીસ હેલ્પડેસ્ક — નવ ઝીરો નવ નવ છ, પાંચ પાંચ છ નવ નવ પર કોલ કરો!", "ઓફીસ હેલ્પડેસ્ક • 90996 55699", "90996 55699", "emerald", "copy_row3"),
    (45, "6",  "+26%", 0.05, "ગુજરાતની આ નંબર વન વિના મૂલ્યે સેવા સુરતના દરેક કોલેજ ગ્રુપમાં શેર કરો —", "ગુજરાત NO.1 સેવા સુરતના ગ્રુપમાં શેર કરો!", "ગુજરાત NO.1", "emerald", "forward_tray"),
    (46, "6",  "+24%", 0.04, "કોઈના બે હજાર રૂપિયા બચી જશે!", "કોઈના ₹2,000 બચી જશે!", "₹2,000 બચી જશે!", "emerald", "share_save"),

    # ACT 7: Ved Mangukiya Editor Promotion Card
    (47, "7",  "+24%", 0.14, "આવી જ પ્રીમિયમ રીલ્સ એડિટ કરાવવા માટે સંપર્ક કરો —", "આવી જ પ્રીમિયમ રીલ્સ એડિટ કરાવવા માટે", "પ્રીમિયમ રીલ્સ", "emerald", "promo_enter"),
    (48, "7",  "+22%", 0.04, "વેદ માંગુકિયા — નંબર અને ઈમેલ સ્ક્રીન પર છે!", "Ved Mangukiya • 98258 81172", "98258 81172", "emerald", "loop_dissolve"),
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


def trim_silence(audio: np.ndarray, thresh: float = 0.010) -> np.ndarray:
    nz = np.where(np.abs(audio) > thresh)[0]
    if len(nz) == 0:
        return audio
    pad = int(0.018 * SR)
    i0 = max(0, int(nz[0]) - pad)
    i1 = min(len(audio), int(nz[-1]) + pad)
    out = audio[i0:i1].copy()
    fn = min(int(0.008 * SR), len(out) // 4)
    if fn > 0:
        out[:fn] *= np.linspace(0.0, 1.0, fn)
        out[-fn:] *= np.linspace(1.0, 0.0, fn)
    return out


def bp_noise(n: int, lo_hz: float, hi_hz: float, seed: int = 1) -> np.ndarray:
    if n <= 0:
        return np.zeros(0, dtype=np.float32)
    rng = np.random.default_rng(seed)
    noise = rng.standard_normal(n)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    spec = np.fft.rfft(noise)
    mask = (freqs >= lo_hz) & (freqs <= hi_hz)
    filt = np.zeros_like(freqs)
    filt[mask] = 1.0
    return np.fft.irfft(spec * filt, n=n).astype(np.float32)


def add_event(buf_l: np.ndarray, buf_r: np.ndarray, at_s: float, sig: np.ndarray, gain: float = 1.0, pan: float = 0.0):
    i0 = int(at_s * SR)
    if i0 < 0 or i0 >= len(buf_l):
        return
    m = min(len(sig), len(buf_l) - i0)
    if m <= 0:
        return
    gl = gain * np.cos((pan + 1.0) * np.pi / 4.0) * np.sqrt(2.0)
    gr = gain * np.sin((pan + 1.0) * np.pi / 4.0) * np.sqrt(2.0)
    buf_l[i0 : i0 + m] += sig[:m] * gl
    buf_r[i0 : i0 + m] += sig[:m] * gr


async def synth_segment(seg):
    idx, act, rate, pre_gap, tts_text, cap_text, hi, col, tag = seg
    mp3_path = f"audio/segs_v2/seg_{idx:02d}.mp3"
    wav_path = f"audio/segs_v2/seg_{idx:02d}.wav"
    comm = edge_tts.Communicate(tts_text, VOICE, rate=rate)
    await comm.save(mp3_path)
    subprocess.run(
        [FFMPEG_EXE, "-y", "-i", mp3_path, "-ar", str(SR), "-ac", "1", wav_path],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
    )
    wav = trim_silence(load_wav_mono(wav_path))
    return {
        "idx": idx,
        "act": act,
        "pre_gap": pre_gap,
        "wav": wav,
        "dur": len(wav) / SR,
        "text": cap_text,
        "highlight": hi,
        "color": col,
        "tag": tag,
    }


async def generate_vo():
    os.makedirs("audio/segs_v2", exist_ok=True)
    # Generate concurrently in batches of 6 for speed
    seg_waves = []
    for i in range(0, len(SEGMENTS), 6):
        batch = SEGMENTS[i : i + 6]
        res = await asyncio.gather(*(synth_segment(s) for s in batch))
        seg_waves.extend(res)
    seg_waves.sort(key=lambda s: s["idx"])

    t_measure = 0.08 + sum(s["pre_gap"] + s["dur"] for s in seg_waves)
    # Give Act 7 an extra 1.2s hold after VO + loop tail so Ved's details are comfortably readable
    total_frames = int(math.ceil((t_measure + 1.2 + LOOP_TAIL_S) * FPS))
    total_duration_s = round(total_frames / FPS, 4)
    print(f"[VO] Natural Edge-TTS duration={t_measure:.2f}s -> Total video={total_duration_s:.2f}s ({total_frames} frames @ {FPS}fps)")

    vo_track = np.zeros(int(math.ceil(total_duration_s * SR)), dtype=np.float32)
    t_cur = 0.08
    cues = []
    triggers = {}

    for s in seg_waves:
        t_cur += s["pre_gap"]
        start_s = t_cur
        w = s["wav"]
        end_s = start_s + s["dur"]
        i0 = int(start_s * SR)
        m = min(len(w), len(vo_track) - i0)
        if m > 0:
            vo_track[i0 : i0 + m] += w[:m]
        cues.append({
            "id": s["idx"],
            "act": s["act"],
            "tag": s["tag"],
            "text": s["text"],
            "highlight": s["highlight"],
            "color": s["color"],
            "startSec": round(start_s, 3),
            "endSec": round(end_s, 3),
            "startMs": round(start_s * 1000),
            "endMs": round(end_s * 1000),
        })
        triggers[s["tag"]] = round(start_s, 3)
        triggers[s["tag"] + "_end"] = round(end_s, 3)
        t_cur = end_s

    def cue_start(idx):
        return cues[idx - 1]["startSec"]

    acts = {
        "act1":  {"startSec": 0.0,                   "endSec": round(cue_start(8), 3)},
        "act2":  {"startSec": round(cue_start(8), 3),  "endSec": round(cue_start(15), 3)},
        "act3A": {"startSec": round(cue_start(15), 3), "endSec": round(cue_start(22), 3)},
        "act3B": {"startSec": round(cue_start(22), 3), "endSec": round(cue_start(25), 3)},
        "act4A": {"startSec": round(cue_start(25), 3), "endSec": round(cue_start(29), 3)},
        "act4B": {"startSec": round(cue_start(29), 3), "endSec": round(cue_start(31), 3)},
        "act4C": {"startSec": round(cue_start(31), 3), "endSec": round(cue_start(38), 3)},
        "act5":  {"startSec": round(cue_start(38), 3), "endSec": round(cue_start(43), 3)},
        "act6":  {"startSec": round(cue_start(43), 3), "endSec": round(cue_start(47), 3)},
        "act7":  {"startSec": round(cue_start(47), 3), "endSec": total_duration_s},
    }

    sync_data = {
        "fps": FPS,
        "engine": "edge-tts-gu-IN-NiranjanNeural-v4",
        "durationSec": total_duration_s,
        "totalFrames": total_frames,
        "voEndSec": round(t_cur, 3),
        "acts": acts,
        "triggers": triggers,
        "cues": cues,
    }
    with open("sync_timeline.json", "w", encoding="utf-8") as f:
        json.dump(sync_data, f, ensure_ascii=False, indent=2)
    print("[VO] Saved sync_timeline.json")
    return vo_track, sync_data


def synth_sfx_and_master(vo_track: np.ndarray, sync_data: dict):
    total_duration_s = float(sync_data["durationSec"])
    n_total = len(vo_track)
    sfx_l = np.zeros(n_total, dtype=np.float32)
    sfx_r = np.zeros(n_total, dtype=np.float32)

    tr = sync_data["triggers"]
    acts = sync_data["acts"]

    # Dynamic Island Pop + Ticks
    t_ping = np.linspace(0, 0.35, int(0.35 * SR), endpoint=False)
    ping = (np.sin(2 * np.pi * 1480 * t_ping) * 0.4 + np.sin(2 * np.pi * 1975 * t_ping) * 0.45) * np.exp(-t_ping * 14.0)
    add_event(sfx_l, sfx_r, 0.16, ping, gain=0.42)

    for k, ts in enumerate(np.arange(0.65, tr["photo_compress_end"], 0.22)):
        t_tap = np.linspace(0, 0.032, int(0.032 * SR), endpoint=False)
        tap = bp_noise(len(t_tap), 1700, 5400, 10 + k) * np.exp(-t_tap * 115.0) * 0.34
        add_event(sfx_l, sfx_r, float(ts), tap, gain=0.30, pan=-0.12)

    # Server 503 disconnect
    t_ns = np.linspace(0, 0.42, int(0.42 * SR), endpoint=False)
    f_ns = 980.0 * np.exp(-t_ns * 6.5) + 210.0
    no_sig = np.sin(2 * np.pi * np.cumsum(f_ns) / SR) * np.exp(-t_ns * 7.2) * 0.45
    t_err = np.linspace(0, 0.18, int(0.18 * SR), endpoint=False)
    saw = 2.0 * (t_err * 115.0 - np.floor(0.5 + t_err * 115.0))
    err_buzz = (saw * 0.30 + bp_noise(len(t_err), 900, 4800, 12) * 0.25) * np.exp(-t_err * 11.0)
    add_event(sfx_l, sfx_r, max(0.1, tr["server_down"] - 0.12), no_sig, gain=0.46)
    add_event(sfx_l, sfx_r, tr["server_down"] + 0.06, err_buzz, gain=0.50)

    # Act 2 Printer Ticks + Moth + Stamp Slam
    t_p0 = acts["act2"]["startSec"] + 0.25
    t_p1 = tr["moth_wallet"]
    for idx, ts in enumerate(np.arange(t_p0, t_p1, 0.18)):
        t_c = np.linspace(0, 0.042, int(0.042 * SR), endpoint=False)
        clk = (np.sin(2 * np.pi * (1650 + (idx % 3) * 260) * t_c) * 0.35 + bp_noise(len(t_c), 1800, 6200, 30 + idx) * 0.42) * np.exp(-t_c * 95.0)
        add_event(sfx_l, sfx_r, float(ts), clk, gain=0.35, pan=-0.08)

    t_mt = np.linspace(0, 0.48, int(0.48 * SR), endpoint=False)
    flutter = (np.sin(2 * np.pi * 24.0 * t_mt) * 0.5 + 0.5) * bp_noise(len(t_mt), 650, 2600, 71) * np.exp(-t_mt * 4.5) * 0.45
    pluck = np.sin(2 * np.pi * np.cumsum(310.0 - 110.0 * t_mt) / SR) * np.exp(-t_mt * 9.0) * 0.48
    add_event(sfx_l, sfx_r, tr["moth_wallet"] + 0.18, flutter + pluck, gain=0.52, pan=-0.15)

    t_slm = tr["stamp_slam"] + 0.12
    t_st = np.linspace(0, 0.50, int(0.50 * SR), endpoint=False)
    f_st = 52.0 + 115.0 * np.exp(-t_st * 30.0)
    thud = np.sin(2 * np.pi * np.cumsum(f_st) / SR) * np.exp(-t_st * 10.5) * 0.92 + bp_noise(len(t_st), 500, 3200, 44) * np.exp(-t_st * 44.0) * 0.45
    add_event(sfx_l, sfx_r, t_slm, thud, gain=0.80)

    t_cr = np.linspace(0, 0.35, int(0.35 * SR), endpoint=False)
    crash = np.sin(2 * np.pi * np.cumsum(65.0 + 90.0 * np.exp(-t_cr * 22.0)) / SR) * np.exp(-t_cr * 12.0) * 0.7 + bp_noise(len(t_cr), 200, 1800, 88) * np.exp(-t_cr * 18.0) * 0.4
    add_event(sfx_l, sfx_r, t_slm + 0.42, crash, gain=0.56, pan=-0.22)
    add_event(sfx_l, sfx_r, t_slm + 0.80, crash * 0.5, gain=0.40, pan=-0.22)

    # Act 3A Tape-Stop + Katana Slash + Vinamulya Drop
    freeze_s = acts["act3A"]["startSec"]
    t_ts = np.linspace(0, 0.36, int(0.36 * SR), endpoint=False)
    f_ts = 280.0 * np.exp(-t_ts * 8.2) + 28.0
    tape_stop = np.sin(2 * np.pi * np.cumsum(f_ts) / SR) * np.exp(-t_ts * 5.8) * 0.52
    add_event(sfx_l, sfx_r, max(0.0, freeze_s - 0.14), tape_stop, gain=0.58)

    t_sl = np.linspace(0, 0.36, int(0.36 * SR), endpoint=False)
    env_sl = np.sin(np.pi * t_sl / 0.36) ** 1.1
    slice_sfx = bp_noise(len(t_sl), 1600, 9500, 55) * env_sl * 0.6 + np.sin(2 * np.pi * 2900 * t_sl) * np.exp(-t_sl * 14.0) * 0.25
    add_event(sfx_l, sfx_r, tr["blade_slash"], slice_sfx, gain=0.64)

    t_dr = np.linspace(0, 1.35, int(1.35 * SR), endpoint=False)
    sub_drop = np.sin(2 * np.pi * np.cumsum(38.0 + 82.0 * np.exp(-t_dr * 9.0)) / SR) * np.exp(-t_dr * 2.8) * 0.72
    chime = sum(np.sin(2 * np.pi * f * t_dr) * np.exp(-t_dr * 3.4) * 0.16 for f in [880.0, 1318.5, 1760.0, 2637.0])
    add_event(sfx_l, sfx_r, tr["free_reveal"], sub_drop + chime, gain=0.66)

    # Act 3B Gujarat No. 1 Power Hit + High-Five
    t_cn = np.linspace(0, 0.85, int(0.85 * SR), endpoint=False)
    gold_boom = np.sin(2 * np.pi * np.cumsum(42.0 + 95.0 * np.exp(-t_cn * 10.0)) / SR) * np.exp(-t_cn * 3.5) * 0.62
    coin = (np.sin(2 * np.pi * 3200 * t_cn) * 0.28 + np.sin(2 * np.pi * 4800 * t_cn) * 0.20) * np.exp(-t_cn * 6.5)
    add_event(sfx_l, sfx_r, tr["coin_enter"], gold_boom + coin, gain=0.55)

    t_hf = np.linspace(0, 0.24, int(0.24 * SR), endpoint=False)
    slap = bp_noise(len(t_hf), 850, 5200, 303) * np.exp(-t_hf * 38.0) * 0.75 + np.sin(2 * np.pi * 240 * t_hf) * np.exp(-t_hf * 28.0) * 0.45
    sparkle = sum(np.sin(2 * np.pi * f * t_hf) * np.exp(-t_hf * 14.0) * 0.14 for f in [1975.0, 2637.0, 3520.0])
    add_event(sfx_l, sfx_r, tr["high_five"] + 0.30, slap + sparkle, gain=0.62)

    # Act 4A/B/C Card Swooshes + Ticks + Paper Tear
    for tag_sw in ["pass1_enter", "pass2_rte", "pass3_vhali"]:
        t_sw = np.linspace(0, 0.30, int(0.30 * SR), endpoint=False)
        sw = bp_noise(len(t_sw), 320, 2400, 66) * (np.sin(np.pi * t_sw / 0.30) ** 1.4) * 0.44
        add_event(sfx_l, sfx_r, tr[tag_sw], sw, gain=0.50)

    for j, tag_ck in enumerate(["tile_mysy", "tile_dg", "tile_nsp_cap", "pass2_rte", "pass2_tear", "pass3_vhali", "pass3_kuvar", "pass3_divyang", "pass3_bankjob"]):
        t_gt = np.linspace(0, 0.08, int(0.08 * SR), endpoint=False)
        gt = np.sin(2 * np.pi * (1480 + (j % 4) * 210) * t_gt) * np.exp(-t_gt * 52.0) * 0.30
        add_event(sfx_l, sfx_r, tr[tag_ck] + 0.08, gt, gain=0.38)

    t_rip = np.linspace(0, 0.28, int(0.28 * SR), endpoint=False)
    teeth = (0.55 + 0.45 * np.sin(2 * np.pi * 42.0 * t_rip))
    rip_sfx = bp_noise(len(t_rip), 1400, 8200, 412) * teeth * (np.sin(np.pi * t_rip / 0.28) ** 0.7) * 0.58
    add_event(sfx_l, sfx_r, max(0.0, acts["act4C"]["startSec"] - 0.22), rip_sfx, gain=0.60, pan=0.22)

    # Act 5 WhatsApp + Browser
    t_wa = np.linspace(0, 0.16, int(0.16 * SR), endpoint=False)
    wa_in = np.sin(2 * np.pi * np.cumsum(460.0 + 420.0 * (t_wa / 0.16)) / SR) * np.exp(-t_wa * 24.0) * 0.52
    wa_out = np.sin(2 * np.pi * np.cumsum(380.0 + 680.0 * (t_wa / 0.16)) / SR) * np.exp(-t_wa * 22.0) * 0.55
    add_event(sfx_l, sfx_r, tr["wa_doubt"] - 0.10, wa_in, gain=0.52)
    add_event(sfx_l, sfx_r, tr["wa_reply"], wa_out, gain=0.56)

    br0 = tr["browser_open"]
    for idx, ts in enumerate(np.linspace(br0 + 0.08, br0 + 1.05, 10)):
        t_kb = np.linspace(0, 0.036, int(0.036 * SR), endpoint=False)
        kb = (np.sin(2 * np.pi * (1900 + (idx % 3) * 180) * t_kb) * 0.28 + bp_noise(len(t_kb), 1600, 5800, 90 + idx) * 0.42) * np.exp(-t_kb * 95.0)
        add_event(sfx_l, sfx_r, float(ts), kb, gain=0.38)
    t_ent = np.linspace(0, 0.14, int(0.14 * SR), endpoint=False)
    ent = (np.sin(2 * np.pi * 165 * t_ent) * 0.52 + bp_noise(len(t_ent), 800, 3200, 120) * 0.34) * np.exp(-t_ent * 28.0)
    add_event(sfx_l, sfx_r, br0 + 1.15, ent, gain=0.52)

    # Act 6 Screenshot + Office Copy Ping + Forward Ticks + Paper Plane
    sc_t = tr["screenshot_snap"] + 0.25
    t_sh = np.linspace(0, 0.16, int(0.16 * SR), endpoint=False)
    shutter = np.zeros(len(t_sh), dtype=np.float32)
    sh1 = int(0.04 * SR)
    shutter[:sh1] = bp_noise(sh1, 2200, 8800, 200) * np.exp(-np.linspace(0, 0.04, sh1) * 120.0) * 0.75
    sh2_i = int(0.055 * SR)
    shutter[sh2_i:] = bp_noise(len(t_sh) - sh2_i, 1800, 7200, 201) * np.exp(-np.linspace(0, 0.105, len(t_sh) - sh2_i) * 85.0) * 0.6
    add_event(sfx_l, sfx_r, sc_t, shutter, gain=0.68)

    t_gh = np.linspace(0, 0.06, int(0.06 * SR), endpoint=False)
    gh_office = (np.sin(2 * np.pi * 2680 * t_gh) * 0.4 + np.sin(2 * np.pi * 3800 * t_gh) * 0.25) * np.exp(-t_gh * 65.0)
    add_event(sfx_l, sfx_r, tr["copy_row3"] + 0.12, gh_office, gain=0.50)

    fw0 = tr["forward_tray"]
    for k in range(3):
        t_f = np.linspace(0, 0.055, int(0.055 * SR), endpoint=False)
        gh = np.sin(2 * np.pi * (2100 + k * 340) * t_f) * np.exp(-t_f * 65.0) * 0.36
        add_event(sfx_l, sfx_r, fw0 + 0.35 + k * 0.42, gh, gain=0.42)

    t_pp = np.linspace(0, 0.55, int(0.55 * SR), endpoint=False)
    pp_whoosh = bp_noise(len(t_pp), 450, 3400, 222) * (np.sin(np.pi * t_pp / 0.55) ** 1.3) * 0.48
    add_event(sfx_l, sfx_r, tr["share_save"] + 0.15, pp_whoosh, gain=0.48, pan=0.2)

    # Act 7 Editor Promo Whoosh + Premium Gold Shimmer
    t_pr = np.linspace(0, 0.45, int(0.45 * SR), endpoint=False)
    pr_sw = bp_noise(len(t_pr), 360, 3000, 512) * (np.sin(np.pi * t_pr / 0.45) ** 1.3) * 0.46
    add_event(sfx_l, sfx_r, acts["act7"]["startSec"], pr_sw, gain=0.54)
    add_event(sfx_l, sfx_r, acts["act7"]["startSec"] + 0.18, chime * 0.48, gain=0.52)

    # 112 BPM Minimal Groove (Hard-cut during Matrix Freeze -> Slice)
    silence_start = max(0.0, acts["act3A"]["startSec"] - 0.08)
    silence_end = tr["free_reveal"]
    bgm_l = np.zeros(n_total, dtype=np.float32)
    bgm_r = np.zeros(n_total, dtype=np.float32)
    beat_s = 60.0 / 112.0
    total_beats = int(total_duration_s / beat_s)

    chords = [
        (55.0, [220.0, 261.63, 329.63, 440.0]),
        (43.65, [174.61, 220.0, 261.63, 349.23]),
        (65.41, [196.0, 261.63, 329.63, 392.0]),
        (49.0, [196.0, 246.94, 293.66, 392.0]),
    ]

    for b_idx in range(total_beats):
        ts = b_idx * beat_s
        if silence_start <= ts < silence_end:
            continue
        bar = (b_idx // 4) % len(chords)
        bass_f, arp = chords[bar]
        if b_idx % 4 in (0, 2):
            m = int(0.22 * SR)
            t_k = np.linspace(0, 0.22, m, endpoint=False)
            kick = np.sin(2 * np.pi * np.cumsum(48.0 + 75.0 * np.exp(-t_k * 35.0)) / SR) * np.exp(-t_k * 16.0) * 0.26
            add_event(bgm_l, bgm_r, ts, kick, gain=1.0)
        m_b = int(0.42 * SR)
        t_b = np.linspace(0, 0.42, m_b, endpoint=False)
        bass = np.sin(2 * np.pi * bass_f * 2.0 * t_b) * np.exp(-t_b * 5.2) * 0.15
        add_event(bgm_l, bgm_r, ts, bass, gain=1.0)
        pluck_gain = 0.13 if ts < silence_end else 0.17
        for sub in range(2):
            f_p = arp[(b_idx * 2 + sub) % len(arp)]
            m_p = int(0.26 * SR)
            t_p = np.linspace(0, 0.26, m_p, endpoint=False)
            pluck = (np.sin(2 * np.pi * f_p * t_p) * 0.8 + np.sin(2 * np.pi * f_p * 2.0 * t_p) * 0.15) * np.exp(-t_p * 9.0) * pluck_gain
            add_event(bgm_l, bgm_r, ts + sub * (beat_s * 0.5), pluck, gain=1.0, pan=(0.25 if sub == 0 else -0.25))

    bgm_l[int(silence_start * SR) : int(silence_end * SR)] = 0.0
    bgm_r[int(silence_start * SR) : int(silence_end * SR)] = 0.0
    fade_start = int(max(0.0, total_duration_s - 0.9) * SR)
    fade_len = n_total - fade_start
    if fade_len > 0:
        bgm_l[fade_start:] *= np.linspace(1.0, 0.0, fade_len)
        bgm_r[fade_start:] *= np.linspace(1.0, 0.0, fade_len)

    vo_env = np.convolve(np.abs(vo_track), np.ones(int(0.14 * SR)) / (0.14 * SR), mode="same")
    duck = np.where(vo_env > 0.015, 0.11, 0.25).astype(np.float32)

    mix_l = vo_track * 0.94 + bgm_l * duck + sfx_l * 0.56
    mix_r = vo_track * 0.94 + bgm_r * duck + sfx_r * 0.56

    raw_master = os.path.join("audio", "master_raw_v2.wav")
    save_wav_stereo(raw_master, mix_l, mix_r)

    subprocess.run(
        [
            FFMPEG_EXE, "-y", "-i", raw_master,
            "-af", "loudnorm=I=-14:TP=-1.0:LRA=7",
            "-ar", str(SR), "-ac", "2",
            "master_audio.wav",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=True,
    )
    print("[AUDIO] Mastered stereo 48kHz audio (-14 LUFS / -1.0 dBTP) -> master_audio.wav")


if __name__ == "__main__":
    if os.path.exists("audio/test_vina.mp3"):
        os.remove("audio/test_vina.mp3")
    vo_track, sync_data = asyncio.run(generate_vo())
    synth_sfx_and_master(vo_track, sync_data)
