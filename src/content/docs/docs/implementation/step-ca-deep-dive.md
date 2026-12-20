---
title: "step-ca 签发短期证书，不是给人登录的 IdP"
description: "Smallstep step-ca 是在线证书颁发机构，签发 X.509 和 SSH 证书。它干什么、不干什么，以及和 OpenBao、SPIRE、Keycloak 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 70
---

`step-ca` 是一台在线证书颁发机构（Certificate Authority，CA）。官方把它写成用于自动化管理 X.509 和 SSH 证书的在线 CA，是 `step` 命令行的服务端。它用 TLS 保护，提供多种证书发放方式（provisioner）、证书模板和可插拔数据库后端。见 [step-ca server](https://smallstep.com/docs/step-ca/)。本书把它放在证书一侧。它不是给人登录的身份提供方（Identity Provider，IdP）。

服务端仓库 [certificates](https://github.com/smallstep/certificates) 以 [Apache License 2.0](https://github.com/smallstep/certificates/blob/master/LICENSE) 发布。许可证允许自建和改源码，不等于免运维。当前稳定版以 [GitHub Releases](https://github.com/smallstep/certificates/releases) 为准。官方也提供托管的 Smallstep authority。自建和托管不是同一份交付。

## 它干什么

`step-ca` 签发用于 TLS、双向 TLS（mutual TLS，mTLS）、文档签名等用途的 X.509 证书，也可以给用户和主机签发 SSH 证书。见 step-ca server。

发放方式决定谁有资格拿到证书。官方列出的例子包括：任意 ACMEv2 客户端的 ACME 挑战、OAuth OIDC 单点登录令牌、AWS / GCP / Azure 的云实例身份文档，以及配置管理工具签发的一次性短 JWK。OIDC 令牌可以来自 Keycloak 或 Dex 这类你自己托管的提供方。见同一页。

它可以在已有根 CA 之下当在线中间 CA，给旧 PKI 补 ACME。根 CA 按设计保持离线。见同一页的 Limitations。密钥和证书在身份系统里证明什么，见 [密钥与证书证明来源和对端，不是会话本身](/docs/core-capabilities/keys-and-certificates/)。服务间 mTLS 见 [服务间 mTLS 核对持钥对端，工作负载身份另核](/docs/core-capabilities/mtls-workload-identity/)。

## 它不干什么

`step-ca` 不是给人登录的 IdP。OIDC provisioner 接受的是上游 IdP 已经签发的令牌。人在哪登录，仍在 Keycloak。

它不是 SPIRE。SPIRE 按 SPIFFE 证明工作负载并签发 SVID。`step-ca` 按 provisioner 签发 X.509 或 SSH 证书。证书可以用于 mTLS，持有一张 TLS 证书不等于策略能点名的工作负载身份。

它不是 OpenBao 或 Vault 那种通用密钥引擎。后两者还管静态密钥、动态数据库凭证和加密操作。`step-ca` 的主路径是证书。

官方写明的限制包括：只从一台配置好的中间 CA 签发；不支持单层 PKI；主动吊销（CRL、OCSP）选项很少；没有证书透明日志集成。见 step-ca server 的 Limitations。这些限制决定它适合简单的两级 PKI，不适合所有证书场景。

自建时，根密钥保护、中间 CA、数据库、升级和备份都在你这边。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [OpenBao](/docs/implementation/openbao-deep-dive/)、[Vault](/docs/implementation/vault-deep-dive/) 比，后两者是密钥引擎，PKI 只是其中一种引擎。只需要内部 CA、ACME 和短证书时，先看 `step-ca`。还要动态数据库凭证和通用密钥路径时，看密钥引擎。

和 [SPIRE](/docs/implementation/spire-deep-dive/) 比，SPIRE 发的是带 SPIFFE ID 的工作负载身份。`step-ca` 发的是通用 X.509 / SSH 证书。策略要点名 SPIFFE ID 时，看 SPIRE。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 管人的登录。`step-ca` 可以接受 Keycloak 签发的 OIDC 令牌，再给人发证书。Keycloak 仍是 IdP。

和 FreeIPA 内置的 Dogtag CA 比，FreeIPA 的证书系统服务 Linux 域。`step-ca` 是单独的在线 CA，不附带目录和 Kerberos。

## 何时用

你要一台内部在线 CA，给服务、主机或经 OIDC 登录的人签发短期 X.509 或 SSH 证书，并且能值班根密钥和中间 CA 时，再评估 `step-ca`。需要 ACME 自动续期时，它的发放方式对得上。

只需要人登录应用时，先看 Keycloak。只需要 SPIFFE 工作负载身份时，看 SPIRE。还要通用密钥和动态数据库凭证时，看 OpenBao 或 Vault。官方限制已经写明你需要 CRL、OCSP 或单层 PKI 时，不要把 `step-ca` 当成默认答案。团队不接受自建值班、也不走托管 authority 时，自建不是默认答案。
