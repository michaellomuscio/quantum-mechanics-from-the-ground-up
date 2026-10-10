"""Transcribe each rendered narration segment with whisper.cpp and flag segments that do not match the script.

usage: tools/tts/.venv/bin/python -I tools/asr_check.py [--only u2l2,u4] [--threshold 0.3]
Needs tools/build/narration_src.json and the segment cache from tools/narrate.py.
"""
import argparse, glob, hashlib, json, os, re, subprocess, sys, tempfile, difflib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from narrate import ROOT, apply_lexicon, load_lexicon  # noqa: E402

MODEL = os.environ.get("WHISPER_MODEL") or os.path.expanduser("~/projects/screen-recorder/pipeline/models/ggml-small.en.bin")
ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()

def num_words(n):
    n = int(n)
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ("" if n % 10 == 0 else " " + ONES[n % 10])
    if n < 1000: return ONES[n // 100] + " hundred" + ("" if n % 100 == 0 else " " + num_words(n % 100))
    if n < 1000000: return num_words(n // 1000) + " thousand" + ("" if n % 1000 == 0 else " " + num_words(n % 1000))
    return str(n)

def norm(t):
    t = t.lower().replace("’", "'").replace("'", "")
    t = re.sub(r"(\d+)\.(\d+)", lambda m: num_words(m.group(1)) + " point " + " ".join(ONES[int(d)] for d in m.group(2)), t)
    t = re.sub(r"\d+", lambda m: " " + num_words(m.group(0)) + " ", t)
    t = t.replace("ö", "o").replace("é", "e")
    t = re.sub(r"[^a-z ]", " ", t)
    words = t.split()
    same = {"signs": "sines", "sign": "sine", "psy": "psi", "sigh": "psi", "sie": "psi", "eigen": "eigen", "h": "h", "fi": "phi"}
    return [same.get(w, w) for w in words]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="")
    ap.add_argument("--threshold", type=float, default=0.3)
    ap.add_argument("--voice", default="af_heart")
    ap.add_argument("--speed", type=float, default=0.9)
    ap.add_argument("--src", default=os.path.join(ROOT, "tools", "build", "narration_src.json"))
    a = ap.parse_args()
    src = json.load(open(a.src, encoding="utf-8"))
    only = [s for s in a.only.split(",") if s]
    lex = load_lexicon()
    cache = os.path.join(ROOT, "tools", "tts", "cache")
    flagged, total = [], 0
    # transcripts are cached by segment key, so repeated runs only transcribe new recordings
    tcache_path = os.path.join(cache, "..", "asr_cache.json")
    tcache = json.load(open(tcache_path, encoding="utf-8")) if os.path.exists(tcache_path) else {}
    for lid, lesson in src.items():
        if only and lid not in only and not any(lid.startswith(o + "l") for o in only):
            continue
        with tempfile.TemporaryDirectory() as td:
            items = []
            for bi, beat in enumerate(lesson["beats"]):
                for si, seg in enumerate(beat["segs"]):
                    key = hashlib.sha1(f"{a.voice}|{a.speed}|{apply_lexicon(seg, lex)}".encode("utf-8")).hexdigest()
                    wav = os.path.join(cache, key + ".wav")
                    if not os.path.exists(wav):
                        print(f"{lid} beat {bi} seg {si}: not rendered yet"); continue
                    out = os.path.join(td, f"{bi:02d}_{si:02d}.wav")
                    if key not in tcache:
                        subprocess.run(["afconvert", "-f", "WAVE", "-d", "LEI16@16000", "-c", "1", wav, out], check=True)
                    items.append((bi, si, seg, out, key))
            if not items: continue
            todo = [it for it in items if it[4] not in tcache]
            if todo:
                cmd = ["whisper-cli", "-m", MODEL, "-nt", "-np", "-otxt"]
                for it in todo: cmd += ["-f", it[3]]
                subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                for it in todo:
                    if os.path.exists(it[3] + ".txt"):
                        tcache[it[4]] = open(it[3] + ".txt", encoding="utf-8").read()
                json.dump(tcache, open(tcache_path, "w", encoding="utf-8"))
            errs = 0
            for bi, si, seg, out, key in items:
                total += 1
                hyp = tcache.get(key, "")
                r, h = norm(seg), norm(hyp)
                sm = difflib.SequenceMatcher(a=r, b=h, autojunk=False)
                bad = sum(max(i2 - i1, j2 - j1) for tag, i1, i2, j1, j2 in sm.get_opcodes() if tag != "equal")
                wer = bad / max(1, len(r))
                if wer > a.threshold:
                    errs += 1
                    flagged.append((lid, bi, si, wer, seg, hyp.strip()))
            print(f"{lid}: {len(items)} segments, {errs} flagged", flush=True)
    for lid, bi, si, wer, seg, hyp in flagged:
        print(f"\n[{lid} beat {bi} seg {si}] WER {wer:.2f}\n  script: {seg}\n  heard:  {hyp}")
    print(f"\n{total} segments checked, {len(flagged)} flagged")

if __name__ == "__main__":
    main()
