# NuLife AI
Life, remembered. Browser-first personal memory assistant prototype.

## Run locally
Clone the repository, enter its directory and run:
```sh
python3 -m http.server 8080
```
Open http://localhost:8080. Camera and microphone require permission, a supported browser and localhost or HTTPS.

## GitHub Pages preview
In Settings > Pages, choose Deploy from a branch, main, / (root), then Save. The expected preview URL is https://williamckw.github.io/nulife/ after deployment succeeds. The repository is public; do not commit secrets or recordings.

## Current implementation
Responsive dashboard; photo, video and audio capture via browser APIs; local IndexedDB storage, playback and deletion; keyword search; illustrative timeline, journal and tasks; device and AI settings placeholders. Browser/device capture has not been verified on physical hardware. Use non-sensitive test recordings only. Browser storage may be evicted or cleared. No cloud upload, authentication, application-level encryption, automatic retention, real AI, background recording or wearable integration yet.

## Roadmap
- React + Vite + TypeScript frontend and Capacitor mobile packaging.
- Go backend with authentication, MySQL, Qdrant and private object storage.
- Cloud AI worker with self-hosted Qwen, Whisper, visual embeddings and queued processing.
- Daily/weekly journals, evidence-based object search, configurable retention.
- Native capture and compatible wearable device adapters.
