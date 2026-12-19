---
title: "阅读指南"
description: "本页是阅读入口：适合谁读、各部分写什么，以及按角色从哪一页开始。核心能力含密码策略、MFA 与 Passkey 边界。"
sidebar:
  order: 1
---

左侧导航按「基础 → 协议 → 能力 → 实践 → 高级」排列。术语见[术语表](/docs/glossary/)，落地笔记见[解决方案](/docs/solution-blogs/)。技术错误和过时内容见[勘误](/docs/errata/)。

## 适合谁读

- IDaaS / IAM 初学者：建立身份领域的知识体系。
- 后端与平台工程师：接入 SSO、OAuth、OIDC，需要协议细节。
- 权限治理：划清认证与授权，选定授权模型，落地最小权限并留下审计。
- 机器身份：服务间调用、服务账号和密钥。能力边界见 [机器身份证明非人客户端是谁，不是人的登录](/docs/core-capabilities/machine-identity/)。
- 架构师与技术负责人：做身份平台选型、生产部署与合规决策。
- 安全工程师：关注零信任、MFA、授权模型与审计。
- 运维 / SRE：部署、扩展和排障。

## 各部分

| 部分 | 内容 |
|------|------|
| [基础](/docs/fundamentals/) | IDaaS / IAM、认证与授权、身份生命周期 |
| [协议与标准](/docs/protocols/) | OAuth 2.0 / 2.1、OIDC、SAML、LDAP、SCIM、JWT |
| [核心能力](/docs/core-capabilities/) | 单点登录、密码策略、多因素认证、联邦、审计 |
| [实现与实践](/docs/implementation/) | 市场分层、开源身份软件定位、集成模式、生产部署 |
| [Keycloak 实战](/docs/keycloak/) | 部署、主题、安全、排障 |
| [解决方案](/docs/solution-blogs/) | 可复现的配置与失败路径 |
| [高级主题](/docs/advanced-topics/) | 授权模型、安全、多租户、零信任 |

## 按角色阅读

| 角色 | 从这里开始 |
|------|------------|
| 初学者 | [基础](/docs/fundamentals/) → [协议与标准](/docs/protocols/) → [核心能力](/docs/core-capabilities/) |
| 后端 / 平台工程师 | [OAuth 2.0](/docs/protocols/oauth2-deep-dive/) → [OIDC](/docs/protocols/openid-connect/) → [SSO](/docs/core-capabilities/sso-single-sign-on/) → [集成模式](/docs/implementation/integration-patterns/) |
| 权限治理 | [认证与授权](/docs/fundamentals/authentication-vs-authorization/) → [授权模型](/docs/advanced-topics/authorization-models/) → [最小权限](/docs/solution-blogs/iam-least-privilege-guide/) → [Keycloak 细粒度权限](/docs/solution-blogs/keycloak-fine-grained-authz/) → [审计](/docs/core-capabilities/audit-and-compliance/) |
| 机器身份 | [机器身份证明非人客户端是谁，不是人的登录](/docs/core-capabilities/machine-identity/) → [OAuth 2.0](/docs/protocols/oauth2-deep-dive/) → [协议选型](/docs/advanced-topics/iam-protocol-selection-guide/) → [Keycloak Admin API](/docs/keycloak/admin-api/) → [OpenBao](/docs/implementation/openbao-deep-dive/) |
| 架构师 / 选型 | [IDaaS 市场先分成托管服务与开源自建](/docs/implementation/other-idaas-solutions/) → [开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/) → [授权模型](/docs/advanced-topics/authorization-models/) → [Kubernetes](/docs/implementation/kubernetes-production/) |
| 安全工程师 | [多因素认证要求至少两类不同因素](/docs/core-capabilities/multi-factor-authentication/) → [IDaaS 审计与合规 — 等保、ISO 27001 与异常检测实践](/docs/core-capabilities/audit-and-compliance/) → [IAM / IDaaS 安全最佳实践 — 密钥管理、令牌保护与攻击面防御](/docs/advanced-topics/security-best-practices/) → [零信任 IAM 架构 — 身份驱动的持续安全验证体系](/docs/advanced-topics/zero-trust-identity/) → [IAM 条件访问与自适应认证策略设计 — 从策略模型到落地实践](/docs/advanced-topics/iam-conditional-access/) → [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/) → [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/) |
| 运维 / SRE | [Kubernetes](/docs/implementation/kubernetes-production/) → [性能与扩展](/docs/advanced-topics/performance-and-scaling/) → [Keycloak 排障](/docs/keycloak/troubleshooting/) |

机器身份的能力边界见 [机器身份证明非人客户端是谁，不是人的登录](/docs/core-capabilities/machine-identity/)。客户端凭证、Keycloak 服务账号和 OpenBao 的密钥定位仍在后续页。

要直接动手，先看 [Keycloak 的身份配置按 Realm 隔离，扩展走 SPI](/docs/implementation/keycloak-architecture/)，再按 [Keycloak 实战](/docs/keycloak/) 配置。

## 本页停在哪

本页只说明适合谁读、各部分写什么、按角色从哪开始。下一页读 [IDaaS 基础](/docs/fundamentals/)。
