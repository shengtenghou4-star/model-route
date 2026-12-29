# Model Route · 本地模型路由

[HF Space](https://huggingface.co/spaces/shengtenghou4/model-route) · **[Live demo · 在线体验](https://shengtenghou4-star.github.io/model-route/)** · [Download ZIP · 离线包](https://github.com/shengtenghou4-star/model-route/releases/download/v0.1.0-rc.1/model-route-v0.1.0-rc.1.zip) · [Feedback](https://github.com/shengtenghou4-star/model-route/issues)

Offline simulation. Switch models or remove a mock key to see where requests stop. Never enter secrets.

只模拟路由，不联网。选择模型或模拟缺少密钥，观察请求会在哪里停止。请勿输入密钥。

**v0.1.0-rc.1 · MIT** · Open `index.html` in a recent desktop browser. No installation, account or network needed for the page. 解压后双击 `index.html`，页面可离线使用。

![Model Route preview](preview.png)

## Walkthrough / 体验

The HTML is an offline simulator. Select a sample, disable its mock key and observe 503. Try an unknown prefix for 400 or a timeout for 504. Model names in the demo are fictional. The last 12 entries live in memory. Do not type credentials. `example.json` is a sample request shape.

### Optional local adapter

Only run `node server.js` if you want live forwarding. Use Node 22+ and supply a fresh random `ROUTE_TOKEN` (24–256 non-space printable ASCII characters) and at least one distinct provider key via a private environment. Never commit credentials. The local client must send `Authorization: Bearer <ROUTE_TOKEN>` with JSON to `POST http://127.0.0.1:8787/v1/chat/completions`. Use only on a trusted machine, without network exposure. No browser origins, streams, tools, media, retry, fallback or request logging. Input size ≤1 MiB. The adapter accepts a model and text messages with system, user or assistant roles. A false stream flag is optional.

|Case-sensitive prefix|Environment|Fixed destination|
|---|---|---|
|gpt-|OPENAI_API_KEY|https://api.openai.com/v1/chat/completions|
|MiniMax-|MINIMAX_API_KEY|https://api.minimax.io/v1/chat/completions|

Use a compatible chat model available to your account. Prefix matching does not check availability. The server sends prompts to that provider and may incur charges. Upstream errors are redacted (502), deadline 30 s (504). Tests inject a mock transport on loopback. No live API compatibility or usage cost has been verified.

网页仅做离线演示，请勿填入密钥。可选的 Node 适配器须单独启动，使用独立环境变量和本地鉴权，只支持非流式纯文本聊天。真实转发会将消息发给对应服务商，可能计费。仅用模拟上游测试，未实测付费服务。

## Privacy / 隐私

The page stores the selected language locally. The optional usage counter starts off. When enabled, daily counts for opens, actions and exports are kept for 30 UTC calendar days in this browser. Old buckets are pruned on the next read. Enabling counts the current visit. Disable to erase. Usage export contains only totals, version and product ID. No visitor identifiers or analytics server. Workspace contents stay in memory until reload unless you download a file. Browser storage restrictions can block local preferences. Hosting services may keep their own access logs.

页面在本机保存语言偏好。统计默认关闭，开启后仅在当前浏览器保存近 30 个 UTC 日的打开、操作、导出次数。关闭即清除。工作内容不会写入计数器，刷新前请按需导出。

## Build and test / 构建与测试

```sh
python build.py
node test.cjs
```

Python 3.10+, Node.js 22+. Standard libraries only. Edit `core.js`, `ui.js`, `style.css` or `locale.txt`, then rebuild. The tests use synthetic fixtures. For static hosting serve `index.html`. For a Hugging Face static Space, use `hf/README.md` as the Space root README and upload `index.html` alongside it.

Interface languages in translation order: 简体中文, 繁體中文, English, 日本語, 한국어, Español, Français, Deutsch, Português, Русский, العربية. Schema keys, error codes, model names and units remain stable.

