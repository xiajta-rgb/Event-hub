"""低代码机器人管理中台 - FastAPI主应用"""
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlalchemy.exc import SQLAlchemyError

from app.config import get_settings
from app.database import engine, Base
from app.routers import datasource, bot, template, log, mask_rule, platform, bitable, notification
from app.engine.scheduler import start_scheduler, stop_scheduler
from app.response import ApiResponse, BizError

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # 启动: 建表 + 自动迁移新字段 + 启动调度器
    Base.metadata.create_all(bind=engine)
    _auto_migrate_sqlite()
    _init_builtin_data()
    await start_scheduler()
    logger.info("=== 低代码机器人管理中台已启动 ===")
    yield
    # 关闭: 停止调度器
    stop_scheduler()
    logger.info("=== 中台已关闭 ===")


def _auto_migrate_sqlite():
    """SQLite 自动迁移 - 为已存在的表添加缺失字段（仅支持 ADD COLUMN）"""
    from sqlalchemy import inspect, text
    inspector = inspect(engine)
    # 收集所有 ORM 模型与其字段
    model_columns = {}
    for mapper in Base.registry.mappers:
        cls = mapper.class_
        if not hasattr(cls, '__tablename__'):
            continue
        table_name = cls.__tablename__
        cols = {}
        for col in cls.__table__.columns:
            cols[col.name] = col
        model_columns[table_name] = cols

    with engine.connect() as conn:
        for table_name, cols in model_columns.items():
            if not inspector.has_table(table_name):
                continue
            existing = {c['name'] for c in inspector.get_columns(table_name)}
            for col_name, col in cols.items():
                if col_name in existing:
                    continue
                # 生成 ADD COLUMN 语句
                col_type = col.type.compile(engine.dialect)
                nullable = "" if col.nullable else " NOT NULL"
                default = ""
                if col.default is not None and col.default.arg is not None:
                    val = col.default.arg
                    if isinstance(val, str):
                        default = f" DEFAULT '{val}'"
                    elif isinstance(val, (int, float, bool)):
                        default = f" DEFAULT {int(val) if isinstance(val, bool) else val}"
                try:
                    sql = f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_type}{nullable}{default}"
                    conn.execute(text(sql))
                    conn.commit()
                    logger.info(f"[Migrate] 已添加字段: {table_name}.{col_name} ({col_type})")
                except Exception as e:
                    logger.warning(f"[Migrate] 添加字段失败 {table_name}.{col_name}: {e}")


def _init_builtin_data():
    """初始化内置数据（脱敏规则等）"""
    from app.database import SessionLocal
    from app.models import MaskRule

    db = SessionLocal()
    try:
        existing = db.query(MaskRule).filter(MaskRule.is_builtin == True).count()
        if existing == 0:
            builtin_rules = [
                MaskRule(name="手机号脱敏", field_pattern="phone|mobile|tel", mask_type="phone", mask_strategy="partial", is_builtin=True),
                MaskRule(name="邮箱脱敏", field_pattern="email|mail", mask_type="email", mask_strategy="partial", is_builtin=True),
                MaskRule(name="身份证脱敏", field_pattern="idcard|id_card|identity", mask_type="idcard", mask_strategy="partial", is_builtin=True),
                MaskRule(name="姓名脱敏", field_pattern="name|username", mask_type="name", mask_strategy="partial", is_builtin=True),
                MaskRule(name="地址脱敏", field_pattern="address|addr|location", mask_type="address", mask_strategy="partial", is_builtin=True),
            ]
            db.add_all(builtin_rules)
            db.commit()
            logger.info("内置脱敏规则初始化完成")
    finally:
        db.close()


settings = get_settings()
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(datasource.router)
app.include_router(bot.router)
app.include_router(template.router)
app.include_router(log.router)
app.include_router(mask_rule.router)
app.include_router(platform.router)
app.include_router(bitable.router)
app.include_router(notification.router)


# ============ 全局异常处理 ============

@app.exception_handler(BizError)
async def biz_error_handler(request: Request, exc: BizError):
    """业务异常 - 返回统一格式"""
    return JSONResponse(
        status_code=exc.status_code,
        content=ApiResponse.fail(message=exc.message, code=exc.code, data=exc.data).model_dump(),
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    """请求参数校验异常"""
    details = []
    for err in exc.errors():
        loc = ".".join(str(x) for x in err.get("loc", []) if x != "body")
        details.append({"field": loc, "msg": err.get("msg", "")})
    return JSONResponse(
        status_code=422,
        content=ApiResponse.fail(message="参数校验失败", code=4000, data=details).model_dump(),
    )


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_error_handler(request: Request, exc: SQLAlchemyError):
    """数据库异常 - 不暴露细节"""
    logger.error(f"[DB] {request.url.path} 数据库异常: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content=ApiResponse.fail(message="数据库操作失败", code=5001).model_dump(),
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    """未捕获异常兜底"""
    logger.error(f"[Unhandled] {request.url.path} 异常: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content=ApiResponse.fail(message="服务器内部错误", code=5000).model_dump(),
    )


@app.get("/api/health")
def health_check():
    return {"status": "ok", "app": settings.APP_NAME, "version": settings.APP_VERSION}


@app.get("/api/dashboard/stats")
def dashboard_stats():
    """仪表盘统计数据 - 含核心指标、模块分布、近期趋势"""
    from app.database import SessionLocal
    from app.models import Bot, DataSource, ExecutionLog, PlatformModule, MessageTemplate, MaskRule
    from sqlalchemy import func
    from datetime import datetime, timedelta

    db = SessionLocal()
    try:
        # 核心计数
        total_bots = db.query(func.count(Bot.id)).scalar() or 0
        active_bots = db.query(func.count(Bot.id)).filter(Bot.is_active == True).scalar() or 0
        total_datasources = db.query(func.count(DataSource.id)).scalar() or 0
        total_logs = db.query(func.count(ExecutionLog.id)).scalar() or 0
        total_templates = db.query(func.count(MessageTemplate.id)).scalar() or 0
        total_mask_rules = db.query(func.count(MaskRule.id)).scalar() or 0
        total_modules = db.query(func.count(PlatformModule.id)).filter(PlatformModule.is_active == True).scalar() or 0

        # 成功率
        success_count = db.query(func.count(ExecutionLog.id)).filter(ExecutionLog.status == "success").scalar() or 0
        failed_count = db.query(func.count(ExecutionLog.id)).filter(ExecutionLog.status == "failed").scalar() or 0
        success_rate = round(success_count / total_logs * 100, 1) if total_logs > 0 else 100.0

        # 模块分布 - 各模块Bot数量
        module_rows = db.query(
            Bot.platform_module, func.count(Bot.id)
        ).group_by(Bot.platform_module).all()
        module_distribution = []
        module_map = {m.code: m.name for m in db.query(PlatformModule).all()}
        for code, cnt in module_rows:
            module_distribution.append({
                "code": code or "uncategorized",
                "name": module_map.get(code, "未分类"),
                "count": cnt,
            })

        # 近7天执行趋势
        trend = []
        now = datetime.now()
        for i in range(6, -1, -1):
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
            day_failed = day_total - day_success
            trend.append({
                "date": day_start.strftime("%m-%d"),
                "total": day_total,
                "success": day_success,
                "failed": day_failed,
            })

        # 状态分布
        status_distribution = {
            "active": db.query(func.count(Bot.id)).filter(Bot.is_active == True).scalar() or 0,
            "paused": db.query(func.count(Bot.id)).filter(Bot.is_active == False).scalar() or 0,
            "error": db.query(func.count(Bot.id)).filter(Bot.last_run_status == "failed").scalar() or 0,
        }

        # 平均耗时
        avg_duration = db.query(func.avg(ExecutionLog.duration_ms)).filter(
            ExecutionLog.duration_ms.isnot(None)
        ).scalar()
        avg_duration = round(float(avg_duration), 1) if avg_duration else 0

        return {
            # 核心指标
            "total_bots": total_bots,
            "active_bots": active_bots,
            "total_datasources": total_datasources,
            "total_logs": total_logs,
            "total_templates": total_templates,
            "total_mask_rules": total_mask_rules,
            "total_modules": total_modules,
            "success_rate": success_rate,
            "success_count": success_count,
            "failed_count": failed_count,
            "avg_duration_ms": avg_duration,
            # 可视化数据
            "module_distribution": module_distribution,
            "trend_7d": trend,
            "status_distribution": status_distribution,
        }
    finally:
        db.close()
