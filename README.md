# flash (unofficial fork)

► [wzqvip.github.io/flash](https://wzqvip.github.io/flash/) · upstream: [flash.comma.ai](https://flash.comma.ai)

This tool allows you to flash AGNOS onto your comma device. Uses [qdl.js](https://github.com/commaai/qdl.js).

This fork of [commaai/flash](https://github.com/commaai/flash) adds a choice of AGNOS version. It is not made or supported by comma.

<img src="docs/version-picker.png" alt="Picking AGNOS 18.4 for a comma four" width="600">

- **comma four:** latest (comma's `release-mici`) or **AGNOS 18.4**, for branches that still require it, like sunnypilot `release-mici` and `release-mici-staging`. A device already on a newer AGNOS can't boot those: their updater crashes before it can flash 18.4.
- **Any device:** `?manifest=<url>` flashes the `all-partitions.json` at that URL instead, e.g. from another branch or commit.
- Versions are listed in [`src/config.js`](src/config.js). Pinned manifests point at a commit, so they keep the same AGNOS when the branch moves on.
- Images still come from comma's CDN. Analytics only run on flash.comma.ai.

Flashing erases everything on the device except `persist`, whichever version you pick.

## Development

```bash
bun install
bun dev
```

Open [http://localhost:5173](http://localhost:5173) with your browser to see the result.

You can start editing the page by modifying `src/app/index.jsx`. The page auto-updates as you edit the file.

**Helpful for debugging**
* [chrome://usb-internals/](chrome://usb-internals/)
* [chrome://device-log/](chrome://device-log/)
* Add `?fast=1` to the URL to skip flashing the system partition (the slowest). Useful for testing the full flow quickly.
* Add `?windows=1` to the URL to force Windows mode (shows Zadig driver instructions). Useful for testing the Windows flow on other platforms.
