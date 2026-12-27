// Single place where the app talks to OpenAI. Every AI feature (chat, voice replies,
// trip planning, fare distance, Tamil transcript clean-up) goes through here so the
// model name is changed in ONE line.
export const AI_MODEL = 'gpt-5.4-mini';

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

export function makeAI(apiKey) {
  async function post(body, timeoutMs = 60000) {
    if (!apiKey) throw new Error('OPENAI_API_KEY secret is missing');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(OPENAI_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
        body: JSON.stringify({ model: AI_MODEL, ...body }),
        signal: ctrl.signal
      });
      if (!res.ok) {
        const errText = await res.text();
        const err = new Error('OpenAI request failed (' + res.status + '): ' + errText.slice(0, 300));
        err.status = res.status;
        throw err;
      }
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  // Try with a fast "low reasoning" setting first. If the model rejects that option,
  // quietly retry without it so the app never breaks because of one optional setting.
  async function call(body, timeoutMs) {
    try {
      return await post({ reasoning_effort: 'low', ...body }, timeoutMs);
    } catch (e) {
      if (e && e.status === 400 && /reasoning_effort|unsupported|unknown/i.test(String(e.message))) {
        return await post(body, timeoutMs);
      }
      throw e;
    }
  }

  return {
    // Plain text answer.
    async text(messages, timeoutMs = 45000) {
      const data = await call({ messages }, timeoutMs);
      const msg = data.choices && data.choices[0] && data.choices[0].message;
      return (msg && msg.content) || '';
    },

    // Strictly-structured JSON answer.
    async json(messages, name, schema, timeoutMs = 90000) {
      const data = await call({
        messages,
        response_format: { type: 'json_schema', json_schema: { name, strict: true, schema } }
      }, timeoutMs);
      const msg = data.choices && data.choices[0] && data.choices[0].message;
      const raw = (msg && msg.content) || '';
      return JSON.parse(raw);
    },

    // Chat that may call tools. Returns the full assistant message.
    async chat(messages, tools, timeoutMs = 60000) {
      const data = await call({ messages, tools, tool_choice: 'auto' }, timeoutMs);
      return (data.choices && data.choices[0] && data.choices[0].message) || { content: '' };
    }
  };
}