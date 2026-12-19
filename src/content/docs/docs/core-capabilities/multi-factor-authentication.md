---
title: "多因素认证要求至少两类不同因素"
description: "本页比较多因素认证方法及适用条件，并划清 MFA 与 WebAuthn、FIDO2、通行密钥的边界。MFA 要求至少两类因素；WebAuthn 是浏览器接口；FIDO2 合称该接口与 CTAP；Passkey 是凭据，不是第四种协议。"
date: 2024-03-02T00:00:00+08:00
sidebar:
  order: 33
---


本页比较 MFA 方法及适用条件，并划清 MFA、WebAuthn、FIDO2 与通行密钥（Passkey）的边界。MFA 是认证要求，不是协议。WebAuthn 是 W3C 的浏览器 API；FIDO2 是 WebAuthn 与 CTAP 的合称；Passkey 是凭据。口令能设多长、何时必须改，见 [密码策略只约束口令，不替代 MFA 与 Passkey](/docs/core-capabilities/password-policy/)。Keycloak 上的配置、恢复和踩坑见 [Keycloak 用 Passkey 做无密码登录与回滚](/docs/solution-blogs/keycloak-passkey-webauthn/)。

## 密码已死？

> "密码就像是蟑螂——你灭不掉它，但你可以让它不再那么讨厌。"

现实情况是：
- 大量数据泄露涉及凭证窃取与滥用（Verizon DBIR 多年报告持续将凭证滥用列为最主要攻击途径之一）
- 用户平均有 100+ 个在线账户，但只使用约 5 个不同的密码
- 即使是最强的密码策略，用户也会想方设法绕过（如 Password123!）

MFA（Multi-Factor Authentication）不是可选项，**是必需品**——在 IAM 安全体系中，它是防止凭证泄露导致横向移动的最后一道防线。

## 认证因素分类

三种基础因素：

| 因素类型 | 说明 | 示例 | 安全性 | 便利性 |
|---------|------|------|--------|--------|
| 知识 | 你知道什么 | 密码、PIN、安全问题 | ★★ | ★★★★★ |
| 持有 | 你拥有什么 | 手机、YubiKey、Token | ★★★★ | ★★★★ |
| 固有 | 你是什么 | 指纹、面部、虹膜 | ★★★★★ | ★★★★ |
| 行为 | 你怎么做 | 击键模式、步态 | ★★★ | ★★★★★ |

### 什么叫"多因素"？

关键理解：**两个密码不是 MFA，密码+短信验证码才是 MFA。**

MFA 要求使用至少两个**不同类型**的因素。密码 + 确认密码 = 单因素。密码 + TOTP = 双因素。

## 常用 MFA 方案深度对比

### TOTP（Time-based One-Time Password）

基于时间的动态口令，每 30 秒生成一个新的 6 位数字。

**工作原理**：
1. 用户注册时，服务器生成一个密钥（secret）
2. 用户将密钥导入 Authenticator App（通过扫描二维码）
3. 登录时，App 根据密钥 + 当前时间生成验证码
4. 服务器用相同的密钥 + 当前时间验证

**优点**：
- 免费，不需额外硬件
- 离线可用（不依赖网络）
- 算法公开，多种 App 可选

**缺点**：
- 时间漂移导致验证失败
- 手机丢失可能导致无法登录（需要恢复码）
- 仍然可以被钓鱼（攻击者诱导用户输入验证码）

### 推送通知

登录时向用户注册的设备发送推送通知，用户点击"批准"或"拒绝"。

**优点**：
- 用户体验极好（一键批准）
- 可以看到登录的上下文（位置、设备、时间）
- 可以检测异常并提醒用户

**缺点**：
- 需要网络连接
- MFA 疲劳攻击（攻击者反复发送通知直到用户误点批准）
- 依赖厂商 App

### WebAuthn、FIDO2 与 Passkey

这几个名字不在同一层。混用会把认证要求、浏览器 API、认证器协议和凭据写成同一种 MFA 方法。

| 名称 | 它是什么 | 它不是什么 |
|------|----------|------------|
| MFA | 一次认证用到至少两类因素，例如知识、持有、固有 | 不是一份协议，也不指定必须用哪一种凭据 |
| WebAuthn | W3C 的 Web Authentication API。依赖方（RP）用它创建和使用公钥凭据 | 不是 MFA 策略，也不规定客户端如何连接外置认证器 |
| CTAP | FIDO 联盟的 Client to Authenticator Protocol，管客户端与漫游认证器之间的通信 | 不是网页调用的 API |
| FIDO2 | WebAuthn 与 CTAP 的合称 | 不是 Passkey 的别名 |
| 通行密钥（Passkey） | 基于 FIDO 标准的认证凭据 | 不是第四种协议，也不等于“已经做了 MFA” |

[WebAuthn Level 3](https://www.w3.org/TR/webauthn-3/)（W3C Recommendation，2026-08-25）定义的是供 Web 应用创建和使用作用域公钥凭据的 API，用来强认证用户。规范同时写明：除 API 外，它还定义依赖方服务器与认证器之间的请求-响应密码协议，并称之为 WebAuthn/FIDO2 protocol。FIDO 联盟的[规范总览](https://fidoalliance.org/specifications/)写明：CTAP 与 W3C WebAuthn 互补，二者合称 FIDO2；FIDO2 可用于无密码、第二因素和多因素体验。

FIDO 联盟的 [Passkeys](https://fidoalliance.org/passkeys/) 页把 Passkey 定义为基于 FIDO 标准的认证凭据，可存在手机、电脑或硬件安全密钥上。同一页写明：Passkey 建立在 FIDO2 规范之上；部署时沿用通常称为 FIDO2 的标准，即 WebAuthn 与 CTAP；WebAuthn 覆盖管理 Passkey 的浏览器 API。Passkey 可以在用户设备间同步，也可以绑定在单一设备上。需要区分时，经云服务在用户设备间同步的称为 synced passkey，从不离开单一设备的称为 device-bound passkey。

WebAuthn Level 3 把 Passkey 与客户端可发现凭据（discoverable credential，旧称 resident key）列为同一术语：依赖方在不提供 credential ID 时，认证器仍能凭 RP ID 找出该凭据并签名。这和“是否允许备份”不是同一条轴。规范用 backup eligibility 区分 multi-device credential 与 single-device credential。可同步的 Passkey 属于前者。FIDO 联盟把安全密钥上的 Passkey 归入 device-bound passkey，对应后者。服务器侧凭据（non-discoverable credential）仍是 WebAuthn 公钥凭据，认证时必须由依赖方给出 credential ID，因此它走 WebAuthn，但不按该规范的 Passkey 定义来叫。

因此：启用 WebAuthn 不等于已经满足 MFA。一次 WebAuthn 断言证明的是用户控制了已注册凭据的私钥，并完成了用户在场或用户验证。用户验证可以是 PIN 或生物识别。RP 若要求 User Verification，持有因素之外才加上知识或固有因素。只做用户在场、不验证用户时，不能把它写成双因素。反过来，Passkey 也可以作为主登录，替换密码，而不必再叠一层 TOTP。FIDO 联盟写明，Passkey 的主用途是替换作为第一因素的密码；因为它防钓鱼且易用，也可以替换密码加短信验证码这类旧 MFA 流程。

**核心原理**：认证器生成并保管凭据密钥对。私钥绑定在管理该凭据的认证器上；WebAuthn 写明，私钥期望不暴露给其他任何一方。依赖方在注册时保存凭据公钥。可同步的 Passkey 经云服务在用户设备间同步，私钥不会发给 RP。

**注册流程**：
1. RP 发起注册，并给出 challenge 与 RP ID
2. 用户完成授权手势（用户在场，或 PIN / 生物识别等用户验证）
3. 认证器生成密钥对
4. RP 保存凭据公钥和 credential ID

**认证流程**：
1. RP 发起认证，发送 challenge
2. 用户完成授权手势
3. 认证器用私钥对 challenge 及认证器数据签名
4. RP 用已存公钥验证签名，并核对 RP ID 与 origin

凭据与 RP ID 绑定：公钥凭据只能用于注册时那个 RP ID 所标识的实体。默认 RP ID 是调用方 origin 的有效域名；调用方可以改成该有效域名的可注册后缀，或与之相等。浏览器只在匹配的站点上调用认证器。这是 WebAuthn 防钓鱼的机制，不是另配一种 MFA。

**认证器位置**：
- **平台认证器**：做在客户端设备内，例如笔记本上的指纹传感器
- **漫游认证器**：设备外，经 USB、BLE 或 NFC 接入，例如安全密钥

Keycloak 上的注册、认证流、恢复和回滚见 [Keycloak 用 Passkey 做无密码登录与回滚](/docs/solution-blogs/keycloak-passkey-webauthn/)。本页不写那些步骤。

### 硬件安全密钥

物理 USB/NFC/蓝牙设备，如 YubiKey 系列。是最安全的 MFA 方式之一。

适用场景：高价值用户（管理员、财务、高管）、高安全合规场景（如 FedRAMP High、PCI DSS 对持卡人数据环境访问的 MFA 强制要求——合规要求的是 MFA，硬件密钥是其中最强的因素之一，而非合规强制使用硬件密钥）。

### 短信/邮件验证码

**安全性最低的 MFA 方式，应尽量避免**。

风险：
- SIM 卡交换攻击（SIM Swapping）
- SS7 协议拦截
- 邮箱密码与账户密码相同（形成单因素）
- 信号不好时接收不到

但在低风险应用或作为"备选"方案时仍有其价值。

## 自适应认证（Adaptive Authentication）

MFA 不是"全有或全无"。自适应认证根据风险动态调整认证强度：

```
风险评分计算：
├── 用户属性：角色、权限级别、历史行为
├── 设备信息：是否受信任设备、是否新设备
├── 地理位置：是否在常用地点、国家
├── 网络信息：IP 信誉、是否匿名网络
├── 时间因素：是否在正常工作时间
├── 行为特征：登录速度、鼠标移动模式
└── 资源敏感度：访问的资源的敏感级别

风险 = 低 → 密码即可
风险 = 中 → 密码 + TOTP
风险 = 高 → 密码 + 硬件密钥 + 管理审批
风险 = 极高 → 拒绝访问
```

### 实现架构

```
用户登录请求
    │
    ▼
认证服务
    │
    ├──→ 风险引擎（计算风险分数）
    │     ├── 设备指纹
    │     ├── 地理位置
    │     ├── IP 信誉
    │     ├── 行为分析
    │     └── 用户画像
    │
    ├──→ 策略引擎（根据风险分数 + 策略决定）
    │     ├── 风险 0-30：放行
    │     ├── 风险 31-60：要求 MFA
    │     ├── 风险 61-80：要求 FIDO2
    │     └── 风险 81-100：拒绝 + 告警
    │
    └──→ 认证结果
```

## MFA 策略设计

### 推荐配置

| 用户角色 | 登录方式 | MFA 方式 |
|---------|---------|---------|
| 普通用户 | 密码 | TOTP（可选但有推荐） |
| 重要用户 | 密码 | TOTP 或推送通知（必须） |
| 管理员 | 密码 | FIDO2 或硬件密钥（必须） |
| API 服务 | 客户端凭证 | 证书认证 |

### 恢复机制

MFA 失效后的恢复是常被忽视的关键设计：

1. **恢复码（Recovery Codes）**：一次性使用的备用码（如 10 个 8 位数字）
2. **管理员重置**：Help Desk 通过身份验证后重置 MFA
3. **备用 MFA 方式**：注册多个 MFA 设备
4. **信任的朋友**：通过已信任的联系人验证

恢复流程的风险必须与"真正的密码重置流程"同等重视，因为攻击者经常瞄准这个"后门"。

## 无密码认证（Passwordless）

MFA 的终点是无密码。当前主要趋势：

### 通行密钥（Passkey）

Passkey 是凭据，不是 FIDO2 的别名。边界见上文「WebAuthn、FIDO2 与 Passkey」。无密码登录可以用 Passkey 替换密码；是否还要第二因素，由 RP 的认证策略决定，不由“用了 Passkey”自动成立。口令规则本身见 [密码策略只约束口令，不替代 MFA 与 Passkey](/docs/core-capabilities/password-policy/)。

### 实现策略

不是一下子全部无密码，而是渐进式：

1. 密码 + MFA → （当前状态）
2. 密码 + FIDO2 → （增强安全性）
3. 无密码登录选项 + 密码作为备用 → （过渡期）
4. 完全无密码 → （最终目标）

对于希望直接从第 3 阶段起步的项目，[Hanko](/docs/implementation/hanko-deep-dive/) 是一个 Passkey-first 的开源认证方案：支持直接禁用密码、用 Web Component 一行嵌入登录页。它在面向消费者的 SaaS 场景中特别实用——不需要从密码体系逐步过渡，而是直接面向 Passkey 设计。

## Keycloak 中的 MFA 实现

参考现有文档：`/docs/keycloak/security-features/mfa/`

关键配置点：
- Browser Flow 中 OTP 的条件配置
- Required Action 的设置
- 自定义 SPI 实现短信验证码
- 基于角色的条件认证（管理员 vs 普通用户有不同的 Flow）

> 完整的条件认证（按角色/IP/场景分级）和 Step-Up 二次认证配置步骤，见 [Keycloak 条件认证与 Step-Up 实战](/docs/solution-blogs/keycloak-conditional-step-up-auth/)——涵盖三种常用模式：基于角色的条件 OTP、基于 IP 位置的条件 MFA、敏感操作 Step-Up 认证。Keycloak 上的 Passkey 配置、恢复和回滚见 [Keycloak 用 Passkey 做无密码登录与回滚](/docs/solution-blogs/keycloak-passkey-webauthn/)。协议边界以本页为准，不在那篇笔记里重写。

## 小结

MFA 是 IAM 安全的基石——在身份与访问管理体系中，它是认证安全性的最后一道防线。从 TOTP 入门到 FIDO2 高级实现，选择正确的 MFA 方案需要平衡安全性、用户体验和运维成本。自适应认证已成为 IAM 主流实践——不是对所有人都要求最强 MFA，而是根据实际风险动态调整。最终目标是无密码认证，但这条路需要每一步都走稳。

## IAM 多因素认证 FAQ

**Q: IAM 体系中 MFA 部署优先级怎么排？**
A: 先覆盖高权限账号（管理员、运维、财务），再覆盖普通员工，最后考虑 C 端用户。攻击者要的不是普通员工账号，是有权限改配置、看数据、转钱的那个。把最强的 MFA（FIDO2/硬件密钥）留给这些账号，ROI 最高。

**Q: IAM 的 MFA 和应用的 MFA 有什么区别？**
A: 应用的 MFA 是每个应用自己实现一套（密码 + 短信），各个应用不互通。IAM 的 MFA 是在身份层统一实现一次，所有接入的应用都受益。在 IAM 中配一次 FIDO2，所有通过 OIDC/SAML 接入的应用都不需要再配一遍。

**Q: 企业 IAM 部署 MFA 最大的坑是什么？**
A: 恢复机制没设计好。用户换手机、丢 YubiKey、出差没带硬件密钥——这些场景天天发生。如果 Help Desk 的 MFA 重置流程是「给 IT 打个电话就能绕过」，那攻击者会把 Help Desk 作为突破口。设计恢复流程时要把它当作和主认证同等安全等级来审计。

## 本页停在哪

本页比较 MFA 方法及适用条件，并划清 MFA、WebAuthn、FIDO2 与 Passkey 的边界。口令规则见 [密码策略只约束口令，不替代 MFA 与 Passkey](/docs/core-capabilities/password-policy/)。下一页读 [身份联邦与代理](/docs/core-capabilities/identity-federation-brokering/)。
