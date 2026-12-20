---
title: "Hanko Passkey 失败时，先核对验证码、凭据和 RP"
description: "用 Hanko 3.2.2 跑通邮箱验证码和密码登录，取出 Passkey 选项，并记录错误验证码、伪造 assertion、CSRF、限流、跳过 Passkey 与回滚。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 89
---

Hanko 把 Passkey、密码、邮箱验证码和 TOTP 放在同一套 Flow API 里。注册时先证明邮箱，再设密码；Passkey 和 TOTP 可以在引导步骤里创建，也可以跳过。登录失败时，要先看失败的是验证码、密码、Passkey assertion，还是 CSRF / 限流。Hanko 自己保存用户和会话，定位见 [Hanko 把 Passkey 登录做进应用，不是完整 IdP](/docs/implementation/hanko-deep-dive/)。

写作环境里跑过一次最小路径：Docker 24.0.6、`ghcr.io/teamhanko/hanko:v3.2.2`（digest `sha256:79e7066a234f84e2e7fce15ef266706d8d378a08abc7e32c0215098deb3e3c04`）、`postgres:16-alpine`、Mailslurper。容器内 `/hanko version` 返回 `v3.2.2`。官方镜像和迁移命令见 [Hanko backend](https://github.com/teamhanko/hanko/blob/backend/v3.2.2/backend/README.md)。Flow 的状态和动作见 [Understanding the Hanko Flow API](https://docs.hanko.io/using-the-api/understanding-the-flow-api)。MFA 与 Passkey 的边界见 [多因素认证要求至少两类不同因素](/docs/core-capabilities/multi-factor-authentication/)。Keycloak 上的 Passkey 配置见 [Keycloak 用 Passkey 做无密码登录与回滚](/docs/solution-blogs/keycloak-passkey-webauthn/)。

[GHSA-f69f-xmgp-jr7p](https://github.com/teamhanko/hanko/security/advisories/GHSA-f69f-xmgp-jr7p) 写明：`<= 3.2.1` 在从未配置 `secret_keys` 时会落到源码里的默认密钥；`>= 3.2.2` 已修补。本次跑的是 `v3.2.2`，仍自己生成了 `secrets.keys`，没有沿用示例配置里的 `abcedfghijklmnopqrstuvwxyz`。

这次没有驱动浏览器，也没有接上真正的认证器。Passkey 只核对到后端发出的 creation / request options，以及伪造 attestation / assertion 的失败。浏览器里的系统弹窗要另跑。

## 场景

你准备在应用里用 Hanko 做登录，并且打开 Passkey。先在本机确认：邮箱验证码能走通，密码登录能拿到会话，Passkey 选项里的 Relying Party 是你配的值。再故意走错，看失败长什么样。

跑完这条路径，你应该能看到：

1. 注册流在验证码通过、密码写上之后，可以跳过 TOTP 和 Passkey，状态变成 `success`，并种下 `hanko` Cookie。
2. 同一用户再用密码登录，状态也是 `success`。
3. 错误验证码、错误密码、伪造 Passkey、缺少 CSRF、短时间内多次错密码，分别得到 `400`、`403`、`401` 或 `429`。

## 适用 / 不适用

| 适用 | 不适用 |
|------|--------|
| 应用自己接 Hanko Flow API 或 Elements，要先核对失败响应 | 要把 Hanko 当成对外的 OIDC / SAML 身份提供方 |
| 要分清验证码、密码、Passkey、TOTP 各自的失败 | 要写 Hanko Cloud、社交登录或生产 SMTP |
| 要一条可回滚的本机演示 | 已经在用 Keycloak，只缺 Keycloak 的 Passkey 配置 |

## 最小配置

数据库口令和 `secrets.keys` 在运行时生成。官方示例配置里的数据库口令 `hanko` 和示例密钥不要留到别的环境。

```bash
mkdir hanko-mfa-demo && cd hanko-mfa-demo
docker network create hanko-mfa-net
umask 077
DB_PASS="Db$(openssl rand -hex 8)"
SECRET="$(openssl rand -hex 24)"
printf 'DB_PASS=%s\n' "$DB_PASS" > runtime.env

docker run -d --name hanko-mfa-pg --network hanko-mfa-net \
  -e POSTGRES_USER=hanko -e POSTGRES_PASSWORD="$DB_PASS" -e POSTGRES_DB=hanko \
  postgres:16-alpine

docker run -d --name hanko-mfa-mail --network hanko-mfa-net \
  -p 18085:8085 \
  marcopas/docker-mailslurper:latest
```

`config.yaml` 把库指到容器名，SMTP 指到 Mailslurper。本机演示把会话 Cookie 的 `secure` 设成 `false`，并把 WebAuthn RP 设成 `localhost`。

```yaml
database:
  user: hanko
  password: <runtime db password>
  host: hanko-mfa-pg
  port: "5432"
  database: hanko
  dialect: postgres
email_delivery:
  enabled: true
  from_address: noreply@example.com
  smtp:
    host: hanko-mfa-mail
    port: "2500"
secrets:
  keys:
    - <runtime secret, at least 16 characters>
passkey:
  enabled: true
  optional: true
password:
  enabled: true
  min_length: 8
mfa:
  enabled: true
  optional: true
  totp:
    enabled: true
webauthn:
  relying_party:
    id: localhost
    origins:
      - http://localhost:18090
session:
  cookie:
    secure: false
    same_site: lax
```

```bash
docker run --rm --network hanko-mfa-net \
  -v "$PWD/config.yaml:/config/config.yaml:ro" \
  ghcr.io/teamhanko/hanko:v3.2.2 migrate up --config /config/config.yaml

docker run -d --name hanko-mfa-api --network hanko-mfa-net \
  -v "$PWD/config.yaml:/config/config.yaml:ro" \
  -p 18090:8000 \
  ghcr.io/teamhanko/hanko:v3.2.2 serve public --config /config/config.yaml
```

本次迁移打出 `Successfully applied 66 migrations`。随后 `GET /.well-known/jwks.json` 返回 `200`，`GET /` 的页面写着 `API is running`。

Flow 从空的 `POST /registration` 或 `POST /login` 开始。下一步把上一次响应里的 `csrf_token` 和动作 `href` 带回去。官方说明见 Flow API 文档。

## 验证

注册 `login-user@example.com`：提交客户端能力，提交邮箱，从 Mailslurper `http://127.0.0.1:18085/mail` 取出 6 位验证码，再 `verify_passcode`，再 `register_password`。本次密码写上之后进入 `mfa_method_chooser`。跳过 TOTP 后进入 `onboarding_create_passkey`。再跳过 Passkey，状态变成 `success`，`Set-Cookie` 里有 `hanko`，带 `HttpOnly` 和 `SameSite=Lax`。因为配置了 `secure: false`，这次没有 `Secure`。

同一用户登录：`continue_with_login_identifier` 之后进入 `login_method_chooser`，再 `continue_to_password_login`，提交正确密码。本次状态 `success`，payload 里有 `user` 和 `claims`。

Passkey 注册选项：在 `onboarding_create_passkey` 调用 `webauthn_generate_creation_options`。本次 `creation_options.publicKey.rp.id` 是 `localhost`，`authenticatorSelection.residentKey` 是 `required`。登录侧在声明 `webauthn_available: true` 后调用 `webauthn_generate_request_options`，本次 `request_options.rpId` 也是 `localhost`。

TOTP：在 `mfa_method_chooser` 走 `continue_to_otp_secret_creation`。本次进入 `mfa_otp_secret_creation`，payload 里有 `otp_secret` 和 `otp_image_source`。不要把这两项写进日志或笔记。

登录成功只说明 Hanko 建了会话。这个人能不能改业务数据，还要应用自己判。应用后端用 JWKS 核对 Hanko 签发的 JWT，见 Hanko 定位页。

## 常见错误表

| 症状 | 根因 | 处理 |
|------|------|------|
| `verify_passcode` 返回 `400`，字段错误 `passcode_invalid`，`The passcode is invalid.` | 验证码写错。本次提交 `000000` | 用邮箱里的当前验证码。过期或重发后的旧码不要再用 |
| 同一条验证码动作再提交一次，返回 `403`，`operation_not_permitted_error` | 验证码已经用过，或这一步已经走完 | 重新开一条 flow，不要重放上一次的 `href` |
| `register_password` 返回 `400`，`value_too_short_error`，`The value is too short.` | 密码短于配置的 `min_length: 8`。本次提交 `short` | 按配置加长密码 |
| `password_login` 返回 `400`，`value_invalid_error`，`The value is invalid.` | 密码不对。本次对已注册用户提交了错误密码 | 先确认邮箱和密码，不要先改 Passkey 配置 |
| 未注册邮箱提交后，本次仍进入 `login_method_chooser` | 这一步没有用“用户不存在”把流程停住 | 不要靠这一步的状态判断邮箱是否注册。密码错误和用户不存在要分开看后续动作的失败 |
| 伪造 `webauthn_verify_attestation_response` 返回 `500`，`technical_error`，`Something went wrong.` | 提交的 `public_key` 不是认证器给出的 attestation。本次交了 `{}` | 把浏览器 `navigator.credentials.create()` 的结果原样交回。不要手写 attestation |
| 伪造 `webauthn_verify_assertion_response` 返回 `401`，`passkey_invalid`，`The passkey is invalid.` | 提交的 assertion 无效。本次交了 `{}` | 用认证器对本次 `request_options` 签名。RP ID 必须是 `localhost` 或你配置的域 |
| 动作请求不带 `csrf_token`，或 token 是随便一串，返回 `403`，`operation_not_permitted_error` | Flow 动作要带上一次响应里的 CSRF token | 每次用最新状态里的 `csrf_token` |
| 连续错密码后返回 `429`，`rate_limit_exceeded`，`The rate limit has been exceeded.` | 默认密码限流。本次第 4、第 5 次错误密码得到 429 | 等间隔过去再试。不要在限流期间继续撞密码 |
| `otp_code_verify` 返回 `400`，`passcode_invalid` | TOTP 码不对。本次提交 `000000` | 用认证器当前的 6 位码。服务器时间不准时，TOTP 也会失败 |
| 带 `Origin: http://localhost:18090` 或 `http://evil.example` 去 `POST /login`，本次都是 `200`，响应里没有 `Access-Control-Allow-Origin` | 这组 curl 请求没有拿到 CORS 放行头 | 浏览器跨域读 Hanko 响应前，先在浏览器里核对 CORS。不要只看 curl 的 `200` |

`passkey.optional: true` 时，跳过 Passkey 仍能注册成功。这只说明账号建好了，不说明这个用户已经有 Passkey。下次登录如果客户端声明支持 WebAuthn，仍要能走密码或验证码，否则会把没注册 Passkey 的人堵在门外。

## 回滚

```bash
docker rm -f hanko-mfa-api hanko-mfa-mail hanko-mfa-pg
docker network rm hanko-mfa-net
# 本次随后 curl http://127.0.0.1:18090/.well-known/jwks.json 无法连接

rm -rf runtime.env config.yaml
```

应用侧把 Hanko API 地址、Cookie 和 JWKS 校验改回原来的登录方式。确认浏览器不再请求 `http://localhost:18090`。演示用的 `localhost`、Mailslurper 和运行时密钥不要带进生产。生产要打开 Cookie 的 `Secure`，并把 RP ID、origin 换成真实 HTTPS 域名。

下一步：协议边界回到 MFA 页。已经在 Keycloak 上配 Passkey 的，看 Keycloak 那篇方案。Hanko 干什么、不干什么，看定位页。
