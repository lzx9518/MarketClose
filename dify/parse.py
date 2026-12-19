import json
import re

def main(text: str) -> dict:
    value = json.loads(re.sub(r"^\x60{3}(?:json)?\s*|\s*\x60{3}$", "", text.strip()))
    action = value["action"]
    fields = {"lookup": [], "clarify": ["reason"], "draft": ["title", "body"]}[action]
    data = {"action": action}
    for name in fields:
        assert isinstance(value[name], str) and value[name].strip()
        data[name] = value[name].strip()
    return {"result": json.dumps(data, ensure_ascii=False)}
