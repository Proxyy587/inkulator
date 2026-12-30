#!/bin/bash
# Four test models side by side, each tested only on people it never saw.
cd "$(dirname "$0")/.."; export VECLIB_MAXIMUM_THREADS=2 OPENBLAS_NUM_THREADS=2
mkdir -p train/data; printf '%s\n' 0 1 2 3 | nice -n 10 xargs -P 4 -I{} sh -c 'FOLD={} bash train/lessons.sh > train/data/fold{}.log 2>&1'; cat train/data/fold0.log
node train/eval-real.js --folds
