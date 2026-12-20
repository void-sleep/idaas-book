---
title: "Teleport 管基础设施访问，本身不是通用 IdP"
description: "Teleport 用短期证书保护服务器、Kubernetes、数据库、内部应用和桌面访问。它干什么、不干什么，以及和 Keycloak、SPIRE、PAM 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 69
---

Teleport 是一套基于身份的基础设施访问平台。官方起步文档把它写成：用短期证书、审计日志和绑到 SSO 提供方的角色访问控制，保护服务器、Kubernetes 集群、数据库、内部应用和桌面。见 [Get Started with Teleport](https://goteleport.com/docs/get-started/)。本书把它放在基础设施访问和特权路径一侧。它不是给业务应用当统一登录源的那台通用身份提供方（Identity Provider，IdP）。

仓库 [LICENSE](https://github.com/gravitational/teleport/blob/master/LICENSE) 是 GNU Affero General Public License Version 3。官方把交付分成 Community Edition、Enterprise Self-Hosted 和 Enterprise Cloud。Community Edition 写成免费开源，包含 SSH、Kubernetes、数据库和应用访问这些核心能力。Enterprise Self-Hosted 需要有效许可证。见 Get Started with Teleport。许可证允许自建和改源码，不等于免运维。当前稳定版以官方发布为准。

## 它干什么

管理员先部署 Teleport 集群，再把基础设施接入集群，然后配置角色，并让团队通过自己的身份提供方做单点登录。见 [Teleport 文档首页](https://goteleport.com/docs/)。

控制面由 Auth Service 和 Proxy Service 组成。Auth Service 维护证书颁发机构，签发集群组件和部分自托管资源用的主机证书与客户端证书；保存角色、本地用户等动态资源；收集审计事件和会话录像。Proxy Service 让用户经公网访问私网里的基础设施，并提供 Web UI。见 [Teleport Architecture](https://goteleport.com/docs/reference/architecture/)。

资源接入有三条路：Agent 代理人和机器到受保护资源的流量；Machine & Workload Identity 用 `tbot` 给服务账号发短期凭证；自托管集群之间还可以做 trusted cluster 联邦。Agent 用 Auth Service 的 CA 核对用户证书，并按证书里的角色允许或拒绝访问。见同一架构页。

特权访问管理要回答谁拿到了提升后的访问、能用多久、走哪条路径、留下什么记录。见 [PAM 管特权账号和特权会话，不是最小权限本身](/docs/core-capabilities/privileged-access/)。Teleport 的会话录像、角色和短期证书，落在这条特权路径上。

## 它不干什么

Teleport 不是 Keycloak 那种通用 IdP。起步文档写明：团队通过自己的身份提供方做 SSO。业务应用要把浏览器送到登录页、拿回 OIDC / SAML 令牌时，仍看 Keycloak。文档首页也写了可以把 Teleport 配成面向第三方应用的 SAML IdP；这是基础设施访问平台上的一项能力，不能把它默认当成企业统一登录源。

它不是 SPIRE。SPIRE 给工作负载签发 SPIFFE SVID。Teleport 给人和机器发访问基础设施用的短期证书。两者都可以发短期证书，对象和协议不是同一套。

它不是业务系统的授权引擎。角色决定这个人能不能进这台服务器或这个 Kubernetes 集群。订单能不能改，仍由业务应用自己判断。

Community Edition 和 Enterprise 不是同一份能力清单。FIPS 这类能力写在 Enterprise Self-Hosted 一侧。见 Get Started with Teleport。

自建时，Auth Service、Proxy、Agent、证书和升级都在你这边。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 给业务应用做登录和令牌。Teleport 给基础设施做访问。常见接法是 Keycloak 或其他 IdP 给 Teleport 做 SSO，而不是让 Teleport 替代 Keycloak。

和 [SPIRE](/docs/implementation/spire-deep-dive/) 比，SPIRE 按 SPIFFE 给工作负载发 SVID。Teleport 的 Machine & Workload Identity 给接入 Teleport 的服务账号发短期凭证。已经用 SPIFFE 做服务间身份时，不要把 Teleport 当成 SPIRE 的替代品。

和 [Pomerium](/docs/implementation/pomerium-deep-dive/)、[oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/) 比，后两者给 HTTP 应用做入口认证。Teleport 覆盖的是服务器、Kubernetes、数据库、应用和桌面这些基础设施入口。

和 [OpenBao](/docs/implementation/openbao-deep-dive/) 比，OpenBao 管机器密钥和动态凭证。Teleport 管谁能打开哪一段基础设施会话。

## 何时用

你要给 SSH、Kubernetes、数据库、内部应用或桌面做基于短期证书的访问、角色控制和审计，并且能值班 Teleport 集群时，再评估 Teleport。团队已经有 IdP 时，SSO 接到那台 IdP。

只需要业务应用登录时，先看 Keycloak。只需要工作负载 SPIFFE 身份时，看 SPIRE。只需要 HTTP 入口登录门时，看 oauth2-proxy 或 Pomerium。团队不接受自建值班、也不走 Enterprise Cloud 时，自建不是默认答案。Community 和 Enterprise 要分开核对。AGPL-3.0 对网络服务上的修改版有源码提供要求，以 LICENSE 为准。
