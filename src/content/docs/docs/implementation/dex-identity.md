---
title: "Dex 把上游身份转成 OIDC，不接管用户库"
description: "Dex 是开源 OIDC 身份代理：把 LDAP、SAML 或其他上游身份转成下游可用的令牌。本页只写它干什么、不干什么，以及和 Keycloak、oauth2-proxy 的边界。"
date: 2024-04-03T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 43
---

Dex 是一台 OpenID Connect（OIDC）身份服务。应用只跟 Dex 谈 OIDC；用户实际在哪登录，由 Dex 的 connector 转到 LDAP、SAML，或 GitHub、Google 这类上游。官方把它写成：用 OIDC 给其他应用做认证，并通过 connector 把认证委托出去。见 [Dex 文档](https://dexidp.io/docs/) 和 [dexidp/dex](https://github.com/dexidp/dex)。

它以 [Apache License 2.0](https://github.com/dexidp/dex/blob/master/LICENSE) 发布。CNCF 景观里当前成熟度是 Sandbox，2020-06-25 接受。截至 2026-12-19，GitHub 最新发行版是 [v2.46.1](https://github.com/dexidp/dex/releases/tag/v2.46.1)。

## 它干什么

客户端把浏览器送到 Dex。Dex 按配置选一个 connector，让用户在上游完成认证，再签发自己的 ID Token。下游只验证 Dex 的 issuer、签名和 audience，不必各自实现 LDAP bind 或 GitHub OAuth。

Kubernetes API Server 能消费这种 ID Token：它用 Dex 的公钥验签，再把某个 claim 当成用户名，把 `groups` 交给 RBAC。见 [Kubernetes OpenID Connect Tokens](https://kubernetes.io/docs/reference/access-authn-authz/authentication/#openid-connect-tokens) 和 [Dex 的 Kubernetes 指南](https://dexidp.io/docs/guides/kubernetes/)。Grafana、Argo CD 这类已经会讲 OIDC 的软件，也可以把 Dex 当 issuer。

Dex 自己要持久化签名密钥、授权码和 refresh token。存储后端可以是内存、SQLite、PostgreSQL、MySQL、etcd 或 Kubernetes CRD，见 [Storage](https://dexidp.io/docs/storage/)。这些是 Dex 的运行状态，不是企业用户目录。

开发配置里可以打开一小份本地口令表（`enablePasswordDB`）。那是演示和应急入口，替代不了 LDAP / AD。

## 它不干什么

Dex 不提供用户生命周期管理，也没有 Keycloak 那种管理控制台。入职、离职、改组、重置密码，仍在上游目录或身份源完成。

它不做授权引擎。令牌里可以带组，Kubernetes 里谁能看 Pod、谁能改 Deployment，仍由集群 RBAC 决定。

下游协议只有 OIDC。应用如果只接受 SAML，Dex 帮不上忙。上游可以是 SAML，但官方文档写明 SAML connector 目前无人维护，并在考虑弃用，见 [SAML 2.0 connector](https://dexidp.io/docs/connectors/saml/)。SAML 登录也拿不到 refresh token；`kubectl` 这类要离线刷新的客户端会卡住。

它也不是入口网关。浏览器访问一个没有登录页的内部站点时，拦请求、种会话 Cookie 的是 oauth2-proxy 或 Pomerium，不是 Dex。

## 和相邻方案差在哪

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 是完整 IAM 服务器：自有用户库、管理面、OIDC 与 SAML 下游。Dex 把已有身份源转成 OIDC。已经用 Keycloak 管用户时，多数集群直接把 API Server 指向 Keycloak 即可，见 [Keycloak 直连 Kubernetes OIDC](/docs/solution-blogs/keycloak-kubernetes-rbac/)。只有还要把多种上游收成一个 issuer，或每个集群单独放一个很薄的代理时，才值得在 Keycloak 前面再加 Dex。

和 [Apereo CAS](/docs/implementation/cas-apereo/) 比，CAS 的历史定位是 Web SSO 认证服务器，协议面更宽。Dex 的协议面窄，换来的是 connector 模型。

和 [oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/)、[Pomerium](/docs/implementation/pomerium-deep-dive/) 比，后两者站在应用前面做入口认证。Dex 签发令牌；网关验证令牌或会话。两者经常串在一起，职责不重叠。

开源身份软件怎么按职责选，看[开源 IAM 对比与选型](/docs/advanced-topics/opensource-iam-comparison/)。

## 何时用

目录或现有 IdP 已经在管账号，下游只会讲 OIDC，尤其是 Kubernetes API Server 或同类控制面时，再评估 Dex。需要自建用户、管理界面、MFA 策略或 SAML 下游时，看 Keycloak。需要保护没有内置登录的 HTTP 应用时，看网关，不要把 Dex 当成反向代理。

SAML 上游先核对官方对 connector 的维护状态，不要默认走这条路。

## 本页停在哪

本页只回答 Dex 干什么、不干什么，以及和相邻软件的边界。把 OpenLDAP 接到 Dex、核对 ID Token 里的 `email` 和 `groups`，见 [用 Dex 把 OpenLDAP 接到 Kubernetes OIDC](/docs/solution-blogs/dex-identity-federation/)。上游已经是 Keycloak 时，见 [Dex + Keycloak 联合身份](/docs/solution-blogs/dex-keycloak-federation/)。
