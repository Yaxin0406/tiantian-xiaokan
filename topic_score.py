"""可解释的标题初筛。每类证据只计一次，顶分截断时展示实际计入的分数。"""
import re
from datetime import datetime
from functools import lru_cache

THEMES = {
    "工具办公":r"智能体|办公|编程|代码|工作流|写作|写稿|效率|工具|测试|agent|workflow|code|coding|tool|productivity",
    "日常生活":r"日常|生活|家庭|家务|购物|消费|聊天|社交|语音|手机|娱乐|游戏|音乐|电影|视频|陪伴|home|music|video|game|chat|phone",
    "教育科研":r"学校|研究|科学|大学|学生|课程|教育|考试|学习|论文|实验|医疗|健康|模型训练|benchmark|research|study|school|medical|learn|scientist",
    "模型技术":r"大模型|推理|多模态|开源|算法|训练|智能体|算力|编程|模型|芯片|GPT|DeepSeek|Claude|Gemini|model|LLM|training|inference|chip",
    "机器人与硬件":r"机器人|自动驾驶|无人|具身|汽车|芯片|显卡|硬件|手机|眼镜|穿戴|设备|robot|hardware|gpu|nvidia|device|autonomous|chip",
    "商业职场":r"企业|资本|融资|公司|市场|管理|上班|员工|工作|裁员|招聘|营收|并购|收购|投资|涨薪|美元|business|fund|invest|billion|startup|market|job|worker",
    "安全与社会":r"监管|规则|法律|隐私|安全|风险|版权|政策|调查|争议|诈骗|攻击|社会|数据泄露|人类|政府|privacy|security|cyber|policy|regulat|risk|safety|law",
}
CAPS={"时效性":30,"趣味性":25,"实用性":25,"传播潜力":20}
RULES={
    "趣味性":[
        (8,"有待解释的问题",r"为何|怎么|如何|哪些|能否|为什么|多少|哪种|哪家|有什么|谁能|why\b|how\b|what\b"),
        (8,"新发现或反差",r"首[次个款]|竟|突破|反转|意外|原来|揭秘|没想到|却|看不见|猜出|不用|从未|禁令|取代|颠覆|first\b|new\b|surpris|discover|breakthrough|unexpected|never"),
        (6,"可做实验或比较",r"研究|实验|对比|挑战|测评|测试|评测|报告|复盘|调查|数据|跑分|盘点|benchmark|study|test|research|vs\b|report|trial"),
        (5,"具体场景",r"机器人|家务|语音|玩具|眼镜|吊坠|手写|写字|猫|大象|游戏|婚礼|女警|自动驾驶|工位|课堂|医生|robot|voice|game|driving|wearable|school|hospital"),
        (4,"解释行动或变化",r"学会|学做|识别|推出|发布|开源|启动|接手|启用|上线|开放|新增|实现|升级|接入|launch|introduc|release|build|unveil|learn|improve"),
    ],
    "实用性":[
        (8,"可操作的方法",r"教程|方法|指南|技巧|上手|实测|测试|使用|操作|心得|工作流|如何|怎么|实现|验证|方案|guide|tips?|how to|hands[- ]on|workflow|using|use\b|benchmark"),
        (7,"有实际任务",r"学习|编程|代码|管理|写作|创作|家务|办理|办公|开发|查询|搜索|翻译|写字|训练|剪辑|编写|驾驶|部署|推理|防御|诊断|learn|automate|search|coding|code|training|work|care|detect|develop"),
        (6,"受影响的群体",r"学生|工程师|员工|公众|人类|民众|企业|用户|家庭|普通人|消费者|教育|司机|医生|职场|玩家|老板|student|patient|user|worker|business|people|customer|developer"),
        (6,"直接成本或风险",r"价格|免费|降价|成本|效率|省钱|费用|耗时|安全|隐私|省时|风险|裁员|泄露|防骗|漏洞|攻击|privacy|security|attack|free\b|cost|price|risk|threat|hack"),
        (4,"具体应用载体",r"工具|手机|应用|软件|系统|浏览器|智能体|助手|设备|平台|开源|硬件|机器人|下载|app\b|tool|phone|agent|robot|platform|assistant|open[- ]source"),
    ],
    "传播潜力":[
        (7,"涉及公共利益",r"争议|监管|调查|法律|影响|禁令|版权|诈骗|安全|裁员|隐私|民众|免费|学生|人类|公众|就业|attack|privacy|security|law|risk|regulat|ban\b|job"),
        (5,"可核对的规模",r"\d[\d,.]*\s*(?:%|％|台|家|个|款|亿|万|倍|人|项|种|美元|元|million|billion|times)"),
        (4,"有明确主体",r"OpenAI|谷歌|腾讯|阿里|苹果|华为|小米|微软|英伟达|百度|字节|大学|研究院|GPT|Claude|DeepSeek|Gemini|Anthropic|Meta\b|Google|Microsoft|MIT\b|Nvidia|Amazon|Apple|Figure AI|Cloudflare"),
        (5,"存在事件进展",r"报告|调查|发布|开源|启用|推出|回应|上线|开放|融资|披露|曝光|首个|突破|宣布|实测|评测|更新|launch|introduc|reveal|release|report|announc|raise|update"),
        (4,"易引发讨论",r"如何|为什么|对比|谁|难题|争议|取代|反对|实验|奇怪|学会|异常|实测|挑战|why\b|how\b|vs\b|debate|challenge"),
    ],
}


@lru_cache(maxsize=100)
def evidence_pattern(pattern):
    # 英文词根可匹配复数等词形，但不从 latest 中截取 test。
    return re.compile(r"(?!(?<=[a-z])[a-z])(?:" + pattern + ")", re.I)


@lru_cache(maxsize=5000)
def tags(title):
    return [name for name,pattern in THEMES.items() if evidence_pattern(pattern).search(title)]


@lru_cache(maxsize=5000)
def score(title,stamp,today):
    try:
        age=(today-datetime.strptime(stamp[:10],"%Y-%m-%d").date()).days
    except (ValueError,TypeError):
        age=-1
    fresh=max(1,round(30*2**(-age/5))) if age>=0 else 0
    reason=("日期异常或缺失，暂不计分" if age<0 else
            ("今天发布" if not age else f"{age} 天前发布")+" · 每 5 天减半，最低 1 分")
    result={"时效性":[fresh,reason]}
    for name,rules in RULES.items():
        points=0
        reasons=[]
        for weight,desc,pattern in rules:
            match=evidence_pattern(pattern).search(title)
            if not match:
                continue
            inc=min(weight,CAPS[name]-points)
            reasons.append(f"{desc}「{match[0]}」+{inc}")
            points+=inc
            if points==CAPS[name]:
                break
        result[name]=[points," · ".join(reasons) or "标题缺少该项线索，暂不计分"]
    return result

