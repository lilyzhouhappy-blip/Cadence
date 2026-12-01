# Cadence API（Cloudflare Worker）

App 只和这个代理通信，DeepSeek Key 只保存在服务端。

| 接口 | 说明 |
| --- | --- |
| `POST /v1/chat` | OpenAI 兼容的对话补全子集（messages / temperature / max_tokens / response_format） |
| `POST /v1/report` | AI 内容举报，写入 Workers 日志，可选转发到 Webhook |
| `GET /health` | 健康检查 |

内置防护：消息条数与总字数上限、`max_tokens` 上限、模型固定为服务端配置、按 IP 限流（30 次/分钟）、浏览器来源白名单（原生 App 不带 Origin，始终放行）。

## 部署

```bash
cd server
npm install
npx wrangler login
npx wrangler secret put DEEPSEEK_API_KEY        # 粘贴你的 DeepSeek Key
# 可选：举报转发到飞书/Slack/企业微信机器人
npx wrangler secret put REPORT_WEBHOOK_URL
npx wrangler deploy
```

部署后得到 `https://cadence-api.<你的子域>.workers.dev`，填到 App 的 `EXPO_PUBLIC_API_URL`（`.env.local` 和 `eas.json`）。

如果要上线 Web 版，把 Web 站点的域名加到 `wrangler.toml` 的 `ALLOWED_ORIGINS`。

如果你的 Cloudflare 套餐不支持 `[[ratelimits]]`，删掉那一段即可，会退回到单实例内存限流。

## 本地调试

```bash
echo 'DEEPSEEK_API_KEY=sk-...' > .dev.vars
npx wrangler dev          # http://localhost:8787
```

## 查看举报

```bash
npx wrangler tail          # 实时日志，搜索 content_report
```

或在 Cloudflare 控制台 → Workers → cadence-api → Logs 中查看。

## 国内访问

`workers.dev` 在中国大陆访问不稳定。面向国内用户时，建议把同样的逻辑部署到国内云函数（阿里云函数计算 / 腾讯云 SCF），或给 Worker 绑定已备案的自有域名。接口协议保持不变，App 只需要改 `EXPO_PUBLIC_API_URL`。
