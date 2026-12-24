#!/bin/sh
# Builds split/six_0.bin to six_2.bin, the network that takes the guitar out of a song you add.
# Its weights come straight from Meta, who offer them for personal and research use, so they are not kept in this repository.
# Needs Python 3, git, curl and about 6 GB of free disk space.
set -e
cd "$(dirname "$0")/../.."
WORK="${HEADLINER_WORK:-$PWD/work}"; mkdir -p "$WORK"
[ -d "$WORK/demucs" ] || git clone --depth 1 https://github.com/facebookresearch/demucs "$WORK/demucs"
[ -f "$WORK/5c90dfd2-34c22ccb.th" ] || curl -fL -o "$WORK/5c90dfd2-34c22ccb.th" https://dl.fbaipublicfiles.com/demucs/hybrid_transformer/5c90dfd2-34c22ccb.th
echo "34c22ccb381c6f9fdbf324f04e1e2fe21aaaf293f5ded163a162697ff9a02ddd  $WORK/5c90dfd2-34c22ccb.th" | sha256sum -c
[ -d "$WORK/venv" ] || python3 -m venv "$WORK/venv"
"$WORK/venv/bin/pip" -q install torch einops openunmix julius dora-search omegaconf onnx onnxruntime onnxsim onnxscript numpy
"$WORK/venv/bin/python" tools/build/remover_export.py
"$WORK/venv/bin/python" tools/build/remover_pack.py
