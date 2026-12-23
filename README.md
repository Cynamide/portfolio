# Arjit Agarwal's portfolio

A React portfolio built with Vite.

## Run locally

Use Node.js 22 (also specified in `.nvmrc`):

```sh
nvm use
npm install
npm start
```

Run `npm test` for the component test or `npm run build` for a production build.

## The landscape

`src/scene` draws the 3D background: `terrain.js` is the land, `pictures.js` holds what the grains form, and `engine.js` moves the camera with the scroll. Each section with `data-chapter` is one stop on the way down, and `data-scene` names its picture. The pictures are flat contour-map drawings made by `scripts/scene-pictures/render.mjs` into `public/scene`, one for light mode and a `-night` twin for dark. To give a new section its own picture, add an image there, list it in `pictures.js` and use its name. Visitors who prefer reduced motion get still scenes, and browsers without WebGL 2 get a plain gradient.

## Netlify

`netlify.toml` selects Node 22 and publishes the `dist` directory. No legacy OpenSSL provider is required.

## Blog posts

Add entries to `src/blog/posts.js`. Each entry has a unique `slug`, `title`, an ISO date (`YYYY-MM-DD`), a short `summary`, and a `content` array of paragraphs. Posts appear newest first and can be opened in the Blog section. Rebuild and deploy the site to publish changes.

The first build downloads the original Customer Detection and Image Segmentation demo videos from their GitHub repositories and converts them to browser-compatible MP4 files. The generated videos are reused on subsequent local builds.

ML Systems Foundations notes can be added to `src/blog/mlSystems.js`. Each note has a unique `slug`, `title`, optional `summary`, and `content` array of paragraphs.
