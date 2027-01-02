The 3D pictures in `public/art`. Needs `three`, `three-mesh-bvh`, `three-gpu-pathtracer` and `esbuild` in a scratch copy of this folder, and Brave for drawing.

1. `npx esbuild main.js --bundle --format=iife --outfile=out.js`
2. `node go.mjs hero,2000,1130,l,190` (name, width, height, l for day or d for night, quality), one picture per run
3. `node webp.mjs` checks each picture and writes it to `public/art`
