const routes = [
  {
    prefix: 'gpt-',
    provider: 'OpenAI',
    env: 'OPENAI_API_KEY',
    url: 'https://api.openai.com/v1/chat/completions',
  },
  {
    prefix: 'MiniMax-',
    provider: 'MiniMax',
    env: 'MINIMAX_API_KEY',
    url: 'https://api.minimax.io/v1/chat/completions',
  },
];
function plan(model, keys) {
  const target = routes.find(
    (r) =>
      typeof model === 'string' &&
      model.startsWith(r.prefix) &&
      /^[a-zA-Z0-9][\w.-]{0,95}$/.test(model.slice(r.prefix.length)),
  );
  if (!target) return { status: 400, code: 'UNKNOWN_MODEL' };
  if (!Object.hasOwn(keys, target.env) || !keys[target.env]?.trim())
    return { target, status: 503, code: 'MISSING_KEY' };
  return { target, status: 200, code: 'OK' };
}
function mock({ model, openai = true, minimax = true, timeout = false }) {
  const res = plan(model, {
    OPENAI_API_KEY: openai ? 'mock' : '',
    MINIMAX_API_KEY: minimax ? 'mock' : '',
  });
  if (res.status === 200 && timeout) return { ...res, status: 504, code: 'TIMEOUT' };
  return res;
}
if (typeof module !== 'undefined') module.exports = { plan, mock, routes };
