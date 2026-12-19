---
title: "密码策略只约束口令，不替代 MFA 与 Passkey"
description: "密码策略规定用户能设什么样的口令、何时校验。它不决定要不要第二因素，也不把无密码或 Passkey 变成口令规则。配置见 Keycloak 与解决方案页。"
date: 2026-12-19T00:00:00+08:00
sidebar:
  order: 32
---

密码策略是 IAM 对口令这种知识因素的规则：用户能设什么、校验方何时拒绝、拒绝之后做什么。它不决定这次登录要不要第二因素，也不把通行密钥（Passkey）收成另一种口令。

MFA 的方法与协议边界见 [多因素认证要求至少两类不同因素](/docs/core-capabilities/multi-factor-authentication/)。Keycloak 上 Passkey 的配置、恢复和回滚见 [Keycloak 用 Passkey 做无密码登录与回滚](/docs/solution-blogs/keycloak-passkey-webauthn/)。Keycloak 内置策略何时生效见 [Keycloak 密码策略只在改密时生效](/docs/keycloak/security-features/password-policies/)。哈希切换、黑名单挂载和失败回滚见 [Keycloak 密码策略配置、校验与回滚](/docs/solution-blogs/iam-password-policy-guide/)。本页不写这些步骤。

## 密码策略管什么

口令（password，也叫密码、passphrase；纯数字时也可叫 PIN）是用户选择并记住或记下的秘密。NIST 把它归为“你知道什么”。[SP 800-63B](https://pages.nist.gov/800-63-4/sp800-63b/authenticators/#password)（2025 年 7 月发布，取代 2020-03-02 版）Passwords 一节写明：这一节的要求适用于作为独立认证因素、经认证保护通道送到校验方的集中校验口令。用来解锁多因素认证器的本地 PIN 叫 activation secret，不按这一节的远程口令处理。

作为 IAM 能力，密码策略通常覆盖这些规则：

- 最小长度，以及允不允许长口令
- 禁不禁止与用户名、邮箱或服务名相同或相近
- 对不对照常见、预期或已泄露口令名单
- 改密时禁不禁止重复最近用过的口令
- 有泄露证据时强不强制改密
- 校验失败是否限速

NIST 对集中校验口令的现行要求里，和策略直接相关的有这些，均出自上述 Passwords 一节：

- 单因素口令最短 15 个字符。只作为多因素过程一部分的口令可以更短，但最短仍须 8 个字符。
- 宜允许至少 64 个字符的最大长度。
- 不得再施加其他组合规则，例如必须混用多种字符类型。
- 不得要求定期更换口令。有证据表明认证器已泄露时，必须强制更换。
- 必须整段接收、整段校验，不得截断。
- 设定或更改口令时，必须把完整口令与常见、预期或已泄露名单比对，不得只比对子串。名单可包括泄露语料、词典词，以及服务名、用户名及其变体。命中后必须要求另选，并给出拒绝原因。
- 必须限速失败认证。
- 必须允许密码管理器和自动填充。
- 必须以加盐哈希保存，盐至少 32 位。具体算法与成本参数不在本页展开。

口令本身不能防钓鱼。同一节写明：Passwords are not phishing-resistant。加长口令、拉高组合要求，挡不住把口令交给假登录页。

等保 2.0 对口令复杂度和双因素的测评表述见 [IAM 安全合规与等保 2.0](/docs/advanced-topics/iam-compliance-dengbao/)。本页不复述等保条文，也不把等保的组合要求写成 NIST 要求。

## 何时生效，何时不回头检查

密码策略在设定口令和更改口令时执行。已经存着的旧口令，不会因为你刚收紧规则就自动变成非法；要让旧账号跟上，得另做强制改密。Keycloak 上的核对方法见 [Keycloak 密码策略只在改密时生效](/docs/keycloak/security-features/password-policies/)。

口令若由外部目录保管，策略在目录侧执行。IdP 只代理校验时，不要指望 IdP 本地策略去改目录口令。

登录失败锁定是另一项能力，见 [Keycloak 锁定后仍提示用户名或密码错误](/docs/keycloak/security-features/brute-force-detection/)。密码策略拒绝的是“这个口令不能设”；锁定处理的是“这个账号试得太多”。

## 密码策略不管什么

它不决定这次登录要几个因素。同一份 NIST 文件的 [AAL 一节](https://pages.nist.gov/800-63-4/sp800-63b/aal/) 写明：AAL1 可以用单因素或多因素；AAL2 要求证明占有并控制两个不同认证因素。因素怎么组合，见 MFA 页。把最小长度从 8 提到 15，不会让一次口令登录变成 MFA。

它不签发、不校验 Passkey。Passkey 是基于 FIDO 标准的认证凭据，证明的是用户控制已注册凭据的私钥。口令规则对 Passkey 注册没有最小长度可套。

它也不等于无密码（passwordless）。无密码指主登录不再依赖用户记住的口令。主登录改成 Passkey 之后，恢复码、临时口令或仍保留的备用口令，只要还在用，对应规则仍要单独看。备用口令弱，恢复路径就弱。

哈希算法怎么调、黑名单文件放哪、控制台点哪一项，是产品配置，不是这项能力的定义。

## 配置和失败路径在哪

| 你要判断的事 | 去哪读 |
|----------------|--------|
| 口令规则管什么、不管什么 | 本页 |
| MFA、WebAuthn、FIDO2、Passkey 各在哪一层 | [多因素认证要求至少两类不同因素](/docs/core-capabilities/multi-factor-authentication/) |
| Keycloak 默认无策略、旧口令仍能登录 | [Keycloak 密码策略只在改密时生效](/docs/keycloak/security-features/password-policies/) |
| Keycloak 策略组合、Argon2、黑名单、验证与回滚 | [Keycloak 密码策略配置、校验与回滚](/docs/solution-blogs/iam-password-policy-guide/) |
| Passkey 认证流与设备丢失 | [Keycloak 用 Passkey 做无密码登录与回滚](/docs/solution-blogs/keycloak-passkey-webauthn/) |

## 本页停在哪

本页写密码策略作为 IAM 能力管什么、何时生效，以及它和 MFA、无密码、Passkey 的边界。下一页读 [多因素认证要求至少两类不同因素](/docs/core-capabilities/multi-factor-authentication/)。
