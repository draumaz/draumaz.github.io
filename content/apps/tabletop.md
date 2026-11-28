---
{
  "name": "tabletop",
  "tagline": "Run your phone's apps in tablet layout, in a window on your Linux desktop.",
  "platform": "desktop",
  "order": 20,
  "repo": "draumaz/tabletop",
  "license": "GPL-3.0-or-later",
  "color": "#3F6837",
  "icon": "tablet",
  "shape": "square",
  "requires": ["Linux", "scrcpy 3.0 or newer", "adb", "zenity", "Android 10 or newer"],
  "screenshots": []
}
---
tabletop asks which phone and which app you want, then has
[scrcpy](https://github.com/Genymobile/scrcpy) open that app on a separate virtual display sized
like a tablet. Apps switch to their large-screen layouts, with navigation rails and side-by-side
panes, and your phone's own screen stays free.

Tested on a Pixel 9 running Android 17, with scrcpy 5.0.1 on KDE Plasma.

## Installing

It's a single shell script. On Arch Linux there's a PKGBUILD:

```sh
git clone https://github.com/draumaz/tabletop.git
cd tabletop/packaging/arch
makepkg -si
```

Anywhere else, put the script on your `PATH`:

```sh
git clone https://github.com/draumaz/tabletop.git
cd tabletop
install -Dm755 tabletop ~/.local/bin/tabletop
```

Turn on **USB debugging** on the phone. For cordless use, also turn on **Wireless debugging** and
pair once with `adb pair`.

## Using it

```sh
tabletop                              # pick a phone and an app
tabletop --app=sustenance             # xyz.draumaz.sustenance
tabletop --device=tokay --app=maps    # pick the phone by codename
```

Names match case-insensitively, and on part of a package name. If more than one thing matches, the
picker opens with just those.

## Display size

The default is `1536x960` at 192 dpi: a 1280×800 dp tablet layout, shown 1.2× larger, which fits a
1080p monitor. Change it with `--display` or `TABLETOP_DISPLAY`:

| Setting | Scale | Feel |
|---|---|---|
| `1280x800/160` | 1.0× | Crisp but compact |
| `1536x960/192` | 1.2× | The default |
| `1536x960/240` | 1.5× | Big |
