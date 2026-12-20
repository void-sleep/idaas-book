---
title: "OpenLDAP 用 slapd 存目录，本身不是身份服务器"
description: "OpenLDAP 是开源 LDAP 实现：slapd 保存目录条目，客户端用 Bind 和 Search 访问。它干什么、不干什么，以及和 FreeIPA、LLDAP、Keycloak 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 66
---

OpenLDAP 是轻量目录访问协议（LDAP）的开源实现。官方写明这套软件包括独立 LDAP 守护进程 slapd、LDAP 协议库，以及工具、实用程序和示例客户端。见 [OpenLDAP Software](https://www.openldap.org/)。本书把它放在目录身份源一侧。LDAP 协议怎么访问目录，见 [LDAP 与目录服务](/docs/protocols/ldap-directory-services/)。专页只讲 OpenLDAP 是干什么的。

软件按 [OpenLDAP Public License Version 2.8](https://www.openldap.org/software/release/license.html) 发布。许可证允许自建和改源码，不等于免运维。当前版本以官网发布为准。

## 它干什么

目录里保存用户、组这类条目。客户端用某个 DN 和口令做 Bind；Bind 成功，才说明这组凭据被目录接受。随后可以用 Search 读条目。LDAP 的现行协议文本是 RFC 4511。见 LDAP 章。

套件里的 slapd 是独立 LDAP 服务器。还有 lloadd，可以当独立 LDAP 负载均衡，也可以当 slapd 模块。见 OpenLDAP Software。后面的 Dex、Keycloak、Authelia 或其他登录服务，都是拿这套 Bind 结果去签发自己的会话或令牌。

可复现的 Bind、搜索权限和证书名核对见 [OpenLDAP 作为身份源时，先核对 bind、搜索权限和证书名](/docs/solution-blogs/openldap-identity-source/)。把 OpenLDAP 接到 Dex，见 [用 Dex 把 OpenLDAP 接到 Kubernetes OIDC](/docs/solution-blogs/dex-identity-federation/)。接到 Keycloak，见 [Keycloak LDAP / Active Directory 用户联邦](/docs/solution-blogs/keycloak-ldap-ad-federation/)。

## 它不干什么

OpenLDAP 不是身份提供方（Identity Provider，IdP）。它不签发 OIDC ID Token，也不签发 SAML 断言。应用要把浏览器送到登录页时，仍看 Keycloak 或 Dex。

它不是 Kerberos 域。Windows 域登录走 Kerberos 票据，不是 LDAP Search。见 LDAP 章。OpenLDAP 也不自带 FreeIPA 那套 MIT Kerberos 和 Dogtag。

它不是业务系统的授权引擎。目录可以保存组。订单能不能改，仍由应用自己判断。

默认部署下，匿名搜索、用户自搜和 LDAPS 证书名都可能失败。方案笔记记录了这些失败。把 OpenLDAP 当成身份源之前，先单独核对目录。

自建时，schema、索引、复制、证书和备份都在你这边。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [FreeIPA](/docs/implementation/freeipa-deep-dive/) 比，FreeIPA 在目录之上还提供 Kerberos、主机身份和证书。OpenLDAP 停在 LDAP 服务器。需要 Linux 域时，看 FreeIPA。只需要目录给应用或 IdP 做 Bind 时，看 OpenLDAP。

和 [LLDAP](/docs/implementation/lldap-deep-dive/) 比，LLDAP 明确不以完整 LDAP 服务器为目标，只提供简化的认证接口和网页用户管理。需要完整 slapd、复制和自定义 schema 时，看 OpenLDAP。只需要给自托管应用一个轻量用户库时，看 LLDAP。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 把 OpenLDAP 当用户联邦源，再向应用暴露 OIDC / SAML。OpenLDAP 继续当目录。

和 Active Directory 比，AD 是 Windows 目录和 Kerberos 域。OpenLDAP 是开源 LDAP 服务器，不替代 AD 的域登录。

## 何时用

你要一台开源 LDAP 目录，给应用、Dex、Keycloak 或 Authelia 做 Bind 和 Search，并且能值班 schema、证书和备份时，再评估 OpenLDAP。

需要 Linux 域、Kerberos 和主机身份时，看 FreeIPA。只需要轻量用户库和网页管理时，看 LLDAP。应用要的是 OIDC / SAML 登录时，先看 Keycloak，再把 OpenLDAP 接成上游。团队不接受自建值班时，自建不是默认答案。
