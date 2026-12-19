---
title: "Keycloak 锁定后仍提示用户名或密码错误"
description: "Keycloak 暴力破解检测默认关闭。打开后连续失败会锁定账号，但登录页仍提示用户名或密码错误；用攻击检测接口确认锁定并解锁。"
date: 2020-12-04T23:54:37+08:00
lastmod: 2026-12-19T00:00:00+08:00
sidebar:
  order: 2
---

账号被暴力破解检测锁住之后，正确密码也登不进去，页面却仍写 `Invalid username or password.`。不要把这句话当成用户又把密码记错了。先查攻击检测状态，再决定解锁还是继续等。

下面的锁定行为来自 Keycloak 26.8.3 本地 Realm，2026-12-19 跑过。控制台路径和默认值以官方 [Brute force attacks](https://www.keycloak.org/docs/latest/server_admin/#password-guess-brute-force-attacks) 为准。旧控制台截图里的 Realm 名和菜单不再当成 26.x 的操作依据。

## 默认是关的

新建 Realm 的 `bruteForceProtected` 是 `False`。不打开时，连续错密码不会锁账号。官方默认阈值是 `Max Login Failures` 30，不是 5。

打开路径：

1. **Realm settings**
2. **Security defenses**
3. **Brute Force Detection**
4. 选择 **Lockout temporarily**，保存

生产不要默认开 **Permanent Lockout**。永久锁定后，只有管理员能恢复。临时锁定会随失败次数加长等待，默认 `Wait Increment` 1 分钟，`Max Wait` 15 分钟，`Failure Reset Time` 12 小时。`Failure Reset Time` 必须大于 `Max Wait`，否则等待时间到不了你设的上限。

实验里可以把 `Max Login Failures` 设成 3，方便看到锁定。生产按风险另设，不要把实验值带上线。

## 用三次失败把锁定跑出来

先准备管理员令牌和用户 ID。本地密码只用于实验机。令牌不要写进仓库。

```bash
TOKEN=$(curl -s -X POST 'http://localhost:8080/realms/master/protocol/openid-connect/token' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d 'grant_type=password' \
  -d 'client_id=admin-cli' \
  -d 'username=admin' \
  -d 'password=admin' | python3 -c 'import sys,json; print(json.load(sys.stdin)["access_token"])')

USER_ID=$(curl -s 'http://localhost:8080/admin/realms/myrealm/users?username=myuser' \
  -H "Authorization: Bearer $TOKEN" | python3 -c 'import sys,json; print(json.load(sys.stdin)[0]["id"])')
```

用错误密码连续换令牌。两次之间隔开 1 秒以上，避免先碰到快速登录检测。密码换令牌只是本地核对。

```bash
for i in 1 2 3; do
  curl -s -X POST 'http://localhost:8080/realms/myrealm/protocol/openid-connect/token' \
    -H 'Content-Type: application/x-www-form-urlencoded' \
    -d 'grant_type=password' \
    -d 'client_id=myclient' \
    -d 'username=myuser' \
    -d 'password=wrong-password'
  echo
  sleep 1.2
done
```

每次失败都是 HTTP 400，正文是 `{"error":"invalid_grant","error_description":"Invalid user credentials"}`。第 3 次之后再用正确密码，仍是这同一条错误。

浏览器登录也一样：正确密码提交后仍停在 `Sign in to your account`，提示 `Invalid username or password.`。页面不会出现 `locked` 或 `Account is disabled`。

## 用攻击检测接口确认，不要只看用户开关

```bash
curl -s "http://localhost:8080/admin/realms/myrealm/attack-detection/brute-force/users/$USER_ID" \
  -H "Authorization: Bearer $TOKEN"
```

锁定后，26.8.3 返回的 JSON 里 `numFailures` 是 3，`numTemporaryLockouts` 是 1，`disabled` 是 `true`。同一时刻读用户详情，`enabled` 仍是 `true`。**User Enabled** 关掉是另一回事，不要用它判断暴力破解锁定。

解锁：

```bash
curl -s -o /dev/null -w '%{http_code}\n' -X DELETE \
  "http://localhost:8080/admin/realms/myrealm/attack-detection/brute-force/users/$USER_ID" \
  -H "Authorization: Bearer $TOKEN"
```

成功时返回 204。再读攻击检测，`disabled` 回到 `false`，`numFailures` 回到 0。正确密码应该重新能换到令牌。控制台里也可以在用户详情里解锁。

## 失败时怎么判断

- 连续错密码多次，正确密码仍能登录：检测没打开，或者失败次数还没到 `Max Login Failures`。
- 正确密码失败，但攻击检测里 `disabled` 是 `false`：先核对密码、Required Action，以及用户是否被手动禁用。
- 用户说密码是对的，页面却报用户名或密码错误：先查 `disabled`，不要立刻重置密码。
- 锁定期间继续提交失败登录：官方算法写明，临时禁用期间的失败不再增加计数。

这套检测的代价是对手可以故意锁住你知道的账号。官方文档把这一点写成拒绝服务风险。外层限流和失败日志仍然要有，不要只靠账号锁定。

## 本页停在哪

本页停在打开临时锁定、用同一句错误识别锁定、用攻击检测接口确认和解锁。下一页读 [Keycloak 默认 OTP 拦不住未注册用户](/docs/keycloak/security-features/mfa/)。
