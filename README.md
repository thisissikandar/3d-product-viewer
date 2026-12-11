# Forma Studio — 3D Product Viewer

A small MERN + Three.js product viewer. The Next.js client renders GLB/GLTF models with orbit, zoom, pan, background, and wireframe controls. The Express API stores uploaded models on disk and saves the viewer's shared settings in MongoDB.

## Architecture

```mermaid
flowchart LR
  Browser[Next.js React client] -->|GLB/GLTF upload| API[Express API]
  Browser -->|GET/POST settings| API
  API -->|Viewer settings| Mongo[(MongoDB)]
  API -->|Model files| Disk[server/public/uploads]
  Browser -->|Load model URL| API
  Browser -->|Three.js rendering| WebGL[WebGL canvas]
```

The viewer renders in the browser through React Three Fiber and Three.js. OrbitControls handles rotate, zoom, and pan; ambient and directional lights illuminate the model. The sample object is only a visual starter—uploaded models replace it.

## Stack and decisions

- **Client:** Next.js App Router, React, TypeScript, Tailwind CSS, React Three Fiber, Drei, Three.js.
- **API:** Node.js, Express 5, Multer, Mongoose, MongoDB.
- **Model storage:** local disk in `server/public/uploads`, served as static files. Upload names are randomized, extensions are restricted to `.glb` and `.gltf`, and the size limit is 50 MB.
- **Settings:** one shared settings document, upserted under a fixed key. The API records `createdAt` and `updatedAt` timestamps. Settings are global to this demo, not per user.
- **Material controls:** tint and finish presets adjust loaded model materials; an uploaded PNG, JPEG, or WebP image can replace their color map. How the image appears depends on the model's UV layout.
- **HDRI environments:** Drei's studio, city, sunset, and forest presets provide environment lighting. The preset maps load from Drei's CDN, so the browser needs internet access when one is selected.
- **Hotspots:** named annotations can be placed by clicking on the model surface. They live in the current browser session and are not saved to MongoDB.
- **GLTF note:** `.gltf` files that refer to external textures or buffers need those companion assets available at their relative URLs. A self-contained `.glb` is the easiest format to upload.
- **Production storage:** local disk is suitable for development or a persistent server volume. Use S3 or compatible object storage for platforms with ephemeral filesystems or multiple API instances.

## Folder structure

```text
client/
  app/                 Next.js routes, root layout, global styles
  components/          Viewer controls and Three.js scene
  lib/                 Shared client helpers
server/
  src/
    controllers/       Health, settings, and upload handlers
    db/                MongoDB connection
    middlewares/       Error handling and file upload validation
    models/            Mongoose schemas
    routes/            Express route definitions
    utils/              API response/error helpers
    logger/             HTTP and application logging
  public/uploads/       Uploaded model files (created automatically)
```

## Run locally

1. Use Node.js 20 or newer and a MongoDB instance (local or hosted).
2. Create `server/.env`:

   ```dotenv
   PORT=8080
   MONGODB_URI=mongodb://127.0.0.1:27017
   CORS_ORIGIN=http://localhost:3000
   PUBLIC_API_URL=http://localhost:8080
   NODE_ENV=development
   ```

3. Create `client/.env.local`:

   ```dotenv
   NEXT_PUBLIC_API_URL=http://localhost:8080
   ```

4. In `server/`, run `npm install` once, then `npm run dev`.
5. In `client/`, run `npm install` once, then `npm run dev`.
6. Open `http://localhost:3000`. Upload a `.glb` or `.gltf` file to inspect it. Use the left panel to change the background or toggle wireframe.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/healthcheck/` | Check API availability |
| `GET` | `/api/v1/settings` | Fetch saved settings (defaults if none saved) |
| `POST` | `/api/v1/settings` | Save `{ "backgroundColor": "#eef0e9", "wireframe": false }` |
| `POST` | `/api/v1/models/upload` | Multipart upload with file field `model`; returns `data.url` |

Upload responses include the generated static URL, original filename, and file size. Settings routes require a working MongoDB connection, as does server startup.

## Deployment

1. Deploy MongoDB and configure `MONGODB_URI` on the API host.
2. Deploy the Express server with Node.js 20+, set `PORT`, `CORS_ORIGIN` to the exact public client origin, `PUBLIC_API_URL` to the public API origin (for example `https://api.example.com`), and `NODE_ENV=production`.
3. Mount persistent storage for `server/public/uploads`, or replace the local Multer storage adapter with S3/object storage.
4. Deploy the Next.js app and set `NEXT_PUBLIC_API_URL` to the public API origin at build time, with or without the `/api/v1` suffix.
5. Use HTTPS for both services and verify that the API host serves `/uploads/...` publicly.

## Version control

Use focused commits as the work evolves, for example `feat: add Three.js product viewer`, `feat: add model upload and settings APIs`, and `docs: add setup and deployment guide`. Push the branch to the configured GitHub remote after reviewing the diff. The provided workspace currently has an empty `.git` directory and no configured remote, so it needs repository setup before commits can be created or pushed.
