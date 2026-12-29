const a = require('node:assert/strict'),
  { create } = require('./server'),
  { mock } = require('./core');
async function test() {
  const env = {
      ROUTE_TOKEN: 'x'.repeat(30),
      OPENAI_API_KEY: 'example-a',
      MINIMAX_API_KEY: 'example-b',
    },
    calls = [];
  a.throws(() => create({}));
  a.throws(() => create({ ...env, MINIMAX_API_KEY: 'example-a' }));
  const server = create(
    env,
    async (url, options) => {
      calls.push({ url, options });
      if (JSON.parse(options.body).model === 'gpt-delay')
        await new Promise((resolve, reject) => options.signal.addEventListener('abort', reject));
      return Response.json({ choices: [] });
    },
    100,
  );
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  async function post(model, extra = {}, headers = {}) {
    return (
      await fetch('http://127.0.0.1:' + server.address().port + '/v1/chat/completions', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: 'Bearer ' + env.ROUTE_TOKEN,
          cookie: 'fake',
          'x-key': 'fake',
          ...headers,
        },
        body: JSON.stringify({ model, messages: [{ role: 'user', content: 'hello' }], ...extra }),
      })
    ).status;
  }
  try {
    a.equal(await post('gpt-demo', {}, { authorization: 'invalid' }), 403);
    a.equal(await post('gpt-demo', { stream: true }), 400);
    a.equal(await post('other'), 400);
    a.equal(await post('gpt-demo'), 200);
    a.equal(await post('MiniMax-demo'), 200);
    delete env.MINIMAX_API_KEY;
    a.equal(await post('MiniMax-demo'), 503);
    a.equal(calls.length, 2);
    for (const [i, { url, options }] of calls.entries()) {
      a.equal(new URL(url).hostname, i ? 'api.minimax.io' : 'api.openai.com');
      a.deepEqual(options.headers, {
        'Content-Type': 'application/json',
        Authorization: i ? 'Bearer example-b' : 'Bearer example-a',
      });
      a.equal(options.redirect, 'error');
    }
    a.equal(await post('gpt-delay'), 504);
    a.equal(mock({ model: 'gpt-demo', openai: false }).status, 503);
  } finally {
    server.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
