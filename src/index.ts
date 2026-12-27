/**
 * Grades.com reviews plugin for Firebase Genkit: search reviews, summaries, reply drafts, review requests.
 *
 * @example
 * ```ts
 * import { genkit } from 'genkit'
 * import { grades, gradesToolNames } from 'genkitx-grades'
 *
 * const ai = genkit({ plugins: [grades()] }) // reads GRADES_API_KEY
 * const { text } = await ai.generate({
 *   model,
 *   tools: gradesToolNames(),
 *   prompt: 'Which of my reviews from last week still need a reply?',
 * })
 * ```
 */
import type { Genkit, ToolAction } from 'genkit'
import { genkitPlugin, type GenkitPlugin } from 'genkit/plugin'
import { GradesClient, type GradesClientOptions } from './client.js'
import {
  DESCRIPTIONS,
  READ_ONLY_TOOL_NAMES,
  TOOL_NAMES,
  draftReplySchema,
  listBusinessesSchema,
  reviewSummarySchema,
  searchReviewsSchema,
  sendReviewRequestSchema,
  type GradesToolName,
} from './schemas.js'

export { GradesClient, GradesError, KEY_MESSAGE, BASE_URL } from './client.js'
export type {
  Business,
  DraftReplyArgs,
  ErrorResult,
  GradesClientOptions,
  Review,
  ReviewSummaryArgs,
  SearchReviewsArgs,
  SendReviewRequestArgs,
} from './client.js'
export { DESCRIPTIONS, READ_ONLY_TOOL_NAMES, TOOL_NAMES } from './schemas.js'
export type { GradesToolName } from './schemas.js'

export const VERSION = '0.1.0'
const USER_AGENT = `genkitx-grades/${VERSION}`

/** Plugin name, and the prefix of every tool name: `grades/search_reviews`. */
export const PLUGIN_NAME = 'grades'

export interface GradesPluginOptions extends GradesClientOptions {
  /** An existing client to share. When set, `apiKey`, `fetch`, `timeoutMs` and `userAgent` are ignored. */
  client?: GradesClient
  /** True to leave out draft_reply and send_review_request (no AI drafts, no emails). */
  readOnly?: boolean
}

/** The registered name of a Grades.com tool, such as `grades/search_reviews`. */
export function gradesToolName(name: GradesToolName): string {
  return `${PLUGIN_NAME}/${name}`
}

/**
 * The names to pass as `tools` to `ai.generate()` or a prompt: all five, or the three that only read
 * with `{ readOnly: true }`.
 */
export function gradesToolNames(options: { readOnly?: boolean } = {}): string[] {
  return (options.readOnly ? READ_ONLY_TOOL_NAMES : TOOL_NAMES).map(gradesToolName)
}

function makeClient(options: GradesPluginOptions): GradesClient {
  return options.client ?? new GradesClient({ userAgent: USER_AGENT, ...options })
}

/**
 * Defines the Grades.com tools on a Genkit instance and returns them. Use this instead of the plugin
 * when you want the tool actions themselves (for example to pass them to `ai.generate({ tools })`).
 *
 * Every tool resolves to a plain object; when something goes wrong, to `{ error }` with a message that
 * is safe to show to the user (it never contains the API key).
 */
export function defineGradesTools(ai: Genkit, options: GradesPluginOptions = {}): ToolAction[] {
  const client = makeClient(options)
  const tools: ToolAction[] = [
    ai.defineTool(
      {
        name: gradesToolName('list_businesses'),
        description: DESCRIPTIONS.list_businesses,
        inputSchema: listBusinessesSchema,
      },
      async () => client.listBusinesses(),
    ),
    ai.defineTool(
      {
        name: gradesToolName('search_reviews'),
        description: DESCRIPTIONS.search_reviews,
        inputSchema: searchReviewsSchema,
      },
      async (input) => client.searchReviews(input),
    ),
    ai.defineTool(
      {
        name: gradesToolName('review_summary'),
        description: DESCRIPTIONS.review_summary,
        inputSchema: reviewSummarySchema,
      },
      async (input) => client.reviewSummary(input),
    ),
  ]
  if (!options.readOnly) {
    tools.push(
      ai.defineTool(
        {
          name: gradesToolName('draft_reply'),
          description: DESCRIPTIONS.draft_reply,
          inputSchema: draftReplySchema,
        },
        async (input) => client.draftReply(input),
      ),
      ai.defineTool(
        {
          name: gradesToolName('send_review_request'),
          description: DESCRIPTIONS.send_review_request,
          inputSchema: sendReviewRequestSchema,
        },
        async (input) => client.sendReviewRequest(input),
      ),
    )
  }
  return tools
}

/**
 * The Grades.com Genkit plugin. Registers `grades/list_businesses`, `grades/search_reviews`,
 * `grades/review_summary`, `grades/draft_reply` and `grades/send_review_request` (only the first three
 * with `readOnly: true`). The API key comes from `apiKey` or the `GRADES_API_KEY` environment variable;
 * create one at https://my.grades.com/connect.
 */
export function grades(options: GradesPluginOptions = {}): GenkitPlugin {
  return genkitPlugin(PLUGIN_NAME, async (ai: Genkit) => {
    defineGradesTools(ai, options)
  })
}

export default grades
