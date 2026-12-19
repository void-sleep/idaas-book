# IDaaS Book

中文 IDaaS / IAM 专业书籍：从身份基础与 OAuth、OIDC、SAML，写到单点登录、权限治理、安全与零信任落地。

[在线阅读](https://idaas.xlabs.club) · [English](./README.en.md)

[![Deploy](https://img.shields.io/github/actions/workflow/status/void-sleep/idaas-book/.github%2Fworkflows%2Fgh-pages.yml?label=deploy)](https://github.com/void-sleep/idaas-book/actions/workflows/gh-pages.yml)
[![License](https://img.shields.io/badge/License-CC%20BY--NC%204.0-blue)](https://creativecommons.org/licenses/by-nc/4.0/)

---

## 这是什么

身份系统要处理的不只是登录。账号从哪里来、认证和授权怎么分、多个系统如何单点登录、权限边界如何治理、审计和安全如何落地，都会在生产里单独出问题。

正文从身份与访问管理的基础写起，再讲 OAuth、OIDC、SAML 等协议为什么这样设计，然后是单点登录、多因素认证、联邦与审计，以及权限模型、安全实践和零信任。实现与实践单独成章，随领域扩充，不绑某一款产品。

## 为什么写这本书

身份领域的材料分散在协议文档、产品手册和排障记录里。这本书把基础、协议、能力和落地收成一条可读的主线，方便更快建立整体认识。

入门难在概念和边界：认证和授权、OAuth 和 OIDC、SSO 和联邦，容易混在一起。正文按问题拆开，并给出从哪一页开始读。

生产里反复出现的是选型、配置和排障。实现与实践、解决方案和博客记录常见方案与失败路径，用来少走弯路。

## 这本书写什么

- [阅读指南](https://idaas.xlabs.club/docs/)：各部分内容和阅读入口。
- [基础](https://idaas.xlabs.club/docs/fundamentals/)：IDaaS / IAM、认证与授权的区别、身份生命周期。
- [协议与标准](https://idaas.xlabs.club/docs/protocols/)：OAuth 2.0 / 2.1、OIDC、SAML、LDAP、SCIM、JWT，以及各自的安全边界。
- [核心能力](https://idaas.xlabs.club/docs/core-capabilities/)：单点登录、多因素认证与 Passkey、身份联邦、审计与合规。
- [实现与实践](https://idaas.xlabs.club/docs/implementation/)：开源方案、选型、网关与应用集成、生产部署。
- [Keycloak 实战](https://idaas.xlabs.club/docs/keycloak/)：部署、主题、管理 API、安全防护与排障。
- [高级主题](https://idaas.xlabs.club/docs/advanced-topics/)：RBAC / ABAC / ReBAC、会话、多租户、安全实践、零信任。
- [解决方案](https://idaas.xlabs.club/docs/solution-blogs/)：可复现的配置、验证与回滚笔记。
- [术语表](https://idaas.xlabs.club/docs/glossary/)：术语速查。
- [博客](https://idaas.xlabs.club/blog/)：排障与生产问题的短文。

## 贡献指南

欢迎指出技术错误、过时内容，或补充可复现的落地笔记。

[Issue](https://github.com/void-sleep/idaas-book/issues) · [Pull Request](https://github.com/void-sleep/idaas-book/pulls)

### 仓库结构

```text
.
├── astro.config.mjs          # 站点与侧栏
├── public/                   # 静态文件
├── src/
│   ├── assets/               # 需处理的资源
│   ├── content/docs/         # 正文
│   │   ├── index.md          # 首页
│   │   ├── blog/             # 博客
│   │   └── docs/             # 章节
│   ├── overrides/            # 组件覆盖
│   ├── plugins/
│   └── styles/
└── README.md
```

### 构建

站点随 `main` 部署。需要 Node.js 26 与 pnpm。

```bash
pnpm install
pnpm run dev      # http://localhost:4321
pnpm run build    # dist/
```

## 许可

正文：[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)。站点使用 [Astro](https://github.com/withastro/astro) 构建。
