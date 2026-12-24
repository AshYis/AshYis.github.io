---
title: C 模块：白盒测试与用例设计
date: 2026-12-24
tags: [白盒测试, 覆盖率, 竞赛]
---

# C 模块：白盒测试与用例设计

> 备赛三大模块里的 C：看得见代码，就要证明逻辑的每条分支都被走过。

## 从判定结构出发

以一段常见的折扣计算为例：

```python
def discount(amount, is_member, coupon):
    total = amount
    if is_member:
        total *= 0.9
    if coupon and coupon > total:
        return 0
    elif coupon:
        total -= coupon
    if total < 0:
        total = 0
    return round(total, 2)
```

这里至少有三处判定：`is_member`、`coupon and coupon > total` / `elif coupon`、`total < 0`。白盒用例的目标是让每个判定的真、假分支都至少出现一次。

## 覆盖率层次

| 层次 | 要求 | 能发现什么 |
| --- | --- | --- |
| 语句覆盖 | 每行可执行语句至少一次 | 完全没跑到的代码 |
| 判定 / 分支覆盖 | 每个判定的真假都取到 | 写反的条件、缺失的 else |
| 条件覆盖 | 复合条件里每个子条件取到真假 | `and` / `or` 短路下的漏测 |
| 路径覆盖 | 所有分支组合路径 | 组合导致的状态错误（成本最高） |

实际备赛里通常做到**判定/条件覆盖**，再对关键函数补组合用例，性价比最高。

## 一组最小用例集

```python
import pytest
from pricing import discount

@pytest.mark.parametrize("amount,member,coupon,expected", [
    (100, False, None, 100.00),   # 两个判定都取假
    (100, True,  None,  90.00),   # is_member 取真
    (100, False, 200,    0.00),   # coupon > total 分支
    (100, False,  30,   70.00),   # elif coupon 分支
    ( 10, True,  100,    0.00),   # total < 0 归零
])
def test_discount(amount, member, coupon, expected):
    assert discount(amount, member, coupon) == expected
```

## 用覆盖率工具验证"走过"

```bash
pytest --cov=pricing --cov-branch --cov-report=term-missing --cov-report=html
```

`--cov-branch` 才是分支覆盖，只写 `--cov` 得到的是语句覆盖；`term-missing` 直接列出没被覆盖的行号，方便回补用例。

::: tip 别忘了边界与异常路径
覆盖率 100% 不代表没有缺陷。金额 0、负数、浮点精度、`coupon` 为 0、类型异常这些边界，需要单独列一组用例；它们往往不增加分支覆盖，却能抓到真实问题。
:::

## 交付时写清楚三件事

1. **被测单元与判定结构**：哪些分支、为什么这样划分；
2. **用例与覆盖的对应关系**：哪条用例覆盖哪个分支（表格最好用）；
3. **覆盖率报告**：分支覆盖率数字 + 未覆盖行说明，而不是只贴一个截图。

## 小结

C 模块的核心是"可追溯"：从代码结构推出用例，再从覆盖率报告反推哪些逻辑还没被证明。把这条链写进报告，比单纯报一个覆盖率百分比更有说服力。
