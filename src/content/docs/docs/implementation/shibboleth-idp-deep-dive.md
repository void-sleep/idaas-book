---
title: "Shibboleth IdP 签发 SAML 断言，面向联邦"
description: "Shibboleth Identity Provider 是开源 SAML 身份提供方，给服务提供方签发断言。它干什么、不干什么，以及和 Keycloak、CAS、AD FS 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 71
---

Shibboleth Identity Provider（IdP）是一台开源身份提供方。官方站点把它写成单点登录方案：优先考虑用户体验和隐私，并让人员在组织内部和组织之间保持连接。见 [Shibboleth](https://shibboleth.net/)。SAML 章写明：Shibboleth 是教育和研究领域常用的 SAML 实现，eduGAIN、InCommon 等联邦用它做跨机构认证。见 [IAM SAML 2.0 身份联邦](/docs/protocols/saml2/)。本书把它放在 SAML 身份提供方一侧。专页只讲它是干什么的。

发行包里的 [LICENSE.txt](https://codeberg.org/Shibboleth/java-identity-provider/raw/branch/main/idp-distribution/src/main/resources/LICENSE.txt) 是 Apache License 2.0。许可证允许自建和改源码，不等于免运维。官方文档写明当前稳定版是 Identity Provider V5.3.0。见 [Identity Provider 5](https://shibboleth.atlassian.net/wiki/spaces/IDP5/overview)。软件从 [downloads/identity-provider](https://shibboleth.net/downloads/identity-provider/) 获取。

## 它干什么

服务提供方（Service Provider，SP）把浏览器送到 Shibboleth IdP。IdP 认证用户，再签发 SAML 断言给 SP。SAML 的断言、绑定和元数据见 SAML 章。

官方产品线还包括 Service Provider、Embedded Discovery Service 和 Metadata Aggregator。见 Shibboleth。IdP 负责签发断言；SP 负责在 Web 服务器一侧接住断言。发现服务帮用户选出该去哪一台 IdP。元数据聚合器给同时运营多台 IdP 的组织处理元数据。

SAML 章还写明：近年来 Shibboleth IdP（v4+）也增加了 OIDC 支持，不少教育联邦正在 SAML 与 OIDC 双协议运行。见 SAML 章。主职责仍是给联邦里的 SP 当 IdP。

## 它不干什么

Shibboleth IdP 不是完整的通用 IAM 套件。它不替代 Keycloak 那种同时覆盖 OIDC、OAuth 2.0、SAML 和管理面的身份服务器，除非你的应用和联邦本来就围着 SAML IdP 转。

它不是 Service Provider。SP 是另一件产品。把 IdP 装上，不等于应用已经能接住断言。

它不是目录本身。用户可以来自 LDAP 或其他认证源。目录怎么存条目，见 [OpenLDAP 用 slapd 存目录，本身不是身份服务器](/docs/implementation/openldap-deep-dive/) 和 [LDAP 与目录服务](/docs/protocols/ldap-directory-services/)。

它不是业务系统的授权引擎。断言说明这个人是谁、带了哪些属性。订单能不能改，仍由应用自己判断。

自建时，容器、证书、元数据、属性释放和升级都在你这边。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 是完整 IAM，应用可以走 OIDC、OAuth 2.0 或 SAML。Shibboleth IdP 的主路径是 SAML 联邦。新应用全部能走 OIDC、并且需要一台通用身份服务器时，先看 Keycloak。已经在教育联邦里跑 Shibboleth、SP 按 SAML 元数据对接时，继续看 Shibboleth。

和 [Apereo CAS](/docs/implementation/cas-apereo/) 比，CAS 用服务票据做 Web SSO，也可以讲 SAML。Shibboleth IdP 的主路径是给 SP 签发 SAML 断言。高校若已经按 CAS 票据对接，先看 CAS；若已经按 SAML 联邦对接，先看 Shibboleth。

和 AD FS 比，AD FS 是 Windows Server 上的联邦角色。微软建议新部署改走托管身份服务，迁移路径见 [AD FS 迁移 Microsoft Entra ID](/docs/solution-blogs/adfs-migration-entra-id/)。本书不展开完全闭源商业产品。已有 Shibboleth 联邦时，先看 Shibboleth 自己的升级和元数据，不要把 AD FS 的退场步骤直接套过来。

和 [OpenLDAP](/docs/implementation/openldap-deep-dive/)、[FreeIPA](/docs/implementation/freeipa-deep-dive/) 比，后两者是目录或域。Shibboleth IdP 认证之后签发断言，目录仍可以留在上游。

## 何时用

你要一台开源 SAML IdP，应用或联邦按 SAML 元数据和断言对接，并且能值班证书、元数据和属性释放时，再评估 Shibboleth IdP。教育联邦已经以 Shibboleth 为对接面时，它就是这条路径上的 IdP。

新应用全部能走 OIDC、并且需要完整 IAM 时，先看 Keycloak。已有 CAS 票据体系时，先看 CAS。只需要 LDAP 目录时，看 OpenLDAP 或 FreeIPA。团队不接受自建值班时，自建不是默认答案。
