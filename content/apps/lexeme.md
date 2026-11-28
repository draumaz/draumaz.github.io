---
{
  "name": "Lexeme",
  "tagline": "A Wiktionary client that shows the whole entry, for every language.",
  "platform": "android",
  "order": 30,
  "repo": "draumaz/lexeme",
  "localPath": "lexeme",
  "package": "xyz.draumaz.lexeme",
  "license": "GPL-3.0-or-later",
  "color": "#4C56AF",
  "icon": "dictionary",
  "shape": "8-leaf-clover",
  "requires": ["Android 10 or newer"],
  "screenshots": [
    { "src": "lexeme/home.webp", "alt": "Home screen with recent lookups", "caption": "Home" },
    { "src": "lexeme/entry.webp", "alt": "The entry for serendipity", "caption": "An entry" },
    { "src": "lexeme/search.webp", "alt": "Search with suggestions", "caption": "Search" },
    { "src": "lexeme/table.webp", "alt": "German declension table for Hund", "caption": "Inflection tables" },
    { "src": "lexeme/strokes.webp", "alt": "Stroke order for 水", "caption": "Stroke order" },
    { "src": "lexeme/tree.webp", "alt": "Etymology tree for butterfly", "caption": "Etymology trees" },
    { "src": "lexeme/picker.webp", "alt": "Language list for 水", "caption": "Language list" },
    { "src": "lexeme/entry_light.webp", "alt": "The entry for chat in the light theme", "caption": "Light theme" }
  ]
}
---
An Android client for English Wiktionary. Search for a word and Lexeme shows the full entry for
every language on the page, laid out for a phone.

## What it does well

- **Inflection tables** keep their original row and column spans, header cells and footnotes.
  Wide tables shrink to fit, and the widest scroll sideways.
- **Stroke order** animations get their own card at the top of each language section.
- **Etymology trees** are drawn horizontally, oldest ancestor first, with branches merging where
  a word has several sources.
- **A language bar** under the search field shows where you are on the page. Tap it to jump to
  any language.

Entries also include numbered senses, usage examples, collapsible quotations, audio, IPA, images
and translation tables. Word links open inside the app.

## Around the app

- The search button sits at the bottom of every screen and expands into the search field.
- Predictive back works, and going back restores where you'd scrolled to.
- Lexeme adds **Look up in Lexeme** to the text selection menu, and opens en.wiktionary.org links.
- Material You colours are on by default, with a fixed palette if you'd rather.

Content comes from [Wiktionary](https://en.wiktionary.org) under CC BY-SA 4.0.
