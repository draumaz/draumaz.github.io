---
{
  "name": "HideNav",
  "tagline": "Hide the gesture pill on Pixel phones, without root.",
  "platform": "android",
  "order": 20,
  "repo": "draumaz/hidenav",
  "localPath": "hidenav",
  "package": "xyz.draumaz.hidenav",
  "license": "GPL-3.0-or-later",
  "color": "#3D5BA9",
  "icon": "swipe_up",
  "shape": "pill",
  "requires": ["Android 12 or newer", "A Pixel with gesture navigation", "Shizuku"],
  "screenshots": [
    { "src": "hidenav/app.webp", "alt": "HideNav's main screen with Shizuku connected and both switches on", "caption": "The whole app" },
    { "src": "hidenav/pill-shown.webp", "alt": "Bottom of the home screen with the white gesture pill", "caption": "Pill shown", "kind": "wide" },
    { "src": "hidenav/pill-hidden.webp", "alt": "The same home screen with the pill gone", "caption": "Pill hidden", "kind": "wide" }
  ]
}
---
HideNav uses [Shizuku](https://github.com/RikkaApps/Shizuku) (or a fork like Nightzuku) to run a
small service with shell permissions, and tells Pixel Launcher to stop drawing the navigation pill.
Swiping home, Recents and the back gesture keep working.

Tested on a Pixel 9 running Android 17 with Pixel Launcher.

## Options

- **Keep Circle to Search.** An invisible touch zone sits where the pill used to be. Hold it and
  HideNav replays the long press to Launcher, so Circle to Search opens as usual. Quick taps pass
  through to whatever's underneath.
- **Show outside apps.** The pill stays on the home screen, in Recents and on the lock screen, and
  fades out once you open an app, like an iPhone's home indicator.

## How it works

On recent Pixels the pill is drawn by Pixel Launcher, which hides it whenever SystemUI says the
Home button is disabled. The shell user is allowed to set that flag, so HideNav does it through
Shizuku. The flag belongs to HideNav's service: if the service or Shizuku stops, Android clears it
and the pill comes back, so a crash can't leave you without one.

## Limitations

- Apps still get a 24 dp inset for the bar. Edge-to-edge apps draw behind it anyway, but an app
  that pads its own bottom bar will leave a gap.
- Circle to Search takes about 640 ms of holding instead of 450 ms.
- The touch zone is there in fullscreen games and video too.
- It depends on how Pixel Launcher behaves today. A Launcher update could break it.
