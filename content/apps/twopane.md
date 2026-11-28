---
{
  "name": "TwoPane",
  "tagline": "An e-reader for the Surface Duo, where the hinge is the spine.",
  "platform": "android",
  "order": 60,
  "repo": "draumaz/twopane",
  "localPath": "twopane",
  "package": "xyz.draumaz.twopane",
  "license": "GPL-3.0",
  "color": "#8A4F1F",
  "icon": "menu_book",
  "shape": "arch",
  "requires": ["Android 10 or newer", "Best on a Surface Duo or wide foldable"],
  "screenshots": [
    { "src": "twopane/reader-spread.webp", "alt": "Moby-Dick open across both screens of a Surface Duo", "caption": "A book across both screens", "kind": "wide" },
    { "src": "twopane/library.webp", "alt": "Library, with the current book up front", "caption": "Library", "kind": "wide" },
    { "src": "twopane/page-curl.webp", "alt": "A page curling across the hinge", "caption": "Page curl across the hinge", "kind": "wide" },
    { "src": "twopane/reader-sepia.webp", "alt": "Reading on sepia paper", "caption": "Sepia paper", "kind": "wide" },
    { "src": "twopane/text-and-page.webp", "alt": "Text and page settings", "caption": "Type and page settings", "kind": "wide" },
    { "src": "twopane/contents.webp", "alt": "Contents and bookmarks", "caption": "Contents and bookmarks", "kind": "wide" },
    { "src": "twopane/single-reader.webp", "alt": "One page on a single screen", "caption": "On one screen" }
  ]
}
---
TwoPane is built for the Surface Duo and other wide foldables. With the app spanned, a book opens
across both screens. On one screen or a phone, it shows a page at a time.

## Features

- EPUB 2 and 3, and plain text, including Project Gutenberg files.
- A page curl that follows your finger, including across the hinge.
- Justified, hyphenated text with widow and orphan control.
- Contents, bookmarks, type size, serif or sans, line spacing and six paper colours.
- Turn pages with the volume keys.

## Adding books

Add books from the library, open them from a file manager, or push them over adb to
`Android/data/xyz.draumaz.twopane/files/import/`. They're picked up the next time the app starts.

Books in the screenshots are from [Project Gutenberg](https://www.gutenberg.org).
