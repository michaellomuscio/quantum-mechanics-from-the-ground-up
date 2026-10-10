import sys, time, warnings
warnings.filterwarnings("ignore")
import numpy as np, soundfile as sf
from kokoro import KPipeline
out = sys.argv[1]
text = ("Welcome back. Today we meet the Schrödinger equation. The wave function, psi of x and t, is complex valued, "
        "and its modulus squared is a probability density. The Hamiltonian is a Hermitian operator, so its eigenvalues are real, "
        "and its eigenfunctions form a complete, orthonormal basis. Ehrenfest's theorem says expectation values obey Newton's laws. "
        "Here, h-bar is Planck's constant divided by two pi.")
t0 = time.time()
pipe = KPipeline(lang_code='a', repo_id='hexgrad/Kokoro-82M')
print("load", round(time.time()-t0, 1), "s")
for voice in ["af_heart", "am_michael", "bm_george", "af_bella"]:
    t1 = time.time()
    chunks = [a.numpy() if hasattr(a, "numpy") else a for _, ps, a in pipe(text, voice=voice, speed=1.0)]
    audio = np.concatenate(chunks)
    sf.write(f"{out}/{voice}.wav", audio, 24000)
    print(voice, "audio", round(len(audio)/24000, 1), "s, render", round(time.time()-t1, 1), "s")
for _, ps, _ in pipe("Schrödinger eigenfunction Hermitian Hamiltonian Ehrenfest psi h-bar", voice="af_heart"):
    print("phonemes:", ps)
