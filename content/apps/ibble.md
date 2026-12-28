---
{
  "name": "Ibble",
  "tagline": "A sketchbook for Android designed for the Surface Pen and Surface Duo.",
  "platform": "android",
  "order": 25,
  "repo": "draumaz/ibble",
  "localPath": "ibble",
  "package": "xyz.draumaz.ibble",
  "color": "#4B478A",
  "icon": "draw",
  "shape": "circle",
  "requires": ["Android 10 or later", "Stylus for the default drawing mode"]
}
---
Draw with pressure and tilt, organise sketches into pages and export a page as a PNG or a whole sketchbook as a PDF. Each page supports up to eight layers.

On Surface Duo, put the canvas on one screen and brushes, colours and layers on the other. You can also open two pages across the hinge or fold the Duo like a laptop to draw on the lower screen.

## Building

Install Android SDK Platform 37.2, then build a debug APK from the source.

```sh
git clone https://github.com/draumaz/ibble.git
cd ibble
./gradlew :app:assembleDebug
```

Install `app/build/outputs/apk/debug/app-debug.apk` on your device.

## Drawing

By default, the pen draws and your fingers move, zoom and rotate the canvas. Tap with two fingers to undo or three to redo. Tilt the graphite pencil to shade with the side of the lead.
