# Publishing genkitx-grades

npm trusted publishing (no stored token, with provenance) can only be attached to a package that already exists,
so the first release is manual. Everything after that is a tag push. Repository: `smart-sites/grades-genkit`.

## One time

1. Check out the repo at the commit to release and run the tests:
   ```sh
   npm ci && npm test
   npm pack --dry-run        # should list only dist/, README.md, LICENSE, package.json
   ```
2. Sign in and publish the first version by hand (security key):
   ```sh
   npm publish --access public --provenance=false --auth-type=web
   ```
3. On npmjs.com open the package > Settings > Trusted Publisher > GitHub Actions, and enter:
   - Organization or user: `smart-sites`
   - Repository: `grades-genkit`
   - Workflow filename: `publish.yml`
   - Environment name: `npm`
4. Create the GitHub environment `npm` in the repo (Settings > Environments). No secrets are needed.
5. Optional: in the package's Settings > Publishing access choose "Require two-factor authentication and
   disallow tokens".

## Every later release

```sh
npm version patch        # commits and creates the vX.Y.Z tag
git push --follow-tags
```

Keep `VERSION` in `src/index.ts` (sent in the User-Agent) in step with `package.json`.

## Where it gets listed

- Genkit's own plugin discovery is the npm keyword `genkit-plugin` (genkit.dev, "Writing plugins" > "Publishing a
  plugin"). `package.json` carries it, so the package is listed as soon as it is on npm.
- Awesome Genkit (`xavidop/awesome-genkit`, the community plugin list): branch `add-genkitx-grades` on the fork
  `mikemelen/awesome-genkit` adds one line under "JavaScript - Community > 4. Other Plugins". Open it after the
  first npm publish, so the package it names can be installed:
  ```sh
  gh pr create -R xavidop/awesome-genkit --head mikemelen:add-genkitx-grades --base main \
    --title "Add genkitx-grades (Grades.com reviews tools)" --body-file docs/awesome-genkit-pr.md
  ```
