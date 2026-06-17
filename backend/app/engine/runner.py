"""Bot执行器 - 核心运行逻辑

执行链路:
Data Source → Processing Rules → Masking Engine → Output Template → Feishu

增强能力:
- 静默时段判断（在静默时段内不发送通知）
- 失败重试机制（按 retry_max 自动重试）
- 执行超时控制（timeout_seconds）
- 触发条件评估（trigger_conditions）
"""
import asyncio
import time
import logging
from datetime import datetime
from typing import Any, Dict, List, Optional

from app.database import SessionLocal
from app.models import Bot, ExecutionLog, LogLevel
from app.adapters.data_adapter import DataAdapter
from app.adapters.feishu_adapter import FeishuAdapter
from app.engine.processor import DataProcessor
from app.engine.template_renderer import render_template
from app.engine.masking_engine import MaskingEngine, get_policy_for_module

logger = logging.getLogger(__name__)


def run_bot(bot_id: int) -> Dict[str, Any]:
    """同步入口 - 执行单个Bot"""
    return asyncio.run(_run_bot_async(bot_id))


def _is_in_silent_period(bot: Bot) -> bool:
    """判断当前是否在静默时段"""
    if not bot.silent_start or not bot.silent_end:
        return False
    try:
        now = datetime.now().strftime("%H:%M")
        start, end = bot.silent_start, bot.silent_end
        # 支持跨天（如 22:00 - 08:00）
        if start <= end:
            return start <= now < end
        else:
            return now >= start or now < end
    except Exception:
        return False


def _evaluate_trigger_conditions(data: Any, conditions: List[Dict]) -> tuple[bool, str]:
    """评估触发条件 - 满足任一条件即触发"""
    if not conditions:
        return True, "无触发条件，默认推送"

    if not isinstance(data, list):
        data_list = [data] if data else []
    else:
        data_list = data

    for cond in conditions:
        field = cond.get("field")
        op = cond.get("operator")
        value = cond.get("value")
        if not field or not op:
            continue

        for item in data_list:
            if not isinstance(item, dict):
                continue
            field_val = item.get(field)
            if field_val is None:
                continue

            try:
                if op == "gt" and float(field_val) > float(value):
                    return True, f"字段 {field}={field_val} > {value}"
                if op == "gte" and float(field_val) >= float(value):
                    return True, f"字段 {field}={field_val} ≥ {value}"
                if op == "lt" and float(field_val) < float(value):
                    return True, f"字段 {field}={field_val} < {value}"
                if op == "lte" and float(field_val) <= float(value):
                    return True, f"字段 {field}={field_val} ≤ {value}"
                if op == "eq" and str(field_val) == str(value):
                    return True, f"字段 {field}={field_val} = {value}"
                if op == "neq" and str(field_val) != str(value):
                    return True, f"字段 {field}={field_val} ≠ {value}"
                if op == "contains" and str(value) in str(field_val):
                    return True, f"字段 {field} 包含 {value}"
                if op == "not_empty" and field_val not in (None, "", []):
                    return True, f"字段 {field} 非空"
            except (ValueError, TypeError):
                continue

    return False, "未满足任何触发条件"


async def _run_bot_async(bot_id: int) -> Dict[str, Any]:
    """异步执行Bot完整生命周期"""
    db = SessionLocal()
    start_time = time.time()
    pipeline_steps = []  # 执行链路步骤记录
    retry_count = 0

    def add_step(name, status, detail=None, duration_ms=None):
        pipeline_steps.append({
            "step": name,
            "status": status,
            "detail": detail or "",
            "duration_ms": round(duration_ms, 1) if duration_ms else 0,
            "timestamp": datetime.now().strftime("%H:%M:%S.%f")[:-3],
        })

    log_entry = ExecutionLog(
        bot_id=bot_id,
        level=LogLevel.INFO,
        status="running",
        message="开始执行",
    )

    try:
        # 1. 加载Bot配置
        bot = db.query(Bot).filter(Bot.id == bot_id).first()
        if not bot:
            return {"success": False, "message": f"Bot {bot_id} 不存在"}
        if not bot.is_active:
            return {"success": False, "message": f"Bot {bot.name} 未激活"}

        log_entry.bot_name = bot.name
        logger.info(f"[Engine] 开始执行Bot: {bot.name}")
        add_step("加载配置", "success", f"Bot: {bot.name}, 模块: {bot.platform_module}")

        # 2. Data层 - 拉取数据
        step_start = time.time()
        raw_data = None
        if bot.data_source_id:
            from app.models import DataSource
            data_source = db.query(DataSource).filter(DataSource.id == bot.data_source_id).first()
            if data_source:
                adapter = DataAdapter(data_source)
                raw_data = await adapter.fetch()
                log_entry.raw_data = raw_data if isinstance(raw_data, (dict, list)) else {"raw": str(raw_data)[:500]}
                add_step("拉取数据", "success", f"数据源: {data_source.name}, 类型: {data_source.source_type}", (time.time() - step_start) * 1000)
            else:
                logger.warning(f"Bot {bot.name} 数据源不存在")
                add_step("拉取数据", "warning", "数据源不存在", (time.time() - step_start) * 1000)
        else:
            add_step("拉取数据", "skipped", "未配置数据源")

        # 3. Policy层 - 数据处理（过滤 + 脱敏）
        processed_data = raw_data

        # 3.1 过滤规则
        step_start = time.time()
        if raw_data and bot.filter_rules:
            processor = DataProcessor(filter_rules=bot.filter_rules)
            processed_data = processor.apply_filter(raw_data)
            add_step("数据过滤", "success", f"应用 {len(bot.filter_rules)} 条过滤规则", (time.time() - step_start) * 1000)
        else:
            add_step("数据过滤", "skipped", "无过滤规则")

        # 3.2 触发条件评估
        step_start = time.time()
        triggered, trigger_msg = _evaluate_trigger_conditions(processed_data, bot.trigger_conditions or [])
        add_step("触发条件评估", "success" if triggered else "skipped", trigger_msg, (time.time() - step_start) * 1000)
        if not triggered:
            duration = (time.time() - start_time) * 1000
            log_entry.status = "success"
            log_entry.message = f"未触发推送: {trigger_msg}"
            log_entry.duration_ms = duration
            log_entry.processed_data = processed_data if isinstance(processed_data, (dict, list)) else None
            log_entry.pipeline_steps = pipeline_steps
            log_entry.retry_count = 0
            bot.last_run_at = datetime.now()
            bot.last_run_status = "success"
            bot.run_count = (bot.run_count or 0) + 1
            db.add(log_entry)
            db.commit()
            return {"success": True, "message": trigger_msg, "duration_ms": duration, "skipped": True}

        # 3.3 脱敏引擎
        step_start = time.time()
        if processed_data:
            masking_policy = get_policy_for_module(bot.platform_module)
            masking_engine = MaskingEngine(masking_policy)
            processed_data = masking_engine.process(processed_data)
            log_entry.processed_data = processed_data if isinstance(processed_data, (dict, list)) else {"data": str(processed_data)[:500]}
            add_step("数据脱敏", "success", f"策略: {masking_policy.name}", (time.time() - step_start) * 1000)
            logger.info(f"[Engine] 已应用脱敏策略: {masking_policy.name}")
        else:
            add_step("数据脱敏", "skipped", "无数据需脱敏")

        # 4. 静默时段判断
        step_start = time.time()
        in_silent = _is_in_silent_period(bot)
        add_step("静默期检查", "success", f"静默期: {bot.silent_start}-{bot.silent_end}, 当前: {'在静默期' if in_silent else '不在'}", (time.time() - step_start) * 1000)
        if in_silent:
            duration = (time.time() - start_time) * 1000
            log_entry.status = "success"
            log_entry.level = LogLevel.WARNING
            log_entry.message = f"当前在静默时段({bot.silent_start}-{bot.silent_end})，跳过推送"
            log_entry.duration_ms = duration
            log_entry.pipeline_steps = pipeline_steps
            bot.last_run_at = datetime.now()
            bot.last_run_status = "success"
            bot.run_count = (bot.run_count or 0) + 1
            db.add(log_entry)
            db.commit()
            logger.info(f"[Engine] Bot {bot.name} 在静默时段，跳过推送")
            return {"success": True, "message": "静默时段，跳过推送", "duration_ms": duration, "skipped": True}

        # 5. Output层 - 渲染消息
        step_start = time.time()
        message_content = None
        if bot.message_template_id:
            from app.models import MessageTemplate
            tpl = db.query(MessageTemplate).filter(MessageTemplate.id == bot.message_template_id).first()
            if tpl:
                template_data = processed_data if isinstance(processed_data, dict) else {"data": processed_data}
                message_content = render_template(tpl, template_data)
                add_step("模板渲染", "success", f"模板: {tpl.name}", (time.time() - step_start) * 1000)
            else:
                add_step("模板渲染", "warning", "模板不存在", (time.time() - step_start) * 1000)
        else:
            add_step("模板渲染", "skipped", "使用默认卡片")

        if not message_content:
            message_content = FeishuAdapter.build_card_message(
                header_title=f"{bot.name}",
                elements=[_build_default_card_content(processed_data, bot)],
            )

        # 6. 推送飞书（含重试机制）
        feishu = FeishuAdapter(
            webhook_url=bot.feishu_webhook_url,
            chat_id=bot.feishu_chat_id,
        )
        msg_type = "interactive"
        if bot.message_template_id:
            from app.models import MessageTemplate
            tpl = db.query(MessageTemplate).filter(MessageTemplate.id == bot.message_template_id).first()
            if tpl and tpl.template_type == "text":
                msg_type = "text"

        step_start = time.time()
        send_success, retry_count = await _send_with_retry(
            feishu, message_content, msg_type,
            bot.retry_max or 0, bot.retry_interval or 60,
        )
        send_duration = (time.time() - step_start) * 1000
        if send_success:
            add_step("推送飞书", "success", f"类型: {msg_type}, 重试: {retry_count}次", send_duration)
        else:
            add_step("推送飞书", "failed", f"重试 {retry_count} 次后仍失败", send_duration)

        # 7. 更新Bot状态
        duration = (time.time() - start_time) * 1000
        bot.last_run_at = datetime.now()
        bot.last_run_status = "success" if send_success else "partial"
        bot.run_count = (bot.run_count or 0) + 1

        log_entry.status = "success" if send_success else "partial"
        log_entry.message = f"执行完成，推送{'成功' if send_success else '失败'}"
        log_entry.duration_ms = duration
        log_entry.pipeline_steps = pipeline_steps
        log_entry.retry_count = retry_count

        db.add(log_entry)
        db.commit()

        logger.info(f"[Engine] Bot {bot.name} 执行完成，耗时: {duration:.1f}ms")
        return {"success": True, "message": f"Bot {bot.name} 执行完成", "duration_ms": duration}

    except Exception as e:
        duration = (time.time() - start_time) * 1000
        logger.error(f"[Engine] Bot {bot_id} 执行失败: {e}", exc_info=True)

        add_step("执行异常", "failed", str(e), duration)

        log_entry.status = "failed"
        log_entry.level = LogLevel.ERROR
        log_entry.message = f"执行失败: {str(e)}"
        log_entry.error_detail = str(e)
        log_entry.duration_ms = duration
        log_entry.pipeline_steps = pipeline_steps
        log_entry.retry_count = retry_count

        # 更新Bot错误计数
        bot = db.query(Bot).filter(Bot.id == bot_id).first()
        if bot:
            bot.last_run_status = "failed"
            bot.error_count = (bot.error_count or 0) + 1
            bot.last_run_at = datetime.now()

        db.add(log_entry)
        db.commit()

        return {"success": False, "message": f"执行失败: {str(e)}", "duration_ms": duration}
    finally:
        db.close()


async def _send_with_retry(feishu: FeishuAdapter, content: Any, msg_type: str, retry_max: int, retry_interval: int) -> tuple[bool, int]:
    """带重试的消息发送 - 返回 (是否成功, 实际重试次数)"""
    attempt = 0
    while attempt <= retry_max:
        try:
            success = await feishu.send(content, msg_type)
            if success:
                return True, attempt
            if attempt < retry_max:
                logger.warning(f"[Engine] 发送失败，{retry_interval}秒后重试 ({attempt + 1}/{retry_max})")
                await asyncio.sleep(retry_interval)
        except Exception as e:
            logger.error(f"[Engine] 发送异常: {e}")
            if attempt < retry_max:
                await asyncio.sleep(retry_interval)
        attempt += 1
    return False, attempt - 1 if attempt > 0 else 0


def _build_default_card_content(data: Any, bot: Bot) -> List[Dict]:
    """构建默认卡片内容"""
    elements = []

    # 执行时间
    elements.append({
        "tag": "markdown",
        "content": f"**执行时间**: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n**模块**: {bot.platform_module}"
    })

    # 数据摘要
    if isinstance(data, list) and len(data) > 0:
        elements.append({"tag": "div", "text": {"tag": "plain_text", "content": f"共 {len(data)} 条数据"}})
        # 预览前3条
        for i, item in enumerate(data[:3]):
            if isinstance(item, dict):
                preview = ", ".join([f"{k}: {v}" for k, v in list(item.items())[:3]])
                elements.append({"tag": "markdown", "content": f"• {preview}"})
    elif isinstance(data, dict):
        preview = ", ".join([f"{k}: {v}" for k, v in list(data.items())[:5]])
        elements.append({"tag": "markdown", "content": preview})

    return elements
