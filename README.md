# draumaz.github.io

The source for https://draumaz.github.io: a page for each of my apps, with downloads from their
GitHub releases.

It's a static site built with [M3E](https://github.com/matraic/m3e) web components. App pages are
written in `content/apps/`, release data comes from the GitHub API, and a GitHub Actions workflow
rebuilds and deploys it on every push and once a day.

```sh
npm ci
npm run sync    # fetch release data
npm run dev     # build and preview at http://localhost:8080
```

See [AGENTS.md](AGENTS.md) for how the content is laid out and how to add or update an app.

Google Sans Flex is under the SIL Open Font License (`src/fonts/GoogleSansFlex-OFL.txt`).
