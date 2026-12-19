---
title: "机器身份证明非人客户端是谁，不是人的登录"
description: "机器身份回答服务、工作负载或非人客户端如何证明自己是谁。工作负载身份只覆盖运行中的进程。它不是人的登录，也不是 SPIFFE 或密钥管理本身。"
date: 2026-12-20T00:00:00+08:00
sidebar:
  order: 38
---

机器身份（machine identity）是服务、工作负载或非人客户端用来证明自己是谁的身份。工作负载身份（workload identity）是其中一类：对象是运行中的计算进程。人打开登录页、过 MFA、拿会话，证明的是人。服务账号不是人；人登录成功，也不等于某个进程已经出示了自己的身份。

NIST 术语表把 non-person entity（NPE）写成：“An entity related to information technology with a digital identity that acts in cyberspace, but is not a human actor.” 它可以是组织、硬件、软件或信息制品。见 [non-person entity (NPE)](https://csrc.nist.gov/glossary/term/non_person_entity)。本书把机器身份收在这类非人行动者上。设备身份另有信号来源，见 [设备身份与设备信任核对设备，不是人的登录](/docs/core-capabilities/device-trust/)。

人怎么登录、怎么保持会话，见 [IAM 单点登录（SSO）架构模式、会话管理与跨域方案](/docs/core-capabilities/sso-single-sign-on/) 和 [多因素认证要求至少两类不同因素](/docs/core-capabilities/multi-factor-authentication/)。账号从创建走到注销，见 [身份生命周期从创建管到注销](/docs/fundamentals/identity-lifecycle/)。SPIFFE 协议见 [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/)。密钥引擎见 [OpenBao 管机器密钥，不是给人登录的身份提供方](/docs/implementation/openbao-deep-dive/)。客户端向授权服务器换访问令牌，见 [OAuth 2.0 用授权模式签发和约束令牌](/docs/protocols/oauth2-deep-dive/)。零信任把身份当成访问决策的输入，见 [零信任 IAM 架构](/docs/advanced-topics/zero-trust-identity/)。密钥与证书各自证明什么，见 [密钥与证书证明来源和对端，不是会话本身](/docs/core-capabilities/keys-and-certificates/)。本页不写产品部署。

## 机器身份回答谁在调用

IAM 基础页把服务身份写成 API 调用、微服务，特征是无人工交互。生命周期页把服务账户创建列为新应用或微服务需要机器身份的触发事件。这些对象要能被对端或授权服务器核对，而不是借用某个员工的用户名。

OAuth 2.0 的 Client Credentials 是一种授权方式。RFC 6749 第 1.3.4 节写明，客户端凭证通常用在客户端代表自己行动时：“the client is acting on its own behalf (the client is also the resource owner)”。第 4.4 节要求该授权类型 MUST only be used by confidential clients；客户端向授权服务器认证后，授权服务器若核对通过就签发访问令牌。见 [RFC 6749](https://www.rfc-editor.org/rfc/rfc6749)。这证明的是这个 OAuth 客户端，不是坐在浏览器前的人。授权模式对比仍在 OAuth 章。

Keycloak 的服务账号加 Client Credentials，是产品里怎么给自动化调用拿令牌。配置见 [Keycloak Admin REST API 调用](/docs/keycloak/admin-api/)。本页不写那套配置。

## 人的登录覆盖不到工作负载

人的身份覆盖登录、MFA、会话和用户生命周期。员工入职建号、离职注销，走的是人的账号。SSO 让人认证一次后访问已授权应用。这些步骤都假设有一个能输入口令、拿第二因素、维持会话的人。

服务账号没有这些动作。给流水线发一个人工账号，日志会对上某个人，实际调用方却是进程。反过来，管理员登录了控制台，也不能据此认为某个 Pod 或后台任务已经证明了自己。零信任要求不按网络位置给隐式信任；服务间调用若只看源 IP，或只看“刚才有人登录过”，工作负载漂移或被冒用后这条判断就失效。

工作负载身份处理的是运行中的进程。SPIFFE 规范把 workload 写成 compute processes。进程没有稳定 IP 时，对端仍要能核对它是谁。这和人的会话不是同一份身份。

## SPIFFE 签发工作负载身份，不是这页的协议正文

SPIFFE 是工作负载身份的一种协议。规范总览写明三件事：SPIFFE ID 是实体的名字，SVID 携带这份身份并供密码学核对，Workload API 让工作负载取回自己的 SVID。见 [SPIFFE.md](https://github.com/spiffe/spiffe/blob/main/standards/SPIFFE.md)。字段、编码和联邦步骤以 [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/) 为准。本页不重写那一章。

SPIFFE 解决工作负载怎么命名、怎么出示、怎么取回身份。它不替代人的 OIDC、SAML 或会话，也不决定这个身份能访问哪些资源。OAuth Client Credentials 签发的是授权服务器的访问令牌，不是工作负载之间的 SPIFFE 身份。两者可以同时存在。

没有上 SPIFFE，也可以有机器身份：机密客户端用自己的凭证向授权服务器证明自己，就是一种机器身份。上了 SPIFFE，也不等于密钥已经集中管理，更不等于零信任已经落地。

## 拿着秘密，还没有工作负载身份

密钥管理存放并按身份发放秘密、密钥和证书。OpenBao 官方把它写成 identity-based secrets and encryption management。secret 包括 API tokens、encryption keys、passwords 和 certificates。客户端先认证，再按策略取秘密或调用加密能力。见 [What is OpenBao?](https://openbao.org/docs/what-is-openbao/)。本书把 OpenBao 放在密钥管理一侧，不当成机器身份的定义。产品定位见 OpenBao 页。

进程配置文件里有一串数据库密码，只说明它持有秘密。对端仍可能不知道这个进程是谁。反过来，工作负载出示了可核对的身份，也不等于数据库密码、TLS 私钥或 API Key 已经从配置里拿掉。密钥库可以保管这些材料；保管秘密和控制谁能证明自己，是两件事。

密钥与证书在身份系统里各自证明什么，见 [密钥与证书证明来源和对端，不是会话本身](/docs/core-capabilities/keys-and-certificates/)。

## 一次能核对的机器身份要对上这些对象

1. 非人主体：哪个服务、哪个工作负载、哪个 OAuth 客户端，而不是某个员工的登录名
2. 它出示什么：客户端凭证、证书、SVID，或其他可核对材料
3. 谁来核对：对端服务、授权服务器，或本地的身份接口
4. 这份身份能活多久，泄露后怎么收回
5. 所有者是谁：哪个团队对这个服务账号或工作负载负责

缺所有者，审查时就会被跳过。[IGA 审查账号与权限是否仍该保留](/docs/core-capabilities/identity-governance/) 写过：服务账号和共享账号没有所有者，审查邮件发不出去。机器身份要能被治理，仍不是 IGA 审查本身。

认证回答你是谁，授权回答你能做什么。机器身份停在前者。访问令牌里的 scope、SPIFFE ID 被策略引用，都是后续授权输入。

## 何时不用这页来解

你要解决的是员工怎么登录、要不要 MFA、会话何时过期，去读 SSO、MFA 和 [IAM 会话管理与 Token 生命周期](/docs/advanced-topics/iam-session-management/)，不要先给每个人发服务账号。

你要解决的是 SPIFFE ID 怎么写、SVID 怎么验、Workload API 怎么取回身份，去读 SPIFFE 协议页。

你要解决的是数据库密码、API Key、证书放哪、怎么轮换，去读 OpenBao 定位页。签名密钥、TLS 证书和加密密钥各自证明什么，去读 [密钥与证书证明来源和对端，不是会话本身](/docs/core-capabilities/keys-and-certificates/)。

你要解决的是每一次访问是否仍值得信任，去读零信任页。机器身份可以给那套架构提供非人调用方的身份输入，不能单独实现零信任。服务间 mTLS 认证持钥对端，以及它和工作负载身份的边界，见 [服务间 mTLS 核对持钥对端，工作负载身份另核](/docs/core-capabilities/mtls-workload-identity/)。

你要解决的是特权账号和特权会话，去读 [PAM 管特权账号和特权会话，不是最小权限本身](/docs/core-capabilities/privileged-access/)。有的特权路径会用到服务账号，但 PAM 管的是提升后的访问，不是机器身份的定义。

## 本页停在哪

本页写机器身份和工作负载身份是什么，以及它们和人的身份、SPIFFE、密钥管理的边界。下一页读 [密钥与证书证明来源和对端，不是会话本身](/docs/core-capabilities/keys-and-certificates/)。
