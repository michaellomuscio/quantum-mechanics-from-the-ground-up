"""One image per lesson with every beat's late frame, for fast visual review.

usage: tools/tts/.venv/bin/python -I tools/contact_sheet.py [--shots tools/shots] [--frac 88] [ids...]
Writes <shots>/sheets/<id>.png (4 columns of 400×225 tiles, beat numbers in the corner).
"""
import argparse, glob, os, re
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", default=os.path.join(ROOT, "tools", "shots"))
    ap.add_argument("--frac", default="88")
    ap.add_argument("ids", nargs="*")
    a = ap.parse_args()
    ids = a.ids or sorted(d for d in os.listdir(a.shots) if re.match(r"^[a-z]+\d*l\d+$", d))
    out_dir = os.path.join(a.shots, "sheets")
    os.makedirs(out_dir, exist_ok=True)
    W, H, cols, pad = 400, 225, 4, 6
    for lid in ids:
        frames = sorted(glob.glob(os.path.join(a.shots, lid, f"b*-{a.frac}.png")))
        if not frames:
            continue
        rows = (len(frames) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * (W + pad) + pad, rows * (H + pad) + pad), (40, 40, 44))
        d = ImageDraw.Draw(sheet)
        for i, f in enumerate(frames):
            im = Image.open(f).convert("RGB").resize((W, H), Image.LANCZOS)
            x, y = pad + (i % cols) * (W + pad), pad + (i // cols) * (H + pad)
            sheet.paste(im, (x, y))
            beat = re.search(r"b(\d+)-", os.path.basename(f)).group(1)
            d.rectangle([x, y, x + 34, y + 18], fill=(123, 47, 190))
            d.text((x + 6, y + 3), beat, fill=(248, 248, 248))
        path = os.path.join(out_dir, lid + ".png")
        sheet.save(path)
        print(path)

if __name__ == "__main__":
    main()
