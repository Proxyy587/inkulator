"""Guess, check, fix. A small network in plain NumPy, saved as small whole numbers.

FOLD=2 trains the test model for fold 2. Without it, the shipped model is written to src/model.js.
"""
import base64, json, os, pathlib, time
import numpy as np
H = pathlib.Path(__file__).parent; FOLD = os.environ.get("FOLD"); D = H / "data" / ("final" if FOLD is None else f"fold{FOLD}{os.environ.get('TAG', '')}")
meta = json.loads((D / "meta.json").read_text()); L, F = meta["labels"], meta["features"]
X = np.fromfile(D / "train-x.bin", "f4").reshape(-1, F); y = np.fromfile(D / "train-y.bin", "u1")
g = np.random.default_rng(int(os.environ.get("SEED", 1)) - 1); HID = int(os.environ.get("HIDDEN", 512)); E = int(os.environ.get("ROUNDS", 18)); t0 = time.time()
sizes = [F, HID, len(L)]
W = [g.normal(0, np.sqrt(2 / a), (a, b)).astype("f4") for a, b in zip(sizes, sizes[1:])]; B = [np.zeros(b, "f4") for b in sizes[1:]]
P = W + B; M = [np.zeros_like(p) for p in P]; V = [np.zeros_like(p) for p in P]; t = 0
for e in range(E):
    o = g.permutation(len(X)); lr = 2e-3 * (.5 + .5 * np.cos(np.pi * e / E)) + 2e-5; hit = 0
    for i in range(0, len(o), 256):
        b = o[i:i+256]; x = X[b] * (g.random((len(b), F), "f4") > .1) / np.float32(.9)      # hide some clues
        h = np.maximum(x @ W[0] + B[0], 0); d = (g.random(h.shape, "f4") > .25) / np.float32(.75); hd = h * d
        z = hd @ W[1] + B[1]; p = np.exp(z - z.max(1, keepdims=True)); p /= p.sum(1, keepdims=True); hit += (p.argmax(1) == y[b]).sum()
        T = np.full_like(p, .05 / len(L)); T[np.arange(len(b)), y[b]] += .95                 # guess, check
        dz = (p - T) / len(b); dh = dz @ W[1].T * d * (h > 0); t += 1
        for k, (q, G) in enumerate(zip(P, [x.T @ dh, hd.T @ dz, dh.sum(0), dz.sum(0)])):      # fix
            if k < 2: G = G + 1e-5 * q
            M[k] += .1 * (G - M[k]); V[k] += .001 * (G * G - V[k]); q -= lr * (M[k] / (1 - .9**t)) / (np.sqrt(V[k] / (1 - .999**t)) + 1e-8)
    if e in (0, E // 2, E - 1): print(f"round {e+1:2d}  right on practice {hit / len(X):.3f}  {time.time()-t0:.0f}s", flush=True)
layers = []
for w, b in zip(W, B):
    s = float(abs(w).max() / 127); q = np.clip(np.round(w / s), -127, 127).astype("i1")
    layers.append(dict(rows=w.shape[0], cols=w.shape[1], scale=s, w=base64.b64encode(q.tobytes()).decode(), b=[round(float(v), 4) for v in b]))
out = H.parent / "src" / "model.js" if FOLD is None else D / "model.js"
out.write_text("// Made by train/train.py. Do not edit by hand.\n// Trained partly on the HWRT database (https://zenodo.org/records/50022), ODbL 1.0.\nexport default " + json.dumps(dict(labels=L, features=F, layers=layers), ensure_ascii=False, separators=(",", ":")) + ";\n")
