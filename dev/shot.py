"""Take screenshots of the running site in a headless browser.
  python dev/shot.py OUT_DIR gearbox gearbox@0 gearbox/sun   (name@slider, name/part)   options: --size 390x844 --tier high --t 3"""
import sys, threading, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from cdp import Browser
from serve import ROOT, make

def serve():
    s = make(); threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, f"http://127.0.0.1:{s.server_address[1]}/"

def open_object(b, base, oid):
    b.page("Page.navigate", {"url": f"{base}index.html?{time.time()}#/{oid}"}); time.sleep(.3)
    b.wait_for("window.takeApart && takeApart.running && document.querySelector('#loading').className === 'done'", 40)
    b.eval("takeApart.running = false; takeApart.pace = () => {}")

def pose(b, slider=1, part=None, t=2.0):
    if part: b.eval(f"location.hash = location.hash.split('/').slice(0,2).join('/') + '/{part}'"); time.sleep(.15)
    b.eval(f"(() => {{ const v = takeApart; v.running = false; if (!{int(bool(part))}) {{ v.setExplode({slider}); document.querySelector('#slider').value = {slider}*1000; }}"
           f" v.time = {t}; v.focusTime = {t}; v.freshView = true; v.place(); v.def.update?.(v.time, v.focus?.id || null, v.focusTime, v.e); v.settle(); v.studio.render(); }})()")

if __name__ == "__main__":
    args, opt = [], {"size": "1280x800", "tier": "high", "t": "2"}
    it = iter(sys.argv[1:])
    for a in it:
        if a.startswith("--"): opt[a[2:]] = next(it)
        else: args.append(a)
    out = Path(args[0]); out.mkdir(parents=True, exist_ok=True)
    w, h = map(int, opt["size"].split("x"))
    s, base = serve(); b = Browser(w, h)
    try:
        last, shots = None, []
        for spec in args[1:]:
            name, _, sl = spec.partition("@"); oid, _, part = name.partition("/")
            if oid != last or not part: open_object(b, base, oid); b.eval(f"takeApart.studio.setTier('{opt['tier']}')"); last = oid
            pose(b, float(sl or 1), part, float(opt["t"])); time.sleep(.55)
            shots.append(out / (spec.replace("/", "_") + ("" if w > 600 else "_phone") + ".png")); b.screenshot(shots[-1])
        if "sheet" in opt:  # tile everything into one picture
            from PIL import Image
            n = int(opt["sheet"]); tw = 1500 // n; th = tw * h // w
            im = Image.new("RGB", (tw * n, th * ((len(shots) + n - 1) // n)))
            for i, p in enumerate(shots): im.paste(Image.open(p).convert("RGB").resize((tw, th), 3), (i % n * tw, i // n * th))
            im.save(out / "sheet.png")
        for e in dict.fromkeys(b.errors()): print("ERR", e[:600])
    finally: b.close(); s.shutdown()
