---
title: "多因素认证要求至少两类不同因素"
description: "多因素认证要求一次登录至少两类不同因素。密码加短信可以凑成两类，但经 PSTN 的短信或语音是受限认证器；邮箱不得用于带外认证。WebAuthn、FIDO2 与 Passkey 分属不同层。"
date: 2024-03-02T00:00:00+08:00
lastmod: 2026-12-24T00:00:00+08:00
sidebar:
  order: 33
---

多因素认证要求一次登录至少用上两类不同因素。密码加短信验证码可以凑成知识加持有，但经公共交换电话网（PSTN）发送的短信或语音验证码，在 [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) 里是受限认证器；邮箱不得用于带外认证。

WebAuthn、FIDO2 和通行密钥（Passkey）经常被一起提起，它们分属不同层：MFA 是认证要求，WebAuthn 是 W3C 的浏览器 API，FIDO2 是 WebAuthn 与 CTAP 的合称，Passkey 是凭据。

口令能设多长、何时必须改，见 [密码策略只约束口令，不替代 MFA 与 Passkey](/docs/core-capabilities/password-policy/)。短信和邮箱在认证里怎么分，见 [认证回答是谁，授权回答能做什么](/docs/fundamentals/authentication-vs-authorization/)。Keycloak 上的配置、恢复和踩坑见 [Keycloak 用 Passkey 做无密码登录与回滚](/docs/solution-blogs/keycloak-passkey-webauthn/)。

## 两类因素才算多因素

认证因素按证明方式分类：

| 因素类型 | 说明 | 例子 |
|---------|------|------|
| 知识 | 你知道什么 | 密码、PIN、安全问题 |
| 持有 | 你拥有什么 | 手机、YubiKey、硬件令牌 |
| 固有 | 你是什么 | 指纹、面部、虹膜 |

击键节奏、步态这类行为信号可以进风险判断，不单独构成一类认证因素。

两个密码仍是单因素，因为两次都在证明「你知道什么」。密码加确认密码也一样。密码加 TOTP 才是两类：口令是知识，手机上的一次性口令是持有。

密码加短信验证码也能凑成两类。能凑成两类，不等于这种组合可以当默认第二因素。

## 短信和邮箱不能当成同一种第二因素

短信或语音验证码走 PSTN 时，[NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) 第 3.2.9 节把它列为受限认证器。校验方仍可以用，但要评估并接受风险，并按第 3.1.3.3 节处理。规范写明：发布时只有这一种受限认证器。接受它的组织还要给用户至少一种不受限的替代认证器，并告知风险。

短信可以被 SIM 卡交换和 SS7 拦截。信号不好时也收不到。

邮箱不得用于带外认证。同一份规范写明，邮箱可能只靠口令就能打开，也可能在传输中或中间邮件服务器被截获，还可能被 DNS 欺骗改路。用来确认邮箱地址或发恢复码的邮件，不算认证过程，不受这条禁止。

带外认证本身也不防钓鱼。用户把短信里的验证码填进假登录页，攻击者可以原样转给真站。

## TOTP

TOTP（Time-based One-Time Password）按时间窗口生成一次性口令，常见周期是 30 秒、6 位数字。

注册时服务器生成密钥，用户把密钥导入认证器 App。登录时 App 用密钥加当前时间算出验证码，服务器用同一密钥和时间窗口核对。

它不依赖短信网络，离线也能算。手机时钟漂了，验证会失败。手机丢了，要靠恢复码或管理员重置。用户把验证码填进假页，仍然会被钓走。

## 推送确认

登录时向已注册设备发推送，用户点批准或拒绝。页面上能看到大致位置、设备和时间。

推送要联网，也依赖厂商 App。攻击者可以反复发通知，等用户误点批准，这叫 MFA 疲劳攻击。要求用户核对屏幕上的数字，比盲点批准更难被这种攻击带走。

## WebAuthn、FIDO2 与 Passkey

这几个名字不在同一层。混用会把认证要求、浏览器 API、认证器协议和凭据写成同一种 MFA 方法。

| 名称 | 它是什么 | 它不是什么 |
|------|----------|------------|
| MFA | 一次认证用到至少两类因素，例如知识、持有、固有 | 不是一份协议，也不指定必须用哪一种凭据 |
| WebAuthn | W3C 的 Web Authentication API。依赖方（RP）用它创建和使用公钥凭据 | 不是 MFA 策略，也不规定客户端如何连接外置认证器 |
| CTAP | FIDO 联盟的 Client to Authenticator Protocol，管客户端与漫游认证器之间的通信 | 不是网页调用的 API |
| FIDO2 | WebAuthn 与 CTAP 的合称 | 不是 Passkey 的别名 |
| 通行密钥（Passkey） | 基于 FIDO 标准的认证凭据 | 不是第四种协议，也不等于「已经做了 MFA」 |

[WebAuthn Level 3](https://www.w3.org/TR/webauthn-3/)（W3C Recommendation，2026-08-25）定义的是供 Web 应用创建和使用作用域公钥凭据的 API，用来强认证用户。规范同时写明：除 API 外，它还定义依赖方服务器与认证器之间的请求-响应密码协议，并称之为 WebAuthn/FIDO2 protocol。FIDO 联盟的[规范总览](https://fidoalliance.org/specifications/)写明：CTAP 与 W3C WebAuthn 互补，二者合称 FIDO2；FIDO2 可用于无密码、第二因素和多因素体验。

FIDO 联盟的 [Passkeys](https://fidoalliance.org/passkeys/) 页把 Passkey 定义为基于 FIDO 标准的认证凭据，可存在手机、电脑或硬件安全密钥上。同一页写明：Passkey 建立在 FIDO2 规范之上；部署时沿用通常称为 FIDO2 的标准，即 WebAuthn 与 CTAP；WebAuthn 覆盖管理 Passkey 的浏览器 API。Passkey 可以在用户设备间同步，也可以绑定在单一设备上。需要区分时，经云服务在用户设备间同步的称为 synced passkey，从不离开单一设备的称为 device-bound passkey。

WebAuthn Level 3 把 Passkey 与客户端可发现凭据（discoverable credential，旧称 resident key）列为同一术语：依赖方在不提供 credential ID 时，认证器仍能凭 RP ID 找出该凭据并签名。这和「是否允许备份」不是同一条轴。规范用 backup eligibility 区分 multi-device credential 与 single-device credential。可同步的 Passkey 属于前者。FIDO 联盟把安全密钥上的 Passkey 归入 device-bound passkey，对应后者。服务器侧凭据（non-discoverable credential）仍是 WebAuthn 公钥凭据，认证时必须由依赖方给出 credential ID，因此它走 WebAuthn，但不按该规范的 Passkey 定义来叫。

启用 WebAuthn 不等于已经满足 MFA。一次 WebAuthn 断言证明的是用户控制了已注册凭据的私钥，并完成了用户在场或用户验证。用户验证可以是 PIN 或生物识别。RP 若要求 User Verification，持有因素之外才加上知识或固有因素。只做用户在场、不验证用户时，不能把它写成双因素。反过来，Passkey 也可以作为主登录，替换密码，而不必再叠一层 TOTP。FIDO 联盟写明，Passkey 的主用途是替换作为第一因素的密码；因为它防钓鱼且易用，也可以替换密码加短信验证码这类旧 MFA 流程。

认证器生成并保管凭据密钥对。私钥绑定在管理该凭据的认证器上；WebAuthn 写明，私钥期望不暴露给其他任何一方。依赖方在注册时保存凭据公钥。可同步的 Passkey 经云服务在用户设备间同步，私钥不会发给 RP。

注册时，RP 发起注册并给出 challenge 与 RP ID。用户完成授权手势（用户在场，或 PIN / 生物识别等用户验证）。认证器生成密钥对。RP 保存凭据公钥和 credential ID。

认证时，RP 发起认证并发送 challenge。用户完成授权手势。认证器用私钥对 challenge 及认证器数据签名。RP 用已存公钥验证签名，并核对 RP ID 与 origin。

凭据与 RP ID 绑定：公钥凭据只能用于注册时那个 RP ID 所标识的实体。默认 RP ID 是调用方 origin 的有效域名；调用方可以改成该有效域名的可注册后缀，或与之相等。浏览器只在匹配的站点上调用认证器。这是 WebAuthn 防钓鱼的机制，不是另配一种 MFA。

平台认证器做在客户端设备内，例如笔记本上的指纹传感器。漫游认证器在设备外，经 USB、BLE 或 NFC 接入，例如安全密钥。

Keycloak 上的注册、认证流、恢复和回滚见 [Keycloak 用 Passkey 做无密码登录与回滚](/docs/solution-blogs/keycloak-passkey-webauthn/)。

## 硬件安全密钥

YubiKey 这类 USB、NFC 或蓝牙设备是漫游认证器。管理员、财务这类高权限账号适合优先发。

FedRAMP High、PCI DSS 要求的是 MFA，不是强制用硬件密钥。硬件密钥是可选的持有因素之一。

## 按风险加强认证

不是每次登录都要同一套第二因素。新设备、异常地点、敏感操作，可以再要一次更强的认证。当前令牌对应的认证事件不够强或不够新时，资源服务器可以要求客户端取得满足要求的新令牌，见 [Step-Up](/docs/advanced-topics/rfc9470-step-up/)。

风险信号常见的有设备是否受信任、地理位置、IP 信誉和资源敏感度。这些信号用来决定要不要加因素，本身不是一次登录结论。

## 策略和恢复

普通用户可以先上 TOTP。管理员账号优先用防钓鱼的认证器，例如带用户验证的 FIDO2 或硬件密钥。API 服务走客户端凭证或证书，不走人的短信验证码。

恢复流程要和主认证一样审。常见做法是一次性恢复码、登记第二台设备，以及管理员在核对身份后重置。Help Desk 只凭一通电话就重置 MFA，攻击者会先打这条路。

「信任的朋友」不能当恢复因素。对方无法证明你仍然控制这个账号。

## 无密码

Passkey 是凭据，不是 FIDO2 的别名。边界见上文「WebAuthn、FIDO2 与 Passkey」。无密码登录可以用 Passkey 替换密码；是否还要第二因素，由 RP 的认证策略决定，不由「用了 Passkey」自动成立。口令规则本身见 [密码策略只约束口令，不替代 MFA 与 Passkey](/docs/core-capabilities/password-policy/)。

常见过渡是先给密码加 MFA，再把第二因素换成 FIDO2，然后提供无密码登录、密码暂留作备用。也有项目直接从无密码起步。[Hanko](/docs/implementation/hanko-deep-dive/) 是一个 Passkey-first 的开源认证方案，可以禁用密码。

## Keycloak

默认浏览器流里的 OTP 是条件执行。没有 OTP 凭据的用户，密码正确就能登录。怎么核对，见 [Keycloak 默认 OTP 拦不住未注册用户](/docs/keycloak/security-features/mfa/)。

按角色、IP 或敏感操作分级，见 [Keycloak 条件认证与 Step-Up 实战](/docs/solution-blogs/keycloak-conditional-step-up-auth/)。Passkey 配置、恢复和回滚见 [Keycloak 用 Passkey 做无密码登录与回滚](/docs/solution-blogs/keycloak-passkey-webauthn/)。

自定义 SPI 可以接短信验证码。接上之后，它仍是 PSTN 受限认证器，不会因为写进了认证流就变成不受限。

先覆盖管理员、运维、财务这类高权限账号，再覆盖普通员工。应用各自做一套「密码加短信」，和在身份层做一次 MFA，不是同一件事。身份层配好之后，经 OIDC 或 SAML 接入的应用不必再各自实现一遍。
