"""Fast narration check: transcribe each lesson's finished audio in one whisper run (word timestamps), then split the
words back into narration segments using the timings in the manifest and flag segments that do not match the script.
Much faster than tools/asr_check.py at full-course scale (one pass per lesson instead of one per segment).
usage: tools/tts/.venv/bin/python -I tools/asr_lesson.py --src tools/build/narration_src_v2.json --audio-dir audio2 [--only m1,q2l4] [--threshold 0.3]"""
import argparse, difflib, json, os, re, subprocess, sys, tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
MODEL = os.environ.get("WHISPER_MODEL") or os.path.expanduser("~/projects/screen-recorder/pipeline/models/ggml-small.en.bin")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from asr_check import norm  # same normalization as the per-segment checker


def words_with_times(m4a, td):
    wav = os.path.join(td, "a.wav")
    subprocess.run(["afconvert", "-f", "WAVE", "-d", "LEI16@16000", "-c", "1", m4a, wav], check=True)
    # -ml 1: one word per output segment, so each word carries its own start and end time
    subprocess.run(["whisper-cli", "-m", MODEL, "-np", "-ml", "1", "-oj", "-of", os.path.join(td, "a"), "-f", wav],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    data = json.loads(open(os.path.join(td, "a.json"), "rb").read().decode("utf-8", errors="replace"))
    # tokens without a leading space continue the previous word ("Sub" "tr" "act" -> "Subtract")
    out = []
    for seg in data.get("transcription", []):
        raw = seg.get("text", "")
        if not raw.strip():
            continue
        a, b = seg["offsets"]["from"] / 1000.0, seg["offsets"]["to"] / 1000.0
        if out and not raw.startswith(" ") and re.match(r"[A-Za-z0-9']", raw):
            t, w = out[-1]
            out[-1] = (t, w + raw)
        else:
            out.append(((a + b) / 2, raw.strip()))
    return out

# numbers are written as words in the script but as digits by the recognizer; leave them out of the comparison
NUMWORDS = set("""zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen
eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred hundreds thousand thousands million millions billion
point half halves third thirds quarter quarters fifth fifths sixth sixths seventh sevenths eighth eighths ninth ninths tenth tenths
twelfth twelfths hundredth hundredths thousandth thousandths and a""".split())

def content(words):
    return [w for w in words if w not in NUMWORDS]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--audio-dir", default="audio2")
    ap.add_argument("--only", default="")
    ap.add_argument("--threshold", type=float, default=0.35)
    # the recognizer's word times run late against the manifest; shift the window to match (calibrated on M2.2 and M2.3)
    ap.add_argument("--lag", type=float, default=0.4)
    a = ap.parse_args()
    src = json.load(open(a.src, encoding="utf-8"))
    mtxt = open(os.path.join(ROOT, a.audio_dir, "narration.js"), encoding="utf-8").read()
    manifest = json.loads(re.search(r"QM\.narrationData,\s*(\{.*\})\);", mtxt, re.S).group(1))
    only = [s for s in a.only.split(",") if s]
    flagged, total, stale = [], 0, []
    for lid, lesson in src.items():
        if only and lid not in only and not any(lid.startswith(o + "l") for o in only):
            continue
        m = manifest.get(lid)
        m4a = os.path.join(ROOT, a.audio_dir, lid + ".m4a")
        if not m or not os.path.exists(m4a):
            continue
        if m.get("hash") != lesson.get("hash"):
            stale.append(lid)
            continue
        with tempfile.TemporaryDirectory() as td:
            words = words_with_times(m4a, td)
        errs = 0
        for bi, beat in enumerate(lesson["beats"]):
            for si, seg in enumerate(beat["segs"]):
                t0, t1 = m["beats"][bi][si]
                heard = " ".join(w for t, w in words if t0 + a.lag - 0.15 <= t <= t1 + a.lag + 0.15)
                r, h = content(norm(seg)), content(norm(heard))
                if len(r) < 4:
                    continue  # very short lines blur into their neighbors in the word timings
                sm = difflib.SequenceMatcher(a=r, b=h, autojunk=False)
                bad = sum(max(i2 - i1, j2 - j1) for tag, i1, i2, j1, j2 in sm.get_opcodes() if tag != "equal")
                wer = bad / max(1, len(r))
                total += 1
                if wer > a.threshold:
                    errs += 1
                    flagged.append((lid, bi, si, wer, seg, heard))
                    print(f"[{lid} beat {bi} seg {si}] WER {wer:.2f}\n  script: {seg}\n  heard:  {heard}", flush=True)
        print(f"{lid}: {sum(len(b['segs']) for b in lesson['beats'])} segments, {errs} flagged", flush=True)
    if stale:
        print("\nskipped (audio older than the text): " + ", ".join(stale))
    print(f"\n{total} segments checked, {len(flagged)} flagged")


if __name__ == "__main__":
    main()
