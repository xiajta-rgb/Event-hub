"""任务调度器 - 基于APScheduler"""
import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.interval import IntervalTrigger

from app.database import SessionLocal
from app.models import Bot, ScheduleType
from app.config import get_settings

logger = logging.getLogger(__name__)

scheduler: AsyncIOScheduler | None = None


def get_scheduler() -> AsyncIOScheduler:
    global scheduler
    if scheduler is None:
        settings = get_settings()
        scheduler = AsyncIOScheduler(timezone=settings.SCHEDULER_TIMEZONE)
    return scheduler


async def start_scheduler():
    """启动调度器并加载所有活跃Bot"""
    sched = get_scheduler()
    _load_active_bots(sched)
    sched.start()
    logger.info(f"[Scheduler] 调度器已启动, 共 {len(sched.get_jobs())} 个任务")


def _load_active_bots(sched: AsyncIOScheduler):
    """从数据库加载所有活跃Bot的调度任务"""
    # 清除现有任务
    for job in sched.get_jobs():
        job.remove()

    db = SessionLocal()
    try:
        active_bots = db.query(Bot).filter(Bot.is_active == True).all()
        for bot in active_bots:
            _add_bot_job(sched, bot)
        logger.info(f"[Scheduler] 加载 {len(active_bots)} 个活跃Bot")
    finally:
        db.close()


def _add_bot_job(sched: AsyncIOScheduler, bot: Bot):
    """为单个Bot添加调度任务"""
    job_id = f"bot_{bot.id}"

    try:
        if bot.schedule_type == ScheduleType.CRON and bot.cron_expression:
            # 解析cron表达式 (支持5/6位)
            parts = bot.cron_expression.strip().split()
            if len(parts) == 5:
                trigger = CronTrigger(
                    minute=parts[0], hour=parts[1], day=parts[2],
                    month=parts[3], day_of_week=parts[4],
                    timezone=get_settings().SCHEDULER_TIMEZONE,
                )
            else:
                trigger = CronTrigger.from_crontab(bot.cron_expression)
            sched.add_job(_execute_bot, trigger, id=job_id, args=[bot.id], replace_existing=True)

        elif bot.schedule_type == ScheduleType.INTERVAL:
            sched.add_job(
                _execute_bot,
                IntervalTrigger(seconds=bot.interval_seconds or 300),
                id=job_id, args=[bot.id], replace_existing=True,
            )
        logger.info(f"[Scheduler] 添加Bot任务: {bot.name} ({bot.schedule_type})")
    except Exception as e:
        logger.error(f"[Scheduler] 添加Bot任务失败 {bot.name}: {e}")


async def _execute_bot(bot_id: int):
    """调度触发的Bot执行"""
    from app.engine.runner import _run_bot_async
    try:
        await _run_bot_async(bot_id)
    except Exception as e:
        logger.error(f"[Scheduler] Bot {bot_id} 执行异常: {e}")


def reload_scheduler():
    """重新加载调度器（配置变更后调用）"""
    sched = get_scheduler()
    if sched.running:
        _load_active_bots(sched)
        logger.info("[Scheduler] 调度器已重新加载")


def stop_scheduler():
    """停止调度器"""
    global scheduler
    if scheduler and scheduler.running:
        scheduler.shutdown()
        logger.info("[Scheduler] 调度器已停止")
