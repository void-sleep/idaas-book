# 站点内容

- 正文：`src/content/docs/`。frontmatter 保留 `title`、`description`、`sidebar.order`。侧栏由 `astro.config.mjs` 的 `sidebar` 按目录生成。
- 故障排查和碎片说明写到 `src/content/docs/blog/`。其余按规划放到 `src/content/docs/docs/`。
- 博客 frontmatter：`title`、`description`、`date`、`lastmod`、`tags`。不写 `categories`。
- 静态源文件：`public/`（favicon 等原样拷贝到站点根）。Logo 等需处理的资源：`src/assets/`。
- 站内链接：普通 Markdown 路径，如 `[标题](/docs/fundamentals/xxx/)`。
- 页面搬家默认不加 redirects，旧地址 404。
- 只改任务所需文件。不顺手改无关章节。
- 每句只陈述对象本身的一件事实。需要另一个对象时，只放链接。
- 中间过程性内容不入库如：讨论、迁移校验脚本。
- 博客标签只能用固定词表，每篇「产品 + 1–2 个问题域」，最多 3 个。

  | 轴 | 词表 |
  | --- | --- |
  | 产品 | `keycloak` / `oauth2-proxy` / `openbao` / `active-directory` / `authentik` / `casdoor` / `dex` / `pomerium` / `zitadel` / `logto` / `ory` / `hanko` / `supertokens` / `cas` / `istio` / `authelia` / `openfga` / `openldap` / `spire` |
  | 问题域 | `auth` / `database` / `kubernetes` |

  产品标签按文章主题判定，不按提及判定：去掉该产品名后主题仍成立，就不打。`auth` 是宽口径，登录、登出、会话、OIDC 不再拆分。报错串、单个配置项、机制名、厂商特性名不建标签。

## title

- 每页必填、全站唯一。同时作为 H1 和侧栏名。页面 `<title>` 由站点追加 ` | IDaaS Book`，`title` 里不写站点名。首页可用 `IDaaS Book`。
- 不超过 40 字。
- 侧栏需要更短时，另写 `sidebar.label`，不把侧栏短名当成 `title`。

## description

- 每页必填、全站唯一。不抄首页或站点 description。
- 50–120 字。
