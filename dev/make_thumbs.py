"""Gallery pictures: assets/thumbs/<object>.webp (together) and <object>-apart.webp.   python dev/make_thumbs.py [object ...]"""
import io, json, base64, sys, time
from PIL import Image
from shot import serve, open_object, pose, ROOT
from cdp import Browser
ids = sys.argv[1:] or [o["id"] for o in json.loads((ROOT / "data/scripts.json").read_text(encoding="utf-8"))["objects"]]
out = ROOT / "assets/thumbs"; out.mkdir(parents=True, exist_ok=True)
s, base = serve(); b = Browser(1000, 750)
try:
    for oid in ids:
        open_object(b, base, oid)
        b.eval("(() => { const st = document.createElement('style'); st.textContent = '#viewer > :not(canvas) { display: none !important }'; document.head.append(st); takeApart.studio.setTier('high'); takeApart.reframe(); takeApart.insets = {l:20,r:20,t:30,b:30}; })()")
        for sl, k in ((0, ""), (1, "-apart")):
            pose(b, sl); time.sleep(.5)
            png = b.page("Page.captureScreenshot", {"format": "png"})["data"]
            Image.open(io.BytesIO(base64.b64decode(png))).convert("RGB").resize((720, 540), 3).save(out / f"{oid}{k}.webp", quality=82)
finally: b.close(); s.shutdown()
