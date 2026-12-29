let inputs = { model: 'gpt-demo', openai: true, minimax: true, timeout: false },
  history = [];
function render() {
  const { model } = inputs,
    { status, code, target } = mock(inputs);
  $main.innerHTML =
    head() +
    '<div class="grid"><article><h2>' +
    L('request') +
    '</h2><div class="actions">' +
    ['gpt-demo', 'MiniMax-demo', 'other'].map((v, i) => btn('preset' + i, v)).join('') +
    '</div><label>model<br><input id="model" dir="ltr" maxlength="120" value="' +
    E(model) +
    '"></label>' +
    ['openai', 'minimax', 'timeout']
      .map(
        (k, i) =>
          '<label><input type="checkbox" id="' +
          k +
          '" ' +
          (inputs[k] ? 'checked' : '') +
          '>' +
          (i === 2 ? L('timeout') : routes[i].provider + ' · ' + L('key')) +
          '</label>',
      )
      .join('') +
    '<div class="actions">' +
    btn('run', L('run'), 'primary') +
    btn('reset', L('reset')) +
    '</div></article><article id="out"><div class="row"><h2>' +
    L('result') +
    '</h2>' +
    chip(status + ' · ' + code, status === 200 ? 'good' : 'bad') +
    '</div><p>' +
    L(code) +
    '</p><div class="row"><code dir="ltr">POST /v1/chat/completions</code></div>' +
    routes
      .map(
        (r) =>
          '<div class="row"><b>' +
          (target === r ? '→ ' : '· ') +
          r.provider +
          '</b>' +
          chip(
            target === r ? (status === 200 ? L('ok') : L('fail')) : '—',
            target === r ? (status === 200 ? 'good' : 'bad') : '',
          ) +
          '<code>' +
          r.env +
          '</code></div>',
      )
      .join('') +
    '<div class="row"><b>' +
    L('log') +
    '</b>' +
    btn('export', L('export') + ' JSON') +
    '</div>' +
    history
      .map(
        (r) =>
          '<div><code>' + E(r.model) + ' → ' + r.provider + ' / ' + r.status + '</code></div>',
      )
      .join('') +
    '</article></div>';
  function send() {
    const r = mock(inputs);
    history.unshift({
      model: inputs.model,
      provider: r.target?.provider || '—',
      status: r.status,
      code: r.code,
    });
    history.length = Math.min(12, history.length);
    count();
    render();
  }
  ['gpt-demo', 'MiniMax-demo', 'other'].forEach((v, i) =>
    bind('preset' + i, () => {
      inputs.model = v;
      send();
    }),
  );
  $('#model').oninput = (e) => {
    inputs.model = e.target.value;
    $('#out').textContent = L('edit');
  };
  for (const k of ['timeout', 'openai', 'minimax'])
    $('#' + k).onchange = (e) => {
      inputs[k] = e.target.checked;
      send();
    };
  bind('run', send);
  bind('reset', () => {
    inputs = { model: 'gpt-demo', openai: true, minimax: true, timeout: false };
    history = [];
    render();
  });
  bind('export', () =>
    saveJSON({
      mode: 'mock',
      current: { model, status, code, provider: target?.provider || null },
      history,
    }),
  );
}
