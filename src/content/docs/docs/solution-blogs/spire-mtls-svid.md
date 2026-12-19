---
title: "SPIRE 签发 SVID 后，mTLS 仍要核对 SPIFFE ID"
description: "用 SPIRE 1.16.1 给两个工作负载签发 X.509-SVID，核对 SPIFFE ID 后做 mTLS；未证明、选择器不匹配、信任域不一致或 SVID 过期时连接失败，并给出回滚步骤。"
date: 2026-12-20T00:00:00+08:00
lastmod: 2026-12-20T00:00:00+08:00
sidebar:
  order: 83
---

SPIRE 给已证明的工作负载签发短期 X.509-SVID。两端用这份 SVID 做服务间双向 TLS（mutual TLS，mTLS）时，通道只证明对端持有对应私钥，并且证书链能被本信任域的 bundle 核对。策略要点名的是证书 URI SAN 里的 SPIFFE ID。只验证链、不核对 SPIFFE ID，同一信任域里另一个工作负载的 SVID 也能把握手做完。

本页在写作环境里跑过一次最小路径：Docker 24.0.6、Alpine 3.21、SPIRE 1.16.1 `linux-arm64-musl` 官方包。官方 Linux/macOS 快速入门现在在 [Quickstart for Linux and MacOS X](https://spiffe.io/docs/latest/try/getting-started-linux-macos-x/)；旧地址 `getting-started-linux-macos` 返回 404。SPIFFE ID、SVID、Workload API 的协议边界见 [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/)。mTLS、工作负载身份、SPIRE、Istio 各停在哪，见 [服务间 mTLS 核对持钥对端，工作负载身份另核](/docs/core-capabilities/mtls-workload-identity/)。机器身份能力层见 [机器身份证明非人客户端是谁，不是人的登录](/docs/core-capabilities/machine-identity/)。Istio 干什么、不干什么，见 [Istio 终止网格 mTLS 并做授权，本身不是 IdP](/docs/implementation/istio-deep-dive/)。

## 场景

两个内部进程要互相调用。它们没有稳定 IP，也不想把长期客户端证书写进镜像。你用 SPIRE Server 管一个信任域，用 SPIRE Agent 在本机暴露 Workload API，按 Unix uid 给两个工作负载发 SVID，再用这两份 SVID 做 mTLS。

跑完这条路径，你应该能看到：

1. 已注册的 client / server 各自取到 SVID，URI SAN 分别是 `spiffe://example.org/client` 和 `spiffe://example.org/server`。
2. 两端都核对 bundle 和对端 SPIFFE ID 后，mTLS 成功。
3. 未注册进程、选择器不匹配、对端不出示证书、信任域不一致、SVID 过期时，取身份或握手失败。

## 适用 / 不适用

| 适用 | 不适用 |
|------|--------|
| 要在单机或单容器里核对 SPIRE 签发、取回、mTLS 成功和失败 | 要写 Kubernetes、Helm、生产 HA 或上游 CA |
| 工作负载能读本机 Workload API，或能把 SVID 写到磁盘给现有 TLS 栈用 | 要把人的登录、OIDC、网关会话换成 SPIRE |
| 要分清“链验过了”和“对端是这个 SPIFFE ID” | 要用本页替代 SPIFFE 协议页或 mTLS 能力页 |
| 要一条可回滚的演示，再决定是否上生产 | 要写 Istio 网格里的 PeerAuthentication 和授权策略 |

官方样例配置里的 `insecure_bootstrap = true` 只适合演示。生产要给 Agent 配可核对的 trust bundle，不要跳过 Server 证书校验。

## 最小配置

下面命令按本次实际跑通的路径写：在 Linux 容器里解压 SPIRE 1.16.1。macOS 官方快速入门要求用 Go 从 `v1.16.1` 源码编译；本次没有走那条路。

```bash
# 宿主机：下载官方包。本次用的是 linux-arm64-musl；x86_64 换成 linux-amd64-musl。
curl -sS -L -o spire-1.16.1-linux-arm64-musl.tar.gz \
  https://github.com/spiffe/spire/releases/download/v1.16.1/spire-1.16.1-linux-arm64-musl.tar.gz
curl -sS -L -o spire-1.16.1-linux-arm64-musl_sha256sum.txt \
  https://github.com/spiffe/spire/releases/download/v1.16.1/spire-1.16.1-linux-arm64-musl_sha256sum.txt
# 本次核对到的 SHA-256：
# b0510ece8986e0100b36939733d09a5af0e18cabd13348f7dfa3d39b1970b92b
tar xzf spire-1.16.1-linux-arm64-musl.tar.gz

docker run --rm -it --name spire-mtls-demo \
  -v "$PWD/spire-1.16.1:/opt/spire" \
  -w /opt/spire \
  alpine:3.21 sh
```

容器内先装 `python3` 和 `openssl`，再建两个工作负载用户：

```bash
apk add --no-cache python3 openssl
adduser -D -u 1001 client
adduser -D -u 1002 server
adduser -D -u 1003 other
adduser -D -u 1004 nobodywl
mkdir -p /tmp/svid-client /tmp/svid-server /tmp/svid-other /tmp/svid-short
chown client:client /tmp/svid-client /tmp/svid-other
chown server:server /tmp/svid-server
chown other:other /tmp/svid-short
```

SPIRE 1.16.1 包里的样例配置信任域是 `example.org`，Server 听 `127.0.0.1:8081`，Agent 的 Workload API 默认在 `/tmp/spire-agent/public/api.sock`。样例里 `ca_ttl = "168h"`、`default_x509_svid_ttl = "48h"`。Server 启动日志会警告：这组 TTL 不满足“SVID TTL 不超过 CA 寿命的六分之一”，签出的 SVID 可能短于 48 小时。本次实际签出的默认 SVID 有效期约 48 小时。

```bash
cd /opt/spire
./bin/spire-server run -config conf/server/server.conf &
./bin/spire-server healthcheck
# Server is healthy.

TOKEN=$(./bin/spire-server token generate -spiffeID spiffe://example.org/myagent | awk '{print $2}')
./bin/spire-agent run -config conf/agent/agent.conf -joinToken "$TOKEN" &
./bin/spire-agent healthcheck
# Agent is healthy.

./bin/spire-server entry create \
  -parentID spiffe://example.org/myagent \
  -spiffeID spiffe://example.org/client \
  -selector unix:uid:1001
./bin/spire-server entry create \
  -parentID spiffe://example.org/myagent \
  -spiffeID spiffe://example.org/server \
  -selector unix:uid:1002
```

`token generate` 打出的 join token 是一次性的，不要写进笔记或镜像。注册完立刻取 SVID，Agent 可能还没同步到新条目，返回 `PermissionDenied`。本次等了约 8 秒再取。

用对应 uid 取 SVID：

```bash
su -s /bin/sh client -c '/opt/spire/bin/spire-agent api fetch x509 -write /tmp/svid-client'
su -s /bin/sh server -c '/opt/spire/bin/spire-agent api fetch x509 -write /tmp/svid-server'
```

本次 client 侧输出：

```text
Received 1 svid after 2.255375ms

SPIFFE ID:		spiffe://example.org/client
SVID Valid After:	2026-12-19 19:00:35 +0000 UTC
SVID Valid Until:	2026-12-21 19:00:45 +0000 UTC
CA #1 Valid After:	2026-12-19 19:00:22 +0000 UTC
CA #1 Valid Until:	2026-12-26 19:00:32 +0000 UTC

Writing SVID #0 to file /tmp/svid-client/svid.0.pem.
Writing key #0 to file /tmp/svid-client/svid.0.key.
Writing bundle #0 to file /tmp/svid-client/bundle.0.pem.
```

server 侧同样写出 `svid.0.pem`、`svid.0.key`、`bundle.0.pem`，SPIFFE ID 是 `spiffe://example.org/server`。

核对 URI SAN：

```bash
openssl x509 -in /tmp/svid-client/svid.0.pem -noout -ext subjectAltName -dates
```

本次输出：

```text
X509v3 Subject Alternative Name:
    URI:spiffe://example.org/client
notBefore=Dec 19 19:00:35 2026 GMT
notAfter=Dec 21 19:00:45 2026 GMT
```

把下面脚本存成 `mtls_peer.py`。它要求对端证书，用 bundle 验链，并可选核对 SPIFFE ID。它不做授权。

```python
#!/usr/bin/env python3
import argparse, socket, ssl, sys
from urllib.parse import urlparse

def spiffe_id_from_cert(cert):
    uris = [v for k, v in cert.get("subjectAltName", ()) if k == "URI"]
    if len(uris) != 1:
        raise ssl.SSLError(f"expected exactly one URI SAN, got {uris!r}")
    parsed = urlparse(uris[0])
    if parsed.scheme != "spiffe" or not parsed.netloc:
        raise ssl.SSLError(f"URI SAN is not a SPIFFE ID: {uris[0]}")
    return uris[0]

def make_context(certfile, keyfile, cafile, server):
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER if server else ssl.PROTOCOL_TLS_CLIENT)
    ctx.minimum_version = ssl.TLSVersion.TLSv1_2
    ctx.verify_mode = ssl.CERT_REQUIRED
    ctx.check_hostname = False
    ctx.load_cert_chain(certfile, keyfile)
    ctx.load_verify_locations(cafile)
    return ctx

def serve(args):
    ctx = make_context(args.cert, args.key, args.bundle, True)
    sock = socket.socket(); sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    sock.bind((args.host, args.port)); sock.listen(1)
    print(f"LISTEN {args.host}:{args.port}", flush=True)
    conn, addr = sock.accept()
    try:
        tls = ctx.wrap_socket(conn, server_side=True)
        peer = spiffe_id_from_cert(tls.getpeercert())
        if args.expect_peer and peer != args.expect_peer:
            print(f"REJECT peer SPIFFE ID {peer} != {args.expect_peer}", flush=True)
            return 2
        data = tls.recv(1024)
        tls.sendall(b"ok " + peer.encode() + b" " + data)
        print(f"ACCEPT peer={peer} from={addr}", flush=True)
        return 0
    except Exception as exc:
        print(f"SERVER_FAIL {type(exc).__name__}: {exc}", flush=True)
        return 1

def client(args):
    ctx = make_context(args.cert, args.key, args.bundle, False)
    try:
        raw = socket.create_connection((args.host, args.port), timeout=5)
        tls = ctx.wrap_socket(raw, server_hostname=args.host)
        peer = spiffe_id_from_cert(tls.getpeercert())
        if args.expect_peer and peer != args.expect_peer:
            print(f"REJECT peer SPIFFE ID {peer} != {args.expect_peer}")
            return 2
        tls.sendall(b"ping")
        print(f"CLIENT_OK peer={peer} reply={tls.recv(1024).decode()}")
        return 0
    except Exception as exc:
        print(f"CLIENT_FAIL {type(exc).__name__}: {exc}")
        return 1

p = argparse.ArgumentParser()
p.add_argument("role", choices=["server", "client"])
p.add_argument("--cert", required=True)
p.add_argument("--key", required=True)
p.add_argument("--bundle", required=True)
p.add_argument("--host", default="127.0.0.1")
p.add_argument("--port", type=int, default=8443)
p.add_argument("--expect-peer")
args = p.parse_args()
try:
    sys.exit(serve(args) if args.role == "server" else client(args))
except Exception as exc:
    print(f"{'SERVER' if args.role=='server' else 'CLIENT'}_FAIL {type(exc).__name__}: {exc}")
    sys.exit(1)
```

## 验证

先让已证明的两端互相核对 SPIFFE ID：

```bash
python3 mtls_peer.py server \
  --cert /tmp/svid-server/svid.0.pem --key /tmp/svid-server/svid.0.key \
  --bundle /tmp/svid-server/bundle.0.pem --port 8443 \
  --expect-peer spiffe://example.org/client &
python3 mtls_peer.py client \
  --cert /tmp/svid-client/svid.0.pem --key /tmp/svid-client/svid.0.key \
  --bundle /tmp/svid-client/bundle.0.pem --port 8443 \
  --expect-peer spiffe://example.org/server
```

本次输出：

```text
CLIENT_OK peer=spiffe://example.org/server reply=ok spiffe://example.org/client ping
LISTEN 127.0.0.1:8443
ACCEPT peer=spiffe://example.org/client from=('127.0.0.1', 51416)
```

未注册进程取不到身份：

```bash
su -s /bin/sh nobodywl -c '/opt/spire/bin/spire-agent api fetch x509'
```

本次输出：

```text
rpc error: code = PermissionDenied desc = no identity issued
```

选择器写成 `unix:uid:1999`，却用 uid 1003 去取，同样是：

```text
rpc error: code = PermissionDenied desc = no identity issued
```

客户端不出示证书时，服务端要求客户端证书，握手失败：

```bash
openssl s_client -connect 127.0.0.1:8444 -CAfile /tmp/svid-server/bundle.0.pem </dev/null
```

本次服务端：

```text
SERVER_FAIL SSLError: [SSL: PEER_DID_NOT_RETURN_A_CERTIFICATE] peer did not return a certificate
```

`openssl s_client` 侧看到 `tlsv13 alert certificate required`，`Verify return code: 0 (ok)` 只说明它验过了服务器证书链。

另起一个信任域 `other.example.org`，用那一侧的 client SVID 去连 `example.org` 的 server：

```text
CLIENT_FAIL SSLCertVerificationError: [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed: self-signed certificate in certificate chain
SERVER_FAIL SSLError: [SSL: TLSV1_ALERT_UNKNOWN_CA] tlsv1 alert unknown ca
```

只验证书链、不核对 SPIFFE ID 时，同一信任域里的 server SVID 也能当客户端证书用。本次 `openssl s_client` 用 server 的 SVID 去连 server，退出码 0，`Verify return code: 0 (ok)`。服务端脚本如果不设 `--expect-peer`，也会打出 `ACCEPT peer=spiffe://example.org/server`。把 `--expect-peer spiffe://example.org/client` 打开后，服务端改成：

```text
REJECT peer SPIFFE ID spiffe://example.org/server != spiffe://example.org/client
```

把一条注册的 `-x509SVIDTTL` 设成 5 秒。本次实际签出的证书 `notAfter` 比 `notBefore` 晚 15 秒。等过期后：

```text
error 10 at 0 depth lookup: certificate has expired
CLIENT_FAIL SSLError: [SSL: SSLV3_ALERT_CERTIFICATE_EXPIRED] ssl/tls alert certificate expired
SERVER_FAIL SSLCertVerificationError: [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed: certificate has expired
```

Agent 用错误的 join token 启动时，`spire-agent healthcheck` 返回：

```text
Agent is unhealthy: unable to determine health
```

Agent 日志：

```text
failed to attest: join token does not exist or has already been used
```

同一枚 join token 用过一次后再用，也是这句。

mTLS 成功只说明两端持有对应私钥，并且证书链和 SPIFFE ID 被核对过。这次调用能不能改数据、读密钥或进管理接口，还要另做授权。

## 常见错误表

| 症状 | 根因 | 处理 |
|------|------|------|
| `PermissionDenied` / `no identity issued` | 进程没有匹配的注册条目，或 Agent 还没同步到新条目 | 对照 `entry show` 的 selector 和进程 uid；等 Agent 同步后再取 |
| `join token does not exist or has already been used` | token 写错、过期，或已经用过 | 重新 `token generate`；不要复用 |
| `Agent is unhealthy: unable to determine health` | Agent 没完成节点证明，或 Workload API socket 还没起来 | 看 Agent 日志里的 attest 错误 |
| `PEER_DID_NOT_RETURN_A_CERTIFICATE` / `certificate required` | 对端没出示客户端证书 | 确认调用方加载了自己的 SVID 和私钥 |
| `unknown ca` / `self-signed certificate in certificate chain` | 对端证书不在本地 bundle 里，常见于信任域不一致或没做联邦 | 核对双方 trust domain；联邦另配 bundle，不要改成信任任意 CA |
| `certificate has expired` | SVID 过了 `notAfter`，或进程没有跟上轮换 | 重新从 Workload API 取 SVID；不要把写到磁盘的旧文件当长期证书 |
| 握手成功，但对端 SPIFFE ID 不是预期值 | 只验了证书链 | 核对 URI SAN；不要把“有一张本域证书”当成“这个工作负载” |
| mTLS 成功后仍做了不该做的操作 | 把通道认证当成授权 | 按 SPIFFE ID 另写授权；通道成功不等于允许 |

## 回滚

演示环境按下面顺序拆掉。Server 还在跑时先删注册、驱逐 Agent，再停进程，最后丢掉本地数据和写到磁盘的 SVID。

```bash
# 1. 停掉还在听端口的 mTLS 脚本
# 2. Server 仍在时删注册、驱逐 Agent
cd /opt/spire
./bin/spire-server entry show
./bin/spire-server entry delete -entryID <entry-id>
./bin/spire-server agent list
./bin/spire-server agent evict -spiffeID <agent-spiffe-id>
# 本次实际输出：
# Deleted entry with ID: 75342f80-d35b-48b2-97d5-dda57e8dbd4f
# Agent evicted successfully
# No attested agents found

# 3. 停掉 SPIRE 进程
kill "$(pidof spire-agent)" "$(pidof spire-server)" 2>/dev/null || true

# 4. 删掉本地运行数据和已写出的 SVID / 私钥
rm -rf ./data /tmp/svid-client /tmp/svid-server /tmp/svid-other /tmp/svid-short
rm -rf /tmp/spire-agent /tmp/spire-server

# 5. 宿主机上丢掉容器和下载包
docker rm -f spire-mtls-demo
rm -rf spire-1.16.1 spire-1.16.1-linux-arm64-musl.tar.gz
```

已签发的 SVID 不能按序列号单独吊销。删掉注册条目后，Agent 不再给这个工作负载续签；已经写到磁盘或还在内存里的 SVID，要等到它的 `notAfter`，或者立刻停掉使用这份证书的进程并删掉文件。

回到上一套进程身份方式：把服务的 TLS 配置改回原来的证书、密钥和信任库；如果之前用的是静态客户端证书或共享密钥，恢复那套配置并重启进程。确认新连接不再读 `/tmp/svid-*`，也不再连 Workload API socket。演示用的 `example.org` 信任域和 join token 不要带进生产。

## 本页停在哪

本页停在 SPIRE 1.16.1 的最小签发、两个工作负载的 mTLS、失败路径和回滚。协议字段见 [SPIFFE 给工作负载签发可验证身份](/docs/protocols/spiffe/)。mTLS 和工作负载身份的边界见 [服务间 mTLS 核对持钥对端，工作负载身份另核](/docs/core-capabilities/mtls-workload-identity/)。Istio 怎么终止 mTLS、怎么另做授权，不在本页。下一页读 [解决方案](/docs/solution-blogs/)。
