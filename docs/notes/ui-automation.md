---
title: B 模块：UI 自动化与 pytest / Selenium
date: 2026-12-24
tags: [UI自动化, pytest, Selenium, 竞赛]
---

# B 模块：UI 自动化与 pytest / Selenium

> 备赛三大模块里的 B：让浏览器替人把关键业务流程走一遍，并且失败时能看懂为什么。

## 分层：别把定位器写在用例里

最容易出现的问题是"用例里全是 `find_element`"，改一个按钮 id 就要改十个用例。用 Page Object 把页面封装起来：

```python
# pages/login_page.py
class LoginPage:
    URL = "/login"

    def __init__(self, driver):
        self.driver = driver

    def open(self, base_url):
        self.driver.get(base_url + self.URL)
        return self

    def login(self, user, pwd):
        self.driver.find_element("id", "username").send_keys(user)
        self.driver.find_element("id", "password").send_keys(pwd)
        self.driver.find_element("id", "submit").click()
        return self

    def error_text(self):
        return self.driver.find_element("css selector", ".error").text
```

```python
# tests/test_login.py
def test_login_wrong_password(driver, base_url):
    page = LoginPage(driver).open(base_url)
    page.login("tester", "wrong")
    assert "密码错误" in page.error_text()
```

## 等待：显式优于 sleep

```python
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

WebDriverWait(driver, 10).until(
    EC.visibility_of_element_located(("id", "submit"))
)
```

`time.sleep()` 让用例在快环境里白等、在慢环境里照样挂。显式等待针对具体条件，稳定性与速度都更好。

## pytest 提供的组织能力

| 能力 | 用途 |
| --- | --- |
| `fixture` | 统一启停 driver、登录态、清理数据 |
| `@pytest.mark.parametrize` | 一组数据跑多个输入组合 |
| `conftest.py` | 共享配置与命令行参数（如 `--base-url`） |
| 失败截图钩子 | `pytest_runtest_makereport` 里存图与日志 |
| `-n auto`（xdist） | 多进程并行，缩短回归时间 |

一个常用的失败留证钩子：

```python
# conftest.py
import pytest

@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    outcome = yield
    report = outcome.get_result()
    if report.when == "call" and report.failed:
        driver = item.funcargs.get("driver")
        if driver:
            driver.save_screenshot(f"artifacts/{item.name}.png")
```

::: warning 稳定优先于覆盖率
动画、异步加载、随机顺序都会让 UI 用例变脆。优先覆盖登录、主流程、关键校验这三条稳定链路，再逐步扩展；不稳定的用例比没有用例更消耗时间。
:::

## 交付清单

- 可独立安装的依赖（`requirements.txt` 或 `pyproject.toml`）；
- 一条能复现全部用例的命令；
- 测试报告（html / junit xml）与失败截图；
- 元素定位与测试数据说明，方便评委在本地重跑。

## 小结

B 模块考察的不是"会不会写 Selenium"，而是**能否把自动化做成可维护、可重跑、可解释的工程**：分层、显式等待、fixture、参数化、失败留证，这几项凑齐，脚本才算得上交付物。
