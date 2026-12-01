# 上架清单

代码层面的上架要求已经在项目里完成。下面是**必须由你本人完成**的事项，按顺序做即可。

## 1. 替换占位信息

| 位置 | 需要改的内容 |
| --- | --- |
| `app.json` → `ios.bundleIdentifier` / `android.package` | 当前为 `com.zmxzoe.cadence`。改成你自己的反向域名，**上架后不可更改** |
| `eas.json` → `EXPO_PUBLIC_API_URL` | 部署好的 Worker 地址 |
| `eas.json` → `EXPO_PUBLIC_SUPPORT_EMAIL` | 真实客服邮箱（隐私政策、反馈、举报兜底都会用到） |
| `eas.json` → `EXPO_PUBLIC_PRIVACY_URL` / `EXPO_PUBLIC_TERMS_URL` | 托管后的隐私政策、用户协议网址 |
| `src/legal/content.ts`、`docs/*.md` | 把【开发者/公司名称】替换成你的主体名称 |
| `assets/` | 已换成 Cadence 品牌占位图标（蓝底声波）。有正式设计稿就直接替换同名文件（icon 1024×1024 无透明） |

## 2. 部署后端

按 [server/README.md](../server/README.md) 部署 Worker，用真机跑通一遍"生成课程 → 播放 → 提问 → 测验"。

## 3. 托管隐私政策和用户协议

两家商店都要求提供可公开访问的隐私政策网址。可以直接把 `docs/privacy-policy.md`、`docs/terms-of-use.md` 发布到 GitHub Pages、Notion 公开页或自己的网站。

## 4. 构建

```bash
npm i -g eas-cli && eas login
eas init
eas build -p ios --profile production
eas build -p android --profile production
```

`production` 配置已开启版本号自增（`autoIncrement`）。

## 5. App Store（iOS）

- [ ] Apple Developer Program 会员（年费 99 美元）
- [ ] App Store Connect 新建 App，Bundle ID 与 `app.json` 一致
- [ ] 分类：教育（Education）；年龄分级问卷按实际填写（无用户间交流、无成人内容，AI 生成内容需如实勾选）
- [ ] **App 隐私**问卷：
  - 收集的数据：**用户内容 → 其他用户内容**（主题、提问文字），用途"App 功能"，**不与用户身份关联**，**不用于追踪**
  - 其余类别均选"不收集"
  - 项目里已配置 `PrivacyInfo`（`app.json` → `ios.privacyManifests`），与以上答案一致
- [ ] 出口合规：已在 `app.json` 声明不使用非豁免加密（`usesNonExemptEncryption: false`）
- [ ] 截图：6.7"（1290×2796）和 6.5"（1242×2688）各 3–10 张；如果勾选了支持 iPad，还需要 12.9" iPad 截图（不想做 iPad 截图可把 `supportsTablet` 改为 `false`）
- [ ] 审核备注（建议原文粘贴）：
  > No account or login is required. Course generation uses our AI backend and needs an internet connection; a bundled sample course ("LinkedIn Ads, Plainly") works offline. Audio is produced on-device with the system text-to-speech engine. Users can report AI content from the player menu (•••) → Report content.
- [ ] **中国大陆区**：上架中国区需要提供 ICP 备案号；带生成式 AI 功能的 App 还可能被要求提供大模型备案/登记信息。准备好之前，可先在"价格与销售范围"中不勾选中国大陆。

## 6. Google Play（Android）

- [ ] Play Console 开发者账号（一次性 25 美元）；个人新账号需要先完成"封闭测试：至少 12 名测试者连续 14 天"才能申请正式发布
- [ ] **数据安全**表单：
  - 收集数据：是 → **App 活动 → 其他用户生成的内容**；用途"应用功能"；**非必须**；**传输加密**：是
  - 不共享给第三方用于广告；数据不与身份关联
  - 用户可删除数据：是（应用内"清除全部数据"，且数据仅存设备）
- [ ] **AI 生成内容政策**：应用内已提供举报入口（播放页 ••• → 举报内容），符合 Google Play 生成式 AI 应用要求
- [ ] 内容分级问卷、目标受众（建议 13+ 或 18+）
- [ ] 截图、512×512 图标、1024×500 宣传图

## 7. 国内安卓应用商店（华为 / 小米 / OPPO / vivo / 应用宝）

国内商店的资质要求通常比海外严格，常见要求如下，具体以各商店最新规则为准：

- [ ] 企业或个体工商户开发者认证（多数商店不再接受个人上架 AI 类应用）
- [ ] **APP 备案**（工信部 ICP 备案，App 名称需与备案一致）
- [ ] 软件著作权证书（多数商店要求）
- [ ] 生成式人工智能服务相关：调用已备案大模型（如 DeepSeek）的应用，一般需要在属地网信部门完成**生成式 AI 服务登记**，并在应用内显著位置标识 AI 生成内容（项目里已在生成页、播放页、协议中标注）
- [ ] 首次启动隐私弹窗：当前引导页最后一屏"同意并开始"已包含协议与隐私政策链接，未同意前不会发起任何网络请求；如商店要求独立弹窗样式，可在此基础上调整
- [ ] 后端：`workers.dev` 在大陆访问不稳定，建议部署到国内云函数并使用已备案域名（见 server/README.md）

## 8. 发布后

- `npx wrangler tail` 关注举报（`content_report`）和上游错误（`upstream_error`）
- 在 DeepSeek 控制台设置用量告警
- 版本更新：改 `app.json` 的 `version`，再 `eas build` + `eas submit`
