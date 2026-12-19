---
title: "LDAP 与目录服务 — IAM 身份源集成、Active Directory 对接与目录同步"
description: "本页讲 LDAP 如何访问目录、IAM 如何把 AD 当身份源，并划清 LDAP 与 Kerberos。LDAP 用 Bind 和 Search 访问目录；Windows 域登录走 Kerberos 票据，不是同一份协议。"
date: 2024-02-04T00:00:00+08:00
sidebar:
  order: 28
---


## IAM 目录服务概述 — LDAP 与 Active Directory 基础

目录服务是一种专门为读操作优化的分布式数据库，用于存储组织化的、层次化的信息。在 IAM 体系中，目录服务是最重要的身份数据源——大多数企业的员工身份仍然以 LDAP/AD 为权威来源，IAM 平台通过 LDAP 协议消费这些身份数据，再向现代应用暴露 OIDC/SAML 等标准协议。

本页写 LDAP 如何访问目录，以及 IAM 如何把 AD / LDAP 当身份源。LDAP 的现行协议文本是 [RFC 4511](https://www.rfc-editor.org/rfc/rfc4511)：客户端用 Bind、Search 等操作访问目录服务。Kerberos V5 是另一份协议（[RFC 4120](https://www.rfc-editor.org/rfc/rfc4120)）：它在开放网络上用票据核对主体身份。Windows 域登录走 Kerberos，不是 LDAP Search。本页不规定 Kerberos 的票据交换。

### 为什么不是关系数据库？

| 特性 | 目录服务 | 关系数据库 |
|-----|---------|-----------|
| 读/写比例 | 100:1 或更高 | 变化多样 |
| 数据模型 | 层次化（树状） | 关系化（表） |
| 查询语言 | LDAP Filter | SQL |
| 性能优化 | 索引和缓存优先 | 事务和一致性 |
| 数据结构 | 灵活 Schema | 固定 Schema |
| 典型用途 | 身份查找、认证 | 业务数据处理 |
| 扩展方式 | 只读副本 | 读写分离 |

目录服务是为"查找"而生的：员工查找、组查找、认证等操作要求极低的延迟和极高的读并发，这正是目录服务的设计目标。

## LDAP 协议基础

当前 LDAPv3 协议文本是 [RFC 4511](https://www.rfc-editor.org/rfc/rfc4511)；信息模型见 [RFC 4512](https://www.rfc-editor.org/rfc/rfc4512)。

### LDAP 数据模型

LDAP 数据以**树状结构**（Directory Information Tree, DIT）组织：

```
              dc=example,dc=com
              │
    ┌─────────┼─────────┐
    │         │         │
ou=users   ou=groups  ou=services
    │         │
cn=张三    cn=engineers
```

每个节点称为一个 **Entry**（条目），具有：

- **DN（Distinguished Name）**：唯一标识符，如 `cn=张三,ou=users,dc=example,dc=com`（字符串表示见 [RFC 4514](https://www.rfc-editor.org/rfc/rfc4514)）
- **ObjectClass**：定义条目类型（如 `person`, `organizationalPerson`, `inetOrgPerson`；后者见 [RFC 2798](https://www.rfc-editor.org/rfc/rfc2798)）
- **Attributes**：属性（如 `mail`, `uid`, `userPassword`）

### 常见 ObjectClass

```
top
├── person
│   ├── organizationalPerson
│   │   └── inetOrgPerson（最常用，包含 mail, uid 等现代属性）
│   └── residentialPerson
├── groupOfNames（静态组）
├── groupOfUniqueNames（静态组，uniqueMember 替代 member）
└── organizationalUnit
```

### LDAP 操作

| 操作 | 描述 |
|-----|------|
| Bind | 认证连接到 LDAP 服务器（[RFC 4511](https://www.rfc-editor.org/rfc/rfc4511)、[RFC 4513](https://www.rfc-editor.org/rfc/rfc4513)） |
| Search | 查询目录（最常用操作） |
| Compare | 比较某个属性值 |
| Add | 添加新条目 |
| Delete | 删除条目 |
| Modify | 修改条目属性 |
| ModifyDN | 重命名或移动条目 |
| Unbind | 断开连接 |

### LDAP Search

```
ldapsearch -H ldaps://ldap.example.com \
  -D "cn=admin,dc=example,dc=com" \
  -w password \
  -b "ou=users,dc=example,dc=com" \
  "(&(objectClass=inetOrgPerson)(department=engineering))" \
  cn mail uid

参数说明：
  -H: LDAP 服务器 URI
  -D: Bind DN（管理员 DN）
  -w: 密码
  -b: 搜索 Base
  "(&(...)(...))": LDAP Filter
  cn mail uid: 要返回的属性
```

### LDAP Filter 语法

过滤器的字符串表示由 [RFC 4515](https://www.rfc-editor.org/rfc/rfc4515) 定义。

```
运算符：
&  — AND
|  — OR
!  — NOT
=  — 相等
>= — 大于等于
<= — 小于等于
~= — 约等于
*  — 通配符

示例：
"(objectClass=person)"                     — 所有人员条目
"(&(objectClass=person)(department=IT))"   — IT 部门的人员
"(|(department=IT)(department=HR))"        — IT 或 HR 人员
"(!(department=IT))"                       — 非 IT 人员
"(cn=张*)"                                 — 姓张的（CN 以"张"开头）
"(mail=*@example.com)"                     — example.com 邮箱用户
```

## Active Directory

Microsoft Active Directory 是最广泛部署的目录服务。多数企业仍把 AD 作为员工身份的权威来源，因此 IAM 平台几乎都要和 AD 对接。不对接的代价很具体：员工入职得在 AD 和 IAM 里各建一次账号，离职得在两边各停用一次；任何一边漏掉，就会留下一个能继续登录的账号。

### AD 核心概念

- **Domain（域）**：AD 的基本管理单位
- **Domain Controller（DC，域控制器）**：运行 AD 域服务
- **OU（Organizational Unit，组织单位）**：用于组织对象和应用组策略
- **Group Policy（组策略）**：集中管理的安全策略（密码策略、审计策略等）
- **Global Catalog（全局编录）**：整个林中所有对象的子集缓存，用于跨域搜索
- **Forest（林）**：多个共享 Schema 的域树的集合
- **Trust（信任关系）**：域/林之间的信任关系

### AD 域登录与 LDAP 不是同一件事

AD DS 是目录服务：存储用户账户等信息，并让授权用户访问这些信息（[Active Directory Domain Services overview](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/virtual-dc/active-directory-domain-services-overview)）。员工登录 Windows 域时，核对的是 Kerberos 主体，不是一次 LDAP Search。

Windows Server 实现 Kerberos V5。用户登录时，Kerberos 客户端联系密钥分发中心（KDC），证明身份并取得票据授予票据（TGT）。Windows 上的 KDC 跑在域控制器上，并把该域的 AD DS 数据库当作安全账户库（[Kerberos authentication overview in Windows Server](https://learn.microsoft.com/en-us/windows-server/security/kerberos/kerberos-authentication-overview)）。[RFC 4120](https://www.rfc-editor.org/rfc/rfc4120) 规定 Kerberos 用认证服务器、票据授予服务和票据来核对主体身份。本页不写 AS / TGS / AP 交换，也不把那段流程画成 LDAP 操作。

Negotiate 在 Kerberos 不可用时可以改走 NTLM（[Microsoft Kerberos](https://learn.microsoft.com/en-us/windows/win32/secauthn/microsoft-kerberos)）。那是 Windows 认证包的选择，不是 LDAP Bind。

### AD + LDAP

AD 通过 LDAP 暴露目录查询。[RFC 4511](https://www.rfc-editor.org/rfc/rfc4511) 第 4.2 节写明：Bind 让客户端和服务器交换认证信息，应把它看成 authenticate 操作。简单 Bind 的名称/密码机制用 DN 和密码建立已认证授权状态（[RFC 4513](https://www.rfc-editor.org/rfc/rfc4513) 第 5.1.3 节）。SASL Bind 可以使用任何 SASL 机制（RFC 4513 第 5.2 节）。若该机制是 GSSAPI，它可以携带 Kerberos V5（[RFC 4752](https://www.rfc-editor.org/rfc/rfc4752)），但那仍是一次 LDAP Bind，用来建立这条 LDAP 会话的授权状态，不是 Windows 域登录本身。

IDaaS 同步用户时，通常用服务账号做 LDAP Bind，再 Search。这不替代域登录的 Kerberos。

```
# 在 AD 中搜索用户（memberOf 反向查询为 AD 特有，标准 LDAP 需配置 memberOf overlay）
ldapsearch -H ldaps://dc.example.com \
  -D "CN=Administrator,CN=Users,DC=example,DC=com" \
  -w password \
  -b "DC=example,DC=com" \
  "(&(objectClass=user)(memberOf=CN=Engineers,OU=Groups,DC=example,DC=com))" \
  sAMAccountName mail displayName
```

## 开源 LDAP 实现

### OpenLDAP

最广泛使用的开源 LDAP 服务器。

```bash
# 安装
apt install slapd ldap-utils

# 配置基础 DN 和管理员密码
dpkg-reconfigure slapd

# 验证
ldapsearch -x -H ldap://localhost -b "dc=example,dc=com"
```

### 389 Directory Server

由 389 Project 社区维护（源自 Red Hat/Fedora），Keycloak 文档列为推荐的 LDAP 实现之一。

### ApacheDS

纯 Java 实现的 LDAP 服务器，适合嵌入 Java 应用。

## IAM 中的 LDAP 集成模式

### 模式一：LDAP 作为 IAM 用户联合源（User Federation）

IAM 平台连接到 LDAP，将 LDAP 用户导入（或实时查询）：

```
IAM ←─ LDAP(S) ─→ LDAP Server (AD/OpenLDAP)
```

用户仍在 LDAP 中管理，IAM 只是"消费"这些用户。

### 模式二：LDAP 同步 + 本地缓存

定时同步 LDAP 用户到 IAM 自己的存储：

- 用户属性发生变化时同步（增量同步）
- 新增/禁用/删除用户时同步
- 保留同步日志和错误处理

### 模式三：IAM 作为 LDAP 代理

应用连接到 IAM 暴露的 LDAP 端点，IAM 后端再代理到真正的 LDAP：

```
App → LDAP → IAM → AD/LDAP
```

这对于兼容只支持 LDAP 的遗留应用非常有用。

## LDAPS 与 StartTLS

### LDAPS（LDAP over SSL）

使用专用端口（636），在整个连接期间全程加密。这是生产环境的推荐方式。端口 636 是 LDAPS 的常用部署约定；LDAPv3 的 TLS 与认证机制见 [RFC 4513](https://www.rfc-editor.org/rfc/rfc4513)。

### StartTLS

在普通 LDAP 连接（端口 389）上通过 StartTLS 扩展升级到 TLS（[RFC 4511](https://www.rfc-editor.org/rfc/rfc4511)、[RFC 4513](https://www.rfc-editor.org/rfc/rfc4513)）。但 StartTLS 存在降级风险。[RFC 9325](https://www.rfc-editor.org/rfc/rfc9325) 规定：当协议同时定义动态升级和独立 TLS 端口时，实现 MUST 支持独立 TLS 端口，管理员 MUST 优先配置该端口。新部署若无端口限制应直接用 LDAPS，仅在必须复用 389 端口时才考虑 StartTLS。

### TLS 最佳实践

- 使用有效证书（非自签名）
- 证书有效期遵循 CA/B Forum 趋势（公开信任证书已普遍缩短至 90 天内，内部 CA 1 年以内）
- 客户端验证服务端证书（不跳过验证）

## 性能优化

1. **合理设计索引**：对频繁搜索的属性建立索引（uid, mail, member 等）。
2. **限制搜索范围**：搜索结果数量限制 + 搜索时间限制。
3. **分页查询**：使用 Simple Paged Results Control（[RFC 2696](https://www.rfc-editor.org/rfc/rfc2696)）。
4. **读写分离**：主服务器负责写，只读副本负责查询。
5. **连接池**：客户端使用连接池，避免频繁建立和断开连接。
6. **缓存**：合理利用 LDAP 服务器和客户端的缓存。

## IAM LDAP 集成 FAQ

### Q1：IAM 平台为什么还要对接 LDAP？OIDC/SAML 不够吗？

OIDC 和 SAML 解决的是**认证协议**问题——用户怎么登录。但「用户数据存在哪里」是另一个问题。大多数企业的人力资源系统和 AD 域控已经维护了多年的员工身份数据（部门、职位、直属上级、组成员关系等），IAM 平台不能要求企业重新录入一遍。

LDAP 在 IAM 中的角色是**身份源（Identity Source）**——IAM 通过 LDAP 读取已有身份数据，然后作为桥接层向现代应用暴露 OIDC/SAML。换句话说：LDAP 是输入端，OIDC/SAML 是输出端。

### Q2：IAM 对接 AD 时，应该用 LDAP 还是 Kerberos？

先看你要做的事。两份协议可以同时出现在同一个 AD 环境里，但不是同一份协议。

| 场景 | 协议 | 说明 |
|------|------|------|
| **用户同步、属性与组查询** | LDAP | Bind 之后 Search。读的是目录条目，不是 Kerberos 票据 |
| **IAM 用密码核对目录账号** | LDAP Bind | 简单 Bind 用 DN 和密码建立该 LDAP 会话的授权状态（RFC 4513） |
| **Windows 域登录、已登录用户访问域内服务** | Kerberos | 客户端向 KDC 取 TGT，再取服务票据（RFC 4120） |
| **密码策略** | 无直接协议 | AD 密码策略由域策略控制，IAM 端通常只看到 Bind 或登录是否成功 |

Keycloak 把这两件事分成两个功能：User Federation 从 LDAP 和 Active Directory 同步用户；Kerberos bridge 自动认证已经登录到 Kerberos 服务器的用户（[Keycloak Server Administration Guide](https://www.keycloak.org/docs/latest/server_admin/)）。对接 AD 做用户联邦，走的是 LDAP。只有要接住已经完成的 Kerberos 登录时，才进入 Kerberos。本页写前者。

### Q3：IAM 场景下，LDAP 搜索性能怎么优化？

IAM 的一个常见坑是：用户登录时，IAM 去 LDAP 查询组成员关系，结果因为 `memberOf` 递归查询（特别是嵌套组）导致登录超时。

优化经验：

1. **用分页查询（Paged Results Control）**代替一次性拉取全部结果
2. **限制递归深度**：Keycloak LDAP 配置中 `LDAP_MEMBEROF_NESTED_GROUPS_DEPTH` 设为 1-3，不要无限递归
3. **缓存组成员关系**：IAM 端定期同步组信息到本地缓存，登录时读缓存而非实时查 LDAP
4. **为搜索属性建索引**：AD/OpenLDAP 端对 `uid`、`mail`、`member` 等高频搜索字段建索引
5. **连接池配置**：IAM 到 LDAP 的连接池大小根据并发登录量调整（建议初始 10-20，峰值场景 50+）

### Q4：LDAP 和 SCIM 在 IAM 中有什么区别？要两个都配吗？

| 维度 | LDAP | SCIM |
|------|------|------|
| 协议年代 | 1993（LDAPv3：1997；现行文本 RFC 4511，2006） | 2015（SCIM 2.0：[RFC 7643](https://www.rfc-editor.org/rfc/rfc7643)/[RFC 7644](https://www.rfc-editor.org/rfc/rfc7644)） |
| 数据格式 | LDIF / ASN.1 BER | JSON |
| 操作模式 | 查询为主（IAM 主动拉取） | 推送为主（身份源主动同步） |
| 用户生命周期 | 无原生支持（需脚本/定时任务） | 原生支持（创建、更新、禁用、删除事件） |
| 现代应用支持 | 差（SaaS 应用很少直接支持 LDAP） | 好（Okta、Azure AD、Keycloak 都支持 SCIM） |
| IAM 中的角色 | 已有 AD/LDAP 的身份对接 | 云应用间的用户自动同步 |

两者不是二选一，而是互补：**LDAP 负责对接存量目录服务（AD），SCIM 负责云应用间的用户生命周期自动化**。关于 SCIM 的更多细节，参见 [SCIM 协议详解](/docs/protocols/scim-protocol/)。

## 小结

LDAP 和目录服务是 IAM 基础设施的「身份水源」——对于大多数企业来说，Active Directory 仍然是员工的权威身份源。IAM 平台的核心能力之一就是与这些目录服务无缝集成：通过 LDAP/LDAPS 读取已有身份数据，再通过 OIDC/SAML 向现代应用暴露标准化的身份服务。关于 Keycloak 对接 LDAP/AD 的具体配置步骤、同步策略和排错方法，参见 [Keycloak LDAP / AD 用户联邦实战指南](/docs/solution-blogs/keycloak-ldap-ad-federation/)。

## 参考规范

- [RFC 4511 — LDAP: The Protocol](https://www.rfc-editor.org/rfc/rfc4511)
- [RFC 4512 — LDAP: Directory Information Models](https://www.rfc-editor.org/rfc/rfc4512)
- [RFC 4513 — LDAP: Authentication Methods and Security Mechanisms](https://www.rfc-editor.org/rfc/rfc4513)
- [RFC 4514 — LDAP: String Representation of Distinguished Names](https://www.rfc-editor.org/rfc/rfc4514)
- [RFC 4515 — LDAP: String Representation of Search Filters](https://www.rfc-editor.org/rfc/rfc4515)
- [RFC 2696 — Simple Paged Results](https://www.rfc-editor.org/rfc/rfc2696)
- [RFC 2798 — inetOrgPerson](https://www.rfc-editor.org/rfc/rfc2798)
- [RFC 4120 — Kerberos V5](https://www.rfc-editor.org/rfc/rfc4120)
- [RFC 4752 — The Kerberos V5 (GSSAPI) SASL Mechanism](https://www.rfc-editor.org/rfc/rfc4752)
- [RFC 9325 — TLS/DTLS Recommendations](https://www.rfc-editor.org/rfc/rfc9325)
- [Kerberos authentication overview in Windows Server](https://learn.microsoft.com/en-us/windows-server/security/kerberos/kerberos-authentication-overview)
- [Active Directory Domain Services overview](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/virtual-dc/active-directory-domain-services-overview)

## 本页停在哪

本页停在 LDAP 作为目录访问协议、AD 作为身份源的查询与同步、传输安全，以及 LDAP 与 Kerberos 的边界。本页不规定 Kerberos 票据交换。下一页读 [OAuth 2.0 DPoP](/docs/protocols/oauth2-dpop/)。
