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
Responsive dashboard; photo, video and audio capture via browser APIs; local IndexedDB storage, playback and deletion; keyword search; illustrative timeline, journal and tasks; BLE device manager and AI settings placeholder. Browser/device capture has not been verified on physical hardware. Use non-sensitive test recordings only. Browser storage may be evicted or cleared. No cloud upload, authentication, application-level encryption, automatic retention, real AI, background recording or proprietary wearable media integration yet.

## Roadmap
- React + Vite + TypeScript frontend and Capacitor mobile packaging.
- Go backend with authentication, MySQL, Qdrant and private object storage.
- Cloud AI worker with self-hosted Qwen, Whisper, visual embeddings and queued processing.
- Daily/weekly journals, evidence-based object search, configurable retention.
- Native capture and compatible wearable device adapters.

## V0.3 device manager
Open Devices in a supported HTTPS browser (e.g. Chrome on macOS). Add Bluetooth device opens the system-controlled Web Bluetooth chooser and attempts a GATT connection. Pairing/bonding is handled by the platform if required. Read battery uses the standard BLE Battery Service and may not be supported by the accessory. Previously authorised devices can be listed if the browser implements getDevices(). Pair Bluetooth microphones at OS level, then enable/discover media inputs and select microphone/camera before capture. External cameras must be exposed to getUserMedia; proprietary wearable streaming still requires the hardware protocol or SDK. Safari/iOS browser BLE discovery is not supported in the intended configuration. No hardware tests performed. No cloud data uploads.

## V0.4 transfer controls
Bluetooth-only transfer preferences (manual by default, 5-minute interval when enabled), automatic foreground scheduling, Sync Now, and local file import are available in Devices. The media adapter registry is intentionally empty until compatible device-specific file protocols are implemented. No Bluetooth media download or direct DJI connection is claimed. Automatic checks may be throttled or stopped in background browser tabs. DJI Mimo/USB/SD exports can be imported locally. No Wi-Fi fallback or cloud upload is performed.
