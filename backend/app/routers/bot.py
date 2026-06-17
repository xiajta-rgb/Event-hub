from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime, timedelta
from pydantic import BaseModel
from app.database import get_db
from app.models import Bot, BotStatus, ExecutionLog, LogLevel
from app.schemas import BotCreate, BotUpdate, BotOut, ActionResponse
from app.response import BizError, NotFoundError

router = APIRouter(prefix="/api/bots", tags=["Bot管理"])


# ============ 批量操作请求体 ============

class BatchToggleRequest(BaseModel):
    ids: List[int]
    active: bool


class BatchDeleteRequest(BaseModel):
    ids: List[int]


# ============ 路由 ============

# 注意：批量操作必须放在 /{bot_id} 路由之前，避免路径参数误匹配

@router.post("/batch/toggle", response_model=ActionResponse)
def batch_toggle_bots(req: BatchToggleRequest, db: Session = Depends(get_db)):
    """批量启停Bot"""
    if not req.ids:
        raise BizError("请选择至少一个Bot")
    bots = db.query(Bot).filter(Bot.id.in_(req.ids)).all()
    for bot in bots:
        bot.is_active = req.active
        bot.status = BotStatus.ACTIVE if req.active else BotStatus.PAUSED
    db.commit()
    from app.engine.scheduler import reload_scheduler
    reload_scheduler()
    return ActionResponse(success=True, message=f"已{'启动' if req.active else '暂停'} {len(bots)} 个Bot")


@router.post("/batch/delete", response_model=ActionResponse)
def batch_delete_bots(req: BatchDeleteRequest, db: Session = Depends(get_db)):
    """批量删除Bot"""
    if not req.ids:
        raise BizError("请选择至少一个Bot")
    bots = db.query(Bot).filter(Bot.id.in_(req.ids)).all()
    count = len(bots)
    for bot in bots:
        db.delete(bot)
    db.commit()
    from app.engine.scheduler import reload_scheduler
    reload_scheduler()
    return ActionResponse(success=True, message=f"已删除 {count} 个Bot")


@router.get("", response_model=list[BotOut])
def list_bots(
    status: Optional[BotStatus] = None,
    is_active: Optional[bool] = None,
    platform_module: Optional[str] = None,
    keyword: Optional[str] = None,
    tag: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """列表查询 - 支持状态/模块/关键词/标签过滤"""
    q = db.query(Bot)
    if status:
        q = q.filter(Bot.status == status)
    if is_active is not None:
        q = q.filter(Bot.is_active == is_active)
    if platform_module:
        q = q.filter(Bot.platform_module == platform_module)
    if keyword:
        q = q.filter(Bot.name.contains(keyword))
    # 标签过滤（JSON LIKE 兼容 SQLite）
    if tag:
        q = q.filter(Bot.tags.like(f'%"{tag}"%'))
    return q.order_by(Bot.id.desc()).all()


@router.get("/{bot_id}", response_model=BotOut)
def get_bot(bot_id: int, db: Session = Depends(get_db)):
    bot = db.query(Bot).filter(Bot.id == bot_id).first()
    if not bot:
        raise NotFoundError("Bot")
    return bot


@router.post("", response_model=BotOut)
def create_bot(data: BotCreate, db: Session = Depends(get_db)):
    bot = Bot(**data.model_dump())
    db.add(bot)
    db.commit()
    db.refresh(bot)
    return bot


@router.put("/{bot_id}", response_model=BotOut)
def update_bot(bot_id: int, data: BotUpdate, db: Session = Depends(get_db)):
    bot = db.query(Bot).filter(Bot.id == bot_id).first()
    if not bot:
        raise NotFoundError("Bot")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(bot, k, v)
    db.commit()
    db.refresh(bot)
    return bot


@router.delete("/{bot_id}", response_model=ActionResponse)
def delete_bot(bot_id: int, db: Session = Depends(get_db)):
    bot = db.query(Bot).filter(Bot.id == bot_id).first()
    if not bot:
        raise NotFoundError("Bot")
    db.delete(bot)
    db.commit()
    return ActionResponse(success=True, message="删除成功")


@router.post("/{bot_id}/toggle", response_model=ActionResponse)
def toggle_bot(bot_id: int, db: Session = Depends(get_db)):
    """启停Bot"""
    bot = db.query(Bot).filter(Bot.id == bot_id).first()
    if not bot:
        raise NotFoundError("Bot")
    bot.is_active = not bot.is_active
    bot.status = BotStatus.ACTIVE if bot.is_active else BotStatus.PAUSED
    db.commit()
    from app.engine.scheduler import reload_scheduler
    reload_scheduler()
    return ActionResponse(success=True, message=f"Bot已{'启动' if bot.is_active else '暂停'}")


@router.post("/{bot_id}/run", response_model=ActionResponse)
def run_bot_now(bot_id: int, db: Session = Depends(get_db)):
    """手动立即执行一次"""
    bot = db.query(Bot).filter(Bot.id == bot_id).first()
    if not bot:
        raise NotFoundError("Bot")
    from app.engine.runner import run_bot
    result = run_bot(bot.id)
    return ActionResponse(success=result["success"], message=result["message"], data=result)


@router.post("/{bot_id}/duplicate", response_model=BotOut)
def duplicate_bot(bot_id: int, db: Session = Depends(get_db)):
    """复制Bot - 创建一个新Bot，复制所有配置但重置统计"""
    bot = db.query(Bot).filter(Bot.id == bot_id).first()
    if not bot:
        raise NotFoundError("Bot")

    # 复制字段（排除主键、统计、时间戳）
    new_bot = Bot(
        name=f"{bot.name} (副本)",
        description=bot.description,
        avatar=bot.avatar,
        data_source_id=bot.data_source_id,
        schedule_type=bot.schedule_type,
        cron_expression=bot.cron_expression,
        interval_seconds=bot.interval_seconds,
        status=BotStatus.PAUSED,
        is_active=False,
        rules=bot.rules,
        mask_rules=bot.mask_rules,
        filter_rules=bot.filter_rules,
        transform_rules=bot.transform_rules,
        output_type=bot.output_type,
        feishu_webhook_url=bot.feishu_webhook_url,
        feishu_chat_id=bot.feishu_chat_id,
        message_template_id=bot.message_template_id,
        platform_module=bot.platform_module,
        selected_fields=bot.selected_fields,
        trigger_conditions=bot.trigger_conditions,
        recipients=bot.recipients,
        tags=bot.tags,
        priority=bot.priority,
        silent_start=bot.silent_start,
        silent_end=bot.silent_end,
        retry_max=bot.retry_max,
        retry_interval=bot.retry_interval,
        timeout_seconds=bot.timeout_seconds,
    )
    db.add(new_bot)
    db.commit()
    db.refresh(new_bot)
    return new_bot


@router.get("/{bot_id}/timeline")
def get_bot_timeline(
    bot_id: int,
    days: int = Query(7, ge=1, le=90),
    db: Session = Depends(get_db),
):
    """获取Bot近期执行时间轴（按天聚合）"""
    bot = db.query(Bot).filter(Bot.id == bot_id).first()
    if not bot:
        raise NotFoundError("Bot")

    now = datetime.now()
    timeline = []
    for i in range(days - 1, -1, -1):
        day_start = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        logs = db.query(ExecutionLog).filter(
            ExecutionLog.bot_id == bot_id,
            ExecutionLog.created_at >= day_start,
            ExecutionLog.created_at < day_end,
        ).order_by(ExecutionLog.created_at.desc()).all()
        timeline.append({
            "date": day_start.strftime("%Y-%m-%d"),
            "total": len(logs),
            "success": sum(1 for l in logs if l.status == "success"),
            "failed": sum(1 for l in logs if l.status == "failed"),
            "logs": [
                {
                    "id": l.id,
                    "status": l.status,
                    "level": l.level.value if l.level else "info",
                    "message": l.message,
                    "duration_ms": l.duration_ms,
                    "created_at": l.created_at.isoformat() if l.created_at else None,
                }
                for l in logs[:20]  # 每天最多20条
            ],
        })
    return {"bot_id": bot_id, "days": days, "timeline": timeline}
