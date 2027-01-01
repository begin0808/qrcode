# doodle-qr engine (third-party)

The "塗鴉風" (doodle) style of the generator uses the drawing engine of
**doodle-qr** by Arman Khan, MIT License (see `LICENSE` in this folder).

- Source: https://github.com/iarmankhan/doodle-qr (site: https://qr.arman.wtf)
- Copied from commit `8666500` (`src/engine/*.js`), unchanged.
- Only the engine is used. The page, fonts, video export, jsQR and mp4-muxer
  of the original are not.

`npm run build` bundles `engine/*.js` into `vendor/doodle-qr.js` (see
`scripts/build.mjs`). The files are CommonJS modules; the bundle adds the same
small `require()` loader the original build uses. The bundle is loaded only when
the doodle style is chosen, and also runs as the Web Worker that searches for
drawings.

To update: copy the newer `src/engine/*.js` here, update the commit above, run
`npm run build` and `npm test`.
