"""Render lecture narration with Kokoro (local, Apache-2.0) and write audio/<id>.m4a plus audio/narration.js.

usage: tools/tts/.venv/bin/python -I tools/narrate.py [--only u2l2,u2l3] [--voice af_heart] [--speed 1.0]
Reads tools/build/narration_src.json (run tools/extract_narration.mjs first).
Segments are cached by content hash in tools/tts/cache, so re-runs only render what changed.
"""
import argparse, hashlib, json, os, re, subprocess, sys, time, warnings
warnings.filterwarnings("ignore")
import numpy as np
import soundfile as sf

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SR = 24000
GAP_SEG, GAP_BEAT, LEAD, TAIL = 0.55, 1.3, 0.5, 1.2

def load_lexicon():
    p = os.path.join(ROOT, "tools", "lexicon.json")
    if not os.path.exists(p):
        return {}
    with open(p, encoding="utf-8") as f:
        return json.load(f)

_ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
_TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()

def _num(n):
    n = int(n)
    if n < 20:
        return _ONES[n]
    return _TENS[n // 10] + ("" if n % 10 == 0 else "-" + _ONES[n % 10])

def _code(c):
    # lesson codes: "M4.5" -> "M four point five", "2.10" -> "two point ten", "P.2" -> "P point two"
    m = re.fullmatch(r"([MP]?)(\d{0,2})\.(\d{1,2})", c)
    if not m:
        return c
    head = (m.group(1) + (" " if m.group(1) and m.group(2) else "")) + (_num(m.group(2)) if m.group(2) else "")
    return (head + " " if head else "") + "point " + _num(m.group(3))

_CODE = r"[MP]?\d{0,2}\.\d{1,2}"

def speak_codes(text):
    # the voice reads "Lesson 2.10" as "two point one" and "M4.5" as "M four five", so spell lesson codes out
    def lesson_list(m):
        return m.group(1) + " " + re.sub(_CODE, lambda c: _code(c.group(0)), m.group(2))
    text = re.sub(r"\b([Ll]essons?)\s+((?:" + _CODE + r")(?:(?:,\s*|\s+(?:and|to|or|through)\s+)(?:" + _CODE + r"))*)(?![\d.]*\d)", lesson_list, text)
    text = re.sub(r"\bQ(\d\.\d{1,2})\b", lambda c: _code(c.group(1)), text)  # stray "Q2.4" means Part III lesson 2.4
    text = re.sub(r"\bM\d\.\d{1,2}\b", lambda c: _code(c.group(0)), text)
    text = re.sub(r"\bP\.\d{1,2}\b", lambda c: _code(c.group(0)), text)
    return text

# The voice reads a lone "a" (and a sentence-initial "A") as the article "uh". When the letter is a variable
# (the well width a, the ladder operator a plus), the next word can never start a noun phrase, so use that.
_VAR_NEXT = set("""squared cubed over equals equal plus minus times divided sub naught dagger hat and or to of is are was were
has have in at on by with from for gives give goes becomes stays so then the that which where when we you it its this these those
cannot can must will would should grows shrinks increases decreases doubles halves approaches tends cancels appears up""".split())

_LABEL_NEXT = set("zero one two three naught prime star bar hat tilde".split())
_GREEK = set("alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega".split())

def speak_letter_a(text):
    out, last = [], 0
    for m in re.finditer(r"(?<![\w'\u2019-])([aA])(?![\w'\u2019-])", text):
        rest = text[m.end():].lstrip()
        nxt = re.match(r"[A-Za-z]+", rest)
        before = text[:m.start()].rstrip()
        initial = not before or before[-1] in ".!?:"
        prev = re.search(r"([A-Za-z]+)\s*$", before)  # the word right before, with no punctuation between
        prev = prev.group(1) if prev else ""
        # a label after a Greek letter or a one-letter symbol, before a label word: "psi a zero", "E a prime"
        after_symbol = (prev.lower() in _GREEK or (len(prev) == 1 and prev not in "aAI")) and bool(nxt) and nxt.group(0).lower() in _LABEL_NEXT
        var = (not rest or rest[0] in ",.;:?!)\u2014") or (nxt and nxt.group(0).lower() in _VAR_NEXT) or (m.group(1) == "A" and not initial) or after_symbol
        if var:
            out.append(text[last:m.start()] + "[" + m.group(1) + "](/ˈA/)")
            last = m.end()
    out.append(text[last:])
    return "".join(out)

def apply_lexicon(text, lex):
    text = speak_letter_a(speak_codes(text))
    # Kokoro/misaki inline pronunciation: [word](/phonemes/). Possessives get their own entry.
    full = {}
    for word, ph in lex.items():
        full[word] = ph
        core = ph.strip("/")
        tail = "s" if core[-1:] in "tkpfθ" else "z"
        for ap in ("'s", "\u2019s"):
            full[word + ap] = "/" + core + tail + "/"
    for word, ph in sorted(full.items(), key=lambda kv: -len(kv[0])):
        text = re.sub(r"(?<![\w\[])" + re.escape(word) + r"(?![\w\]'\u2019])", "[" + word + "](" + ph + ")", text)
    return text

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="")
    ap.add_argument("--voice", default="af_heart")
    ap.add_argument("--speed", type=float, default=0.9)
    ap.add_argument("--src", default=os.path.join(ROOT, "tools", "build", "narration_src.json"))
    ap.add_argument("--audio-dir", default="audio")
    # edition 2 is ~119 long lessons: HE-AAC ("aach") at 24 kbps keeps the whole course under the artifact size cap
    ap.add_argument("--codec", default="aac", choices=["aac", "aach"])
    ap.add_argument("--bitrate", type=int, default=48000)
    # optional second encoding of every lesson (edition 2: full quality in audio2/ for the local copy, compact HE-AAC in audio2c/ for the artifact)
    ap.add_argument("--alt-dir", default="")
    ap.add_argument("--alt-codec", default="aach", choices=["aac", "aach"])
    ap.add_argument("--alt-bitrate", type=int, default=24000)
    args = ap.parse_args()
    with open(args.src, encoding="utf-8") as f:
        src = json.load(f)
    only = [s for s in args.only.split(",") if s]
    ids = [i for i in src if not only or i in only or any(i.startswith(o + "l") for o in only)]
    lex = load_lexicon()
    cache_dir = os.path.join(ROOT, "tools", "tts", "cache")
    audio_dir = os.path.join(ROOT, args.audio_dir)
    os.makedirs(cache_dir, exist_ok=True)
    os.makedirs(audio_dir, exist_ok=True)

    pipe = None
    def render(text):
        nonlocal pipe
        key = hashlib.sha1(f"{args.voice}|{args.speed}|{text}".encode("utf-8")).hexdigest()
        fp = os.path.join(cache_dir, key + ".wav")
        if os.path.exists(fp):
            a, _ = sf.read(fp, dtype="float32")
            return a, False
        if pipe is None:
            from kokoro import KPipeline
            pipe = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")
        chunks = []
        for _, _, a in pipe(text, voice=args.voice, speed=args.speed):
            if a is None:
                continue
            chunks.append(a.numpy() if hasattr(a, "numpy") else np.asarray(a))
        a = np.concatenate(chunks).astype("float32") if chunks else np.zeros(int(SR * 0.3), dtype="float32")
        # trim leading/trailing near-silence so our own gaps control the pacing
        thr = 0.003
        nz = np.where(np.abs(a) > thr)[0]
        if len(nz):
            a = a[max(0, nz[0] - int(0.02 * SR)): min(len(a), nz[-1] + int(0.06 * SR))]
        sf.write(fp, a, SR, subtype="FLOAT")
        return a, True

    manifest_path = os.path.join(audio_dir, "narration.js")
    manifest = {}
    if os.path.exists(manifest_path):
        txt = open(manifest_path, encoding="utf-8").read()
        m = re.search(r"QM\.narrationData,\s*(\{.*\})\);", txt, re.S)
        if m:
            manifest = json.loads(m.group(1))

    t_all = time.time()
    rendered = 0
    for lid in ids:
        lesson = src[lid]
        parts, beats_out = [np.zeros(int(SR * LEAD), dtype="float32")], []
        t = LEAD
        for bi, beat in enumerate(lesson["beats"]):
            segs_out = []
            for si, seg in enumerate(beat["segs"]):
                a, new = render(apply_lexicon(seg, lex))
                rendered += int(new)
                start = t
                parts.append(a)
                t += len(a) / SR
                segs_out.append([round(start, 3), round(t, 3)])
                gap = GAP_SEG if si < len(beat["segs"]) - 1 else GAP_BEAT + float(beat.get("hold") or 0)
                parts.append(np.zeros(int(SR * gap), dtype="float32"))
                t += int(SR * gap) / SR
            beats_out.append(segs_out)
        parts.append(np.zeros(int(SR * TAIL), dtype="float32"))
        audio = np.concatenate(parts)
        peak = float(np.max(np.abs(audio))) or 1.0
        audio = (audio * min(1.0, 0.89 / peak)).astype("float32")
        wav = os.path.join(ROOT, "tools", "build", lid + ".wav")
        sf.write(wav, audio, SR, subtype="PCM_16")
        m4a = os.path.join(audio_dir, lid + ".m4a")
        subprocess.run(["afconvert", "-f", "m4af", "-d", args.codec, "-b", str(args.bitrate), wav, m4a], check=True)
        if args.alt_dir:
            alt_dir = os.path.join(ROOT, args.alt_dir)
            os.makedirs(alt_dir, exist_ok=True)
            subprocess.run(["afconvert", "-f", "m4af", "-d", args.alt_codec, "-b", str(args.alt_bitrate), wav, os.path.join(alt_dir, lid + ".m4a")], check=True)
        os.remove(wav)
        dur = len(audio) / SR
        manifest[lid] = {"file": args.audio_dir.rstrip("/").split("/")[-1].replace("audio2", "audio") + "/" + lid + ".m4a", "dur": round(dur, 3), "hash": lesson["hash"], "beats": beats_out}
        print(f"{lid}: {dur/60:.2f} min, {sum(len(b) for b in beats_out)} segments", flush=True)
    with open(manifest_path, "w", encoding="utf-8") as f:
        f.write("/* Generated by tools/narrate.py: narration timing per lesson (seconds). */\n")
        f.write("Object.assign(QM.narrationData, ")
        f.write(json.dumps(manifest, separators=(",", ":")))
        f.write(");\n")
    print(f"done: {len(ids)} lessons, {rendered} new segments, {time.time() - t_all:.0f}s", flush=True)

if __name__ == "__main__":
    main()
