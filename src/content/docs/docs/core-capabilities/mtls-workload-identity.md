---
title: "服务间 mTLS 核对持钥对端，工作负载身份另核"
description: "服务间双向 TLS 认证持有私钥的对端，通道加密不等于授权。工作负载身份回答哪个进程在调用；持有任意 TLS 证书不等于策略能点名的身份。SPIFFE、SPIRE 与 Istio 各停在协议、运行时和网格。"
date: 2026-12-20T00:00:00+08:00
sidebar:
  order: 41
---

服务间双向 TLS（mutual TLS，mTLS）让两端都出示证书。通道认证的是持有对应私钥的对端。工作负载身份（workload identity）回答哪个运行中的进程在调用。证书可以携带这份身份；拿着任意一张 TLS 证书，还没有策略能点名的工作负载身份。通道加密之后，这次调用能不能做，仍要另做授权。

机器身份怎么证明非人客户端是谁，见 [机器身份证明非人客户端是谁，不是人的登录](/docs/core-capabilities/machine-identity/)。证书把公钥绑到主体，见 [密钥与证书证明来源和对端，不是会话本身](/docs/core-capabilities/keys-and-certificates/)。SPIFFE 怎么命名、出示和取回工作负载身份，见 [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/)。零信任里 PE、PA、PEP 各停在哪，见 [零信任 IAM 架构 — 身份驱动的持续安全验证体系](/docs/advanced-topics/zero-trust-identity/)。本页不写 SPIRE 安装，也不写 Istio 产品手册。

## 服务间 mTLS 认证持有私钥的对端

RFC 8446 第 1 节把 TLS 的认证写成：“The server side of the channel is always authenticated; the client side is optionally authenticated.” 第 2 节写明，握手允许对等方“optionally authenticate each other”，并建立共享密钥材料。见 [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446)。普通 HTTPS 通常只核对服务器证书。服务间 mTLS 要求客户端也出示证书。

RFC 8705 把 mutual TLS 写成：“in addition to the normal TLS server authentication with a certificate, a client presents its X.509 certificate and proves possession of the corresponding private key to a server when negotiating a TLS session.” 见 [RFC 8705](https://www.rfc-editor.org/rfc/rfc8705)。服务间调用里，发起连接的一侧是 TLS 客户端，接受连接的一侧是 TLS 服务器。两侧都要证明自己持有证书对应的私钥。

RFC 5280 第 3.1 节写明：公钥证书是“data structures that bind public key values to subjects”。绑定由受信任的 CA 对证书签名来断言。见 [RFC 5280](https://www.rfc-editor.org/rfc/rfc5280)。对端核对证书链之后，知道的是：这把公钥被绑到某个主体上，并且对面能证明自己持有对应私钥。

握手建立的共享密钥用来保护应用层流量。RFC 8446 把保密性写成通道建立后的数据只对端点可见。加密让旁路读不到内容。认证回答对端是谁。授权回答这次调用能不能做。认证与授权的分界见 [IAM 认证与授权深度辨析 — AuthN vs AuthZ 的核心区别与设计原则](/docs/fundamentals/authentication-vs-authorization/)。

NIST SP 800-207 写明：“Authentication and authorization (both subject and device) are discrete functions performed before a session to an enterprise resource is established.” 同一出版物还写明，零信任不按物理位置或网络位置给出隐式信任。见 [NIST SP 800-207](https://doi.org/10.6028/NIST.SP.800-207)。服务间调用若只看源 IP，或只看通道已经加密，这次调用是否该被允许，仍没有决定。

RFC 8705 还定义了把 OAuth 访问令牌绑到客户端证书上。同一规范写明，证书绑定令牌和 mTLS 客户端认证“don't necessarily need to be deployed or used together”。令牌怎么绑到持有证明，见 [OAuth 2.0 DPoP 深度解析 — Sender-Constrained Token 的原理与实战](/docs/protocols/oauth2-dpop/)。本页不把服务间 mTLS 写成 OAuth 页。

## 工作负载身份回答哪个进程在调用

工作负载身份是机器身份里针对运行中进程的那一类。SPIFFE 规范把 workload 写成 compute processes。进程没有稳定 IP 时，对端仍要能核对它是谁。这和人的会话不是同一份身份。能力层定义见机器身份页。

mTLS 可以把这份身份放进证书里出示。证书里的主体或 URI SAN，可以被策略引用。持有任意一张还在有效期内的 TLS 证书，只说明对端能证明自己持有对应私钥，并且这把公钥被绑到某个主体上。策略能不能点名这个进程，要看证书里的名字是不是工作负载身份，以及校验方是不是按这个名字做决策。

一张给公网站点用的服务器证书，认证的是这台服务器。它可以参与 TLS，也可以参与 mTLS。策略若只写“对端出示了某张证书”，还没有写出哪个工作负载在调用。证书不是会话，见密钥与证书页。

## SPIFFE 给工作负载命名并签发身份

SPIFFE（Secure Production Identity Framework for Everyone）是工作负载身份的一种协议。规范总览写明三件事：SPIFFE ID 是实体的名字，SVID 携带这份身份并供密码学核对，Workload API 让工作负载取回自己的 SVID。见 [SPIFFE.md](https://github.com/spiffe/spiffe/blob/main/standards/SPIFFE.md)。字段、编码和联邦步骤以 SPIFFE 协议页为准。本页不重写那一章。

X.509-SVID 把 SPIFFE ID 写进证书的 URI SAN。规范写明，用密码学身份建立安全通信通道是值得做的，而 TLS 广泛使用基于 X.509 的认证。见 [X509-SVID.md](https://github.com/spiffe/spiffe/blob/main/standards/X509-SVID.md)。服务间 mTLS 可以用这种 SVID 当证书。用了 SVID，通道上才有一个可以被策略点名的工作负载名字。没有上 SPIFFE，也可以做服务间 mTLS；那时对端核对的是另一套证书主体，不是 SPIFFE ID。

SPIFFE 解决工作负载怎么命名、怎么出示、怎么取回身份。它不决定这个身份能访问哪些资源。对端核对完 SPIFFE ID 之后，还要另行授权。

## SPIRE 是 SPIFFE 的一种实现

SPIRE 官方页把自己写成：“SPIRE is a production-ready implementation of the SPIFFE APIs that performs node and workload attestation in order to securely issue SVIDs to workloads, and verify the SVIDs of other workloads, based on a predefined set of conditions.” 见 [About SPIRE](https://spiffe.io/docs/latest/spire-about/)。SPIRE 可以给工作负载签发 SVID。它是运行时，不是 SPIFFE 协议本身。

没有上 SPIRE，也可以有其他 SPIFFE 实现，也可以用别的证书做服务间 mTLS。上了 SPIRE，也不等于服务间调用已经按工作负载身份做完授权。本页不写安装、attestation 配置或回滚。可复现的 SPIRE 签发与 mTLS 验证、回滚见 [SPIRE 签发 SVID 后，mTLS 仍要核对 SPIFFE ID](/docs/solution-blogs/spire-mtls-svid/)。

## Istio 可以终止 mTLS，并另行做授权

Istio 官方把 service mesh 写成：“A service mesh is an infrastructure layer that gives applications capabilities like zero-trust security, observability, and advanced traffic management, without code changes.” 同一页把 Istio 写成 service mesh。见 [The Istio service mesh](https://istio.io/latest/docs/concepts/what-is-istio/)。它是服务网格，不是身份提供方（Identity Provider，IdP）。

Istio 安全页把认证分成两类。Peer authentication 用于服务间认证，“Istio offers mutual TLS as a full stack solution for transport authentication”。Request authentication 用于终端用户认证，“to verify the credential attached to the request”，可以校验 JWT，也可以接 OpenID Connect 提供方。见 [Istio Security](https://istio.io/latest/docs/concepts/security/)。人在哪登录、令牌由谁签发，仍在你接上的 IdP。Istio 可以校验这些令牌，它自己不是签发人的登录令牌的那一方。

同一页写明：服务间请求走 mTLS 时，客户端侧代理和服务端侧代理建立 mutual TLS 连接；随后“The server side Envoy authorizes the request. If authorized, it forwards the traffic to the backend service”。授权策略在服务端代理上执行，返回 `ALLOW` 或 `DENY`。“For workloads without authorization policies applied, Istio allows all requests.” mTLS 核对完对端之后，没有授权策略时，请求仍会被放行。通道加密不等于授权。

网格里的 mTLS 可以给零信任提供传输层认证。零信任架构仍要 PE、PA、PEP、身份输入和持续评估。本页不写 Istio 安装、策略 YAML 或迁移步骤。Istio 干什么、不干什么，见 [Istio 终止网格 mTLS 并做授权，本身不是 IdP](/docs/implementation/istio-deep-dive/)。

## 相邻边界不在这页

人怎么登录、怎么保持会话，见 [IAM 单点登录（SSO）架构模式、会话管理与跨域方案](/docs/core-capabilities/sso-single-sign-on/)。服务间 mTLS 认证的是进程或服务对端，不是坐在浏览器前的人。

设备是谁、设备状态怎么交给 IAM，见 [设备身份与设备信任核对设备，不是人的登录](/docs/core-capabilities/device-trust/)。设备证书可以标识设备。设备身份不是工作负载身份。

OAuth 2.0 的 Client Credentials 让机密客户端向授权服务器换访问令牌。见 [OAuth 2.0 用授权模式签发和约束令牌](/docs/protocols/oauth2-deep-dive/)。那是授权服务器签发的令牌，不是服务间 mTLS 通道上的对端证书。两者可以同时存在。

数据库密码、API Key、证书放哪、怎么轮换，见 [OpenBao 管机器密钥，不是给人登录的身份提供方](/docs/implementation/openbao-deep-dive/)。密钥库可以保管 TLS 私钥。保管秘密和控制谁能证明自己，是两件事。

每一次访问是否仍值得信任，以及 PE、PA、PEP 各停在哪，见零信任页。服务间 mTLS 可以给那套架构提供对端身份输入，不能单独实现零信任。

## 一次能分开的核对

1. 通道上两端是否都出示了证书，并证明持有对应私钥
2. 证书里的名字是不是策略能点名的工作负载身份，还是任意一张 TLS 证书
3. 这个名字是否由 SPIFFE 这类协议命名和签发，还是另一套证书主体
4. 签发和轮换是否由 SPIRE 这类运行时完成
5. 通道认证之后，授权是否另行做过；网格若在路径上，它是否只终止了 mTLS

缺第 2 项，就会把“对端有证书”当成“这个工作负载已经被点名”。缺第 5 项，就会把通道加密当成这次调用已经被允许。

## 本页停在哪

本页写服务间 mTLS、工作负载身份，以及它们和 SPIFFE、SPIRE、Istio 的边界。下一页读 [实现与实践](/docs/implementation/)。
