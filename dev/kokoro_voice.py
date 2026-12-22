"""Heart, a free voice from Kokoro-82M (Apache 2.0), run on this computer. Called by make_audio.py.

Runs in its own environment, ../take-apart-voice/venv (pip install kokoro-onnx), with the model files
kokoro-v1.0.onnx and voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx in ../take-apart-voice/model.
Finished clips are kept in ../take-apart-voice/cache, so a stopped run carries on where it left off.
"""
import difflib, hashlib, json, re, shutil, sys, wave
from pathlib import Path
WORK = Path(__file__).resolve().parents[2] / "take-apart-voice"
VOICE, LANG, SPEED = "af_heart", "en-us", 1.0

# Words spelled one way and said two: the wrong sounds, then the right ones for these scripts.
FIXES = [("wˈuːnd", "wˈaʊnd"), ("wˈɪndz", "wˈaɪndz"), ("ænd ɹˈɛkɚd ðə", "ænd ɹᵻkˈɔːɹd ðə")]

def sounds(ph):
    for wrong, right in FIXES: ph = ph.replace(wrong, right)
    return ph

plain = lambda ph: re.sub(r"[^\w]|[ˈˌː]", "", ph)

def cues(text, timing, say):
    """Start time of each caption word: spell every word in sounds, then line those up with the sounds spoken."""
    want, owner = "", []
    for m in re.finditer(r"\S+", text):
        ph = plain(say(m.group())); want += ph; owner += [m.start()] * len(ph)
    got = [(c, t.start) for t in timing for c in plain(t.phoneme)]
    out = {}
    for a, b, n in difflib.SequenceMatcher(None, want, "".join(c for c, _ in got), autojunk=False).get_matching_blocks():
        for i in range(n):
            # only a word's first sounds may set its start
            if owner[a + i] not in out and (a + i < 2 or owner[a + i - 2] != owner[a + i]): out[owner[a + i]] = got[b + i][1]
    return sorted(out.items())

def main(jobs):
    import numpy as np, onnxruntime as ort
    from kokoro_onnx import Kokoro
    opt = ort.SessionOptions(); opt.intra_op_num_threads = 4
    k = Kokoro.from_session(ort.InferenceSession(str(WORK / "model/kokoro-v1.0.onnx"), opt, providers=["CPUExecutionProvider"]), str(WORK / "model/voices-v1.0.bin"))
    say = lambda w: sounds(k.tokenizer.phonemize(w, LANG))
    for j in json.loads(Path(jobs).read_text(encoding="utf-8")):
        raw = k.tokenizer.phonemize(j["text"], LANG); ph = sounds(raw); mark = "" if ph == raw else "|" + ph
        c = WORK / "cache" / hashlib.sha1(f"{VOICE}|{LANG}|{SPEED}|{j['text']}{mark}".encode()).hexdigest(); c.parent.mkdir(exist_ok=True)
        if not c.with_suffix(".json").exists():
            s, rate, timing = k.create_timed(ph, VOICE, speed=SPEED, lang=LANG, is_phonemes=True)
            with wave.open(str(c.with_suffix(".wav")), "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes((np.clip(np.ravel(s), -1, 1) * 32767).astype("<i2").tobytes())
            c.with_suffix(".json").write_text(json.dumps({"text": j["text"], "said": "".join(t.phoneme for t in timing), "cues": cues(j["text"], timing, say)}, ensure_ascii=False), encoding="utf-8")
        shutil.copy(c.with_suffix(".wav"), j["wav"]); shutil.copy(c.with_suffix(".json"), j["json"])

if __name__ == "__main__": main(sys.argv[1])
