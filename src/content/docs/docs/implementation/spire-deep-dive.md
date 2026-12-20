---
title: "SPIRE 给已证明的工作负载签发 SVID"
description: "SPIRE 是 SPIFFE 的一种运行时：先证明节点和工作负载，再签发短期 SVID。它干什么、不干什么，以及和 SPIFFE、Istio、Keycloak 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 59
---

SPIRE 是 SPIFFE API 的一种实现。官方把它写成：做节点和工作负载证明，再按预定条件给工作负载签发 SVID，并核对其余工作负载的 SVID。见 [About SPIRE](https://spiffe.io/docs/latest/spire-about/)。SPIFFE 规定身份怎么命名、怎么出示、怎么取回；SPIRE 是把这套规范跑起来的运行时。协议边界见 [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/)。

仓库以 [Apache License 2.0](https://github.com/spiffe/spire/blob/main/LICENSE) 发布。许可证允许自建和改源码，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/spiffe/spire/releases) 为准。

## 它干什么

一套 SPIRE 部署由一台 SPIRE Server 和一台或多台 SPIRE Agent 组成。Server 是这个信任域里的签发权威：保存注册条目和签名密钥，用节点证明核对 Agent，并在 Agent 请求时给工作负载签发 SVID。Agent 装在工作负载所在的节点上，对工作负载暴露 SPIFFE Workload API。见 [SPIRE Concepts](https://spiffe.io/docs/latest/spire-about/spire-concepts/)。

签发前要先登记工作负载。注册条目把一个 SPIFFE ID 映射到一组选择器；工作负载必须具备这些属性，才能拿到这份身份。证明分两步：先做节点证明，再做工作负载证明。节点证明可以用来自云平台的身份文档、TPM、一次性 join token，或 Kubernetes Service Account。工作负载证明由 Agent 查看本机进程属性，例如 Unix uid，或 Kubernetes 命名空间和 Service Account。见 SPIRE Concepts。

默认可签发 X.509-SVID 和 JWT-SVID。Server 默认自己当证书颁发机构；也可以接上游 CA。数据存储可用内置插件，后端是 MySQL、SQLite 3 或 PostgreSQL，默认 SQLite 3。见 SPIRE Concepts。

可复现的签发、mTLS 核对和回滚见 [SPIRE 签发 SVID 后，mTLS 仍要核对 SPIFFE ID](/docs/solution-blogs/spire-mtls-svid/)。服务间 mTLS 和工作负载身份的边界见 [服务间 mTLS 核对持钥对端，工作负载身份另核](/docs/core-capabilities/mtls-workload-identity/)。

## 它不干什么

SPIRE 不是给人登录的身份提供方（Identity Provider，IdP）。它不存员工账号，不签发应用当登录源的 OIDC / SAML 令牌。人在哪登录，仍在 Keycloak 这类身份服务器。

它不是 SPIFFE 规范本身。SPIFFE 是协议；SPIRE 是一种实现。上了 SPIRE，策略仍要点名证书里的 SPIFFE ID。只验证证书链、不核对 SPIFFE ID，同一信任域里另一个工作负载的 SVID 也能把握手做完。见方案笔记。

它不是服务网格。Istio 可以终止网格 mTLS 并做授权策略。见 [Istio 终止网格 mTLS 并做授权，本身不是 IdP](/docs/implementation/istio-deep-dive/)。部署了 SPIRE，不等于已经选定 Istio；上了网格，也不等于已经部署 SPIRE。

它不是业务系统的授权引擎。SVID 证明这个工作负载是谁。这次调用能不能改订单，仍由应用或网格策略判断。

自建时，Server 高可用、节点证明方式、注册条目、升级和信任域联邦都在你这边。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [SPIFFE](/docs/protocols/spiffe/) 比，SPIFFE 写规范，SPIRE 跑运行时。读协议先看 SPIFFE 页；要在节点上证明工作负载并签发 SVID，再看 SPIRE。

和 [Istio](/docs/implementation/istio-deep-dive/) 比，Istio 是服务网格。SPIRE 给工作负载发身份。网格可以用自己的证书，也可以和 SPIFFE 身份对接。

和 [OpenBao](/docs/implementation/openbao-deep-dive/)、[Vault](/docs/implementation/vault-deep-dive/) 比，后两者按身份发放机器密钥和动态凭证。SPIRE 发的是工作负载身份文档。工作负载拿到 SVID 之后，仍可能要向密钥引擎取数据库密码。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 管人的登录。SPIRE 管进程的身份。两者解决的不是同一件事。

机器身份能力层见 [机器身份证明非人客户端是谁，不是人的登录](/docs/core-capabilities/machine-identity/)。

## 何时用

工作负载没有稳定 IP，你要按节点和进程属性签发短期身份，并且能值班 Server、Agent 和注册条目时，再评估 SPIRE。

只需要理解 SPIFFE ID、SVID 和 Workload API 时，先看 SPIFFE 协议页。只需要网格里的 mTLS 和授权策略时，先看 Istio。只需要人登录应用时，先看 Keycloak。团队不接受自建值班时，自建 SPIRE 不是默认答案。
