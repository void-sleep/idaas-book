---
title: "IDaaS Book"
description: "中文 IDaaS / IAM 专业书籍：从身份基础与 OAuth、OIDC、SAML，写到单点登录、权限治理、安全与零信任落地。"
date: 2023-09-07T16:33:54+02:00
lastmod: 2026-12-20T00:00:00+08:00
---

中文 IDaaS / IAM 专业书籍：从身份基础与 OAuth、OIDC、SAML，写到单点登录、权限治理、安全与零信任落地。

身份系统不只是接一个登录页。账号从哪里来、组织架构如何同步、权限边界如何治理、多个系统如何单点登录、审计合规如何落地，以及规模增长后如何稳定运行，都会单独出问题。

## 为什么写这本书

身份领域的材料分散在协议文档、产品手册和排障记录里。收成一条主线后，更容易建立整体认识。

入门难在概念和边界：认证和授权、OAuth 和 OIDC、SSO 和联邦，容易混在一起。协议要讲清为什么这样设计。正文按问题拆开，说明从哪一页开始读、如何判断。

身份系统要处理的不只是登录。账号、会话、权限和审计会在生产里分别出错，选型、配置和排障也会反复出现。实现与实践单独成章，随领域扩充，不绑某一款产品。解决方案和博客记录常见方案与失败路径，用来少走弯路。

## 按问题阅读

| 问题 | 从这里读 |
|------|----------|
| OAuth 2.0 授权码、隐式、客户端凭证，用哪个？ | [OAuth 2.0](/docs/protocols/oauth2-deep-dive/)：授权方式与安全边界 |
| OIDC 和 OAuth 2.0 差在哪？ID Token 里有什么？ | [OpenID Connect](/docs/protocols/openid-connect/) |
| SAML 还在用吗？和 OIDC 怎么选？ | [SAML 2.0](/docs/protocols/saml2/) · [IAM 认证协议选型：OAuth、OIDC、SAML、LDAP、SCIM](/docs/advanced-topics/iam-protocol-selection-guide/) |
| 身份平台怎么在生产环境部署？Operator 还是 Helm？ | [Keycloak 架构](/docs/implementation/keycloak-architecture/) · [Kubernetes](/docs/implementation/kubernetes-production/) |
| 升级后启动失败、issuer 变成内网地址、邮件链接不对？ | [Hostname 配置](/docs/solution-blogs/keycloak-hostname-v2-config/)：选项映射与校验错误 |
| 退出后另一个应用仍是登录状态？ | [单点登出](/blog/keycloak-single-logout/)：RP-Initiated 与 Back-Channel、验证清单 |
| 授权参数不能出现在浏览器 URL 和网关日志里？ | [PAR](/docs/solution-blogs/keycloak-par-pushed-authorization-requests/)：错误码、客户端支持与回滚 |
| RBAC 够用吗？何时需要 ABAC 或 ReBAC？ | [授权模型](/docs/advanced-topics/authorization-models/) |
| 多租户怎么设计账号体系？ | [集成模式](/docs/implementation/integration-patterns/) · [身份生命周期](/docs/fundamentals/identity-lifecycle/) |
| 入职要建号、离职要回收，用户供应从哪读？ | 阶段见 [身份生命周期](/docs/fundamentals/identity-lifecycle/)；协议见 [SCIM](/docs/protocols/scim-protocol/)；配置与失败路径见 [SCIM 实战](/docs/solution-blogs/iam-scim-provisioning-guide/) |
| 零信任是什么，怎么落地？ | [零信任 IAM 架构 — 身份驱动的持续安全验证体系](/docs/advanced-topics/zero-trust-identity/) → [IAM 条件访问与自适应认证策略设计 — 从策略模型到落地实践](/docs/advanced-topics/iam-conditional-access/) → [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/) → [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/) |
| 等保和 ISO 27001 对身份系统有什么要求？ | [审计与合规](/docs/core-capabilities/audit-and-compliance/) |

## 各部分

| 部分 | 内容 |
|------|------|
| [基础](/docs/fundamentals/) | IDaaS / IAM、AAA、认证与授权、身份生命周期 |
| [协议与标准](/docs/protocols/) | OAuth 2.0 / 2.1、OIDC、SAML、LDAP、SCIM。不止讲字段，也讲安全边界和常见误区 |
| [核心能力](/docs/core-capabilities/) | SSO、密码策略、MFA / FIDO2 / Passkey、身份联邦与代理、审计与合规 |
| [实现与实践](/docs/implementation/) | 市场分层、开源选型，以及 Keycloak、CAS、Dex、Authentik、Casdoor、ZITADEL、Logto、Ory、Pomerium、oauth2-proxy、SuperTokens、Hanko、OpenBao 等定位页；网关 / BFF / Sidecar 与 Kubernetes 部署 |
| [Keycloak 实战](/docs/keycloak/) | 部署、主题、管理 API、安全防护与排障 |
| [高级主题](/docs/advanced-topics/) | RBAC / ABAC / ReBAC、安全实践、性能扩展、DID / VC、零信任 |
| [解决方案](/docs/solution-blogs/) | 可复现的配置、验证与回滚笔记 |
| [术语表](/docs/glossary/) | 术语速查 |
| [勘误](/docs/errata/) | 技术错误和过时内容的提交入口 |

协议覆盖 OAuth 2.0 / OIDC / SAML / SCIM 的用法、安全边界和常见误区。工程部分包含 Helm / Operator 部署、网关与 BFF 集成、高可用与监控，以及可运行的配置示例。选型部分对比主流开源方案。零信任、DID / VC、ReBAC、Passkey / WebAuthn 单独成章。

## 按目标阅读

| 目标 | 从这里开始 |
|------|------------|
| 建立体系 | [阅读指南](/docs/) → [基础](/docs/fundamentals/) → [协议与标准](/docs/protocols/) |
| SSO / 协议接入 | [OAuth 2.0](/docs/protocols/oauth2-deep-dive/) → [OIDC](/docs/protocols/openid-connect/) → [SAML](/docs/protocols/saml2/) → [SSO](/docs/core-capabilities/sso-single-sign-on/) → [集成模式](/docs/implementation/integration-patterns/) |
| 身份平台选型 | [IDaaS 市场先分成托管服务与开源自建](/docs/implementation/other-idaas-solutions/) → [开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/) → [实现与实践](/docs/implementation/) → [Kubernetes](/docs/implementation/kubernetes-production/) |
| 权限治理 | [认证与授权](/docs/fundamentals/authentication-vs-authorization/) → [授权模型](/docs/advanced-topics/authorization-models/) → [最小权限](/docs/solution-blogs/iam-least-privilege-guide/) → [Keycloak 细粒度权限](/docs/solution-blogs/keycloak-fine-grained-authz/) → [审计与合规](/docs/core-capabilities/audit-and-compliance/) |
| 机器身份 | [机器身份证明非人客户端是谁，不是人的登录](/docs/core-capabilities/machine-identity/) → [OAuth 2.0](/docs/protocols/oauth2-deep-dive/) → [协议选型](/docs/advanced-topics/iam-protocol-selection-guide/) → [Keycloak Admin API](/docs/keycloak/admin-api/) → [OpenBao](/docs/implementation/openbao-deep-dive/) |
| 安全增强 | [多因素认证要求至少两类不同因素](/docs/core-capabilities/multi-factor-authentication/) → [IAM / IDaaS 安全最佳实践 — 密钥管理、令牌保护与攻击面防御](/docs/advanced-topics/security-best-practices/) → [零信任 IAM 架构 — 身份驱动的持续安全验证体系](/docs/advanced-topics/zero-trust-identity/) → [IAM 条件访问与自适应认证策略设计 — 从策略模型到落地实践](/docs/advanced-topics/iam-conditional-access/) → [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/) → [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/) |

机器身份的能力边界见 [机器身份证明非人客户端是谁，不是人的登录](/docs/core-capabilities/machine-identity/)。客户端凭证、Keycloak 服务账号和 OpenBao 的密钥定位仍在后续页。

动手实践可从 [实现与实践](/docs/implementation/) 或 [Keycloak 实战](/docs/keycloak/) 进入。

## 勘误

技术错误和过时内容，按 [勘误](/docs/errata/) 提交到 GitHub Issue。不要提交密码、token、私钥或内网地址。

## 许可

内容：[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)（署名-非商业性使用）。站点使用 [Astro](https://github.com/withastro/astro) 构建。

本页只说明这本书写什么、按什么问题进入。从哪一页开始、各部分怎么排，见 [阅读指南](/docs/)。
