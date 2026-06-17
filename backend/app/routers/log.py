from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime, timedelta
from app.database import get_db
from app.models import ExecutionLog, LogLevel
from app.schemas import ExecutionLogOut, PaginatedResponse
from app.response import NotFoundError, build_page

router = APIRouter(prefix="/api/logs", tags=["执行日志"])


@router.get("")
def list_logs(
    bot_id: Optional[int] = None,
    level: Optional[LogLevel] = None,
    status: Optional[str] = None,
    keyword: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """日志列表 - 支持多条件过滤"""
    q = db.query(ExecutionLog)
    if bot_id:
        q = q.filter(ExecutionLog.bot_id == bot_id)
    if level:
        q = q.filter(ExecutionLog.level == level)
    if status:
        q = q.filter(ExecutionLog.status == status)
    if keyword:
        q = q.filter(ExecutionLog.message.contains(keyword))
    total = q.count()
    items = q.order_by(ExecutionLog.id.desc()).offset((page - 1) * page_size).limit(page_size).all()
    item_dicts = [ExecutionLogOut.model_validate(i).model_dump(mode="json") for i in items]
    return build_page(item_dicts, total, page, page_size)


@router.get("/stats")
def log_stats(db: Session = Depends(get_db)):
    """日志统计概览"""
    from sqlalchemy import func
    total = db.query(func.count(ExecutionLog.id)).scalar() or 0
    success = db.query(func.count(ExecutionLog.id)).filter(ExecutionLog.status == "success").scalar() or 0
    failed = db.query(func.count(ExecutionLog.id)).filter(ExecutionLog.status == "failed").scalar() or 0
    partial = db.query(func.count(ExecutionLog.id)).filter(ExecutionLog.status == "partial").scalar() or 0

    # 平均耗时
    avg_duration = db.query(func.avg(ExecutionLog.duration_ms)).filter(
        ExecutionLog.duration_ms.isnot(None)
    ).scalar()
    avg_duration = round(float(avg_duration), 1) if avg_duration else 0

    return {
        "total": total,
        "success": success,
        "failed": failed,
        "partial": partial,
        "avg_duration_ms": avg_duration,
        "success_rate": round(success / total * 100, 1) if total > 0 else 100.0,
    }


@router.get("/trend")
def log_trend(
    days: int = Query(7, ge=1, le=90),
    db: Session = Depends(get_db),
):
    """日志趋势 - 按天聚合"""
    from sqlalchemy import func
    now = datetime.now()
    trend = []
    for i in range(days - 1, -1, -1):
        day_start = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
        day_end = day_start + timedelta(days=1)
        day_total = db.query(func.count(ExecutionLog.id)).filter(
            ExecutionLog.created_at >= day_start,
            ExecutionLog.created_at < day_end,
        ).scalar() or 0
        day_success = db.query(func.count(ExecutionLog.id)).filter(
            ExecutionLog.created_at >= day_start,
            ExecutionLog.created_at < day_end,
            ExecutionLog.status == "success",
        ).scalar() or 0
        day_failed = db.query(func.count(ExecutionLog.id)).filter(
            ExecutionLog.created_at >= day_start,
            ExecutionLog.created_at < day_end,
            ExecutionLog.status == "failed",
        ).scalar() or 0
        # 平均耗时
        day_avg = db.query(func.avg(ExecutionLog.duration_ms)).filter(
            ExecutionLog.created_at >= day_start,
            ExecutionLog.created_at < day_end,
            ExecutionLog.duration_ms.isnot(None),
        ).scalar()
        trend.append({
            "date": day_start.strftime("%m-%d"),
            "total": day_total,
            "success": day_success,
            "failed": day_failed,
            "avg_duration_ms": round(float(day_avg), 1) if day_avg else 0,
        })
    return {"days": days, "trend": trend}


@router.get("/{log_id}")
def get_log_detail(log_id: int, db: Session = Depends(get_db)):
    """日志详情 - 含原始数据快照和处理后数据"""
    log = db.query(ExecutionLog).filter(ExecutionLog.id == log_id).first()
    if not log:
        raise NotFoundError("日志")
    return ExecutionLogOut.model_validate(log).model_dump(mode="json")
