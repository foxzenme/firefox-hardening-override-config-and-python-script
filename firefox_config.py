#!/usr/bin/env python3
"""
Firefox user.js 管理工具（Windows / Linux / macOS，Python 3.8+）

下载最新的 Betterfox 或 Arkenfox user.js，追加你的 user-overrides.js，
生成新的 user.js，并从 prefs.js 中重置相关配置项。

- 确认之前不修改任何文件。
- 覆盖或清理前备份 user.js 与 prefs.js。
- 重置范围：
    * 新 user.js 中启用的配置项
    * 旧 user.js 中启用、新版中已移除或注释掉的配置项
    * 仅 Arkenfox：被注释的配置项（与官方 prefsCleaner 行为一致）
- 恢复方法：关闭 Firefox，把 *.backup.时间戳 文件改回原名。
  若原先没有 user.js，删除新生成的 user.js。

注意：下载的是上游主分支最新版，请确认它适用于你的 Firefox 版本（ESR 用户尤其注意）。
"""

from __future__ import annotations

import argparse
import datetime as dt
import os
import platform
import re
import shutil
import subprocess
import sys
import urllib.request
from pathlib import Path

CONFIG_URLS = {
    "Betterfox": "https://raw.githubusercontent.com/yokoffing/Betterfox/main/user.js",
    "Arkenfox": "https://raw.githubusercontent.com/arkenfox/user.js/master/user.js",
}
MARKER = "_user.js.manager.loaded"

# 字符串放在第一个分支，避免把 "https://..." 里的 // 当作注释
TOKEN = re.compile(
    r'''("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|//[^\n]*|/\*.*?\*/''', re.S
)
PREF = re.compile(r'''user_pref\s*\(\s*["']([^"'\n]+)["']\s*,''')


def strip_comments(text: str) -> str:
    return TOKEN.sub(lambda m: m.group(1) or " ", text)


def active_prefs(text: str) -> set[str]:
    return set(PREF.findall(strip_comments(text)))


def read_text(path: Path) -> str:
    try:
        return path.read_bytes().decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise RuntimeError(f"{path.name} 不是 UTF-8 编码，请另存为 UTF-8 后重试。") from exc


def write_atomic(path: Path, data: bytes) -> None:
    """先写临时文件再替换，避免中途失败留下半个文件。"""
    tmp = path.with_name(path.name + ".tmp")
    try:
        tmp.write_bytes(data)
        if path.exists():
            shutil.copymode(path, tmp)
        os.replace(tmp, path)
    finally:
        if tmp.exists():
            tmp.unlink()


def backup(path: Path, stamp: str) -> None:
    target = path.with_name(f"{path.name}.backup.{stamp}")
    shutil.copy2(path, target)
    print(f"  已备份: {target.name}")


def is_firefox_running() -> bool:
    """无法判断时抛出异常，而不是当作未运行。"""
    windows = platform.system() == "Windows"
    command = (
        ["tasklist", "/FI", "IMAGENAME eq firefox.exe", "/NH"]
        if windows
        else ["ps", "-A", "-o", "comm="]
    )
    try:
        output = subprocess.run(
            command, capture_output=True, text=True, errors="ignore", check=True
        ).stdout
    except (OSError, subprocess.CalledProcessError) as exc:
        raise RuntimeError(
            "无法检测 Firefox 进程。确认已关闭后，可加 --skip-process-check。"
        ) from exc
    if windows:
        return "firefox.exe" in output.lower()
    names = {"firefox", "firefox-bin", "firefox-esr"}
    return any(Path(line.strip()).name.lower() in names for line in output.splitlines())


def check_environment(profile: Path, skip_process_check: bool) -> None:
    if not (profile / "times.json").is_file():
        raise RuntimeError(
            f"{profile} 不是 Firefox profile 目录（缺少 times.json）。"
            "请在 about:profiles 查看路径，并用 -p 指定。"
        )
    overrides = profile / "user-overrides.js"
    if not overrides.is_file() or overrides.stat().st_size == 0:
        raise RuntimeError(f"请把非空的 user-overrides.js 放到 {profile}")
    if not skip_process_check and is_firefox_running():
        raise RuntimeError("检测到 Firefox 正在运行，请完全关闭后重试。")


def select_source(source: str | None) -> str:
    while source not in CONFIG_URLS:
        choice = input("配置源  1) Betterfox  2) Arkenfox  请输入 1/2: ").strip()
        source = {"1": "Betterfox", "2": "Arkenfox"}.get(choice)
    return source


def download(source: str) -> str:
    url = CONFIG_URLS[source]
    print(f"正在下载 {source}: {url}")
    request = urllib.request.Request(url, headers={"User-Agent": "firefox-config-manager"})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            text = response.read().decode("utf-8-sig")
    except Exception as exc:
        raise RuntimeError(f"下载失败: {exc}") from exc
    count = len(active_prefs(text))
    if count < 10:
        raise RuntimeError(f"下载内容只有 {count} 个启用项，可能不是有效配置。")
    print(f"  上游启用项: {count}")
    return text


def merge(base: str, overrides: str) -> str:
    now = dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    return (
        f"{base.rstrip()}\n\n"
        f"// ========== user-overrides.js（生成时间 {now}）==========\n"
        f"{overrides.strip()}\n\n"
        "// 在 about:config 中看到此时间，说明本次 user.js 已读取到末尾\n"
        f'user_pref("{MARKER}", "{now}");\n'
    )


def prefs_to_reset(source: str, new: str, old: str) -> set[str]:
    names = active_prefs(new) | active_prefs(old)
    if source == "Arkenfox":
        names |= set(PREF.findall(new))  # 包含被注释的项
    return names


def split_prefs(path: Path, names: set[str]) -> tuple[bytes, list[str]]:
    """按字节处理，保留 prefs.js 原有的换行符和内容。"""
    kept, removed = [], []
    for line in path.read_bytes().splitlines(keepends=True):
        match = PREF.match(line.decode("utf-8", errors="replace"))
        if match and match.group(1) in names:
            removed.append(match.group(1))
        else:
            kept.append(line)
    return b"".join(kept), removed


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Betterfox / Arkenfox user.js 管理工具")
    parser.add_argument("-s", "--config-source", choices=list(CONFIG_URLS))
    parser.add_argument("-p", "--profile-dir", default=".", help="profile 目录，默认当前目录")
    parser.add_argument("-y", "--skip-confirmation", action="store_true", help="不再询问确认")
    parser.add_argument("--skip-process-check", action="store_true", help="跳过进程检查（有风险）")
    return parser.parse_args()


def run(args: argparse.Namespace) -> None:
    profile = Path(args.profile_dir).expanduser().resolve()
    check_environment(profile, args.skip_process_check)
    user_js, prefs_js = profile / "user.js", profile / "prefs.js"

    source = select_source(args.config_source)
    overrides = read_text(profile / "user-overrides.js")
    new = merge(download(source), overrides)
    old = read_text(user_js) if user_js.exists() else ""

    names = prefs_to_reset(source, new, old)
    cleaned, removed = split_prefs(prefs_js, names) if prefs_js.exists() else (b"", [])

    print(f"\n将写入 user.js，并从 prefs.js 重置 {len(removed)} 项:")
    for name in sorted(set(removed)):
        note = "" if name in active_prefs(new) else "   <- 新 user.js 未启用，将回到默认值"
        print(f"  {name}{note}")
    if not args.skip_confirmation:
        if input("继续？[y/N]: ").strip().lower() != "y":
            print("已取消，未修改任何文件。")
            return

    # 下载和确认可能耗时，写入前再检查一次
    if not args.skip_process_check and is_firefox_running():
        raise RuntimeError("Firefox 已启动，请关闭后重新运行。")

    stamp = dt.datetime.now().strftime("%Y%m%d_%H%M%S_%f")
    for path in (user_js, prefs_js):
        if path.exists():
            backup(path, stamp)
    write_atomic(user_js, new.encode("utf-8"))
    if removed:
        write_atomic(prefs_js, cleaned)
    print(f"\n完成。启动 Firefox，在 about:config 搜索 {MARKER} 核对时间。")


def main() -> int:
    args = parse_args()
    try:
        run(args)
        return 0
    except (KeyboardInterrupt, EOFError):
        print("\n已中断。", file=sys.stderr)
        return 130
    except Exception as exc:
        print(f"\n执行失败: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
