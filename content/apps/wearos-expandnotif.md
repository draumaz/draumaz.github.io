---
{
  "name": "wearos-expandnotif",
  "tagline": "Open new notifications full screen, even when you're in an app.",
  "platform": "wear",
  "order": 20,
  "repo": "draumaz/wearos-expandnotif",
  "localPath": "wearos-expand-notif",
  "package": "xyz.draumaz.wearosexpandnotif",
  "license": "",
  "color": "#8C4A60",
  "icon": "notifications_active",
  "shape": "4-sided-cookie",
  "requires": ["Wear OS 3 or newer", "adb, to install"],
  "screenshots": []
}
---
On the watch face, Wear OS opens a new notification full screen. Inside an app it only shows a
small icon at the bottom, and you have to tap it to read anything. This app is an accessibility
service that taps that icon for you as soon as it appears.

Tested on a Pixel Watch 2 (Wear OS 6).

## Installing

1. Build and install it with `./gradlew installDebug`.
2. Open **wearos-expandnotif** on the watch, tap **Turn on**, and enable the service in
   Accessibility settings.
3. Tap **Send test** to check it works.

You can also enable it over adb:

```sh
adb shell settings put secure enabled_accessibility_services \
  xyz.draumaz.wearosexpandnotif.debug/xyz.draumaz.wearosexpandnotif.AutoExpandService
```

That replaces any other enabled accessibility services. To keep them, add this one to the existing
list, separated by `:`.

The **Auto-expand** switch pauses it without turning the service off.

## How it works

The service watches for system UI's notification icon and clicks it, or taps its position if the
click doesn't go through. It reads nothing else on screen and stores nothing. Because it relies on
a system UI view ID, a Wear OS update could break it.
