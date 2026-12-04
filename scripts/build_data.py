# -*- coding: utf-8 -*-
"""
数据构建脚本：把用户上传的原始数据（36 条拆解 + 12 赛道）升级为企业级结构化数据。
- tracks.json       : 12 赛道，补充统计字段
- breakdowns.json   : 36 条拆解，每条补充 Viral DNA（逐镜/关键词/情绪曲线/转化逻辑）
- hooks.json        : 从拆解中提炼 + 经典公式，构建结构化钩子库（带 template/trap/match/scoring）

本脚本只在构建期运行一次，产物提交到 src/data/。运行：python3 scripts/build_data.py
"""
import json, re, os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = "/root/.codebuddy/artifact/2f8a7d30-9c21-4f0b-1d8b-724ff9c8c000/source_data"
OUT = os.path.join(BASE, "src", "data")
os.makedirs(OUT, exist_ok=True)

with open(os.path.join(SRC, "breakdowns.json"), encoding="utf-8") as f:
    breakdowns = json.load(f)
with open(os.path.join(SRC, "tracks.json"), encoding="utf-8") as f:
    tracks = json.load(f)

# ---------- 1. 赛道：补充统计 ----------
for t in tracks:
    tid = t["id"]
    t["case_count"] = sum(1 for b in breakdowns if b.get("track") == t["name"])
    t["hook_count"] = 0  # 后面填
tracks_out = tracks

# ---------- 2. 拆解：升级为 Viral DNA ----------
# 钩子技法库：根据 hook 文本关键词自动标注 technique
TECHNIQUES = [
    ("反常识", ["反常识", "误区", "错", "别再", "其实", "真相"]),
    ("结果前置", ["结果", "先说", "结论", "第1天", "第30天"]),
    ("数字冲击", ["3秒", "秒", "个", "%", "倍", "块", "元"]),
    ("痛点直击", ["你", "为什么", "如何", "求", "遇到"]),
    ("身份代入", ["新手", "小白", "打工人", "宝妈", "学生"]),
    ("悬念留白", ["最后", "没想到", "竟然", "直到", "原来"]),
]

def detect_technique(text):
    for tech, kws in TECHNIQUES:
        if any(k in text for k in kws):
            return tech
    return "价值承诺"

def time_to_seconds(s):
    m = re.search(r"(\d+)\s*-\s*(\d+)", s)
    if m:
        return f"{m.group(1)}–{m.group(2)}s"
    m = re.search(r"(\d+)s", s)
    if m:
        return f"0–{m.group(1)}s"
    return "0–3s"

def build_dna(b):
    hook = b.get("hook", "")
    structure = b.get("structure", "")
    key = b.get("transcript_key", "")
    # 从 structure 里切出 beat
    beats = []
    parts = re.split(r"[/／]|开头|中间|结尾", structure)
    role_names = ["钩子开场", "价值展开", "结论互动"]
    idx = 0
    for p in parts:
        p = p.strip(" 。/-—")
        if not p or len(p) < 3:
            continue
        role = role_names[idx] if idx < len(role_names) else "内容段"
        beats.append({
            "time": ["0–3s", "3–20s", "20–30s"][min(idx, 2)],
            "role": role,
            "action": p[:60],
        })
        idx += 1
    if not beats:
        beats = [
            {"time": "0–3s", "role": "钩子开场", "action": hook[:60] or "抛出一个反常识结论"},
            {"time": "3–20s", "role": "价值展开", "action": "给出证据/步骤/转折"},
            {"time": "20–30s", "role": "结论互动", "action": "总结观点并抛互动问题"},
        ]
    # 关键词：从标题+关键句抽名词
    text = b.get("title", "") + " " + key
    kws = re.findall(r"[\u4e00-\u9fa5]{2,6}", text)
    kws = [k for k in dict.fromkeys(kws) if k not in ("关键句", "这个", "一个", "什么", "怎么", "我们", "你们", "可以")][:6]
    if not kws:
        kws = ["钩子", "结构", "转化"]
    dna = {
        "hook_point": {
            "time": time_to_seconds(hook),
            "text": hook[:80],
            "technique": detect_technique(hook),
        },
        "beats": beats[:4],
        "keywords": kws,
        "emotion_curve": "好奇 → 认同 → 转折 → 行动",
        "conversion": (b.get("comments") or ["引发评论与收藏"])[0][:40],
        "shootable": True,
    }
    return dna

for b in breakdowns:
    b["dna"] = build_dna(b)
    # 简单质量分：字段越全 + 有评论/改编角度，分越高
    score = 60
    score += min(len(b.get("comments", [])) * 3, 12)
    score += min(len(b.get("replicate_angles", [])) * 2, 8)
    score += 8 if b.get("transcript_key") else 0
    b["score"] = min(score, 96)

# ---------- 3. 钩子库：结构化公式 ----------
# 每条：template / example / on_screen / best_for / trap / match(正则) / pattern_type / score_base
HOOK_SEEDS = [
    ("反常识颠覆", "opening", 88, "别再{常见做法}了，真相是{反转结论}",
     "别再天天练腹肌了，真相是减脂根本不靠卷腹", "别再…真相是", "口播/认知类", "反转必须站得住脚，别为反而反，否则评论区会翻车",
     r"别再.{1,20}(了|吧).{0,10}(真相|其实|错)"),
    ("结果前置", "opening", 92, "{时间}做到{惊人结果}，方法只有三步",
     "30天从0到10万粉，方法就三步", "30天 0→10万粉", "成长/带货", "结果要真实可验证，别用无法证明的夸张数字",
     r"\d+\s*(天|周|月|年).{0,15}(到|涨|赚|粉|万)"),
    ("痛点直击", "opening", 85, "是不是{目标人群}都遇到过{具体痛点}？",
     "是不是打工人都遇到过下班就累到不想动？", "打工人 都遇到过…", "共鸣/知识", "痛点要具体，泛泛而谈没人有感觉",
     r"(是不是|有没有).{0,15}(都|也).{0,12}(遇到过|遇到过)"),
    ("身份点名", "opening", 83, "{特定身份}注意了，这条能帮你{具体收益}",
     "新手妈妈注意了，这条能帮你省下三千块", "新手妈妈 注意", "人群定向", "身份要精准，太宽等于没说",
     r"(新手|宝妈|打工人|学生|小白|老板|设计师).{0,8}(注意|看这里|必看)"),
    ("数字冲击", "opening", 86, "{具体数字}个{东西}，第{X}个我惊了",
     "7个冷门副业，第4个我直接惊了", "7个副业 第4个惊了", "清单/盘点", "数字要合理，标题党数字会被喷",
     r"\d+\s*个.{0,12}(第|最|竟然|惊)"),
    ("悬念留白", "mid", 82, "直到{转折事件}，我才明白{核心道理}",
     "直到赔了两万，我才明白合同里那行字的分量", "直到…我才明白", "故事/经验", "悬念要能兑现，别吊胃口不给答案",
     r"直到.{0,20}(才|终于|明白|发现)"),
    ("损失规避", "opening", 87, "你还在{错误行为}？这正在偷偷让你{损失}",
     "你还在乱存钱？这正在偷偷让你少赚一套房", "别再…偷偷让你亏", "理财/避坑", "损失要真实，制造焦虑过度会违规",
     r"(你还在|别再).{0,15}(亏|损失|少赚|错失|浪费)"),
    ("对比反差", "mid", 84, "同样是{场景}，为什么{差距结果}？差别在{关键点}",
     "同样做账号，为什么他起量你凉凉？差别在这一步", "同样…为什么差别在", "教程/复盘", "对比双方要同条件，否则逻辑站不住",
     r"同样.{0,12}为什么.{0,15}(差别|关键|不同)"),
    ("权威背书", "opening", 80, "{权威来源}都在用的{方法}，普通人也能抄",
     "大厂运营都在用的选题法，普通人也能抄", "大厂都在用", "干货/工具", "别编造权威，引用要可查证",
     r"(大厂|专家|官方|哈佛|顶级).{0,12}(用|推荐|方法)"),
    ("互动提问", "closing", 78, "你觉得{争议话题}？评论区见",
     "你觉得努力真能改命吗？评论区见", "评论区见", "互动/涨粉", "问题要开放，别用是非题，评论才多",
     r"(你觉得|你认为|你怎么看).{0,20}(评论|留言|说说)"),
    ("清单承诺", "opening", 81, "一条视频讲清{N}个{主题}，建议收藏",
     "一条视频讲清5个剪辑技巧，建议收藏", "N个技巧 建议收藏", "知识/干货", "承诺数量要真给足，否则取关",
     r"(讲清|盘点|整理).{0,10}\d+\s*个.{0,8}(建议收藏|收藏)"),
    ("情绪共鸣", "opening", 79, "致{人群}：{扎心但真实的一句话}",
     "致30岁还没存款的人：你不是不努力，是没选对赛道", "致…你不是…是…", "情感/鸡汤", "别贩卖焦虑，要给出口",
     r"致.{0,12}[:：].{0,25}(你|我们)"),
    ("过程记录", "mid", 83, "第{N}天：{真实进展}，{意外发现}",
     "第7天：播放破万，但我发现一个隐藏问题", "第N天 真实进展", "Vlog/养成", "记录要真实，摆拍痕迹重会掉粉",
     r"第\s*\d+\s*天.{0,15}(天|破|涨|发现|进展)"),
    ("破解迷思", "opening", 85, "谁说{常见观点}？我用{证据}推翻它",
     "谁说涨粉要靠日更？我用3条视频推翻它", "谁说…我推翻它", "认知/反驳", "推翻要有硬证据，别空口辩",
     r"谁说.{0,20}(\？|\?).{0,15}(我|用|其实)"),
    ("极简教学", "opening", 82, "{时间}学会{技能}，小白也能{结果}",
     "3分钟学会手机剪辑，小白也能出大片", "3分钟学会…", "教程/技能", "别夸大效果，学不会会被骂",
     r"\d+\s*(分钟|小时|秒).{0,10}(学会|搞定|做出)"),
    ("避坑提醒", "opening", 86, "{场景}千万别{错误行为}，我踩过坑",
     "租房千万别急着交定金，我踩过坑", "千万别…我踩过坑", "避坑/经验", "踩坑经历要具体，别编",
     r"(千万别|一定不要|别).{0,15}(我|踩过|后悔|亏)"),
]

hooks = []
for i, (name, ptype, base, template, example, on_screen, best_for, trap, pattern) in enumerate(HOOK_SEEDS, 1):
    hooks.append({
        "id": f"h{ i:03d}",
        "category": name,
        "name": name,
        "template": template,
        "example": example,
        "on_screen": on_screen,
        "best_for": best_for,
        "trap": trap,
        "match": pattern,
        "pattern_type": ptype,
        "score_base": base,
        "tags": [best_for, ptype],
    })

# 为赛道补充 hook_count（粗略按分类映射）
cat_to_track = {}
for h in hooks:
    for t in tracks_out:
        if t["name"][:2] in h["best_for"] or h["best_for"][:2] in t["name"]:
            t["hook_count"] = t.get("hook_count", 0) + 1
for t in tracks_out:
    if not t.get("hook_count"):
        t["hook_count"] = len(hooks) // len(tracks_out) or 1

# ---------- 写出 ----------
def dump(name, obj):
    p = os.path.join(OUT, name)
    with open(p, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)
    print(f"写出 {p}  ({len(obj)} 条)")

dump("tracks.json", tracks_out)
dump("breakdowns.json", breakdowns)
dump("hooks.json", hooks)
print("完成")
