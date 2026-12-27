## Review the Contributing Guidelines

Before submitting a pull request, verify it meets all requirements in the [Contributing Guidelines](https://github.com/tomhuang12/awesome-k8s-resources/blob/master/contributing.md).

## Describe The changes

This change is a:
[] Bug fix
[x] New awesome stuff
[] Documentation update
[] Other

Adds `genkitx-grades` under **JavaScript - Community > 4. Other Plugins**, at the bottom of the list as CONTRIBUTING asks.

`genkitx-grades` is a Genkit plugin for [Grades.com](https://www.grades.com) reviews. `genkit({ plugins: [grades()] })` registers five tools: `grades/list_businesses`, `grades/search_reviews`, `grades/review_summary`, `grades/draft_reply` (returns text only, nothing is posted) and `grades/send_review_request` (sends a real email, so its description tells the model to get the user's explicit yes first). `gradesToolNames()` returns the names to pass as `tools`, and `readOnly: true` leaves out the two write tools.

- Source and README: https://github.com/smart-sites/grades-genkit (MIT)
- npm: https://www.npmjs.com/package/genkitx-grades (keyword `genkit-plugin`)

Tested with genkit 1.45.0 and 1.0.4 on Node 24: 42 tests on mocked HTTP, including an `ai.generate()` run with a test model that calls a Grades.com tool and reads its result.

Disclosure: I work on Grades.com.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
