# Per-plant values for the DNA story's "Reading the genome" chapter
# (public/d2d/encoder/encoder_ld_blocks.json), from d2d's trained RIL v5 LD-block encoder.
# CPU inference only: it loads a checkpoint and runs its SNP encoder on one line. No training,
# and nothing is written outside the output file.
#
# Refuses any line in the RIL v5 test split (those lines are never used for anything).
#
# Run from the D2D project's environment:
#   uv run --offline --locked --project E:/D2D/DNA_to_Display python scripts/story_encoder_ld_blocks.py \
#     E:/D2D/DNA_to_Display/models/diffusion_ril_v5_medium_random_ldwindows0.5_pc32_sp1e-06_vaev3/diffusion_ril_v5_medium_random_ldwindows0.5_pc32_sp1e-06_vaev3_epoch_1200.pt \
#     G0981 public/d2d/encoder/encoder_ld_blocks.json
import csv
import gzip
import json
import sys

import numpy as np
import torch

D2D = 'E:/D2D/DNA_to_Display'
sys.path.insert(0, f'{D2D}/code')
sys.path.insert(0, f'{D2D}/code/widiv')
from widiv_window_encoding import load_widiv_encoder  # noqa: E402

SPLIT = f'{D2D}/dataset/ril_v5/metadata/train_test_split.csv'
GENOTYPES = f'{D2D}/dataset/ril_v5/genetic/genotypes_012.csv.gz'

ck_path, line, out_path = sys.argv[1:4]

split = {r['line']: r['split_random'] for r in csv.DictReader(open(SPLIT))}
if split.get(line) != 'train':
    raise SystemExit(f'{line} is in the {split.get(line)!r} split: use a training line')

ck = torch.load(ck_path, map_location='cpu', weights_only=False)
enc, lay = load_widiv_encoder(ck)
print('windows', lay.n_windows, 'snps', lay.n_snps, 'ld_r2', lay.ld_r2)

# the line's dosages, in the layout's column order
with gzip.open(GENOTYPES, 'rt') as f:
    rd = csv.reader(f)
    header = next(rd)[1:]
    row = next((r for r in rd if r[0] == line), None)
if row is None:
    raise SystemExit(f'{line} not in {GENOTYPES}')
val = dict(zip(header, row[1:]))
if set(val) != set(lay.snp_names):
    raise SystemExit("the genotype file's SNPs differ from the ones the model's layout was fitted on")
dos = np.array([int(val[s]) if val[s] in ('0', '1', '2') else -1 for s in lay.snp_names], dtype=np.int8)

# each window's SNP range along the genome-ordered strip
chr_of = np.empty(lay.n_snps, dtype=np.int64)
for w, c in zip(lay.windows, lay.window_chromosome):
    chr_of[w] = int(str(c).lstrip('chr'))
order = np.lexsort((np.asarray(lay.positions), chr_of))
rank = np.empty(lay.n_snps, dtype=np.int64)
rank[order] = np.arange(lay.n_snps)

with torch.no_grad():
    x = torch.tensor(dos[None], dtype=torch.float32)
    z = enc.standardize(x)
    pcs = (z @ enc.pca_components.T)[0].numpy()
    feats = enc.window_features(z)[0].numpy()
    gates = enc.gates().numpy()
    prob = enc.open_probability().numpy()
    tokens = enc(x)[0].numpy()

wins = []
for i, (w, c) in enumerate(zip(lay.windows, lay.window_chromosome)):
    r = rank[w]
    assert r.max() - r.min() + 1 == len(w), f'window {i} is not contiguous in genome order'
    wins.append({'a': int(r.min()), 'b': int(r.max()), 'chr': int(str(c).lstrip('chr')),
                 'gate': round(float(gates[i]), 3), 'f': [round(float(v), 3) for v in feats[i]]})

sizes = [len(w) for w in lay.windows]
cfg = ck['snp_encoder_config']
out = {
    'line': line,
    'dataset': 'RIL v5 (synthetic)',
    'run': ck_path.replace('\\', '/').split('/')[-1].removesuffix('.pt'),
    'layout': f"LD blocks: each block grows while a SNP has r^2 >= {lay.ld_r2:g} with its first SNP",
    'ld_r2': lay.ld_r2,
    'n_snps': lay.n_snps,
    'n_pcs': cfg['n_pcs'],
    'window_dim': cfg['window_dim'],
    'n_windows': lay.n_windows,
    'size_min': int(min(sizes)), 'size_max': int(max(sizes)), 'size_median': int(np.median(sizes)),
    'n_open': int((prob > 0.5).sum()),
    # one character per SNP in genome order: 0, 1, 2, or - for missing
    'dosage': ''.join('-' if v < 0 else str(v) for v in dos[order]),
    'windows': wins,
    'pcs': [round(float(v), 3) for v in pcs],
    'tokens': [[round(float(v), 3) for v in t] for t in tokens],
}
json.dump(out, open(out_path, 'w'), separators=(',', ':'))
print('wrote', out_path, {k: out[k] for k in ('line', 'n_windows', 'size_min', 'size_max', 'size_median', 'n_open')})
