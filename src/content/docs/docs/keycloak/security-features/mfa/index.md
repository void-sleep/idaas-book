---
title: "Keycloak 默认 OTP 拦不住未注册用户"
description: "Keycloak 默认浏览器流里 OTP 是条件执行。没有 OTP 凭证的用户只输密码就能登录；加上 Configure OTP 后，登录会停在手机验证器配置页。"
date: 2020-12-14T23:54:37+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 3
---

默认浏览器流里看得到 OTP，不等于每个用户登录都要输动态口令。用户还没有 OTP 凭证时，条件子流不执行，密码正确就会回到应用。要强制某个用户先注册，给他加 Required Action `Configure OTP`，然后用一次登录确认停在配置页。

下面的浏览器流和跳转来自 Keycloak 26.8.3 本地 Realm，2026-12-19 跑过。OTP 策略路径以官方 [One Time Password (OTP) policies](https://www.keycloak.org/docs/latest/server_admin/#one-time-password-otp-policies) 为准。本页不展开 Passkey 落地，那是 [Passkey / WebAuthn / FIDO2 IAM 企业落地指南](/docs/solution-blogs/keycloak-passkey-webauthn/) 的事。MFA 能力边界见 [多因素认证（MFA）— IAM 安全核心：TOTP、FIDO2、WebAuthn 与自适应认证](/docs/core-capabilities/multi-factor-authentication/)。

OTP 是 One-Time Password。TOTP 按时间窗口计算，见 [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238)。26.8.3 新 Realm 默认 `otpPolicyType` 是 `totp`，6 位，周期 30 秒。

## 先看默认浏览器流

打开业务 Realm 的 **Authentication → Flows**，选 **browser**。在 26.8.3 默认流里：

- **Username Password Form** 是 `REQUIRED`
- **Browser - Conditional 2FA** 是 `CONDITIONAL`
- **OTP Form** 在这个子流里，是 `ALTERNATIVE`
- **WebAuthn Authenticator** 是 `DISABLED`

条件是用户已经配置了对应凭证。没有 OTP 的用户不会被这个子流拦住。

用一个只有密码的用户走浏览器登录。成功时，Keycloak 返回 302，`Location` 带上 `code=`。如果你以为已经开了 MFA，这一步就能看出还没有。

## 强制一个用户注册 OTP

1. 打开该用户。
2. **Required user actions** 选 **Configure OTP**。
3. 保存。
4. 用这个用户再走一次浏览器登录。

在 26.8.3 上，密码正确后不会带着 `code=` 回到应用，而是 302 到 `login-actions/required-action?execution=CONFIGURE_TOTP`。打开这个地址，页面标题是 **Mobile Authenticator Setup**。

![手机验证器配置页，含二维码和一次性验证码输入框](./register-otp.png)

用 FreeOTP 或 Google Authenticator 扫描二维码，输入当前一次性验证码。注册成功后，下次登录在密码之后还要输动态口令。手机丢了，在管理控制台或账户控制台删掉这条 OTP 凭证；如果仍要强制重新注册，再加一次 **Configure OTP**。

只给一个用户加 **Configure OTP**，其他没有 OTP 的用户仍然只用密码登录。要让某些角色或来源地址必须走第二因素，去改认证流，不要以为默认条件子流已经做到。按角色或 IP 分级见 [Keycloak 条件认证与 Step-Up 实战 — 按角色/IP/场景分级认证](/docs/solution-blogs/keycloak-conditional-step-up-auth/)。

## 失败时怎么判断

- 加了 **Configure OTP**，登录仍直接带 `code=` 回到应用：Required Action 没保存，或者登录的不是这个用户。
- 停在 **Mobile Authenticator Setup**，但验证码总是错：先对手机和服务器时钟。TOTP 依赖时间窗口。
- 用户已经有 OTP，登录却不问动态口令：检查绑定的是不是还是默认 **browser** 流，以及 **Browser - Conditional 2FA** 是否被改成 `DISABLED`。
- 令牌接口用密码换令牌：走的是 Direct Grant，不是浏览器流。不要用它判断浏览器登录有没有问 OTP。

默认流里 WebAuthn 是关的。要把安全密钥或平台认证器当第二因素，或者做 Passkey 无密码登录，先复制浏览器流再改，不要直接改内置流。本页不写这些步骤。

## 本页停在哪

本页停在默认条件 OTP、用 **Configure OTP** 强制注册，以及用登录跳转核对。下一页读 [Keycloak 高级特性 — 自定义 SPI、事件监听与扩展开发](/docs/keycloak/advanced-features/)。
