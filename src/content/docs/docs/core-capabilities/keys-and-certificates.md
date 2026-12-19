---
title: "密钥与证书证明来源和对端，不是会话本身"
description: "签名密钥让身份提供方或授权服务器证明令牌或断言来自自己。校验方需要公钥，常见来源是 JWKS。TLS 证书认证服务器，mTLS 还可认证客户端。证书不是用户会话；加密不是认证。密钥库产品页不是这项能力的定义。"
date: 2026-12-20T00:00:00+08:00
sidebar:
  order: 39
---

密钥和证书在身份系统里做三件不同的事。签名密钥让身份提供方（Identity Provider，IdP）或授权服务器证明一张令牌或一份断言来自它。TLS 证书认证对端服务器；双向 TLS（mutual TLS，mTLS）还可以认证客户端。加密密钥保护数据或令牌的内容。这三件事都不等于用户已经登录，也不等于某个进程已经有了机器身份。

令牌怎么签、`kid` 怎么对上公钥，见 [JWT 深入解读 — 结构、声明、验证与安全最佳实践](/docs/protocols/jwt-deep-dive/)。工作负载怎么出示 SVID 证书，见 [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/)。密钥引擎产品定位见 [OpenBao 管机器密钥，不是给人登录的身份提供方](/docs/implementation/openbao-deep-dive/)。非人客户端怎么证明自己是谁，见 [机器身份证明非人客户端是谁，不是人的登录](/docs/core-capabilities/machine-identity/)。令牌绑到持有证明，见 [OAuth 2.0 DPoP 深度解析 — Sender-Constrained Token 的原理与实战](/docs/protocols/oauth2-dpop/)。本页不写产品部署，也不写中国落地约束。

## 签名密钥证明令牌或断言来自签发方

JSON Web Signature（JWS）用数字签名或消息认证码保护内容。RFC 7515 把 JWS Signature 写成：“Digital signature or MAC over the JWS Protected Header and the JWS Payload.” 见 [RFC 7515](https://www.rfc-editor.org/rfc/rfc7515)。校验方用对应密钥核对这份签名后，才能判断内容有没有被改过、是不是持有该密钥的一方签出来的。

非对称签名时，签发方保留私钥，校验方只需要公钥。JSON Web Key（JWK）是表示密码学密钥的 JSON 对象；JWK Set 是一组 JWK。RFC 7517 写明：“A JSON Web Key (JWK) is a JavaScript Object Notation (JSON) data structure that represents a cryptographic key.” 同一规范还定义了 JWK Set。见 [RFC 7517](https://www.rfc-editor.org/rfc/rfc7517)。工程里常把这份 JWK Set 叫做 JWKS。

OpenID Connect Discovery 1.0 把 `jwks_uri` 定为 REQUIRED，并写明它是 OP 的 JWK Set 文档地址：“This contains the signing key(s) the RP uses to validate signatures from the OP.” 同一条还写明：“The JWK Set MUST NOT contain private or symmetric key values.” 见 [OpenID Connect Discovery 1.0](https://openid.net/specs/openid-connect-discovery-1_0.html)。依赖方拿到的是公钥，不是 IdP 的签名私钥。

`kid` 用来对上具体密钥。RFC 7517 第 4.5 节写明：“The "kid" (key ID) parameter is used to match a specific key. This is used, for instance, to choose among a set of keys within a JWK Set during key rollover.” RFC 7515 第 4.1.4 节把 JWS 头里的 `kid` 写成提示：“a hint indicating which key was used to secure the JWS.” 轮换期间，校验方要能同时认出新旧公钥；结构和验证步骤以 JWT 页为准。本页不重写那一章。

SAML 断言的签名与来源，见 [IAM SAML 2.0 身份联邦 — 断言、绑定、元数据与 SSO 流程图解](/docs/protocols/saml2/)。人登录之后的会话，见 [IAM 单点登录（SSO）架构模式、会话管理与跨域方案](/docs/core-capabilities/sso-single-sign-on/)。签名过的令牌或断言可以被会话使用，它本身不是那段会话。

## TLS 证书认证对端，不是用户会话

RFC 5280 第 3.1 节写明：“Users of a public key require confidence that the associated private key is owned by the correct remote subject (person or system) with which an encryption or digital signature mechanism will be used. This confidence is obtained through the use of public key certificates, which are data structures that bind public key values to subjects.” 绑定由受信任的 CA 对证书签名来断言。证书有有效期。见 [RFC 5280](https://www.rfc-editor.org/rfc/rfc5280)。

TLS 1.3 的握手允许对等方“optionally authenticate each other”，并建立共享密钥材料。见 [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446)。RFC 8705 把常见情况写成：“normal TLS server authentication with a certificate”。浏览器或客户端核对服务器证书，证明的是这台服务器，不是当前坐在浏览器前的人。

同一份 RFC 8705 把 mutual TLS 写成：“in addition to the normal TLS server authentication with a certificate, a client presents its X.509 certificate and proves possession of the corresponding private key to a server when negotiating a TLS session.” 见 [RFC 8705](https://www.rfc-editor.org/rfc/rfc8705)。客户端证书认证的是这个 TLS 客户端。OAuth 里，授权服务器还可以把访问令牌绑到客户端证书；证书绑定令牌和 mTLS 客户端认证是两套机制，RFC 8705 写明它们“don't necessarily need to be deployed or used together”。

一张还在有效期内的证书，只说明这把公钥被绑到某个主体上，并且对端能证明自己持有对应私钥。它不记录用户何时登录、会话何时过期、登出后还能不能用。会话与 Token 的创建、刷新、吊销，见 [IAM 会话管理与 Token 生命周期](/docs/advanced-topics/iam-session-management/)。服务间 mTLS 认证持钥对端，以及它和工作负载身份的边界，见 [服务间 mTLS 核对持钥对端，工作负载身份另核](/docs/core-capabilities/mtls-workload-identity/)。工作负载用 X.509-SVID 建 TLS，见 SPIFFE 页。

## 加密保护内容，不证明你是谁

RFC 7517 第 4.2 节把公钥用途写成：“The "use" (public key use) parameter identifies the intended use of the public key. The "use" parameter is employed to indicate whether a public key is used for encrypting data or verifying the signature on data.” 定义的值是 `sig` 和 `enc`。签名和加密可以用不同的密钥。OpenID Connect Discovery 还写明：同一把密钥同时用于签名和加密“NOT RECOMMENDED, as it is less secure”。

JSON Web Encryption（JWE）表示加密后的内容。RFC 7516 的摘要写明：“JSON Web Encryption (JWE) represents encrypted content using JSON-based data structures.” 相关的签名和 MAC 在 JWS 规范里。见 [RFC 7516](https://www.rfc-editor.org/rfc/rfc7516)。令牌被加密，只说明没有对应密钥的人读不到内容。能解密，也不等于签发方已经认过你是谁。

TLS 握手建立的共享密钥用来保护应用层流量。信道加密之后，应用仍要另行核对令牌、会话或客户端身份。认证回答你是谁，见 [认证与授权](/docs/fundamentals/authentication-vs-authorization/)。

## 密钥库产品管材料，不定义这项能力

密钥管理产品负责存放、签发、轮换和吊销密钥与证书。OpenBao 官方把自己写成 “identity-based secrets and encryption management system”。secret 包括 API tokens、encryption keys、passwords 和 certificates。它集中存放秘密；动态秘密在租约到期后自动吊销；官方也把吊销写成协助 key rolling。客户端先认证，再按策略取秘密或调加密能力。见 [What is OpenBao?](https://openbao.org/docs/what-is-openbao/)。产品定位、引擎和与 Keycloak 的边界，以 OpenBao 页为准。本页不写安装、解封或引擎挂载。

产品页回答的是这套软件干什么、不干什么。能力页回答的是身份系统为什么需要签名密钥、TLS 证书和加密密钥，以及它们各自证明什么。没有上 OpenBao，IdP 仍然要有签名密钥，HTTPS 仍然要有服务器证书。上了密钥库，也不等于令牌已经签对、证书已经被对端核对、或者用户会话已经建立。

## 拿着私钥，还没有机器身份

机器身份回答服务、工作负载或非人客户端如何证明自己是谁。持有私钥可以是这份证明的一部分：mTLS 要求客户端证明自己持有证书对应的私钥；SPIFFE 的 SVID 若带公钥，对应私钥由被签发方保留，用来证明自己持有这份 SVID。这些是出示身份时用到的密码学材料。

密钥存在哪里，不是机器身份这项能力本身。进程配置里有一把私钥，只说明它拿着秘密。对端仍可能不知道这个进程是谁，也不知道这把钥对应哪个主体、还能不能用。反过来，工作负载出示了可核对的身份，也不等于私钥已经从配置文件里拿掉。机器身份页写过：保管秘密和控制谁能证明自己，是两件事。

DPoP 把访问令牌绑到客户端持有的私钥上，证明的是这次请求的持有者，不是用户会话。DPoP 与 mTLS 的对比见 DPoP 页。本页不重写那张对照表。

## 一次能核对的密钥或证书要对上这些对象

1. 用途：签名、传输层认证，还是加密。同一把密钥不要默认兼做三件事
2. 私钥在谁手里：签发方、服务器、客户端，还是工作负载
3. 校验方从哪里取公钥或证书：JWK Set、证书链，或预先配置的信任材料
4. 这份材料证明的对象：令牌或断言的签发方、TLS 对端，还是被加密的内容
5. 有效期、轮换和吊销之后，旧材料还能不能用

缺用途，就会把加密密钥当成签名密钥，或把服务器证书当成用户登录凭证。

## 何时不用这页来解

你要解决的是 JWT 的 Header、声明、验证顺序和常见攻击，去读 JWT 页。本页只用签名和 JWKS 说明密钥在身份系统里的角色。

你要解决的是 SPIFFE ID 怎么写、SVID 怎么验、Workload API 怎么取回身份，去读 SPIFFE 协议页。

你要解决的是数据库密码、API Key、证书放哪、怎么轮换，去读 OpenBao 定位页。那是产品定位，不是这项能力的定义。

你要解决的是服务、工作负载或非人客户端如何证明自己是谁，去读机器身份页。持有私钥可以参与这份证明，密钥存储不是机器身份。

你要解决的是令牌被窃走之后还能不能重放，去读 DPoP 页。mTLS 证书绑定令牌的协议细节以 RFC 8705 和 DPoP 页的对照为准。

你要解决的是员工怎么登录、会话何时过期，去读 SSO 和会话管理页。证书不是用户会话。

## 本页停在哪

本页写密钥与证书在身份系统里各自证明什么，以及它们和会话、加密、密钥库产品、机器身份的边界。下一页读 [设备身份与设备信任核对设备，不是人的登录](/docs/core-capabilities/device-trust/)。
