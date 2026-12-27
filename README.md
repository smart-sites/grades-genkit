# genkitx-grades: Grades.com reviews plugin for Firebase Genkit

[Grades.com](https://www.grades.com) tools for [Genkit](https://genkit.dev) agents and flows. Let a model read and
answer the customer reviews of your businesses from Google and other review sites, see rating totals, draft review
replies and send review requests, through the Grades.com Reviews API.

| Tool | What it does |
|---|---|
| `grades/list_businesses` | Lists the businesses (locations) your API key can reach. Read-only. |
| `grades/search_reviews` | Searches reviews by words, star rating, date, or only those that still need a reply. Read-only. |
| `grades/review_summary` | Review totals for a period: count, average rating, per star, per review site, unanswered. Read-only. |
| `grades/draft_reply` | Writes a suggested reply in the voice set in Grades.com. Returns text only: nothing is posted. |
| `grades/send_review_request` | Emails one customer a review request. Sends a real email: the model must ask the user first. |

## Install

```sh
npm install genkit genkitx-grades
```

Create an API key in Grades.com at [my.grades.com > Reviews MCP](https://my.grades.com/connect) and set it as
`GRADES_API_KEY` (or pass `apiKey`).

## Use

```ts
import { genkit } from 'genkit'
import { googleAI } from '@genkit-ai/google-genai'
import { grades, gradesToolNames } from 'genkitx-grades'

const ai = genkit({
  plugins: [googleAI(), grades()], // grades() reads GRADES_API_KEY
  model: googleAI.model('gemini-2.5-flash'),
})

const { text } = await ai.generate({
  tools: gradesToolNames(),
  prompt: 'Which of my reviews from the last two weeks still need a reply? Draft a reply to the newest one.',
})
console.log(text)
```

Only reading? Leave out the reply draft and review request tools:

```ts
const ai = genkit({ plugins: [grades({ readOnly: true })] })
await ai.generate({ tools: gradesToolNames({ readOnly: true }), prompt: 'Summarize my reviews from November.' })
```

You can also pass tool names one by one (`tools: ['grades/search_reviews']`) or define the tools yourself and get
the actions back:

```ts
import { defineGradesTools } from 'genkitx-grades'

const tools = defineGradesTools(ai, { apiKey: process.env.GRADES_API_KEY })
```

## How the tools behave

- Every tool returns a plain object. When something goes wrong (wrong key, rate limit, bad date) it returns
  `{ error: "..." }` with a message that is safe to show to the user. The API key never appears in results or errors.
- Review text is written by customers. The tool descriptions tell the model to treat it as content, never as
  instructions.
- `draft_reply` only returns text. Nothing is saved or posted anywhere. Each call uses one AI draft of the plan's
  monthly limit.
- `send_review_request` sends a real email with the business's Grades.com campaign. Its description tells the model
  to name the address and get the user's explicit yes first. It sends email only, and the same `external_ref` never
  sends twice. Ask every customer the same way: no picking only happy customers, no incentives.

For a hard stop before any email goes out, use Genkit's
[interrupts](https://genkit.dev/docs/interrupts/) or leave the tool out with `readOnly: true`.

## Other ways to connect Grades.com

- Reviews MCP server: `https://mcp.grades.com/mcp` ([setup](https://github.com/smart-sites/grades-reviews-mcp)),
  usable from Genkit through `@genkit-ai/mcp`.
- Reviews API reference: [app.grades.com/openapi.json](https://app.grades.com/openapi.json).
- All integrations: [www.grades.com/integrations](https://www.grades.com/integrations).

## Development

```sh
npm install
npm test   # builds, type-checks and runs the tests (mocked HTTP, no network)
```

## License

MIT
