'use strict';
const http = require('node:http');
const { plan } = require('./core.js');
const limit = 1024 * 1024;
function create(env, transport = fetch, ms = 30000) {
  const secret = env.ROUTE_TOKEN;
  if (!secret || !/^[!-~]{24,256}$/.test(secret))
    throw Error('Set a unique ROUTE_TOKEN (24–256 printable non-space ASCII characters)');
  const keys = [env.OPENAI_API_KEY, env.MINIMAX_API_KEY]
    .filter((k) => k?.trim())
    .map((k) => k.trim());
  if (new Set([secret, ...keys]).size !== keys.length + 1)
    throw Error('Use distinct credentials');
  return http.createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
    const reply = (status, body) => {
      if (res.destroyed) return;
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(JSON.stringify(body));
    };
    const fail = (status, error) => reply(status, { error });
    if (req.headers.origin || req.headers.authorization !== 'Bearer ' + secret)
      return fail(403, 'FORBIDDEN');
    if (req.method !== 'POST' || req.url !== '/v1/chat/completions')
      return fail(404, 'NOT_FOUND');
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''))
      return fail(415, 'JSON_ONLY');
    let body;
    try {
      let size = 0,
        parts = [];
      for await (const part of req) {
        if ((size += part.length) > limit) return fail(413, 'TOO_LARGE');
        parts.push(part);
      }
      body = JSON.parse(Buffer.concat(parts).toString());
    } catch {
      return fail(400, 'INVALID_JSON');
    }
    if (
      !Array.isArray(body?.messages) ||
      !body.messages.length ||
      body.stream ||
      body.messages.some(
        (m) =>
          !['assistant', 'user', 'system'].includes(m?.role) || typeof m.content !== 'string',
      ) ||
      Object.keys(body).some((k) => !['model', 'messages', 'stream'].includes(k))
    )
      return fail(400, 'UNSUPPORTED_INPUT');
    const { status, target, code } = plan(body.model, env);
    if (status !== 200) return fail(status, code);
    const signal = AbortSignal.timeout(ms);
    try {
      const upstream = await transport(target.url, {
        method: 'POST',
        redirect: 'error',
        signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + env[target.env].trim(),
        },
        body: JSON.stringify({
          model: body.model,
          messages: body.messages.map(({ role, content }) => ({ role, content })),
          stream: false,
        }),
      });
      if (!upstream.ok) {
        await upstream.body?.cancel();
        return fail(502, 'UPSTREAM_ERROR');
      }
      let size = 0,
        parts = [];
      for await (const part of upstream.body) {
        if ((size += part.length) > limit * 4) return fail(502, 'UPSTREAM_SIZE');
        parts.push(part);
      }
      const result = JSON.parse(Buffer.concat(parts).toString());
      if (!Array.isArray(result?.choices)) return fail(502, 'UPSTREAM_FORMAT');
      reply(200, result);
    } catch {
      return fail(signal.aborted ? 504 : 502, signal.aborted ? 'TIMEOUT' : 'UPSTREAM_ERROR');
    }
  });
}
if (require.main === module) create(process.env).listen(8787, '127.0.0.1');
module.exports = { create };
