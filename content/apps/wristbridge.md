---
{
  "name": "WristBridge",
  "tagline": "Home Assistant tiles for Wear OS, routed through your phone.",
  "platform": "wear",
  "alsoOn": ["android"],
  "order": 30,
  "repo": "draumaz/wristbridge",
  "localPath": "wristbridge",
  "package": "xyz.draumaz.wristbridge",
  "license": "",
  "color": "#1B6FA8",
  "icon": "home",
  "shape": "9-sided-cookie",
  "requires": ["Android 8 or newer on the phone", "Wear OS 3 or newer", "Home Assistant"],
  "assetLabels": { "wear": "Watch app", "release": "Phone app" },
  "screenshots": []
}
---
WristBridge gives you two Home Assistant tiles on your watch: a panel of toggles and a security
camera viewer. The watch app has no internet permission at all. Every request goes through your
paired phone, so it keeps working when Home Assistant is only reachable over your phone's VPN, like
Tailscale.

## The tiles

- **Controls:** up to six scalloped buttons, glyph only. Filled when on, outlined when off. Tap one
  to switch it.
- **Camera:** the latest snapshot from a `camera.*` entity, refreshed when the tile comes into view.
  Tap it for a full-screen live view that polls every 2 to 30 seconds while the screen is on.

## Setting it up

Install both APKs: the phone app and the watch app. They have to come from the same release, since
they're signed with the same key.

On the phone, enter your Home Assistant URL and a long-lived access token. You can scan the token's
QR code instead of typing it. Then pick the entities and camera you want on the watch. Switches,
lights, fans, locks, covers, buttons, scripts and scenes are supported.

The token is stored with encrypted shared preferences, and a background service answers the watch
even when the phone app is closed.
