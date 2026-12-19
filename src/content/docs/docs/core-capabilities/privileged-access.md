---
title: "PAM 管特权账号和特权会话，不是最小权限本身"
description: "PAM 控制特权账号和特权会话：谁能拿到提升后的访问、能用多久、走哪条路径、留下什么记录。最小权限是规则，零信任是架构，都不是 PAM 的别名。"
date: 2026-12-19T00:00:00+08:00
sidebar:
  order: 37
---

特权访问管理（Privileged Access Management，PAM）控制特权账号和特权会话：谁能拿到提升后的访问、能用多久、走哪条路径，以及这次会话里做了什么被记下来。它问的是特权路径怎么开、怎么关、怎么留痕。普通用户日常该有哪些权限，以及每一次访问现在是否仍该放行，都不是这页的问题。

最小权限的规则和落地步骤见 [IAM 最小权限原则落地指南](/docs/solution-blogs/iam-least-privilege-guide/)。零信任架构见 [零信任 IAM 架构](/docs/advanced-topics/zero-trust-identity/)。账号和权限还该不该留，见 [IGA 审查账号与权限是否仍该保留](/docs/core-capabilities/identity-governance/)。谁在何时做了什么，见 [IDaaS 审计与合规](/docs/core-capabilities/audit-and-compliance/)。本页不写产品部署，也不写机器身份。

## PAM 管什么

NIST 术语表把 privileged account 写成：“A system account with the authorizations of a privileged user.” 同一术语表里，SP 800-53 Rev. 5 的 privileged user 是：“A user that is authorized (and therefore, trusted) to perform security-relevant functions that ordinary users are not authorized to perform.” 见 [privileged account](https://csrc.nist.gov/glossary/term/privileged_account) 和 [privileged user](https://csrc.nist.gov/glossary/term/privileged_user)。

PAM 盯的是这类账号，以及它们被拿来做管理、改配置、碰安全功能时打开的那一段会话。普通员工只读自己的工单，不因为权限少就自动变成 PAM 对象。

NIST SP 800-53 的 AC-6(5) 要求：“Restrict privileged accounts on the system to [personnel or roles].” 方括号里是组织要定义的人员或角色。AC-6(2) 要求持有特权账号或角色的人，在访问非安全功能时改用非特权账号或角色。AC-6(10) 要求阻止非特权用户执行特权功能。AC-6(9) 要求记录特权功能的执行。见 [NIST SP 800-53 Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final)。本页引用的控制句取自 NIST 发布的 OSCAL 目录 SP 800-53 Rev. 5.2.0。

作为 IAM 能力，PAM 通常要能回答四件事：

- 谁有资格申请或持有特权
- 这次提升持续多久，到期怎么收回
- 人从哪条路径进去：日常账号提权、专用特权账号，还是紧急破窗
- 会话里执行了哪些特权操作，事后能否对上人和时间

站立特权指特权一直挂在账号上，不用申请，也不到期。常见失败从这里开始：管理员日常就用 root 或等价角色办公；几个人共用一个管理员账号，日志对不上具体的人；提权批了，到期却没收回。

## 最小权限是规则，PAM 是特权路径上的一种执行方式

AC-6 的控制句是：“Employ the principle of least privilege, allowing only authorized accesses for users (or processes acting on behalf of users) that are necessary to accomplish assigned organizational tasks.” 最小权限约束的是完成任务所需之外的访问不要给。对象包括普通用户，也包括代表用户做事的进程。本书把这条规则写在 [IAM 核心理念](/docs/fundamentals/iam-fundamentals/) 和最小权限落地页。

PAM 可以把这条规则落到特权访问上：默认不给站立管理员权限，需要时再提升，到期收回，并留下记录。普通员工只能看自己的工单、不能改别人的工单，这是最小权限，不是 PAM。收完管理员账号，也不等于全员权限已经最小化。

AC-6(7) 要求按组织定义的频率审查分配给角色或用户类别的权限，“to validate the need for such privileges”，必要时改派或收回。这是 IGA 的审查问题：这项特权现在还该不该留。PAM 管的是审查之后、或审查之间，特权路径本身怎么开。审查判定某人仍需要数据库管理员权限，不等于他可以整天挂着这个角色，也不等于这次登录走过审批。

## 零信任持续评估访问，PAM 只覆盖其中的特权会话

NIST SP 800-207（2020 年 8 月）把零信任写成：“Zero trust (ZT) provides a collection of concepts and ideas designed to minimize uncertainty in enforcing accurate, least privilege per-request access decisions in information systems and services in the face of a network viewed as compromised.” 零信任架构是采用这些概念的企业安全计划。第 2.1 节的基本信条包括：资源访问按会话授予，并只给完成任务所需的最小权限；认证和授权要动态执行，并在访问过程中持续重新评估。见 [NIST SP 800-207](https://doi.org/10.6028/NIST.SP.800-207)。

PAM 可以给这套架构提供特权会话上的控制：提升要重新评估，会话有时限，特权操作可记录。它不评估每一次普通读请求，不替代设备态势、威胁情报或策略引擎，也不因为部署了特权会话控制就等于实现了零信任。零信任也不是 PAM 的新名字。800-207 第 3 节列出的策略引擎数据源里有 ID management system，没有把 PAM 写成零信任的定义。

## 特权路径怎么收口

一条能用的特权路径至少要对上这些对象：

1. 请求人的日常身份，不是一个对不上人的共享管理员名
2. 被提升的特权账号或角色，以及它能碰哪些系统
3. 这次批准的理由、批准人和到期时间
4. 会话入口：从哪台跳板、哪个代理或哪个控制台进去
5. 会话里的特权操作记录

缺一项，事后就只能看到“管理员登录过”。审计页写日志字段和合规框架；本页只要求特权会话能对上人、时间和操作。密钥库可以保管特权凭证，但保管秘密不等于控制谁能开特权会话。密钥引擎的定位见 [OpenBao 管机器密钥，不是给人登录的身份提供方](/docs/implementation/openbao-deep-dive/)。

破窗账号是特例：正常审批路径不可用时，允许一条更短、更显眼的紧急路径。它仍要能对上人、限时，并在事后被审查。破窗不是“平时也用这个账号”的借口。

## 何时不用 PAM 来解

你要解决的是普通用户的角色太粗、默认允许、权限永不过期，去读 [IAM 最小权限原则落地指南](/docs/solution-blogs/iam-least-privilege-guide/) 和 [IAM RBAC、ABAC、ReBAC 授权模型](/docs/advanced-topics/authorization-models/)，不要先把全员账号都收进特权会话。

你要解决的是这些权限现在还该不该留、谁批准过，去读 IGA。审查可以判定某项特权应该收回，但真正关掉会话、收回提升，仍是特权路径的事。

你要解决的是每一次访问是否仍值得信任，去读零信任页。PAM 可以成为那套架构里的一段特权会话控制，不能单独实现零信任。

团队很小、特权账号很少时，可以用工单、限时和命令记录做同样的判断，不必先买专用 PAM 产品。能力还在：仍要能回答谁拿到了特权、用了多久、走了哪条路径、留下了什么记录。本页不介绍产品，也不写部署步骤。

## 本页停在哪

本页写 PAM 控制特权账号和特权会话，以及它和最小权限、零信任、IGA、审计的边界。下一页读 [机器身份证明非人客户端是谁，不是人的登录](/docs/core-capabilities/machine-identity/)。
