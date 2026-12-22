"""README pictures: assets/take-apart.gif (three machines coming apart) and two stills.   python dev/make_gif.py"""
import io, base64, shutil, subprocess, tempfile, time
from pathlib import Path
from PIL import Image
from shot import serve, open_object, pose, ROOT
from cdp import Browser
def grab(b): return Image.open(io.BytesIO(base64.b64decode(b.page("Page.captureScreenshot", {"format": "png"})["data"]))).convert("RGB")
ease = lambda x: x * x * (3 - 2 * x)
s, base = serve(); b = Browser(1280, 800); frames, ms = [], []
try:
    for oid in ("gearbox", "drone", "harddisk"):
        open_object(b, base, oid); b.eval("takeApart.studio.setTier('high'); document.querySelector('#calm').style.display = 'none'")
        N = 16
        for i in range(N + 1):
            pose(b, ease(i / N), t=2 + i * .05); b.eval(f"document.querySelector('#toggle').textContent = '{'Put together' if i > N / 2 else 'Take apart'}'"); time.sleep(.06)
            frames.append(grab(b).resize((720, 450), 3)); ms.append(900 if i in (0, N) else 70)
        if oid == "gearbox":
            pose(b, 1, "planets"); time.sleep(.6); im = grab(b); im.save(ROOT / "assets/part.webp", quality=86)
            frames.append(im.resize((720, 450), 3)); ms.append(1800)
    b.page("Page.navigate", {"url": base}); time.sleep(3); grab(b).save(ROOT / "assets/gallery.webp", quality=86)
finally: b.close(); s.shutdown()
tmp = Path(tempfile.mkdtemp()); lst = ""
for i, (f, d) in enumerate(zip(frames, ms)): f.save(tmp / f"{i:03}.png"); lst += f"file {i:03}.png\nduration {d / 1000}\n"
(tmp / "list.txt").write_text(lst + f"file {len(frames) - 1:03}.png\n")
out = ROOT / "assets/take-apart.gif"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-i", str(tmp / "list.txt"), "-vf", "split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle", "-fps_mode", "vfr", str(out)], check=True)
shutil.rmtree(tmp); print(len(frames), "frames", out.stat().st_size // 1024, "KB")
