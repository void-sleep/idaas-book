---
title: "FreeIPA 给 Linux 域提供目录、Kerberos 和证书"
description: "FreeIPA 把目录、Kerberos 和证书收成一套 Linux 域身份服务。它干什么、不干什么，以及和 OpenLDAP、Active Directory、Keycloak 的边界。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 65
---

FreeIPA 是一套给 Linux / UNIX 网络用的身份与认证系统。官方把它写成集成的安全信息管理方案，组合 389 Directory Server、MIT Kerberos、NTP、DNS 和 Dogtag 证书系统，并提供网页界面和命令行管理工具。见 [What is FreeIPA?](https://www.freeipa.org/page/About)。本书把它放在目录与域身份一侧。

源码仓库的 [COPYING](https://codeberg.org/freeipa/freeipa/raw/branch/master/COPYING) 是 GNU General Public License Version 3。许可证允许自建和改源码，不等于免运维。发行版里的软件包版本以各发行版为准。见 [Downloads](https://www.freeipa.org/page/Downloads)。

## 它干什么

FreeIPA 服务器集中保存用户、组、主机和其他安全管理对象，并提供认证、授权和账号信息。见 What is FreeIPA?。

数据主存在 389 Directory Server，这是多主 LDAP 目录。单点登录走 MIT Kerberos KDC。证书由基于 Dogtag 的证书颁发机构签发。域名可选由集成的 ISC Bind 管理。客户端常用 SSSD，把 FreeIPA 当成认证和身份提供者。见同一页。

多台 FreeIPA 服务器可以组成一个域，用来做冗余和扩展。管理可以走网页界面或 `ipa` 命令行。见同一页。LDAP 协议怎么访问目录，以及 LDAP 与 Kerberos 的边界，见 [LDAP 与目录服务](/docs/protocols/ldap-directory-services/)。

## 它不干什么

FreeIPA 不是给 Web 应用签发 OIDC / SAML 令牌的那台身份提供方（Identity Provider，IdP）。应用要把浏览器送到登录页、拿回 ID Token 时，仍看 Keycloak 这类身份服务器。FreeIPA 可以当上游目录和 Kerberos 域。

它不是单纯的 OpenLDAP。OpenLDAP 提供 slapd 和 LDAP 工具。FreeIPA 在目录之上还装了 Kerberos、证书和主机身份。

它不是 Active Directory。Windows 域登录走 Kerberos，目录走 LDAP，这是 AD 的组合。FreeIPA 面向 Linux / UNIX 网络，用的是 389 Directory Server 和 MIT Kerberos。

它不是业务系统的授权引擎。主机能不能登录、用户在不在某个组，由域来回答。订单能不能改，仍由应用自己判断。

自建时，DNS、时间同步、复制、证书和升级都在你这边。没有人值班这些事，自建带来的是运维负担。

## 和相邻软件差在哪

和 [OpenLDAP](/docs/implementation/openldap-deep-dive/) 比，OpenLDAP 是 LDAP 服务器套件。FreeIPA 用 389 Directory Server 存数据，并加上 Kerberos 和证书。只需要一台 LDAP 目录给应用 bind 时，先看 OpenLDAP。需要 Linux 域登录、主机身份和域内证书时，再评估 FreeIPA。

和 [LLDAP](/docs/implementation/lldap-deep-dive/) 比，LLDAP 是简化的 LDAP 认证接口，目标不是完整 LDAP 服务器。FreeIPA 是完整的域身份系统。

和 [Keycloak](/docs/fundamentals/what-is-keycloak/) 比，Keycloak 把目录当用户联邦源，再向应用暴露 OIDC / SAML。FreeIPA 管域内的用户、主机和 Kerberos。常见接法是 Keycloak 联邦 FreeIPA，而不是让 FreeIPA 直接当 Web SSO 服务器。

和 Active Directory 比，两者都能提供目录和 Kerberos。AD 是 Windows 域。FreeIPA 是 Linux 域。已有 AD 时，不要为了换目录再引入 FreeIPA，除非你明确要一套 Linux 域。

## 何时用

你有一批 Linux / UNIX 主机，要集中管用户、主机、Kerberos 登录和域内证书，并且能值班 DNS、复制和证书时，再评估 FreeIPA。

只需要 LDAP 目录给应用或 IdP 做 bind 时，先看 OpenLDAP。只需要给自托管应用一个轻量用户库时，看 LLDAP。应用要的是 OIDC / SAML 登录时，先看 Keycloak，再决定上游目录是 FreeIPA、OpenLDAP 还是 AD。团队不接受自建值班时，自建不是默认答案。
