# 站点内容

- 正文：`src/content/docs/`。frontmatter 保留 `title`、`description`、`sidebar.order`。侧栏由 `astro.config.mjs` 的 `sidebar` 按目录生成。
- 故障排查和碎片说明写到 `src/content/docs/blog/`。其余按规划放到 `src/content/docs/docs/`。
- 博客 frontmatter：`title`、`description`、`date`、`lastmod`、`tags`。不写 `categories`。
- 静态源文件：`public/`（favicon 等原样拷贝到站点根）。Logo 等需处理的资源：`src/assets/`。
- 站内链接：普通 Markdown 路径，如 `[标题](/docs/fundamentals/xxx/)`。
- 页面搬家默认不加 redirects，旧地址 404。
- 只改任务所需文件。不顺手改无关章节。
- 中间过程性内容不入库如：讨论、迁移校验脚本。
- 博客标签只能用固定词表，每篇「产品 + 1–2 个问题域」，最多 3 个。

  | 轴 | 词表 |
  | --- | --- |
  | 产品 | `keycloak` / `oauth2-proxy` / `openbao` / `active-directory` |
  | 问题域 | `auth` / `database` / `kubernetes` |

  产品标签按文章主题判定，不按提及判定：去掉该产品名后主题仍成立，就不打。`auth` 是宽口径，登录、登出、会话、OIDC 不再拆分。报错串、单个配置项、机制名、厂商特性名不建标签。

## title

- 每页必填、全站唯一。同时作为 H1 和侧栏名。页面 `<title>` 由站点追加 ` | IDaaS Book`，`title` 里不写站点名。首页可用 `IDaaS Book`。
- 一个主张。写出本页主术语；排障页写出错误串或症状。协议、产品、配置项、错误串保留原文。
- 不超过 40 字。先删「完全指南」「深度解读」「一页讲清楚」「全面对比」「详解」这类空壳后缀，不删检索用术语。
- 侧栏需要更短时，另写 `sidebar.label`，不把侧栏短名当成 `title`。
- 与正文一致。不写正文没有的范围、版本或结论。

## description

- 每页必填、全站唯一。不复述 `title`，不抄首页或站点 description。
- 一两句写清：本页回答什么，以及覆盖的边界、步骤或失败路径。
- 50–120 字。主术语出现一次即可。不堆同义词，不写营销句和空泛承诺。
- 与正文一致。摘要会被搜索和生成式引擎直接引用。

## 正文

- 开篇第一段给出可独立摘出的定义或结论，再展开。
- 术语首次出现写规范名；有通行缩写或英文名时一并给出。
- H2 能单独看懂。层级连续，不跳级。
- 断言写出版本、RFC、错误码、数字或一手出处链接。不编造统计和引文。
- 内链锚文本写目标页主题。图写 `alt`。
- 不为 SEO / GEO 堆关键词、同义反复或问答式空标题。
