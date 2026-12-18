# -*- coding: utf-8 -*-
"""通勤必听 每日音频产线
用法: python build_daily.py [YYYYMMDD]
- 读取同目录 items_YYYYMMDD.json（人工/搜索整理的当日条目）
- 逐条 edge-tts 合成 mp3 -> ../assets/audio/ss/
- 生成清单 manifest_YYYYMMDD.json
"""
import json, os, sys, subprocess, datetime

BASE = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.normpath(os.path.join(BASE, "..", "assets", "audio", "ss"))
VOICE = "zh-CN-YunyangNeural"
os.makedirs(AUDIO, exist_ok=True)

def slug(s):
    keep = []
    for ch in s:
        if ch.isalnum() or ch in "-_":
            keep.append(ch)
        else:
            keep.append("_")
    return "".join(keep)[:40].strip("_")

def main():
    day = sys.argv[1] if len(sys.argv) > 1 else datetime.date.today().strftime("%Y%m%d")
    src = os.path.join(BASE, f"items_{day}.json")
    if not os.path.exists(src):
        print(f"[skip] 无 {src}，未生成当日音频")
        return
    data = json.load(open(src, encoding="utf-8"))
    manifest = {"date": day, "updated": datetime.datetime.now().isoformat(timespec="seconds"), "items": []}
    for it in data["items"]:
        fname = f"{day}_{slug(it['title'])}.mp3"
        out = os.path.join(AUDIO, fname)
        text = f"各位局长，今天我们来学{it['title']}。{it['text']}"
        if not os.path.exists(out):
            subprocess.run([sys.executable, "-m", "edge_tts", "--voice", VOICE, "--text", text, "--write-media", out],
                          check=True, capture_output=True)
        manifest["items"].append({"id": it["id"], "cat": it["cat"], "title": it["title"],
                                 "text": it["text"], "src": it.get("src", ""),
                                 "audio": f"assets/audio/ss/{fname}"})
        print(f"[ok] {it['cat']} · {it['title']}")
    with open(os.path.join(BASE, f"manifest_{day}.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print(f"[done] {len(manifest['items'])} 条音频已就绪")

if __name__ == "__main__":
    main()
