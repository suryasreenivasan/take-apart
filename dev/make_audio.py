"""Turns data/scripts.json into audio/<object>/<part>.mp3 and data/timings/<object>.json.

The same script text makes the captions, so voice and captions cannot drift apart. Only parts whose
text (or voice) changed are rendered again.

To use another voice, write a function like windows_voice() below: it receives [(text, wav_path)] and
returns, for each, a list of (character position in the text, start time in seconds). Then add it to ENGINES.

  python dev/make_audio.py [--engine kokoro|windows] [object ...]
"""
import hashlib, json, re, subprocess, sys, tempfile, wave
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent

def windows_voice(jobs):
    tmp = Path(tempfile.mkdtemp()); spec = []
    for i, (text, wav) in enumerate(jobs): spec.append({"text": text, "wav": str(wav), "json": str(tmp / f"{i}.json")})
    (tmp / "jobs.json").write_text(json.dumps(spec), encoding="utf-8")
    subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(ROOT / "dev/windows_voice.ps1"), "-Jobs", str(tmp / "jobs.json")], check=True)
    return [[(c[0], c[1]) for c in json.loads(Path(s["json"]).read_text(encoding="utf-8-sig"))] for s in spec]

def kokoro_voice(jobs):
    tmp = Path(tempfile.mkdtemp()); spec = [{"text": t, "wav": str(w), "json": str(tmp / f"{i}.json")} for i, (t, w) in enumerate(jobs)]
    (tmp / "jobs.json").write_text(json.dumps(spec), encoding="utf-8")
    subprocess.run([str(ROOT.parent / "take-apart-voice/venv/Scripts/python"), "-X", "utf8", str(ROOT / "dev/kokoro_voice.py"), str(tmp / "jobs.json")], check=True)
    return [[tuple(c) for c in json.loads(Path(s["json"]).read_text(encoding="utf-8"))["cues"]] for s in spec]

ENGINES = {"kokoro": ("Heart (Kokoro-82M)", kokoro_voice), "windows": ("Microsoft Mark (Windows built-in, stand-in)", windows_voice)}

def digest(text, voice): return hashlib.sha1(f"{voice}|{text}".encode()).hexdigest()[:12]

def word_starts(text, cues, dur):
    """One start time per caption word. A word the voice did not mark is placed between its neighbours."""
    words = [(m.start(), m.end()) for m in re.finditer(r"\S+", text)]
    s = [next((t for pos, t in cues if a <= pos < b), None) for a, b in words]
    if s[0] is None: s[0] = 0.0
    for i, t in enumerate(s):
        if t is None:
            j = next((k for k in range(i, len(s)) if s[k] is not None), None)
            end, n = (s[j], j) if j else (dur, len(s))
            s[i] = s[i - 1] + (end - s[i - 1]) / (n - i + 1)
    return [round(t, 2) for t in s]

def main():
    args = sys.argv[1:]; engine = "kokoro"
    if "--engine" in args: i = args.index("--engine"); engine = args[i + 1]; del args[i:i + 2]
    voice, render = ENGINES[engine]
    for obj in json.loads((ROOT / "data/scripts.json").read_text(encoding="utf-8"))["objects"]:
        if args and obj["id"] not in args: continue
        tf = ROOT / f"data/timings/{obj['id']}.json"; old = json.loads(tf.read_text(encoding="utf-8")) if tf.exists() else {}
        out = ROOT / "audio" / obj["id"]; out.mkdir(parents=True, exist_ok=True); tf.parent.mkdir(exist_ok=True)
        todo = [p for p in obj["parts"] if old.get(p["id"], {}).get("hash") != digest(p["script"], voice) or not (out / f"{p['id']}.mp3").exists()]
        tmp = Path(tempfile.mkdtemp())
        for p, cues in zip(todo, render([(p["script"], tmp / f"{p['id']}.wav") for p in todo]) if todo else []):
            wav = tmp / f"{p['id']}.wav"
            with wave.open(str(wav)) as w: dur = w.getnframes() / w.getframerate()
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-af", "highpass=f=70,equalizer=f=180:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,loudnorm=I=-17:TP=-1.5:LRA=7",
                            "-ar", "24000", "-ac", "1", "-b:a", "48k", str(out / f"{p['id']}.mp3")], check=True)
            old[p["id"]] = {"audio": f"audio/{obj['id']}/{p['id']}.mp3", "voice": voice, "hash": digest(p["script"], voice), "dur": round(dur, 2), "s": word_starts(p["script"], cues, dur)}
        new = {p["id"]: old[p["id"]] for p in obj["parts"]}
        tf.write_text(json.dumps(new, separators=(",", ":")).replace('},"', '},\n"'), encoding="utf-8")
        for f in out.glob("*.mp3"):
            if f.stem not in new: f.unlink()
        d = [round(v["dur"]) for v in new.values()]; print(f"{obj['id']}: {len(todo)} rendered, lengths {d}")

if __name__ == "__main__": main()
