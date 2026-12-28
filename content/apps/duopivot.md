---
{
  "name": "DuoPivot",
  "tagline": "Chooses the active screen on Surface Duo 1 custom ROMs.",
  "platform": "android",
  "order": 70,
  "repo": "draumaz/DuoPivot",
  "color": "#2E6F7E",
  "icon": "devices_fold",
  "shape": "flower",
  "requires": ["Surface Duo 1", "A custom ROM with access to both motion sensors and display controls"],
  "assetLabels": { ".sha256": "SHA-256 checksum", ".zip": "Engine source (ZIP)" }
}
---
DuoPivot helps a Surface Duo 1 keep the screen facing you lit. Fold one half behind the other and it favours the screen you held still. Flip the folded device over and it switches sides.

## Building

DuoPivot is a Kotlin component for ROM maintainers. Add the two Kotlin files from the engine archive to the service that controls your displays. The trained model is included.

Follow the [ROM integration guide](https://github.com/draumaz/DuoPivot/blob/main/ROM-INTEGRATION.md) to connect the sensors, supply posture information and handle screen changes.

## How it works

DuoPivot measures how both halves rotate to distinguish a flip from a change of grip. After a flip it waits 850 milliseconds before accepting another one. It also detects turns in tent mode and favours the angled screen when the other lies face down.

The project’s [replay tests](https://github.com/draumaz/DuoPivot/tree/main/training) use recordings from the original Surface Duo. Surface Duo 2 is unverified.
