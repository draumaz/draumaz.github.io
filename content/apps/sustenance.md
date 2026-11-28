---
{
  "name": "Sustenance",
  "tagline": "A private nutrition dashboard for Health Connect, with a watch app.",
  "platform": "android",
  "alsoOn": ["wear"],
  "order": 50,
  "repo": "draumaz/sustenance",
  "localPath": "sustenance",
  "package": "xyz.draumaz.sustenance",
  "license": "GPL-3.0-or-later",
  "color": "#006B5C",
  "icon": "nutrition",
  "shape": "flower",
  "requires": ["Android 11 or newer", "Health Connect"],
  "assetLabels": { "wear": "Wear OS app" },
  "screenshots": [
    { "src": "sustenance/today.webp", "alt": "Today screen with progress towards goals", "caption": "Today" },
    { "src": "sustenance/summary.webp", "alt": "Insights with daily averages and progress rings", "caption": "Insights" },
    { "src": "sustenance/food.webp", "alt": "Details for a logged food", "caption": "Food details" },
    { "src": "sustenance/itemscan.webp", "alt": "Scanning a food item with the camera", "caption": "Scanning food" },
    { "src": "sustenance/itemlog.webp", "alt": "Logging a scanned food item", "caption": "Logging it" }
  ]
}
---
Sustenance reads your nutrition data from
[Health Connect](https://developer.android.com/health-connect) and shows it against goals you set.
Out of the box it's read-only, and nothing leaves your phone.

## Features

- **Today:** your progress for the day, with greetings and chips that fit the time.
- **Insights:** daily averages against your goals, with progress rings and a comparison to
  yesterday.
- **Pull to yesterday:** pull up on the dashboard to look at previous days.
- A home screen widget, and a **Wear OS app and tile** that show the same numbers on your watch.

## Logging food with Gemini

If you add a [Google AI Studio API key](https://aistudio.google.com/app/api-keys), Sustenance can
look at a photo of your food, work out its nutrition, and write it to Health Connect. This is off
until you turn it on.

## Privacy

Sustenance only asks for Health Connect read and write access for Nutrition and Energy.

Forked from GuyOnWifi's [heartwood](https://github.com/GuyOnWifi/heartwood), with Eason Huang.
