"""Pre-render narration segments into the TTS cache (no encoding, no manifest), so a later narrate.py run is fast.
Safe to run alongside narrate.py on other lessons: files are written to a temp name and renamed into place.
usage: tools/tts/.venv/bin/python -I tools/prerender.py --src tools/build/narration_src_v2.json --only q1,q2l13"""
import argparse, hashlib, json, os, sys, time, warnings
warnings.filterwarnings("ignore")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, soundfile as sf
from narrate import ROOT, SR, apply_lexicon, load_lexicon

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--only", default="")
    ap.add_argument("--voice", default="af_heart")
    ap.add_argument("--speed", type=float, default=0.9)
    ap.add_argument("--threads", type=int, default=3)
    a = ap.parse_args()
    import torch
    torch.set_num_threads(a.threads)
    src = json.load(open(a.src, encoding="utf-8"))
    only = [s for s in a.only.split(",") if s]
    lex = load_lexicon()
    cache = os.path.join(ROOT, "tools", "tts", "cache")
    todo = []
    for lid, lesson in src.items():
        if only and lid not in only and not any(lid.startswith(o + "l") for o in only):
            continue
        for beat in lesson["beats"]:
            for seg in beat["segs"]:
                text = apply_lexicon(seg, lex)
                key = hashlib.sha1(f"{a.voice}|{a.speed}|{text}".encode("utf-8")).hexdigest()
                if not os.path.exists(os.path.join(cache, key + ".wav")):
                    todo.append((key, text))
    print(f"{len(todo)} segments to render", flush=True)
    from kokoro import KPipeline
    pipe = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")
    t0 = time.time()
    for i, (key, text) in enumerate(todo):
        fp = os.path.join(cache, key + ".wav")
        if os.path.exists(fp):
            continue
        chunks = [c.numpy() if hasattr(c, "numpy") else np.asarray(c) for _, _, c in pipe(text, voice=a.voice, speed=a.speed) if c is not None]
        audio = np.concatenate(chunks).astype("float32") if chunks else np.zeros(int(SR * 0.3), dtype="float32")
        # same trimming as narrate.py's render()
        thr = 0.003
        nz = np.where(np.abs(audio) > thr)[0]
        if len(nz):
            audio = audio[max(0, nz[0] - int(0.02 * SR)): min(len(audio), nz[-1] + int(0.06 * SR))]
        tmp = fp + f".tmp{os.getpid()}.wav"
        sf.write(tmp, audio, SR, subtype="FLOAT")
        os.replace(tmp, fp)
        if (i + 1) % 50 == 0:
            print(f"{i + 1}/{len(todo)} in {time.time() - t0:.0f}s", flush=True)
    print(f"done: {len(todo)} segments in {time.time() - t0:.0f}s", flush=True)

if __name__ == "__main__":
    main()
