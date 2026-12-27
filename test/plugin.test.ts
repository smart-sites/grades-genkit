import { genkit } from 'genkit'
import { toToolDefinition } from 'genkit/tool'
import { describe, expect, it } from 'vitest'
import { GradesClient, defineGradesTools, grades, gradesToolName, gradesToolNames } from '../src/index.js'
import { COMPANIES, COMPANY, KEY, REVIEWS, mockFetch } from './mock-fetch.js'

const ALL = [
  'grades/list_businesses',
  'grades/search_reviews',
  'grades/review_summary',
  'grades/draft_reply',
  'grades/send_review_request',
]

async function lookupTools(ai: ReturnType<typeof genkit>, names: string[]) {
  return Promise.all(names.map((name) => ai.registry.lookupAction(`/tool/${name}`)))
}

describe('tool names', () => {
  it('prefixes every tool with the plugin name', () => {
    expect(gradesToolName('search_reviews')).toBe('grades/search_reviews')
    expect(gradesToolNames()).toEqual(ALL)
    expect(gradesToolNames({ readOnly: true })).toEqual(ALL.slice(0, 3))
  })
})

describe('plugin', () => {
  it('registers the five tools with descriptions and input schemas', async () => {
    const { fetch } = mockFetch({ json: COMPANIES })
    const ai = genkit({ plugins: [grades({ apiKey: KEY, fetch })] })
    const actions = await lookupTools(ai, ALL)
    for (const action of actions) expect(action).toBeTruthy()
    const send = actions[4]!
    expect(send.__action.description).toMatch(/real email/)
    expect(send.__action.description).toMatch(/explicitly confirmed/)
    expect(actions[3]!.__action.description).toMatch(/nothing is saved or posted/)
    const schema = toToolDefinition(send).inputSchema as { required?: string[]; properties?: Record<string, unknown> }
    expect(schema.required).toEqual(['company', 'email'])
    expect(Object.keys(schema.properties ?? {})).toContain('external_ref')
  })

  it('leaves out the draft and send tools when read-only', async () => {
    const { fetch } = mockFetch({ json: COMPANIES })
    const ai = genkit({ plugins: [grades({ apiKey: KEY, fetch, readOnly: true })] })
    const actions = await lookupTools(ai, ALL)
    expect(actions.slice(0, 3).every(Boolean)).toBe(true)
    expect(actions.slice(3).some(Boolean)).toBe(false)
  })

  it('calls the Grades.com API with the key and returns plain objects', async () => {
    const { fetch, calls } = mockFetch({ json: REVIEWS })
    const ai = genkit({ plugins: [grades({ apiKey: KEY, fetch })] })
    const [search] = await lookupTools(ai, ['grades/search_reviews'])
    const result = await search!({ company: COMPANY, needs_reply: true, max_rating: 2 })
    expect(result.count).toBe(1)
    expect(result.reviews[0].site).toBe('Google')
    expect(calls).toHaveLength(1)
    expect(calls[0]!.url.pathname).toBe(`/api/v1/companies/${COMPANY}/reviews`)
    expect(calls[0]!.url.searchParams.get('needs_reply')).toBe('true')
    expect(calls[0]!.url.searchParams.get('max_rating')).toBe('2')
    expect(calls[0]!.headers.Authorization).toBe(`Bearer ${KEY}`)
    expect(calls[0]!.headers['User-Agent']).toMatch(/^genkitx-grades\//)
  })

  it('returns errors as { error } without the key', async () => {
    const { fetch } = mockFetch({ status: 401, json: { title: 'Unauthenticated.' } })
    const ai = genkit({ plugins: [grades({ apiKey: KEY, fetch })] })
    const [list] = await lookupTools(ai, ['grades/list_businesses'])
    const result = await list!({})
    expect(result).toEqual({ error: 'Unauthenticated. (Grades.com, error 401)' })
    expect(JSON.stringify(result)).not.toContain(KEY)
  })

  it('reads GRADES_API_KEY when no key is given', async () => {
    const previous = process.env.GRADES_API_KEY
    process.env.GRADES_API_KEY = KEY
    try {
      const { fetch, calls } = mockFetch({ json: COMPANIES })
      const ai = genkit({ plugins: [grades({ fetch })] })
      const [list] = await lookupTools(ai, ['grades/list_businesses'])
      const result = await list!({})
      expect(result.count).toBe(1)
      expect(calls[0]!.headers.Authorization).toBe(`Bearer ${KEY}`)
    } finally {
      if (previous === undefined) delete process.env.GRADES_API_KEY
      else process.env.GRADES_API_KEY = previous
    }
  })
})

describe('defineGradesTools', () => {
  it('returns tool actions that share one client', async () => {
    const { fetch, calls } = mockFetch({ json: COMPANIES })
    const client = new GradesClient({ apiKey: KEY, fetch })
    const ai = genkit({})
    const tools = defineGradesTools(ai, { client, readOnly: true })
    expect(tools.map((t) => t.__action.name)).toEqual(ALL.slice(0, 3))
    const result = await tools[0]!({})
    expect(result.businesses[0]).toEqual({
      id: COMPANY,
      name: 'Sample Dental',
      location: 'Downtown',
      city: 'Paramus',
      website: 'https://example.com',
    })
    expect(calls).toHaveLength(1)
  })
})

describe('generate', () => {
  it('lets a model call a Grades.com tool and read the result', async () => {
    const { fetch, calls } = mockFetch({ json: COMPANIES })
    const ai = genkit({ plugins: [grades({ apiKey: KEY, fetch })] })
    let turn = 0
    let toolOutput: unknown
    const model = ai.defineModel({ name: 'fake/model', supports: { tools: true } }, async (request) => {
      turn += 1
      if (turn === 1) {
        // Genkit sends the short name to the model and maps the call back to grades/list_businesses.
        expect(request.tools?.map((t) => t.name)).toEqual(['list_businesses'])
        return {
          message: {
            role: 'model',
            content: [{ toolRequest: { name: 'list_businesses', ref: '1', input: {} } }],
          },
          finishReason: 'stop',
        }
      }
      const last = request.messages[request.messages.length - 1]!
      toolOutput = last.content.find((part) => part.toolResponse)?.toolResponse?.output
      return { message: { role: 'model', content: [{ text: 'You have one business.' }] }, finishReason: 'stop' }
    })
    const response = await ai.generate({
      model,
      tools: [gradesToolName('list_businesses')],
      prompt: 'How many businesses do I have?',
    })
    expect(response.text).toBe('You have one business.')
    expect(toolOutput).toMatchObject({ count: 1 })
    expect(calls).toHaveLength(1)
  })
})
