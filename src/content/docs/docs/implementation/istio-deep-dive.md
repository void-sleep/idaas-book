---
title: "Istio 终止网格 mTLS 并做授权，本身不是 IdP"
description: "Istio 是开源服务网格，可以终止服务间双向 TLS，并按授权策略放行或拒绝。本页只写它干什么、不干什么，以及和入口网关、SPIFFE、Keycloak 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 55
---

Istio 是一套服务网格（service mesh）。官方把 service mesh 写成：“A service mesh is an infrastructure layer that gives applications capabilities like zero-trust security, observability, and advanced traffic management, without code changes.” 同一页把 Istio 写成 service mesh。见 [The Istio service mesh](https://istio.io/latest/docs/concepts/what-is-istio/)。本书把它放在零信任里的网格一侧：它可以终止服务间双向 TLS（mutual TLS，mTLS），也可以按授权策略决定这次调用能不能过。它不是身份提供方（Identity Provider，IdP）。

官方概览写明：Istio 是 Cloud Native Computing Foundation（CNCF）的 graduated project。见 The Istio service mesh。仓库以 [Apache License 2.0](https://github.com/istio/istio/blob/master/LICENSE) 发布。许可证允许自建和改源码，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/istio/istio/releases) 为准；本稿核对时最新稳定版是 1.32.2。

服务间 mTLS 认证持钥对端，以及它和工作负载身份、SPIFFE、SPIRE、Istio 的边界，见 [服务间 mTLS 核对持钥对端，工作负载身份另核](/docs/core-capabilities/mtls-workload-identity/)。零信任里 PE、PA、PEP 各停在哪，见 [零信任 IAM 架构 — 身份驱动的持续安全验证体系](/docs/advanced-topics/zero-trust-identity/)。本页不写安装、Helm、策略 YAML 或迁移步骤。

## 它干什么

工作负载已经在网格里时，Istio 把代理放到调用路径上。安全页写明：sidecar 和周边代理作为 Policy Enforcement Point（PEP），保护客户端和服务器之间的通信。见 [Security](https://istio.io/latest/docs/concepts/security/)。数据面可以用 sidecar，也可以用 ambient。见 The Istio service mesh。本页不展开这两种模式怎么装。

官方把认证分成两类。Peer authentication 用于服务间认证，“Istio offers mutual TLS as a full stack solution for transport authentication”，并且可以在不改服务代码的情况下开启。见 Security。服务间请求走 mTLS 时，客户端侧代理和服务端侧代理建立 mutual TLS 连接；随后“The server side Envoy authorizes the request. If authorized, it forwards the traffic to the backend service”。见 Security。

Istio 用 X.509 证书给每个工作负载发身份，并自动轮换密钥和证书。见 Security。它的身份模型用 service identity 判断请求来源；在 Kubernetes 上，这份身份可以是 Kubernetes service account。同一页。这是网格里的工作负载身份，不是企业员工目录。

授权是另一层。安全页写明：授权策略在服务端 Envoy 上执行，运行时返回 `ALLOW` 或 `DENY`。“For workloads without authorization policies applied, Istio allows all requests.” 见 Security。mTLS 核对完对端之后，没有授权策略时，请求仍会被放行。通道加密不等于授权。

Request authentication 用于终端用户认证，“to verify the credential attached to the request”，可以校验 JWT，也可以接 OpenID Connect（OIDC）提供方，例如 Keycloak。见 Security。应用负责取得并附上 JWT。同一页。请求没带令牌时，默认仍会被接受；要拒绝没有令牌的请求，还要另写授权规则。同一页。

## 它不干什么

Istio 不是 IdP。它不存企业用户库，不管员工密码和多因素，也不替代 Keycloak 这类身份服务器做 OIDC 登录。人在哪登录、令牌由谁签发，仍在你接上的 IdP。

mTLS 成功不是业务授权。通道认证的是持有对应私钥的对端。订单能不能改，仍由应用自己判断。网格授权策略可以决定这个工作负载能不能调用这条路径、这个方法；它不是业务系统里的授权引擎。业务授权模型见 [IAM RBAC、ABAC、ReBAC 授权模型对比与选型指南](/docs/advanced-topics/authorization-models/)。

Request authentication 校验 JWT，不等于签发这枚 JWT。Istio 可以核对你接上的 IdP 签出的令牌；它自己不是签发人的登录令牌的那一方。校验通过，也还没有写出这次调用被允许。

它也不是 Pomerium 或 oauth2-proxy 那种面向用户 HTTP 请求的入口登录门。入口网关核对的是浏览器或外部客户端有没有登录。Istio 核对的是网格里的工作负载，以及请求上带着的令牌。

自建时，控制面、证书、升级和策略值班都在你这边。没有人值班这些事，自建带来的是运维负担。安装入口以官方文档为准。本页不写安装步骤。

## 和相邻软件差在哪

和 [Pomerium](/docs/implementation/pomerium-deep-dive/)、[oauth2-proxy](/docs/implementation/oauth2-proxy-deep-dive/) 比，后两者是面向用户请求的 HTTP 入口 PEP：没有会话就把浏览器送去 IdP，有会话再放行。它们自己也不是 IdP。Istio 站在服务之间，终止的是网格里的 mTLS，并按工作负载身份或请求上的令牌做网格授权。已经有 IdP、只缺内部 HTTP 应用的登录门时，先看入口网关。工作负载已经在网格里、需要传输身份和网格授权时，再评估 Istio。

和 [SPIFFE](/docs/protocols/spiffe/) 比，SPIFFE 是工作负载身份协议：它规定怎么命名、出示和取回身份。SPIRE 是这份协议的一种运行时，给已证明的工作负载签发 SVID。见 [服务间 mTLS 核对持钥对端，工作负载身份另核](/docs/core-capabilities/mtls-workload-identity/)。Istio 是服务网格。它可以用自己的证书体系做 mTLS，也可以和 SPIFFE 身份对接；上了网格，不等于已经选定 SPIFFE，也不等于已经部署 SPIRE。本页不重写 SPIFFE，也不写第二份 SPIRE 笔记。

和 mTLS 能力页比，那一页写通道认证和工作负载身份的分界：持有任意 TLS 证书，还没有策略能点名的身份。本页写 Istio 这个网格软件干什么、不干什么。通道认证见能力页；网格怎么终止 mTLS、怎么另做授权，见本页。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 是可自建的完整 IAM：自有用户库、管理面、登录页，应用走 OIDC、OAuth 2.0 或 SAML。Istio 不存这些用户。它可以校验 Keycloak 签出的 JWT，登录仍要交给 Keycloak。已经有 Keycloak、应用全部能走标准 OIDC / SAML 时，不必为了换登录页再引入 Istio。

和零信任比，零信任是 PE、PA、PEP 这套架构。Istio 的代理可以当网格里的 PEP，并给这套架构提供传输层认证和授权执行。上了网格，不等于零信任已经落地。PE、PA、PEP 各停在哪，见零信任页。

开源身份软件怎么按职责选，看[开源身份软件按职责选型，不按功能多少排名](/docs/advanced-topics/opensource-iam-comparison/)。本页不排名。完全闭源的商业网格产品本书不展开介绍。

## 何时用

工作负载已经在网格里，并且需要传输身份和网格授权时，再评估 Istio。服务间调用不该只靠 Pod IP，也不该把通道已经加密当成这次调用已被允许时，它的职责才落在这一层。授权策略要另写；没有授权策略时，Istio 默认放行全部请求。

只需要一台 IdP 时，先看 Keycloak。只需要 HTTP 登录网关时，看 oauth2-proxy 或 Pomerium。只需要工作负载怎么命名和签发身份时，先看 SPIFFE，运行时再看 SPIRE。团队不接受自建值班时，自建 Istio 不是默认答案。

## 本页停在哪

本页只回答 Istio 干什么、不干什么，以及和入口网关、SPIFFE、SPIRE、mTLS 能力页、Keycloak、零信任的边界。安装和接口以官方文档为准，见 [The Istio service mesh](https://istio.io/latest/docs/concepts/what-is-istio/) 和 [Security](https://istio.io/latest/docs/concepts/security/)。本书还没有 Istio 的可复现方案页。服务间 mTLS 和工作负载身份的边界见 [服务间 mTLS 核对持钥对端，工作负载身份另核](/docs/core-capabilities/mtls-workload-identity/)。SPIFFE 的协议边界见 [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/)。SPIRE 的可复现签发与 mTLS 验证见 [SPIRE 签发 SVID 后，mTLS 仍要核对 SPIFFE ID](/docs/solution-blogs/spire-mtls-svid/)。Keycloak 的产品定位见 [Keycloak 是开源 IAM 平台](/docs/fundamentals/what-is-keycloak/)。入口网关见 [Pomerium 把认证授权做进反向代理，本身不是 IdP](/docs/implementation/pomerium-deep-dive/) 和 [oauth2-proxy 在应用前拦登录，本身不是 IdP](/docs/implementation/oauth2-proxy-deep-dive/)。零信任架构见 [零信任 IAM 架构 — 身份驱动的持续安全验证体系](/docs/advanced-topics/zero-trust-identity/)。下一页读 [Keycloak 实战指南](/docs/keycloak/)。
