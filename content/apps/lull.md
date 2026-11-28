---
{
  "name": "lull",
  "tagline": "A cozy terminal radio for Monstercat Silk's 24/7 livestreams.",
  "platform": "desktop",
  "order": 10,
  "repo": "draumaz/lull",
  "license": "GPL-3.0-or-later",
  "color": "#6A5A9A",
  "icon": "radio",
  "shape": "puffy",
  "requires": ["Linux or macOS", "Go 1.26 or newer", "mpv", "yt-dlp"],
  "screenshots": []
}
---
lull plays the Progressive House and Deep & Melodic House streams from
[Monstercat Silk](https://www.youtube.com/@MonstercatSilk) as audio only, with a gently animated
visualizer and the current artist and song title.

```text
╭─────────────────────────────────────────────────────────╮
│  ≋  monstercat silk                            ●  LIVE  │
│                                                         │
│  ╭────────────────────────╮╭────────────────────────╮   │
│  │     ≋  Progressive     ││       ❀  Melodic       │   │
│  │     sunny & bright     ││     deep & dreamy      │   │
│  ╰────────────────────────╯╰────────────────────────╯   │
│                                                         │
│  Shingo Nakamura & Hausman                              │
│  Sense of Adventure                                     │
│                                                         │
│  ▃▅▆▇▆▅▇▆▄▅▆▅▄▃▅▄▃▄▅▃▂▃▄▃▂▃▂▂▃▂▁▂▃▂▁▂▁▂▁▁▂▁▁▂▁▁▁▂▁▁▁▁  │
│  ♪  ━━━━━━━━━━━━━━ 60%                        ♡  01:30  │
╰─────────────────────────────────────────────────────────╯
```

## Installing

You need Go, [mpv](https://mpv.io/) and [yt-dlp](https://github.com/yt-dlp/yt-dlp). For song
titles, also install ffmpeg and Tesseract with its English language data. Without them lull still
plays, and shows the stream's title instead.

```sh
go install github.com/draumaz/lull@latest
```

On Arch Linux there's a PKGBUILD:

```sh
git clone https://github.com/draumaz/lull.git
cd lull/packaging/arch
makepkg -si
```

Keep yt-dlp up to date. YouTube changes often, and an old yt-dlp is the most common reason streams
stop loading. Windows isn't supported.

## Using it

Run `lull` for Progressive House, or `lull melodic` for Deep & Melodic House.

| Keys | Action |
|---|---|
| `tab` `←` `→` | Switch stream |
| `space` | Pause |
| `+` `↑` / `-` `↓` | Louder / softer |
| `m` | Mute |
| `q` | Quit |

The mouse works too: click a tab, drag the volume bar, or scroll. lull remembers your volume
between runs.

## How it finds song titles

The streams don't say what's playing, so every 25 seconds lull grabs one small video frame, crops
the artist and title overlay, and reads it with Tesseract. A new song only replaces the old one
when two readings agree. The visualizer is decorative; it doesn't analyse the audio.

lull is an unofficial fan project and isn't affiliated with Monstercat.
