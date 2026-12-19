---
title: "实现与实践"
description: "本部分列出已有实现页：市场分层、开源身份软件定位、集成模式，以及以 Keycloak 为例的 Kubernetes 生产部署。"
sidebar:
  order: 40
  collapsed: true
---

先看交付形态，再进具体软件。市场怎么分成托管与自建，见 [IDaaS 市场先分成托管服务与开源自建](/docs/implementation/other-idaas-solutions/)。已经决定自建之后怎么按职责选型，见 [开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。

现有产品页：

- [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)
- [CAS 用服务票据做 Web SSO，不签发 ID Token](/docs/implementation/cas-apereo/)
- [Dex 把上游身份转成 OIDC，不接管用户库](/docs/implementation/dex-identity/)
- [Authentik 用 Flow 编排认证，本身不是反代网关](/docs/implementation/authentik-deep-dive/)
- [Casdoor 用 AI-First 架构做开源 IAM](/docs/implementation/casdoor-deep-dive/)
- [Zitadel 是事件驱动、多租户原生的开源 IAM](/docs/implementation/zitadel-deep-dive/)
- [Logto — 面向 SaaS 和 AI 应用的现代开源身份基础设施](/docs/implementation/logto-deep-dive/)
- [Ory 开源身份栈深度解析 — Hydra、Kratos、Keto 云原生 IAM 架构](/docs/implementation/ory-deep-dive/)
- [Pomerium 深度介绍 — 开源版身份感知代理与代理认证实践](/docs/implementation/pomerium-deep-dive/)
- [IAM 网关 oauth2-proxy 深度介绍](/docs/implementation/oauth2-proxy-deep-dive/)
- [SuperTokens — 开发者友好的开源用户认证与会话管理](/docs/implementation/supertokens-deep-dive/)
- [Hanko 以 Passkey 为先做开源认证](/docs/implementation/hanko-deep-dive/)
- [OpenBao 是身份驱动的密钥管理与加密引擎](/docs/implementation/openbao-deep-dive/)

集成见 [IDaaS 集成模式与实践 — 网关、BFF 与 Sidecar 架构模式](/docs/implementation/integration-patterns/)。生产部署见 [Kubernetes 生产部署：以 Keycloak 为例](/docs/implementation/kubernetes-production/)。架构决策见 [IAM 架构设计指南 — 从单体到零信任的演进](/docs/advanced-topics/iam-architecture-design/)。可复现的配置与失败路径见[解决方案](/docs/solution-blogs/)。

本页只列已有入口，不展开各软件的配置步骤。

## 本页停在哪

本页只列已有入口，不展开各软件的配置步骤。下一页读 [IDaaS 市场先分成托管服务与开源自建](/docs/implementation/other-idaas-solutions/)。
