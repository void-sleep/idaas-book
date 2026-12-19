---
title: "Keycloak 密码策略只在改密时生效"
description: "Keycloak 新建 Realm 默认没有密码策略。保存最小长度后，用短密码被拒来确认生效；已有用户的旧密码仍能登录，直到下次改密。"
date: 2020-12-14T23:54:37+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 1
---

密码策略不会回头检查已经存着的密码。你保存 `Minimum Length` 12 之后，旧账号仍可以用 5 位密码登录；只有下次设密或改密才会被拒。先用一次失败的改密确认策略真的在拦，再决定要不要强制全员改密。

下面的拒绝信息来自 Keycloak 26.8.3 本地 Realm，2026-12-19 跑过。控制台路径以官方 [Password policies](https://www.keycloak.org/docs/latest/server_admin/#_password-policies) 为准。本地密码只用于实验机。

口令规则管什么、和 MFA、Passkey 差在哪，见 [密码策略只约束口令，不替代 MFA 与 Passkey](/docs/core-capabilities/password-policy/)。Argon2id、泄露密码黑名单和失败回滚见 [Keycloak 密码策略配置、校验与回滚](/docs/solution-blogs/iam-password-policy-guide/)。本页只写 Keycloak 内置策略怎么生效、怎么核对。

## 默认没有策略

官方文档写明：创建 Realm 时不绑定密码策略。在 26.8.3 上读新 Realm，`passwordPolicy` 是空的。这时候用户可以设 `short` 这样的密码，并且能登录。

不要在 `master` 里给业务用户设策略。业务用户属于业务 Realm。

## 加上最小长度并保存

1. 打开业务 Realm。
2. 左侧 **Authentication**。
3. **Policies** 标签。
4. **Add policy** 选 **Minimum Length**，值填 `12`。
5. 再加 **Not Username**、**Not Email**。
6. **Save**。

保存后再读 Realm，`passwordPolicy` 应该是 `length(12) and notUsername and notEmail`。如果还是空的，说明没保存成功，或者你看的不是这个 Realm。

其他常用项在同一个下拉框里：`digits`、`upperCase`、`lowerCase`、`specialChars`、`passwordHistory`、`forceExpiredPasswordChange`、`passwordBlacklist`、`hashAlgorithm`。默认哈希在非 FIPS 部署是 `argon2`。改哈希算法后，库里的旧哈希要等用户下次登录才会更新。

## 用一次失败的改密核对

先准备管理员令牌和用户 ID。令牌不要写进仓库。

```bash
TOKEN=$(curl -s -X POST 'http://localhost:8080/realms/master/protocol/openid-connect/token' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d 'grant_type=password' \
  -d 'client_id=admin-cli' \
  -d 'username=admin' \
  -d 'password=admin' | python3 -c 'import sys,json; print(json.load(sys.stdin)["access_token"])')

USER_ID=$(curl -s 'http://localhost:8080/admin/realms/myrealm/users?username=myuser' \
  -H "Authorization: Bearer $TOKEN" | python3 -c 'import sys,json; print(json.load(sys.stdin)[0]["id"])')

curl -s -o /tmp/reset-short.json -w '%{http_code}\n' \
  -X PUT "http://localhost:8080/admin/realms/myrealm/users/$USER_ID/reset-password" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"type":"password","value":"short","temporary":false}'
cat /tmp/reset-short.json
```

策略生效时，HTTP 状态是 `400`，正文是：

```json
{"error":"invalidPasswordMinLengthMessage","error_description":"Invalid password: minimum length 12."}
```

再把密码改成至少 12 位的本地密码，例如 `local-demo-pass`。成功时返回 HTTP 204。然后用新密码登录账户控制台，或用密码换令牌。密码换令牌只是本地核对，不是生产接入方式。

策略生效后再创建用户，如果初始密码仍是 `short`，创建请求也会返回同一条 `Invalid password: minimum length 12.`。

## 失败时先分清这三种

- 短密码能保存：策略没保存，或者改到了另一个 Realm。再读一次 `passwordPolicy`。
- 策略已保存，旧用户仍用短密码登录成功：这是预期行为。给这些用户加 Required Action **Update Password**，下次登录会停在改密页。
- 用户来自 LDAP / Active Directory：Keycloak 密码策略不校验目录密码。去目录侧改策略，不要在这个 Realm 里反复加长度。

强制改密后，用户登录会看到 `You need to change your password to activate your account.`。如果仍直接进入账户控制台，说明 Required Action 没加上。

## 本页停在哪

本页停在内置密码策略的生效时机、一次失败改密和三种常见误判。下一页读 [Keycloak 锁定后仍提示用户名或密码错误](/docs/keycloak/security-features/brute-force-detection/)。
