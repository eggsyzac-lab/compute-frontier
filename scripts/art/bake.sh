#!/usr/bin/env bash
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
out="$(realpath -m "${1:?Supply temporary output directory}")"
mkdir -p "$out"
cd "$here"
blender --background --factory-startup --threads 2 --python-exit-code 1 --python-expr "exec(open('forge.py').read());exec(open('atlas.py').read());exec(open('buildings.py').read());exec(open('traffic.py').read());bake(traffic,'traffic');bake(campus,'campus');bake(room,'room')" -- "$out"
dest=../../public/district
mkdir -p "$dest"
for atlas in "$out"/{room,campus,traffic}-[0-3].png; do
  [ -e "$atlas" ] || continue
  name="$(basename "$atlas" .png)"
  magick "$atlas" -strip -quality 94 -define webp:method=6 "$dest/$name.webp"
  magick "$atlas" -filter Lanczos -resize 50% -strip -quality 89 -define webp:method=6 "$dest/$name-low.webp"
done
