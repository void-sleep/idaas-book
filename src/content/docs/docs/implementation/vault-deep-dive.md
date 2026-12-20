---
title: "Vault 管机器密钥，当前许可证是 BSL"
description: "HashiCorp Vault 集中存放并按身份发放机器密钥和证书。它干什么、不干什么，以及和 OpenBao 的许可证分界。当前仓库许可证是 Business Source License。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 58
---

HashiCorp Vault 是一套密钥与特权访问管理系统。官方文档把它写成：为本地、云或混合环境里的关键数据，提供集中、可审计的特权访问和密钥管理。见 [What is Vault?](https://developer.hashicorp.com/vault/docs/what-is-vault)。本书把它放在密钥引擎一侧，不是给人登录的身份提供方（Identity Provider，IdP）。

仓库当前 [LICENSE](https://github.com/hashicorp/vault/blob/main/LICENSE) 是 Business Source License 1.1。Licensor 写成 International Business Machines Corporation (IBM)。Licensed Work 写成 Vault Version 1.15.0 or later。Change Date 是该版本发布后四年，Change License 是 MPL 2.0。Additional Use Grant 允许生产使用，前提是不把 Licensed Work 以托管或嵌入的方式提供给第三方，去和 IBM 的付费版本竞争。组织内部托管或自用，文档写成不算 competitive offering。见同一 LICENSE。BSL 不是 OSI 开源许可证。本书仍写这一页，是为了把许可证变化和 OpenBao 分界写清楚。

官方文档把交付分成自管 Vault、Vault Enterprise，以及 HCP Vault Dedicated。Enterprise 功能要配置有效许可证。见 What is Vault?。当前稳定版以官方发布为准。

## 它干什么

你要管的是数据库密码、API Key、证书、加密密钥这类机器凭证。Vault 把它们收到一处：客户端先认证，Vault 签发访问令牌，再按路径策略决定能不能取密钥或做加密操作。官方把这条路径写成四步，并写明无论认证或授权成功与否都留下审计。见 What is Vault?。

插件分成认证、通用密钥和数据库密钥等类别。数据库插件可以发放动态凭证。见同一页。存储可以是集成存储、文件系统、外部系统和内存。官方推荐多数部署用集成存储。见同一页。

JWT/OIDC 这类认证方法可以接受外部身份提供方签发的令牌，让人或工作负载进入 Vault 取密钥。这是 Vault 当依赖方核对上游身份，不是它对外当 IdP。Keycloak 怎么接 Vault 的 JWT/OIDC，见 [Keycloak IAM 第三方软件集成指南](/docs/keycloak/integrations/)。

## 它不干什么

Vault 不是给人登录的 IdP。它不管员工、客户或合作伙伴把浏览器送到哪台服务器登录，也不替代 Keycloak 签发应用当登录源的 OIDC / SAML 令牌。人在哪登录，仍在身份服务器。见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。

它不是业务系统的授权引擎。路径策略只决定这枚 Vault Token 能访问哪些密钥路径。订单能不能改，仍由应用自己判断。

它也不是 OpenBao。OpenBao 是社区从 Vault 分出的项目，仓库 LICENSE 仍是 MPL-2.0。见 [OpenBao 管机器密钥，不是给人登录的身份提供方](/docs/implementation/openbao-deep-dive/)。两边都能管机器密钥，许可证和治理不是同一份。

自建时，存储、解封、TLS、升级和备份都在你这边。官方也写明：密钥管理需求还很简单时，Vault 可能过重。见 What is Vault?。

## 和相邻软件差在哪

和 [OpenBao](/docs/implementation/openbao-deep-dive/) 比，两者都做身份驱动的密钥管理。OpenBao 以 MPL-2.0 发布，按开放治理运行。Vault 1.15.0 及以后的当前仓库许可证是 BSL 1.1，四年后该版本转为 MPL 2.0。要 OSI 开源许可、并且能值班解封和存储时，先看 OpenBao。已经在跑 Vault、并且接受 BSL 使用条件时，先核对自己的用法是否落在 Additional Use Grant 里，不要把旧版 MPL 2.0 直接当成当前版本的许可。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 管人能不能登录应用。Vault 管服务能不能拿到数据库密码、证书或加密密钥。两者可以一起用：人在 Keycloak 登录，工作负载再向 Vault 取密钥。

和 [step-ca](/docs/implementation/step-ca-deep-dive/) 比，step-ca 是在线证书颁发机构，签发 X.509 和 SSH 证书。Vault 的职责面更宽，覆盖静态密钥、动态数据库凭证和加密操作。只需要内部 CA 和短证书时，先看 step-ca。

密钥和证书在身份系统里各自证明什么，见 [密钥与证书证明来源和对端，不是会话本身](/docs/core-capabilities/keys-and-certificates/)。

## 何时用

你已经在用 Vault，或组织接受 BSL 1.1 的使用条件，并且要集中管机器密钥、动态凭证和审计时，再评估继续用 Vault。Enterprise 和 HCP Vault Dedicated 是另外的交付，不要和社区仓库当成同一份能力清单。

要 OSI 开源许可的密钥引擎时，先看 OpenBao。只需要人登录系统时，先看 Keycloak。只需要内部签发短证书时，先看 step-ca。团队不接受自建值班时，自建不是默认答案。
