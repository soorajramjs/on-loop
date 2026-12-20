// One small helper for Inference Switchboard (OpenAI-compatible). Server only.
// Returns null when Switchboard isn't set up, is slow, or sends back something that isn't JSON.
export async function askJSON<T>(system: string, user: string, opts: { maxTokens?: number; timeout?: number; temperature?: number } = {}): Promise<T | null> {
  const url = process.env.SWITCHBOARD_URL, key = process.env.SWITCHBOARD_KEY;
  if (!url || !key) return null;
  try {
    const res = await fetch(url.replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'json', temperature: opts.temperature ?? .7, max_tokens: opts.maxTokens ?? 400,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      }),
      signal: AbortSignal.timeout(opts.timeout ?? 9000),
    });
    if (!res.ok) return null;
    const text: string = (await res.json()).choices?.[0]?.message?.content ?? '';
    return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as T;
  } catch { return null; }
}
