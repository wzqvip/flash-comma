# flash (unofficial fork)

► [wzqvip.github.io/flash](https://wzqvip.github.io/flash/) · upstream: [flash.comma.ai](https://flash.comma.ai)

This tool allows you to flash AGNOS onto your comma device. Uses [qdl.js](https://github.com/commaai/qdl.js).

This fork of [commaai/flash](https://github.com/commaai/flash) lets you choose which AGNOS to flash. It is not made or supported by comma.

<img src="docs/version-picker.png" alt="Looking up the AGNOS that sunnypilot/release-mici-staging needs" width="600">

- **comma four:** latest (comma's `release-mici`), or one AGNOS per major version back to 15.1, the first with comma four support. Each is pinned to the openpilot commit that shipped it: 19.9 (openpilot 0.11.2), 18.4 (sunnypilot `release-mici` and `release-mici-staging`), 17.2 (0.11.0), 16 (0.10.3), 15.1 (0.10.2).
- **Branch or commit, any device:** type what you would give installer.comma.ai, like `sunnypilot/release-mici-staging`, a commit of commaai/openpilot, or a GitHub link. The page reads that code's `launch_env.sh` and `all-partitions.json` and flashes the AGNOS it needs, so the branch boots without an AGNOS update first. A branch is pinned to the commit it points at when you look it up. Nothing is built: AGNOS images are prebuilt, and the manifest names them.
- **Links:** `?source=<branch or commit>` opens with that lookup done; `?manifest=<url>` flashes any `all-partitions.json`.
- Versions are listed in [`src/config.js`](src/config.js), the lookup is [`src/utils/source.js`](src/utils/source.js). Analytics only run on flash.comma.ai.

Why it matters: a branch that needs an older AGNOS than the device has can't boot. sunnypilot `release-mici` on AGNOS 20.8, for one, crashes in its own updater before it can flash 18.4.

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
