---
title: A 模块：接口测试与 Postman / newman
date: 2026-12-24
tags: [接口测试, Postman, newman, 竞赛]
---

# A 模块：接口测试与 Postman / newman

> 备赛三大模块里的 A：把接口当黑盒，验证请求与响应之间的契约。

## 一条用例应该写清什么

接口测试不是"点一下看返回 200"，一条可复用的用例至少包含：

| 要素 | 说明 |
| --- | --- |
| 前置条件 | 依赖的数据、登录态、环境变量 |
| 请求 | method、URL、header、body、参数化变量 |
| 断言 | 状态码、关键字段、字段类型、业务约束 |
| 清理 | 是否产生脏数据、是否需要还原 |

## 断言要分层

```js
// Postman Tests 脚本示例
pm.test('状态码为 200', () => pm.response.to.have.status(200))
pm.test('响应是 JSON 且带 code', () => {
  const body = pm.response.json()
  pm.expect(body).to.have.property('code')
  pm.expect(body.code).to.eql(0)
})
pm.test('响应时间小于 1s', () => pm.expect(pm.response.responseTime).to.be.below(1000))
```

三层断言：**协议层**（状态码 / 头）、**结构层**（字段存在、类型）、**业务层**（取值符合规则）。只测状态码会漏掉"返回 200 但业务失败"这类缺陷。

## 环境变量与参数化

把 host、token、测试账号放进 Environment，集合里只写 `{{baseUrl}}/api/xxx`。这样同一份集合能在本地、测试环境之间切换，也方便在 CI 里注入变量。

## 用 newman 跑成命令行

Postman 的图形界面适合调试，交付和回归需要命令行：

```bash
newman run collection.json \
  -e env.json \
  --reporters cli,htmlextra \
  --reporter-htmlextra-export report.html
```

常见组合：

- `--iteration-data data.csv`：数据驱动，一行一个用例；
- `--folder`：只跑某个业务分组；
- `--reporters cli,json`：产出机器可读结果供后续汇总。

::: tip 报告要能和用例对上
用例命名带上编号和场景（如 `TC_LOGIN_003_密码错误`），报告里的失败项才能直接对应到需求或缺陷单，而不是一串看不懂的 URL。
:::

## 容易忽略的边界

- 必填字段缺失、多余字段、字段类型错误；
- 分页边界（第 0 页、超大页、空结果）；
- 幂等性（重复提交同一请求）；
- 鉴权失效后是否仍返回数据；
- 依赖接口失败时，后续用例是否干净地跳过而不是污染统计。

## 小结

A 模块的产出物通常是**集合 + 环境文件 + 可复现的运行命令 + 报告**。把断言分层、变量外置、用例编号做扎实，比堆用例数量更能体现工程化程度。
