---
title: "OpenFGA 写入关系后，Check 仍要按模型判定"
description: "用 OpenFGA 1.23.1 建 store、写文档关系和 tuple，核对 owner 能看、viewer 不能改，并记录缺模型、未定义关系、重复写入、内存库重启和预共享密钥的失败与回滚。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 87
---

OpenFGA 按关系回答授权问题。应用先写入「谁对哪份文档是 owner / editor / viewer」，再调用 Check。模型里 `viewer` 包含 `editor`、`editor` 包含 `owner` 时，owner 的 Check `viewer` 会得到 `allowed: true`。tuple 没写上、关系名写错、store 丢了，结果分别是 `false` 或 `400`。OpenFGA 不负责登录。

写作环境里跑过一次最小路径：Docker 24.0.6、`openfga/openfga:v1.23.1`（digest `sha256:f13741663ffebe9ad606fe9f6ed8b38120f55555cf91cdc6e7f322f642517f54`）。官方 Docker 起步命令见 [Setup OpenFGA with Docker](https://openfga.dev/docs/getting-started/setup-openfga/docker)。模型写入见 [Configure Authorization Model](https://openfga.dev/docs/getting-started/configure-model)。Check 见 [Perform a Check](https://openfga.dev/docs/getting-started/perform-check)。许可证是 [Apache License 2.0](https://github.com/openfga/openfga/blob/v1.23.1/LICENSE)。关系授权模型见 [IAM RBAC、ABAC、ReBAC 授权模型](/docs/advanced-topics/authorization-models/)。应用怎么向决策点提问，见 [AuthZEN 用标准接口询问授权决策](/docs/protocols/authzen/)。OpenFGA 干什么、不干什么，见 [OpenFGA 按关系回答授权，不负责登录](/docs/implementation/openfga-deep-dive/)。

默认 `docker run ... run` 使用内存存储。本次启动日志是 `using 'memory' storage engine`，并且 `authentication is disabled`。容器一重启，store 就没了。

## 场景

你有一份内部文档。登录已经由别的系统完成。你要先在本机核对：OpenFGA 能不能按关系回答「anne 能不能看 budget」「bob 能不能改 budget」。

跑完这条路径，你应该能看到：

1. `user:anne` 是 `document:budget` 的 owner 时，Check `viewer` 和 `editor` 都是 `allowed: true`。
2. `user:bob` 只是 viewer 时，Check `viewer` 为 `true`，Check `editor` 为 `false`。
3. 没有对应 tuple 的 `user:charlie` 看这份文档，得到 `allowed: false`。

## 适用 / 不适用

| 适用 | 不适用 |
|------|--------|
| 权限跟着对象关系走，例如文档的 owner / viewer | 只要角色名单，Keycloak 角色已经够用 |
| 要一条可回滚的本机 Check 演示 | 要写生产 Postgres、Playground 或 SDK 封装 |
| 要分清「关系不存在」和「模型里没有这个关系」 | 要把 OpenFGA 当成身份提供方（Identity Provider，IdP） |

角色和最小权限见 [Keycloak IAM 细粒度权限与授权策略实战](/docs/solution-blogs/keycloak-fine-grained-authz/) 与 [IAM 最小权限原则落地指南](/docs/solution-blogs/iam-least-privilege-guide/)。

## 最小配置

本机 `8080` 可能已被占用。下面把 HTTP API 映射到 `18080`。官方默认 HTTP 在 `8080`，gRPC 在 `8081`。

```bash
docker run -d --name openfga-rebac-demo -p 18080:8080 openfga/openfga:v1.23.1 run
curl -sS http://127.0.0.1:18080/healthz
# 本次返回 {"status":"SERVING"}
```

创建 store：

```bash
curl -sS -H 'Content-Type: application/json' \
  -d '{"name":"docs-rebac-demo"}' \
  http://127.0.0.1:18080/stores
```

本次返回 `201`，正文带 `id`。后面的命令把这个值记成 `$STORE`。store 名要符合接口校验；本次用过短的名字 `x`，返回 `invalid CreateStoreRequest.Name: value does not match regex pattern ... {3,64}`。

还没写模型就 Check：

```bash
curl -sS -H 'Content-Type: application/json' \
  -d '{"tuple_key":{"user":"user:anne","relation":"viewer","object":"document:budget"}}' \
  "http://127.0.0.1:18080/stores/$STORE/check"
```

本次 `400`，`code` 是 `latest_authorization_model_not_found`，`message` 是 `No authorization models found for store '...'`。

写入模型。API 收的是 JSON。`owner` 可直接赋给用户；`editor` 包含直接 editor 和 owner；`viewer` 包含直接 viewer 和 editor。

```bash
curl -sS -H 'Content-Type: application/json' \
  -d '{
    "schema_version": "1.1",
    "type_definitions": [
      {"type": "user"},
      {
        "type": "document",
        "relations": {
          "owner": {"this": {}},
          "editor": {"union": {"child": [
            {"this": {}},
            {"computedUserset": {"relation": "owner"}}
          ]}},
          "viewer": {"union": {"child": [
            {"this": {}},
            {"computedUserset": {"relation": "editor"}}
          ]}}
        },
        "metadata": {
          "relations": {
            "owner": {"directly_related_user_types": [{"type": "user"}]},
            "editor": {"directly_related_user_types": [{"type": "user"}]},
            "viewer": {"directly_related_user_types": [{"type": "user"}]}
          }
        }
      }
    ]
  }' \
  "http://127.0.0.1:18080/stores/$STORE/authorization-models"
```

本次返回 `201` 和 `authorization_model_id`。把它记成 `$MODEL`。

写入两条 tuple：anne 是 owner，bob 是 viewer。

```bash
curl -sS -H 'Content-Type: application/json' \
  -d "{
    \"authorization_model_id\": \"$MODEL\",
    \"writes\": {\"tuple_keys\": [
      {\"user\":\"user:anne\",\"relation\":\"owner\",\"object\":\"document:budget\"},
      {\"user\":\"user:bob\",\"relation\":\"viewer\",\"object\":\"document:budget\"}
    ]}
  }" \
  "http://127.0.0.1:18080/stores/$STORE/write"
```

本次返回 `200` 和 `{}`。tuple 的 `user` 必须带类型前缀。本次写成 `anne`，返回 `the 'user' field must be an object (e.g. document:1) or an 'object#relation' or a typed wildcard (e.g. group:*)`。

## 验证

```bash
check() {
  curl -sS -H 'Content-Type: application/json' \
    -d "{
      \"authorization_model_id\": \"$MODEL\",
      \"tuple_key\": {\"user\":\"$1\",\"relation\":\"$2\",\"object\":\"$3\"}
    }" \
    "http://127.0.0.1:18080/stores/$STORE/check"
  echo
}

check user:anne viewer document:budget
check user:anne editor document:budget
check user:bob viewer document:budget
check user:bob editor document:budget
check user:charlie viewer document:budget
```

本次结果：

```text
{"allowed":true,"resolution":""}   # anne viewer
{"allowed":true,"resolution":""}   # anne editor
{"allowed":true,"resolution":""}   # bob viewer
{"allowed":false,"resolution":""}  # bob editor
{"allowed":false,"resolution":""}  # charlie viewer
```

不传 `authorization_model_id` 时，本次 Check `user:anne` / `viewer` / `document:budget` 仍返回 `allowed: true`，用的是该 store 的最新模型。

删掉 bob 的 viewer tuple 后，再 Check bob 的 viewer，本次变成 `allowed: false`。

```bash
curl -sS -H 'Content-Type: application/json' \
  -d "{
    \"authorization_model_id\": \"$MODEL\",
    \"deletes\": {\"tuple_keys\": [
      {\"user\":\"user:bob\",\"relation\":\"viewer\",\"object\":\"document:budget\"}
    ]}
  }" \
  "http://127.0.0.1:18080/stores/$STORE/write"
```

Check 返回 `true` 只说明这份模型和这些 tuple 允许这个关系。应用仍要自己决定是否放行这次 HTTP 请求。

## 常见错误表

| 症状 | 根因 | 处理 |
|------|------|------|
| Check 返回 `400`，`latest_authorization_model_not_found` | store 里还没有模型，或者 store id 指向一个空 store。本次对一个格式合法但不存在的 id 也是这句 | 先 `POST /stores/$STORE/authorization-models`。不要把「没有模型」当成 `allowed: false` |
| Check 返回 `400`，`invalid relation: relation 'document#admin' not found` | 问了一个模型里没有的关系。官方文档写明：关系未定义时返回 `400`，不是 `false` | 关系名必须和模型一致。没有权限是 `allowed: false`；问错关系是 `400` |
| Check 返回 `400`，`invalid CheckRequest.StoreId: value does not match regex pattern` | store id 不是 26 位规定字符。本次用了 `01WRONGSTOREID000000000000` | 使用创建 store 时返回的 `id` |
| Write 返回 `400`，`cannot write a tuple which already exists` | 再次写入同一条 tuple。本次重复写 bob 的 viewer | 先 Read 再写，或按文档使用 `on_duplicate: ignore`（需 v1.10.0+）。本页没有重跑 ignore |
| Write 返回 `400`，`type 'folder' not found` | object 类型不在当前模型里。本次写了 `folder:budget` | tuple 的类型必须先出现在 authorization model |
| 容器重启后 `GET /stores` 变成 `{"stores":[]}`，旧 store Check 变成 `latest_authorization_model_not_found` | 默认内存存储。本次 `docker restart` 后复现 | 演示可以接受。要留住数据，按官方文档改 Postgres / MySQL / SQLite 并先 `migrate` |
| 打开预共享密钥后，不带 `Authorization` 创建 store 返回 `401`，`bearer_token_missing` | `--authn-method=preshared` 已生效 | 请求头带 `Authorization: Bearer <key>` |
| 带了错误密钥，返回 `401`，`unauthenticated` | Bearer 值和 `--authn-preshared-keys` 不一致 | 密钥在运行时生成，不要写进仓库 |

默认启动时认证是关的。本机演示可以这样跑。把 API 暴露到共享网络之前，要打开认证，并且不要沿用文档里的示例密钥。

## 回滚

```bash
# 1. 删掉演示里写下的 tuple，或直接停掉容器
docker rm -f openfga-rebac-demo
# 本次随后 curl http://127.0.0.1:18080/healthz 无法连接

# 2. 应用侧停止调用这个 Check 地址，恢复原来的授权判断
```

内存引擎下，删容器就等于丢掉 store、模型和 tuple。若已经改用外部数据库，还要按你的备份策略处理那份库。演示用的 store 名和本机端口不要带进生产。

下一步：关系怎么建模，回到授权模型页。PEP 怎么向 PDP 提问，看 AuthZEN。登录仍由你现有的 IdP 负责。
