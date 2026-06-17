"""消息模板渲染引擎"""
import re
import json
from typing import Any
from app.models import MessageTemplate


def render_template(template: MessageTemplate, data: dict) -> dict:
    """
    渲染消息模板，将变量替换为实际数据
    支持语法: {{variable}} 和 {{nested.path}}
    """
    content = template.content
    if isinstance(content, str):
        content = json.loads(content)

    rendered = _render_recursive(content, data)
    return rendered


def _render_recursive(obj: Any, data: dict) -> Any:
    """递归渲染模板变量"""
    if isinstance(obj, str):
        return _render_string(obj, data)
    elif isinstance(obj, dict):
        return {k: _render_recursive(v, data) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [_render_recursive(item, data) for item in obj]
    return obj


def _render_string(template_str: str, data: dict) -> str:
    """替换字符串中的模板变量"""
    def replacer(match):
        key = match.group(1).strip()
        value = _get_nested_value(data, key)
        if value is None:
            return match.group(0)  # 未找到变量则保留原样
        return str(value)

    return re.sub(r'\{\{(.+?)\}\}', replacer, template_str)


def _get_nested_value(data: dict, key: str) -> Any:
    """支持嵌套路径取值: user.name -> data['user']['name']"""
    keys = key.split('.')
    value = data
    for k in keys:
        if isinstance(value, dict):
            value = value.get(k)
        elif isinstance(value, (list, tuple)) and k.isdigit():
            idx = int(k)
            value = value[idx] if idx < len(value) else None
        else:
            return None
    return value


def extract_variables(content: dict) -> list[str]:
    """从模板内容中提取所有变量名"""
    content_str = json.dumps(content) if isinstance(content, dict) else str(content)
    return list(set(re.findall(r'\{\{(.+?)\}\}', content_str)))
