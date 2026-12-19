---
title: "Keycloak 安全先核对策略是否真的拦住登录"
description: "在业务 Realm 里先核对密码策略、暴力破解锁定和 OTP 是否真的拦住登录。三项都有成功与失败信号，细节分别进子页。"
date: 2024-04-01T00:00:00+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 13
---

新建 Realm 默认没有密码策略，暴力破解检测关着，浏览器登录也不会强制 OTP。控制台里看到开关，不等于登录已经被拦住。本页只做三项核对：弱密码改不上去、连续失败后正确密码也进不去、未注册 OTP 的用户仍能只用密码登录。

下面的行为以 Keycloak 26.8.3、`start-dev` 本地 Realm 为准，命令在 2026-12-19 跑过。控制台路径以官方 [Server Administration Guide](https://www.keycloak.org/docs/latest/server_admin/) 为准。本地密码只用于这台实验机。

先有一个业务 Realm、一个用户和一个开了 Direct Access Grants 的客户端。入门步骤见 [Keycloak 入门先跑通 start-dev 和管理控制台](/docs/keycloak/getting-started/)。不要在 `master` 里做这些检查。

## 先看默认值

用管理员令牌读业务 Realm。令牌不要写进仓库。

```bash
TOKEN=$(curl -s -X POST 'http://localhost:8080/realms/master/protocol/openid-connect/token' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d 'grant_type=password' \
  -d 'client_id=admin-cli' \
  -d 'username=admin' \
  -d 'password=admin' | python3 -c 'import sys,json; print(json.load(sys.stdin)["access_token"])')

curl -s http://localhost:8080/admin/realms/myrealm \
  -H "Authorization: Bearer $TOKEN" \
  | python3 -c 'import sys,json; r=json.load(sys.stdin); print(r.get("passwordPolicy"), r.get("bruteForceProtected"), r.get("failureFactor"))'
```

在 26.8.3 新建 Realm 上，这条打印出 `None False 30`。`passwordPolicy` 为空，`bruteForceProtected` 为 `False`。看到这两个值，说明还没有加固，不要把默认 Realm 当成生产基线。

## 密码策略：弱密码必须被拒

在 **Authentication → Policies → Password Policy** 加上 `Minimum Length` 12，保存。然后给用户改一个短密码。

成功拦住时，Admin API 返回 HTTP 400，正文是 `Invalid password: minimum length 12.`。如果短密码能保存，策略没生效，或者你改的不是这个 Realm。

已有用户的旧短密码仍能登录。策略只在设密或改密时校验。要让旧账号跟上新策略，给用户加 Required Action `Update Password`。细节和失败路径见 [Keycloak 密码策略只在改密时生效](/docs/keycloak/security-features/password-policies/)。

LDAP / Active Directory 用户的密码在目录侧，Keycloak 密码策略管不到。见 [Keycloak LDAP / Active Directory 用户联邦 — 配置、同步与排错](/docs/solution-blogs/keycloak-ldap-ad-federation/)。

## 暴力破解：锁定后正确密码也失败

在 **Realm settings → Security defenses → Brute Force Detection** 打开临时锁定。实验里可以把 `Max Login Failures` 设成 3，生产不要用这个值。

连续用错误密码登录达到阈值后，再用正确密码登录。浏览器仍提示 `Invalid username or password.`，令牌接口仍返回 `Invalid user credentials`。这是故意的：锁定不单独告诉你账号被锁。用户详情里的 **User Enabled** 仍是开着的。

核对锁定状态：

```bash
curl -s "http://localhost:8080/admin/realms/myrealm/attack-detection/brute-force/users/$USER_ID" \
  -H "Authorization: Bearer $TOKEN"
```

锁定后 `disabled` 为 `true`。管理员解锁后，正确密码应该重新能登录。细节见 [Keycloak 锁定后仍提示用户名或密码错误](/docs/keycloak/security-features/brute-force-detection/)。

## OTP：默认流拦不住未注册用户

26.8.3 默认浏览器流里，**Browser - Conditional 2FA** 是 `CONDITIONAL`。用户没有 OTP 凭证时，只输密码就能登录，回调地址带上 `code=`。

给这个用户加 Required Action `Configure OTP` 后，再登录会停在 **Mobile Authenticator Setup**，不会回到应用。只给一个用户加这个动作，不等于全 Realm 已经强制 MFA。细节见 [Keycloak 默认 OTP 拦不住未注册用户](/docs/keycloak/security-features/mfa/)。

Passkey / WebAuthn 不在默认浏览器流里打开。26.8.3 默认 **WebAuthn Authenticator** 是 `DISABLED`。落地步骤见 [Passkey / WebAuthn / FIDO2 IAM 企业落地指南](/docs/solution-blogs/keycloak-passkey-webauthn/)。

## 上线前再核一遍传输

本地 `start-dev` 用 HTTP 访问 `localhost` 不会报 `HTTPS required`。生产必须走 HTTPS。反代后出现 `HTTPS required` 或 `Invalid parameter: redirect_uri`，先看 [Keycloak HTTPS Required 错误与反向代理排错指南](/blog/keycloak-https-required/)，不要先改密码策略。

Access Token 寿命、SSO Session、PKCE 和 redirect URI 白名单不在本页展开。会话字段互相夹住时，看 [IAM 会话超时排错：Keycloak SSO/Client Session 约束](/blog/keycloak-session-timeouts/)。

## 本页停在哪

本页停在三项登录核对：弱密码被拒、锁定后正确密码也失败、默认 OTP 不拦未注册用户。下一页读 [Keycloak 密码策略只在改密时生效](/docs/keycloak/security-features/password-policies/)。
