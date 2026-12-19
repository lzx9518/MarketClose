import json

def main(payload: str) -> dict:
    data = json.loads(payload)
    item = data["item"]
    routes = [
        "收盘图文。逐行列示名称及涨跌幅，保留正负号，不预测。首次先请求 lookup 核对原文数字。",
        "理财科普。用短句解释概念，区分条件和例外，禁止杜撰案例。",
        "财经快讯。先写已发生的事件，再写来源和统计范围。不推测原因。",
        "财经日历。按时间顺序列活动，未提供的日期不可补全。",
        "口播稿。开场、短句播报、结束语。只写可朗读的正文。"
    ]
    return {"route": routes[item["scene"]], "material": json.dumps(data, ensure_ascii=False)}
