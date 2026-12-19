---
title: "实现与实践"
description: "IDaaS 开源平台深度解析与实践指南：Keycloak、CAS、Dex 等方案对比、集成模式与生产部署"
sidebar:
  order: 40
  collapsed: true
---


本部分按方案层组织：先比较适用场景，再进入具体产品。现有产品页包括 Keycloak、CAS、Dex、Authentik、Casdoor、Zitadel、Logto、Pomerium、Ory、SuperTokens、Hanko、OpenBao 和 oauth2-proxy。集成模式覆盖网关、BFF 与 Sidecar。生产部署以 Keycloak 在 Kubernetes 上的做法为例，数据库、反向代理、健康检查和高可用这些约束不限于这一款产品。可复现的配置与失败路径见[解决方案](/docs/solution-blogs/)。

> 如果你正在做 IAM 架构选型，建议先阅读 [IAM 架构设计指南](/docs/advanced-topics/iam-architecture-design/)——从中心化到零信任的完整架构决策树，以及 [开源 IAM 对比与选型指南](/docs/advanced-topics/opensource-iam-comparison/)——Keycloak vs Casdoor vs Zitadel vs Authentik 决策框架与场景推荐，再回来看具体产品对比，效果更好。
