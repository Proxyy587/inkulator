#!/bin/bash
# Two lessons. First: ordinary practice. Second: the same, plus the mistakes the first model made on practice pages.
#   bash train/lessons.sh            the shipped model, src/model.js
#   FOLD=2 bash train/lessons.sh     a test model that never sees the writers of group 2
set -e; cd "$(dirname "$0")/.."; export VECLIB_MAXIMUM_THREADS=2 OPENBLAS_NUM_THREADS=2
PY="uv run --offline --no-project --with numpy python"
node train/make-data.js && $PY train/train.py && LESSON=2 node train/make-data.js && $PY train/train.py
if [ -n "$FOLD" ]; then rm -f train/data/fold$FOLD$TAG/train-*.bin; else rm -f train/data/final/train-*.bin; fi      # practice sheets, 230 MB each
