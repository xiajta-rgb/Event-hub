"""飞书通知适配器 - 支持Webhook和飞书CLI"""
import json
import httpx
import subprocess
import logging
from typing import Any, Optional

logger = logging.getLogger(__name__)


class FeishuAdapter:
    """飞书消息推送适配器"""

    def __init__(self, webhook_url: Optional[str] = None, chat_id: Optional[str] = None, cli_path: str = "lark-cli"):
        self.webhook_url = webhook_url
        self.chat_id = chat_id
        self.cli_path = cli_path

    async def send(self, content: dict, msg_type: str = "interactive") -> bool:
        """
        发送飞书消息
        优先使用Webhook，其次使用飞书CLI
        """
        if self.webhook_url:
            return await self._send_webhook(content, msg_type)
        elif self.chat_id:
            return await self._send_cli(content, msg_type)
        else:
            logger.error("未配置飞书Webhook或ChatID")
            return False

    async def _send_webhook(self, content: dict, msg_type: str) -> bool:
        """通过群Webhook发送"""
        payload = {"msg_type": msg_type, "content": json.dumps(content) if isinstance(content, dict) else content}
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(self.webhook_url, json=payload)
                result = resp.json()
                if result.get("code") == 0 or result.get("StatusCode") == 0:
                    logger.info("Webhook消息发送成功")
                    return True
                else:
                    logger.error(f"Webhook发送失败: {result}")
                    return False
        except Exception as e:
            logger.error(f"Webhook请求异常: {e}")
            return False

    async def _send_cli(self, content: dict, msg_type: str) -> bool:
        """通过飞书CLI发送消息到指定群"""
        try:
            if msg_type == "interactive":
                # 卡片消息通过CLI发送
                card_json = json.dumps(content, ensure_ascii=False)
                cmd = [self.cli_path, "im", "message", "send", "--chat_id", self.chat_id, "--msg_type", "interactive", "--content", card_json]
            else:
                text_json = json.dumps(content, ensure_ascii=False)
                cmd = [self.cli_path, "im", "message", "send", "--chat_id", self.chat_id, "--msg_type", "text", "--content", text_json]

            result = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
            if result.returncode == 0:
                logger.info(f"CLI消息发送成功: chat_id={self.chat_id}")
                return True
            else:
                logger.error(f"CLI发送失败: {result.stderr}")
                return False
        except FileNotFoundError:
            logger.error(f"飞书CLI未找到: {self.cli_path}")
            return False
        except subprocess.TimeoutExpired:
            logger.error("CLI发送超时")
            return False
        except Exception as e:
            logger.error(f"CLI发送异常: {e}")
            return False

    @staticmethod
    def build_text_message(text: str) -> dict:
        """构建文本消息"""
        return {"text": text}

    @staticmethod
    def build_rich_text_message(sections: list) -> dict:
        """构建富文本消息"""
        return {"zh_cn": {"title": "", "content": sections}}

    @staticmethod
    def build_card_message(header_title: str, elements: list) -> dict:
        """构建卡片消息"""
        return {
            "config": {"wide_screen_mode": True},
            "header": {
                "title": {"tag": "plain_text", "content": header_title},
                "template": "blue"
            },
            "elements": elements
        }

    @staticmethod
    def build_table_element(columns: list, rows: list) -> dict:
        """构建卡片表格元素"""
        return {
            "tag": "table",
            "page_size": min(len(rows), 20),
            "header_row": columns,
            "rows": rows
        }

    @staticmethod
    def build_markdown_element(content: str) -> dict:
        """构建Markdown元素"""
        return {"tag": "markdown", "content": content}

    @staticmethod
    def build_divider() -> dict:
        """构建分割线"""
        return {"tag": "hr"}
