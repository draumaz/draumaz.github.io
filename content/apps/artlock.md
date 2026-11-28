---
{
  "name": "Artlock",
  "tagline": "The album art of whatever's playing, on your lock screen.",
  "platform": "android",
  "order": 10,
  "repo": "draumaz/artlock",
  "localPath": "artlock",
  "package": "io.github.draumaz.artlock",
  "license": "",
  "color": "#6650A4",
  "icon": "album",
  "shape": "12-sided-cookie",
  "requires": ["Android 9 or newer", "Notification access"],
  "screenshots": [
    { "src": "artlock/off.webp", "alt": "Lock screen showing the chosen background while nothing is playing", "caption": "Nothing playing" },
    { "src": "artlock/on.webp", "alt": "Lock screen showing the playing song's album art", "caption": "Music playing" }
  ]
}
---
Artlock watches which song is playing, pulls its artwork, and sets it as your lock screen
background, the way Android used to before Android 11 dropped it.

## Setting it up

1. Allow notification access, so Artlock can see what's playing.
2. Tap **Background** and pick a wallpaper. That's what shows when no music is playing.
3. Tap **Wallpaper** and set it as your lock screen.
4. Force stop any media app that's running, so Artlock picks it up.

If your music app doesn't provide artwork, Artlock can look it up online. You can turn that off
in settings, and then it only ever uses the artwork your music app hands over.
