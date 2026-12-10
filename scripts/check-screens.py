"""بررسی کیفیت اسکرین‌شات‌ها: غیرخالی و بدون صفحه سفید"""
from pathlib import Path
from PIL import Image

files = sorted(Path("/tmp/render").glob("*.png"))
print(f"{'file':30} {'size':12} {'non-white%':>10}  verdict")
for f in files:
    img = Image.open(f).convert("RGB")
    w, h = img.size
    img_small = img.resize((min(400, w), min(300, h)))
    px = list(img_small.getdata())
    total = len(px)
    non_white = sum(1 for p in px if p != (255, 255, 255) and (p[0] < 245 or p[1] < 245 or p[2] < 245))
    ratio = non_white / total * 100
    verdict = "OK" if ratio > 5 else "SUSPICIOUS(blank?)"
    print(f"{f.name:30} {w}x{h:<7} {ratio:9.1f}%  {verdict}")
