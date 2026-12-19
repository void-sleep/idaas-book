---
title: "SPIFFE 给工作负载签发可验证身份"
description: "本页讲 SPIFFE 如何给工作负载签发 SPIFFE ID 和 SVID，以及 Workload API 如何取回身份。人的登录和授权决策不在这份规范里。"
date: 2026-12-19T00:00:00+08:00
sidebar:
  order: 30
---

SPIFFE（Secure Production Identity Framework for Everyone）给工作负载签发可验证身份。工作负载指运行中的计算进程。规范规定三件事：身份怎么命名（SPIFFE ID）、身份怎么出示和核对（SVID）、进程怎么取回这份身份（Workload API）。规范总览见 [SPIFFE.md](https://github.com/spiffe/spiffe/blob/main/standards/SPIFFE.md)。

微服务、容器编排和云环境里，IP 地址和网络位置变化很快。SPIFFE 总览写明：只允许特定 IP 之间通信的网络策略，在这种复杂度下难以扩展；组织需要一套面向工作负载的一等身份框架。零信任把身份当成访问决策的输入，见 [零信任 IAM 架构](/docs/advanced-topics/zero-trust-identity/)。SPIFFE 覆盖其中的工作负载身份。零信任架构本身仍由那一章展开。

常见实现是 [SPIRE](https://spiffe.io/docs/latest/spire-about/)。本页写到协议边界，不写 SPIRE 部署。可复现的 SPIRE 签发与 mTLS 验证、回滚见 [SPIRE 签发 SVID 后，mTLS 仍要核对 SPIFFE ID](/docs/solution-blogs/spire-mtls-svid/)。

## SPIFFE 解决什么

SPIFFE 规范的目标是：在异构环境和组织边界之间，为服务引导并签发身份。工作负载拿到短期密码学身份文档后，可以向对端证明自己是谁，例如用 X.509-SVID 建立 TLS 连接，或出示 JWT-SVID。

它解决的是这些问题：

- 进程没有稳定 IP，对端仍能核对它的身份。
- 身份名字有统一写法，不同平台上的服务可以互相认证。
- 进程启动时还没有预共享密钥，也能从本地接口取回身份。
- 不同信任域之间可以交换信任束，再核对对方签发的 SVID。

这些都是身份与认证。对端核对完 SPIFFE ID 之后，还要另行决定这个身份能做什么。

## SPIFFE ID

SPIFFE ID 是一个 [RFC 3986](https://www.rfc-editor.org/rfc/rfc3986) URI，形如 `spiffe://trust-domain-name/path`。它是实体的名字。定义见 [SPIFFE-ID.md](https://github.com/spiffe/spiffe/blob/main/standards/SPIFFE-ID.md)。

合法 SPIFFE ID 必须满足：

- scheme 为 `spiffe`
- 信任域名非空
- 不得带 query 或 fragment

信任域名是 URI 的 authority。`host` 必须小写，只能包含 `a-z0-9.-_`，不得带 `userinfo`、端口或百分号编码。路径可以分层，但路径含义由管理员定义，规范不规定 `payments/mysql` 一定表示某个服务。

规范给出的例子：

```
spiffe://staging.example.com/payments/mysql
spiffe://k8s-west.example.com/ns/staging/sa/default
spiffe://example.com/9eebccd2-12bf-40a6-b262-65fe0487d453
```

实现必须支持最长 2048 字节的 SPIFFE ID，且不应生成更长的 URI。scheme 和信任域名大小写不敏感，路径大小写敏感。

信任域名没有全球注册机构。两个信任域可以偶然选到同一个名字；它们仍可各自运行，但无法联邦，因为各自的密码学信任根不同。

## SVID

SVID（SPIFFE Verifiable Identity Document）携带 SPIFFE ID，并能被密码学核对。它自己不是一种新文档格式。规范定义了三种编码：X.509 证书、JWT、WIT。一份有效 SVID 必须由该 SPIFFE ID 所在信任域内的权威签名。

SVID 至少包含 SPIFFE ID 和有效签名；公钥可选。若带公钥，对应私钥由被签发方保留，用来证明自己持有这份 SVID。

### X.509-SVID

X.509-SVID 把 SPIFFE ID 写进证书的 URI SAN。见 [X509-SVID.md](https://github.com/spiffe/spiffe/blob/main/standards/X509-SVID.md)。

叶子证书必须恰好有一个 URI SAN。验证方遇到多于一个 URI SAN 的 SVID，必须拒绝。叶子证书的 SPIFFE ID 必须带非根路径；`cA` 必须为 `false`；必须设 `digitalSignature`，不得设 `keyCertSign` 或 `cRLSign`。签名证书是 CA 证书，不得用于认证。

路径验证走 [RFC 5280](https://www.rfc-editor.org/rfc/rfc5280)。验证所需的 CA bundle 如何取回，由 Workload API 规定，不在 X.509-SVID 文本里。

X.509-SVID 可以用来建立加密通信通道。服务间 mTLS 怎么落地，本页不展开。

### JWT-SVID

JWT-SVID 用于在七层边界上出示身份。它是带限制的 JWT，必须用 JWS Compact Serialization。见 [JWT-SVID.md](https://github.com/spiffe/spiffe/blob/main/standards/JWT-SVID.md)。

验证方必须检查：

- `alg` 属于规范列出的签名算法，否则拒绝
- `sub` 是被签发工作负载的 SPIFFE ID
- `aud` 存在，且包含验证方自己的受众
- `exp` 存在且未过期

JWT-SVID 是 bearer token。规范要求 `aud` 和 `exp`，但仍然无法在保持 JWT 兼容的前提下消除重放。多个受众时，收到令牌的一方可以把同一令牌再出示给另一个受众。规范强烈建议单受众，并尽量缩短 `exp`。传输 JWT-SVID 的每一跳都应提供保密性；同一主机内的 Unix domain socket 是例外。

JWT 的通用结构见 [JWT](/docs/protocols/jwt-deep-dive/)。JWT-SVID 的 `sub` 装的是工作负载的 SPIFFE ID。OIDC ID Token 的 `sub` 标识登录用户，见 [OpenID Connect](/docs/protocols/openid-connect/)。

WIT-SVID 是第三种编码，规范状态为 Incubating，见 [WIT-SVID.md](https://github.com/spiffe/spiffe/blob/main/standards/WIT-SVID.md)。Workload API 规定 X.509-SVID 与 JWT-SVID 两个 profile 必须支持，WIT-SVID profile 可选。

## Workload API

工作负载通过 Workload API 取回自己的 SVID，以及对外应信任的 CA bundle。这些 bundle 也用于联邦。见 [SPIFFE_Workload_API.md](https://github.com/spiffe/spiffe/blob/main/standards/SPIFFE_Workload_API.md)。

接口由 Workload Endpoint 提供。见 [SPIFFE_Workload_Endpoint.md](https://github.com/spiffe/spiffe/blob/main/standards/SPIFFE_Workload_Endpoint.md)。

```mermaid
graph LR
    W["工作负载进程"] -->|"本地 gRPC"| E["Workload Endpoint"]
    E --> A["Workload API"]
    A -->|"SVID + bundle"| W
    W -->|"出示 SVID"| P["对端工作负载"]
    P -->|"用 bundle 核对"| P
```

Endpoint 通常只在本机暴露，并且不应把同一实例给多台主机用。传输必须是 gRPC，优先 Unix Domain Socket。客户端可以配置 socket，否则读环境变量 `SPIFFE_ENDPOINT_SOCKET`，例如 `unix:///path/to/endpoint.sock` 或 `tcp://127.0.0.1:8000`。

每个请求必须带 gRPC metadata `workload.spiffe.io: true`。缺这个头，服务端必须返回 `InvalidArgument`，客户端不应重试。这是为了防 SSRF：攻击者若不能控制出站 gRPC metadata，就不能借 SSRF 访问 Endpoint。

Workload Endpoint 不得要求客户端做直接认证。引导阶段的工作负载通常还没有可用于认证的密钥。实现应用带外方式核对调用方，例如查内核 socket 状态，或由编排器把 socket 放进指定容器。这些方法不得要求工作负载主动参与。

客户端若无权领取任何 X.509-SVID，服务端应返回 `PermissionDenied`。X.509-SVID 响应里的证书链和私钥是 ASN.1 DER，不是 PEM；私钥必须未加密。

客户端应尽量保持连接，接收服务端推送的完整更新。每条流消息都带全量信息，不是差量。SVID 轮换或 bundle 变化后，工作负载靠这条流更新本地材料。

## 信任域与联邦

信任域是身份命名空间，由一组签发密钥做密码学锚。这些密钥放在 SPIFFE bundle 里。bundle 是 [RFC 7517](https://www.rfc-editor.org/rfc/rfc7517) JWK Set。见 [SPIFFE_Trust_Domain_and_Bundle.md](https://github.com/spiffe/spiffe/blob/main/standards/SPIFFE_Trust_Domain_and_Bundle.md)。

验证 SVID 时，必须选该 SVID 所在信任域的 bundle。若 bundle 的 `keys` 为空，或处理后没有可用密钥，该信任域的全部 SVID 都必须视为无效。

联邦是取回外部信任域的 bundle，再交给本域工作负载，使它能核对外部 SVID。见 [SPIFFE_Federation.md](https://github.com/spiffe/spiffe/blob/main/standards/SPIFFE_Federation.md)。同一组织里，staging 与 production、PCI 与非 PCI，常用不同信任域隔开。规范强烈建议每把权威密钥只用于一个信任域；跨域复用密钥会削弱隔离。

外部信任域的 SVID 里若带自定义断言，不能按本域同名字段直接相信。规范的例子是：信任域 A 和 B 都有名为 `role` 的属性时，A 里的 `admin` 不等于 B 里的 `admin`。

## SPIFFE 不解决什么

下面这些事，SPIFFE 规范没有答案，或者明确留给实现和部署方。

| 问题 | SPIFFE 做到哪 | 不做什么 |
|------|----------------|----------|
| 工作负载是谁 | 签发并核对 SPIFFE ID / SVID | 不决定这个身份能访问哪些资源 |
| 人的登录 | 不在范围内 | 不替代 OIDC、SAML 或会话 |
| 授权模型 | 可把 SPIFFE ID 当授权输入 | 不定义 RBAC、ABAC、ReBAC |
| 路径含义 | 只限制字符集和形式 | 不规定路径必须对应服务名或 Kubernetes ServiceAccount |
| 信任域名 | 给出语法 | 不提供全球注册，也不保证不撞名 |
| JWT-SVID 重放 | 要求 `aud`、`exp`，建议短有效期 | 不把 bearer token 变成持有证明 |
| 调用 Workload API 的进程是谁 | 要求带外核对，且工作负载不必参与 | 不规定具体怎么做 node / workload attestation |
| 密钥与证书运营 | SVID 有效期，bundle 会轮换 | 不是通用密钥管理系统 |

OAuth 2.0 的 Client Credentials 解决的是客户端向授权服务器换取访问令牌。见 [OAuth 2.0](/docs/protocols/oauth2-deep-dive/)。那是授权服务器签发的访问令牌，不是工作负载之间的 SPIFFE 身份。两者可以同时存在：先用 SVID 证明进程身份，再另行决定它能调哪些 API。

人的身份、机器身份能力层、密钥管理，以及服务间 mTLS 的部署边界，都不在本页。服务间 mTLS 认证持钥对端，以及它和工作负载身份、SPIRE、Istio 的边界，见 [服务间 mTLS 核对持钥对端，工作负载身份另核](/docs/core-capabilities/mtls-workload-identity/)。

## 和零信任的关系

零信任要求不按网络位置给出隐式信任。服务间调用若只看源 IP，工作负载一旦漂移或被冒用，这条信任就失效。SPIFFE 给这些调用提供可核对的工作负载身份，供策略执行点或对端服务使用。

零信任里的 PE、PA、PEP，以及人的会话持续评估、设备信任和 MFA，仍在 [零信任 IAM 架构](/docs/advanced-topics/zero-trust-identity/)。零信任章把服务间 mTLS 列为加密支柱。SPIFFE 提供这条通道上可以核对的工作负载身份。

## 参考规范

- [SPIFFE overview](https://github.com/spiffe/spiffe/blob/main/standards/SPIFFE.md)
- [SPIFFE ID and SVID](https://github.com/spiffe/spiffe/blob/main/standards/SPIFFE-ID.md)
- [X.509-SVID](https://github.com/spiffe/spiffe/blob/main/standards/X509-SVID.md)
- [JWT-SVID](https://github.com/spiffe/spiffe/blob/main/standards/JWT-SVID.md)
- [WIT-SVID](https://github.com/spiffe/spiffe/blob/main/standards/WIT-SVID.md)
- [SPIFFE Workload API](https://github.com/spiffe/spiffe/blob/main/standards/SPIFFE_Workload_API.md)
- [SPIFFE Workload Endpoint](https://github.com/spiffe/spiffe/blob/main/standards/SPIFFE_Workload_Endpoint.md)
- [SPIFFE Trust Domain and Bundle](https://github.com/spiffe/spiffe/blob/main/standards/SPIFFE_Trust_Domain_and_Bundle.md)
- [SPIFFE Federation](https://github.com/spiffe/spiffe/blob/main/standards/SPIFFE_Federation.md)
- [RFC 3986](https://www.rfc-editor.org/rfc/rfc3986)
- [RFC 5280](https://www.rfc-editor.org/rfc/rfc5280)
- [RFC 7517](https://www.rfc-editor.org/rfc/rfc7517)
- [RFC 7519](https://www.rfc-editor.org/rfc/rfc7519)
- [About SPIRE](https://spiffe.io/docs/latest/spire-about/)

## 本页停在哪

本页停在 SPIFFE 的身份命名、SVID、Workload API、信任域与联邦，以及它解决什么、不解决什么。本页不写 SPIRE 部署，也不写服务间 mTLS 落地。下一页读 [零信任 IAM 架构](/docs/advanced-topics/zero-trust-identity/)。
