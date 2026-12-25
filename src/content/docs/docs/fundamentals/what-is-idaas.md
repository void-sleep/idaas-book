---
title: "什么是 IDaaS：第三方托管交付的 IAM"
description: "IDaaS 是第三方托管并负责运维的 IAM。自己部署并值守的 Keycloak 是自建 IAM，不因为对外提供登录就变成 IDaaS。已有 AD 仍可作上游身份源。"
date: 2024-01-01T00:00:00+08:00
lastmod: 2026-12-25T00:00:00+08:00
sidebar:
  order: 11
---

IDaaS（Identity as a Service，身份即服务）是第三方托管并负责运维的 IAM。账号、登录、授权和审计跑在服务方的基础设施上，应用用 OIDC、SAML 或 SCIM 接入。自己部署、自己升级和值守的 Keycloak 是自建 IAM；它对公司内部提供统一登录，也不改变这个运维责任。

IAM 这套能力本身见 [IAM 是什么](/docs/fundamentals/what-is-iam/)。两者怎么选，见 [IAM 是能力范畴，IDaaS 是交付形态](/docs/fundamentals/iam-vs-idaas/)。

## 判断看谁在运维

同一套登录能力，可以装在自己的机房，也可以买成服务。分界不在会不会发令牌，在谁部署、谁升级、出了故障谁值守。

| 看什么 | 自建 IAM | IDaaS |
| --- | --- | --- |
| 部署 | 自己的数据中心或私有云 | 服务方托管 |
| 升级和值守 | 自己的团队 | 服务方 |
| 身份数据 | 在自己的基础设施里 | 在服务方的基础设施里，要单独看驻留和导出 |
| 常见例子 | 自己运维的 Keycloak、CAS、Dex | Okta、Auth0、Microsoft Entra ID |

厂商给的专属实例，只要仍由厂商升级和值守，还是 IDaaS。实例不和别的租户共用进程，不改变运维责任。

下面这些不要叫成 IDaaS：

- 自己安装的 Keycloak，即使全公司都走它登录。
- 只把内网目录暴露到公网。
- 应用自己的用户表。

## 已经有 AD 时怎么接

Active Directory 继续管员工账号。IDaaS 或自建身份提供方通过 LDAP 或 LDAPS 同步这些账号，再向应用提供 OIDC 或 SAML。SaaS 应用通常不直接用 LDAP 登录，所以目录还在，应用侧仍要一个会说这些协议的身份服务。

同步和联邦的配置见 [Keycloak LDAP / AD 用户联邦](/docs/solution-blogs/keycloak-ldap-ad-federation/)。员工身份和客户身份不要塞进同一套账号，见 [CIAM 与 Workforce IAM](/docs/advanced-topics/iam-vs-ciam-workforce/)。

## 什么时候仍然自建

数据不能离开机房、认证流要按内部流程改、或者已经有人值守升级和灾备时，自建 IAM 仍然成立。身份数据留在本地，应用仍应该用 OIDC 或 SAML 接入，不要继续依赖只在内网成立的 Kerberos、NTLM 或私有令牌。

没有人值守时，先评估托管服务。自建的成本不只是把软件装上，还有升级、密钥轮换、备份恢复和故障值守。

## 选型时核对这几项

- 应用要用的协议：OAuth 2.0、OIDC、SAML、SCIM。
- 身份数据存在哪里，能不能按标准格式导出。
- 升级、备份和故障由谁值守。
- 现有目录怎么同步，离职后账号何时失效。

产品怎么分层，见 [IDaaS 市场先分成托管服务与开源自建](/docs/implementation/other-idaas-solutions/)。从托管服务迁回自建时，密码能不能导出、回调地址怎么切，见 [IAM 是能力范畴，IDaaS 是交付形态](/docs/fundamentals/iam-vs-idaas/)。
