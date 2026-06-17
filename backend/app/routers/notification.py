"""通知测试路由 - 用于测试飞书消息发送"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import Optional, Any
from pydantic import BaseModel
from app.database import get_db
from app.response import BizError
from app.adapters.feishu_adapter import FeishuAdapter

router = APIRouter(prefix="/api/notifications", tags=["通知测试"])


class TestNotificationRequest(BaseModel):
    """通知测试请求"""
    output_type: str = "feishu_webhook"  # feishu_webhook / feishu_cli
    webhook_url: Optional[str] = None
    chat_id: Optional[str] = None
    msg_type: str = "interactive"  # interactive / text
    content: Any  # 消息内容
    recipients: list = []


@router.post("/test")
async def send_test_notification(req: TestNotificationRequest, db: Session = Depends(get_db)):
    """发送测试通知到飞书"""
    if req.output_type == "feishu_webhook" and not req.webhook_url:
        raise BizError("Webhook 方式必须提供 webhook_url")
    if req.output_type == "feishu_cli" and not req.chat_id:
        raise BizError("CLI 方式必须提供 chat_id")

    feishu = FeishuAdapter(
        webhook_url=req.webhook_url,
        chat_id=req.chat_id,
    )
    try:
        success = await feishu.send(req.content, req.msg_type)
        if success:
            return {"success": True, "message": "测试通知已发送"}
        else:
            return {"success": False, "message": "发送失败，请检查配置"}
    except Exception as e:
        return {"success": False, "message": f"发送异常: {str(e)}"}
