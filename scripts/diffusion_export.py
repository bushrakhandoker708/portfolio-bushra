"""Export the arrays behind the diffusion figures, if the original checkpoints are available.

The website does not need this. It shows the recorded scores and the published figures, because
the per-image arrays were never saved. With the trained weights, this script can save them.

    python -I scripts/diffusion_export.py --repo PATH --data PATH --checkpoints PATH --out PATH

--repo         a checkout of mnist-diffusion-transformer (the network is read from denoising.ipynb)
--data         a folder with t10k-images and t10k-labels, as IDX files or .gz
--checkpoints  a folder with baseline_best.pt and transformer_best.pt

It never trains, never downloads anything and never changes the repository. It stops if the
weights do not fit the network or the noise schedule. It writes arrays.npz and metadata.json.
"""
import argparse, ast, gzip, hashlib, json, math, struct, subprocess
from pathlib import Path

import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

STEPS = 200
CLASSES = ("TimeEmbedding", "ConvBlock", "TransformerRefiner", "Denoiser")
PARAMETERS = {"baseline": 277361, "transformer": 330737}


def network(repo):
    """The notebook's own class definitions and nothing else from it."""
    cells = json.loads((repo / "denoising.ipynb").read_text(encoding="utf8"))["cells"]
    found = {}
    for cell in cells:
        if cell["cell_type"] != "code":
            continue
        try:
            tree = ast.parse("".join(cell["source"]))
        except SyntaxError:
            continue
        found.update({n.name: n for n in tree.body if isinstance(n, ast.ClassDef) and n.name in CLASSES})
    missing = [c for c in CLASSES if c not in found]
    if missing:
        raise SystemExit(f"The notebook does not define {', '.join(missing)}.")
    scope = {"torch": torch, "nn": nn, "F": F, "math": math}
    exec(compile(ast.Module([found[c] for c in CLASSES], []), "denoising.ipynb", "exec"), scope)
    return scope["Denoiser"]


def idx(folder, name, magic, header):
    for path in sorted(folder.rglob(f"{name}*")):
        if not path.is_file():
            continue
        raw = (gzip.open if path.suffix == ".gz" else open)(path, "rb").read()
        shape = struct.unpack(f">{header}I", raw[: 4 * header])
        if shape[0] != magic:
            raise SystemExit(f"{path.name} is not the MNIST file it should be.")
        return np.frombuffer(raw, np.uint8, offset=4 * header).reshape(shape[1:])
    raise SystemExit(f"No {name} file in {folder}. This script does not download data.")


def load(Denoiser, folder, name):
    path = folder / f"{name}_best.pt"
    if not path.is_file():
        raise SystemExit(f"{path} is missing. This script needs the original trained weights.")
    saved = torch.load(path, map_location="cpu", weights_only=True)
    if int(saved.get("timesteps", STEPS)) != STEPS:
        raise SystemExit(f"{path.name} was trained with a different noise schedule.")
    model = Denoiser(use_transformer=name == "transformer")
    model.load_state_dict(saved["model"])
    count = sum(p.numel() for p in model.parameters())
    if count != PARAMETERS[name]:
        raise SystemExit(f"{path.name} has {count} parameters, not {PARAMETERS[name]}.")
    about = {"file": path.name, "sha256": hashlib.sha256(path.read_bytes()).hexdigest(), "parameters": count,
             "epoch": int(saved["epoch"]) if "epoch" in saved else None, "validation_loss": float(saved["val_loss"]) if "val_loss" in saved else None}
    return model.eval(), about


@torch.no_grad()
def main():
    ask = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    for name in ("repo", "data", "checkpoints", "out"):
        ask.add_argument(f"--{name}", type=Path, required=True)
    ask.add_argument("--images", type=int, nargs="+", default=[0, 1, 2, 3, 4], help="test image numbers")
    ask.add_argument("--steps", type=int, nargs="+", default=[25, 100, 175])
    ask.add_argument("--keep", type=int, nargs="+", default=[199, 150, 100, 50, 25, 10, 0], help="reverse steps to save")
    ask.add_argument("--noise-seed", type=int, default=456)
    ask.add_argument("--reverse-seed", type=int, default=808)
    o = ask.parse_args()
    if any(not 0 <= s < STEPS for s in o.steps + o.keep):
        raise SystemExit(f"Steps run from 0 to {STEPS - 1}.")

    Denoiser = network(o.repo)
    models, weights = {}, {}
    for name in PARAMETERS:
        models[name], weights[name] = load(Denoiser, o.checkpoints, name)
    images, labels = idx(o.data, "t10k-images", 2051, 4), idx(o.data, "t10k-labels", 2049, 2)

    beta = torch.linspace(1e-4, 0.02, STEPS)
    alpha, bar = 1 - beta, torch.cumprod(1 - beta, 0)
    before = torch.cat([torch.ones(1), bar[:-1]])
    clean = torch.from_numpy(images[o.images].copy()).float()[:, None] / 255
    noise = torch.randn(clean.shape, generator=torch.Generator().manual_seed(o.noise_seed))
    flat = lambda x: x[:, 0].numpy().astype(np.float32)
    arrays, scores = {"clean": flat(clean), "noise": flat(noise), "labels": labels[o.images].astype(np.int64)}, []

    for step in o.steps:
        t = torch.full((len(clean),), step)
        noisy = bar[step].sqrt() * clean + (1 - bar[step]).sqrt() * noise
        arrays[f"t{step}_noisy"] = flat(noisy)
        for name, model in models.items():
            attention = None
            if name == "transformer":
                guess, attention = model(noisy, t, return_attention=True)
                arrays[f"t{step}_attention"] = attention.numpy().astype(np.float32)
            else:
                guess = model(noisy, t)
            made = ((noisy - (1 - bar[step]).sqrt() * guess) / bar[step].sqrt()).clamp(0, 1)
            arrays[f"t{step}_{name}"] = flat(made)
            arrays[f"t{step}_{name}_error"] = np.abs(flat(made) - flat(clean))
            scores += [{"image": i, "step": step, "model": name, "mse": float(e)} for i, e in zip(o.images, (made - clean).square().mean((1, 2, 3)))]

    start = bar[-1].sqrt() * clean + (1 - bar[-1]).sqrt() * noise
    for name, model in models.items():
        x, dice = start.clone(), torch.Generator().manual_seed(o.reverse_seed)
        for step in reversed(range(STEPS)):
            x = (x - beta[step] / (1 - bar[step]).sqrt() * model(x, torch.full((len(x),), step))) / alpha[step].sqrt()
            if step:
                x = x + (beta[step] * (1 - before[step]) / (1 - bar[step])).clamp_min(0).sqrt() * torch.randn(x.shape, generator=dice)
            if step in o.keep:
                arrays[f"reverse_{name}_{step}"] = flat(x)

    revision = subprocess.run(["git", "-C", str(o.repo), "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip() or None
    o.out.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(o.out / "arrays.npz", **arrays)
    (o.out / "metadata.json").write_text(json.dumps({
        "repository_revision": revision, "weights": weights, "dataset": "MNIST test set", "images": o.images, "labels": arrays["labels"].tolist(),
        "steps": o.steps, "schedule": {"steps": STEPS, "first_beta": 1e-4, "last_beta": 0.02, "first_step_is": 0},
        "noise_seed": o.noise_seed, "reverse_seed": o.reverse_seed, "torch": torch.__version__,
        "attention_axes": ["image", "head", "query token", "key token"], "scores": scores,
        "note": "Scores of the chosen images only. They are not the published averages over 10,000 images.",
        "arrays": {k: list(v.shape) for k, v in arrays.items()},
    }, indent=1), encoding="utf8")
    print(f"Saved {len(arrays)} arrays to {o.out}")


if __name__ == "__main__":
    main()
