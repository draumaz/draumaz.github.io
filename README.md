# draumaz.github.io

The source for https://draumaz.github.io: a page for each of my apps, with downloads from their
GitHub releases.

It's a static site built with [M3E](https://github.com/matraic/m3e) web components. App pages are
written in `content/apps/`, release data comes from the GitHub API, and a GitHub Actions workflow
rebuilds and deploys it on pushes to `main`, every two hours, and on request.

Keep **Settings → Pages → Build and deployment → Source** set to **GitHub Actions**.
The [deployment workflow](.github/workflows/deploy.yml) publishes `dist/`. Publishing directly
from the branch would serve the unbuilt templates and omit generated pages and assets.

```sh
npm ci
npm run sync    # fetch release data
npm run dev     # build and preview at http://localhost:8080
```

See [AGENTS.md](AGENTS.md) for how the content is laid out and how to add or update an app.

Google Sans Flex is under the SIL Open Font License (`src/fonts/GoogleSansFlex-OFL.txt`).
