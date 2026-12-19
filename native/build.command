#!/bin/zsh
set -eu
cd "$(dirname "$0")/.."
mkdir -p .local-bin
/usr/bin/clang -fobjc-arc -framework Vision -framework Foundation -framework CoreGraphics -framework ImageIO native/recognize.m -o .local-bin/recognize
