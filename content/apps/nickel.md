---
{
  "name": "Nickel",
  "tagline": "A cozy little expense tracker that never goes online.",
  "platform": "android",
  "order": 40,
  "repo": "draumaz/nickel",
  "localPath": "nickel",
  "package": "xyz.draumaz.nickel",
  "license": "MIT",
  "color": "#2F6A4F",
  "icon": "savings",
  "shape": "sunny",
  "requires": ["Android 17 or newer"],
  "screenshots": [
    { "src": "nickel/home.webp", "alt": "Home screen with the net total card and today's transactions", "caption": "Home" },
    { "src": "nickel/entry.webp", "alt": "Entry sheet with amount, category picker, note, date and number pad", "caption": "Adding an expense" },
    { "src": "nickel/settings.webp", "alt": "Settings with dynamic colour, currency, auto-add and CSV options", "caption": "Settings" },
    { "src": "nickel/glass.webp", "alt": "Close-up of the glass add button blurring a row beneath it", "caption": "Frosted glass on Android 17 QPR2", "kind": "wide" }
  ]
}
---
Nickel keeps a running total of what comes in and goes out. It has no internet permission, so
your ledger stays on your phone unless you export it.

## Features

- A running total that rolls like an odometer, with history grouped by day.
- Quick entry from the spinning **+**: number pad, category dial, note and date in one sheet.
- Swipe a transaction right to duplicate it, or left to delete it.
- Optional auto-add from bank and payment notifications, limited to the apps you pick.
- Home screen widgets for your overall balance and for today.
- Dynamic colour, or Nickel's own sage green.

## Moving your data

CSV export uses the same layout as [Dime](https://github.com/rafsoh/dimeApp), so files move between
the two apps:

```csv
Date,Note,Amount,Category,Type
2026-10-31 14:12:45 +0000,Groceries run,42.18,Groceries,Expense
```

Imports match columns by header name, so most spreadsheets work as long as they have a date and
an amount. You get a preview before anything is saved, and duplicates are skipped. Nickel can also
back up automatically to a folder you choose.
