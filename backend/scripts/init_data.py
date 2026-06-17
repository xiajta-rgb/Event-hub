"""初始化中台模块和示例Bot数据"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import SessionLocal, Base, engine
from app.models import PlatformModule, SampleBotTemplate, MaskRule, Bot, DataSource, FeishuUser

# 创建表
Base.metadata.create_all(bind=engine)

db = SessionLocal()

try:
    # 清空现有数据
    db.query(PlatformModule).delete()
    db.query(SampleBotTemplate).delete()
    db.query(MaskRule).delete()
    db.query(Bot).delete()
    db.query(DataSource).delete()
    db.query(FeishuUser).delete()
    db.commit()
    print("已清空原有数据")

    # 1. 插入中台模块 - 服装行业
    modules = [
        {
            "name": "生产进度",
            "code": "production_progress",
            "icon": "bar-chart",
            "color": "#5E6AD2",
            "description": "大货生产进度跟踪，工厂日产量、累计完成率、交期预警",
            "fields": [
                {"key": "order_no", "label": "生产单号", "type": "string"},
                {"key": "style_name", "label": "款式名称", "type": "string"},
                {"key": "factory_name", "label": "工厂名称", "type": "string"},
                {"key": "total_qty", "label": "总数量", "type": "number"},
                {"key": "completed_qty", "label": "已完成数量", "type": "number"},
                {"key": "completion_rate", "label": "完成率(%)", "type": "number"},
                {"key": "delivery_date", "label": "交货日期", "type": "date"},
                {"key": "delay_days", "label": "延期天数", "type": "number"},
                {"key": "status", "label": "状态", "type": "string"},
            ]
        },
        {
            "name": "货盘研发规划",
            "code": "product_plan",
            "icon": "rise",
            "color": "#0DA694",
            "description": "研发进度跟踪，样衣开发节点、设计评审、版本管理",
            "fields": [
                {"key": "plan_code", "label": "货盘编号", "type": "string"},
                {"key": "season", "label": "季节", "type": "string"},
                {"key": "brand", "label": "品牌", "type": "string"},
                {"key": "designer", "label": "设计师", "type": "string"},
                {"key": "style_count", "label": "款式数量", "type": "number"},
                {"key": "sample_completed", "label": "样衣完成数", "type": "number"},
                {"key": "review_status", "label": "评审状态", "type": "string"},
                {"key": "first_sale_date", "label": "首销日期", "type": "date"},
                {"key": "progress", "label": "进度(%)", "type": "number"},
            ]
        },
        {
            "name": "产品表现分析",
            "code": "product_performance",
            "icon": "bar-chart",
            "color": "#F5A623",
            "description": "款号销售表现，销量、销售额、售罄率、动销率",
            "fields": [
                {"key": "style_code", "label": "款号", "type": "string"},
                {"key": "style_name", "label": "款式名称", "type": "string"},
                {"key": "category", "label": "品类", "type": "string"},
                {"key": "total_sales", "label": "总销量", "type": "number"},
                {"key": "total_revenue", "label": "销售额", "type": "number"},
                {"key": "sell_through_rate", "label": "售罄率(%)", "type": "number"},
                {"key": "turnover_rate", "label": "动销率(%)", "type": "number"},
                {"key": "avg_price", "label": "均价", "type": "number"},
                {"key": "stock_qty", "label": "库存数量", "type": "number"},
            ]
        },
        {
            "name": "款式表现明细",
            "code": "style_detail",
            "icon": "skin",
            "color": "#FF6B6B",
            "description": "单个款式全链路数据，销售、库存、渠道分布",
            "fields": [
                {"key": "style_code", "label": "款号", "type": "string"},
                {"key": "style_name", "label": "款式名称", "type": "string"},
                {"key": "color", "label": "颜色", "type": "string"},
                {"key": "size", "label": "尺码", "type": "string"},
                {"key": "sales_qty", "label": "销量", "type": "number"},
                {"key": "sales_amount", "label": "销售金额", "type": "number"},
                {"key": "return_rate", "label": "退货率(%)", "type": "number"},
                {"key": "channel_dist", "label": "渠道分布", "type": "string"},
                {"key": "stock_level", "label": "库存等级", "type": "string"},
            ]
        },
        {
            "name": "标准BOM管理",
            "code": "standard_bom",
            "icon": "file-text",
            "color": "#9B59B6",
            "description": "标准物料清单，主料、辅料、工艺工价",
            "fields": [
                {"key": "bom_code", "label": "BOM编号", "type": "string"},
                {"key": "style_code", "label": "款号", "type": "string"},
                {"key": "material_type", "label": "物料类型", "type": "string"},
                {"key": "material_name", "label": "物料名称", "type": "string"},
                {"key": "specification", "label": "规格", "type": "string"},
                {"key": "unit", "label": "单位", "type": "string"},
                {"key": "unit_price", "label": "单价", "type": "number"},
                {"key": "usage_qty", "label": "用量", "type": "number"},
                {"key": "total_cost", "label": "总成本", "type": "number"},
            ]
        },
        {
            "name": "面料BOM管理",
            "code": "fabric_bom",
            "icon": "scissor",
            "color": "#E67E22",
            "description": "面辅料采购进度、到货跟踪、质检结果",
            "fields": [
                {"key": "purchase_no", "label": "采购单号", "type": "string"},
                {"key": "material_name", "label": "面料/辅料名称", "type": "string"},
                {"key": "supplier", "label": "供应商", "type": "string"},
                {"key": "order_qty", "label": "采购数量", "type": "number"},
                {"key": "received_qty", "label": "已到数量", "type": "number"},
                {"key": "pending_qty", "label": "未到数量", "type": "number"},
                {"key": "qc_status", "label": "质检状态", "type": "string"},
                {"key": "qc_pass_rate", "label": "质检合格率(%)", "type": "number"},
                {"key": "estimated_date", "label": "预计到货日期", "type": "date"},
            ]
        },
        {
            "name": "运营上架通知",
            "code": "operation_launch",
            "icon": "rocket",
            "color": "#3498DB",
            "description": "新品上架、活动上线、价格调整通知",
            "fields": [
                {"key": "launch_code", "label": "上架编号", "type": "string"},
                {"key": "style_codes", "label": "涉及款号", "type": "string"},
                {"key": "launch_type", "label": "上架类型", "type": "string"},
                {"key": "launch_time", "label": "上架时间", "type": "date"},
                {"key": "responsible", "label": "负责人", "type": "string"},
                {"key": "channel", "label": "上架渠道", "type": "string"},
                {"key": "price", "label": "售价", "type": "number"},
                {"key": "activity_tag", "label": "活动标签", "type": "string"},
                {"key": "remark", "label": "备注说明", "type": "string"},
            ]
        },
        {
            "name": "面辅料通知",
            "code": "material_notice",
            "icon": "inbox",
            "color": "#27AE60",
            "description": "面辅料到货、异常、紧急采购通知",
            "fields": [
                {"key": "notice_no", "label": "通知编号", "type": "string"},
                {"key": "material_name", "label": "物料名称", "type": "string"},
                {"key": "notice_type", "label": "通知类型", "type": "string"},
                {"key": "priority", "label": "优先级", "type": "string"},
                {"key": "supplier", "label": "供应商", "type": "string"},
                {"key": "quantity", "label": "数量", "type": "number"},
                {"key": "arrival_date", "label": "到货日期", "type": "date"},
                {"key": "handlers", "label": "处理人", "type": "string"},
                {"key": "deadline", "label": "截止时间", "type": "date"},
            ]
        },
    ]

    for mod in modules:
        db.add(PlatformModule(**mod))
    db.commit()
    print(f"已初始化 {len(modules)} 个中台模块")

    # 2. 插入示例Bot模板
    sample_templates = [
        {
            "name": "生产进度日报通知",
            "description": "每日9点推送各工厂生产进度汇总，重点关注延期订单",
            "platform_module": "production_progress",
            "default_schedule": {"type": "cron", "cron": "0 9 * * 1-5"},
            "default_fields": ["order_no", "style_name", "factory_name", "completion_rate", "delay_days", "status"],
            "default_conditions": [{"field": "delay_days", "operator": "gt", "value": 0}],
            "message_template": {"title": "生产进度日报", "content": "今日有 {{count}} 个订单延期"},
            "sort_order": 1,
        },
        {
            "name": "运营上架提醒",
            "description": "新品上架前2小时推送提醒，通知相关运营人员",
            "platform_module": "operation_launch",
            "default_schedule": {"type": "interval", "interval": 7200},
            "default_fields": ["launch_code", "style_codes", "launch_time", "responsible", "channel", "price"],
            "default_conditions": [],
            "message_template": {"title": "上架提醒", "content": "{{launch_type}} 即将上架"},
            "sort_order": 2,
        },
        {
            "name": "面辅料到货通知",
            "description": "面辅料到货后实时推送，包含质检结果",
            "platform_module": "material_notice",
            "default_schedule": {"type": "interval", "interval": 1800},
            "default_fields": ["notice_no", "material_name", "notice_type", "supplier", "quantity", "arrival_date", "handlers"],
            "default_conditions": [{"field": "priority", "operator": "eq", "value": "高"}],
            "message_template": {"title": "面辅料到货通知", "content": "{{material_name}} 已到货"},
            "sort_order": 3,
        },
        {
            "name": "货盘研发周进度",
            "description": "每周一推送货盘开发进度，评审状态更新",
            "platform_module": "product_plan",
            "default_schedule": {"type": "cron", "cron": "0 10 * * 1"},
            "default_fields": ["plan_code", "season", "style_count", "sample_completed", "review_status", "progress"],
            "default_conditions": [],
            "message_template": {"title": "研发周进度", "content": "本周完成 {{sample_completed}} 款样衣"},
            "sort_order": 4,
        },
        {
            "name": "产品表现预警",
            "description": "低售罄率、高库存款式实时预警",
            "platform_module": "product_performance",
            "default_schedule": {"type": "interval", "interval": 21600},
            "default_fields": ["style_code", "style_name", "sell_through_rate", "total_sales", "stock_qty"],
            "default_conditions": [{"field": "sell_through_rate", "operator": "lt", "value": 30}],
            "message_template": {"title": "产品表现预警", "content": "{{style_name}} 售罄率仅 {{sell_through_rate}}%"},
            "sort_order": 5,
        },
        {
            "name": "BOM成本异动监控",
            "description": "面料成本波动超过阈值时推送预警",
            "platform_module": "standard_bom",
            "default_schedule": {"type": "interval", "interval": 43200},
            "default_fields": ["bom_code", "style_code", "material_name", "unit_price", "total_cost"],
            "default_conditions": [],
            "message_template": {"title": "BOM成本预警", "content": "{{material_name}} 价格变动"},
            "sort_order": 6,
        },
    ]

    for template in sample_templates:
        db.add(SampleBotTemplate(**template))
    db.commit()
    print(f"已初始化 {len(sample_templates)} 个示例Bot模板")

    # 2.5 初始化消息模板
    from app.models import MessageTemplate

    if db.query(MessageTemplate).count() == 0:
        message_templates = [
            {
                "name": "生产进度日报",
                "template_type": "interactive",
                "content": {
                    "header": {"title": {"tag": "plain_text", "content": "生产进度日报"}, "template": "blue"},
                    "elements": [
                        {"tag": "div", "text": {"tag": "lark_md", "content": "今日有 **{{count}}** 个订单延期"}},
                        {"tag": "hr"},
                        {"tag": "div", "text": {"tag": "lark_md", "content": "款号: {{style_name}}\n工厂: {{factory_name}}\n完成率: {{completion_rate}}%\n延期天数: {{delay_days}}天"}},
                    ],
                },
                "variables": ["count", "style_name", "factory_name", "completion_rate", "delay_days"],
                "description": "生产进度跟踪，展示延期订单和完成率",
            },
            {
                "name": "上架提醒",
                "template_type": "interactive",
                "content": {
                    "header": {"title": {"tag": "plain_text", "content": "上架提醒"}, "template": "green"},
                    "elements": [
                        {"tag": "div", "text": {"tag": "lark_md", "content": "**{{launch_type}}** 即将上架"}},
                        {"tag": "hr"},
                        {"tag": "div", "text": {"tag": "lark_md", "content": "上架时间: {{launch_time}}\n渠道: {{channel}}\n负责人: {{responsible}}\n款号: {{style_codes}}"}},
                    ],
                },
                "variables": ["launch_type", "launch_time", "channel", "responsible", "style_codes"],
                "description": "新品上架通知，含渠道和负责人信息",
            },
            {
                "name": "面辅料到货通知",
                "template_type": "interactive",
                "content": {
                    "header": {"title": {"tag": "plain_text", "content": "面辅料到货通知"}, "template": "orange"},
                    "elements": [
                        {"tag": "div", "text": {"tag": "lark_md", "content": "**{{material_name}}** 已到货"}},
                        {"tag": "hr"},
                        {"tag": "div", "text": {"tag": "lark_md", "content": "通知类型: {{notice_type}}\n供应商: {{supplier}}\n数量: {{quantity}}\n到货日期: {{arrival_date}}\n经办人: {{handler}}"}},
                    ],
                },
                "variables": ["material_name", "notice_type", "supplier", "quantity", "arrival_date", "handler"],
                "description": "面辅料到货/检验/入库通知",
            },
            {
                "name": "研发周进度",
                "template_type": "interactive",
                "content": {
                    "header": {"title": {"tag": "plain_text", "content": "研发周进度"}, "template": "purple"},
                    "elements": [
                        {"tag": "div", "text": {"tag": "lark_md", "content": "本周完成 **{{sample_completed}}** 款样衣"}},
                        {"tag": "hr"},
                        {"tag": "div", "text": {"tag": "lark_md", "content": "款号: {{style_name}}\n设计师: {{designer}}\n阶段: {{stage}}\n预计完成: {{expected_date}}"}},
                    ],
                },
                "variables": ["sample_completed", "style_name", "designer", "stage", "expected_date"],
                "description": "货盘研发规划周进度汇报",
            },
            {
                "name": "产品表现预警",
                "template_type": "interactive",
                "content": {
                    "header": {"title": {"tag": "plain_text", "content": "产品表现预警"}, "template": "red"},
                    "elements": [
                        {"tag": "div", "text": {"tag": "lark_md", "content": "**{{style_name}}** 售罄率仅 **{{sell_through_rate}}%**"}},
                        {"tag": "hr"},
                        {"tag": "div", "text": {"tag": "lark_md", "content": "渠道: {{channel}}\n上架天数: {{days_on_sale}}\n累计销量: {{total_sales}}\n库存: {{stock}}"}},
                    ],
                },
                "variables": ["style_name", "sell_through_rate", "channel", "days_on_sale", "total_sales", "stock"],
                "description": "产品售罄率低于阈值时预警",
            },
            {
                "name": "BOM成本预警",
                "template_type": "interactive",
                "content": {
                    "header": {"title": {"tag": "plain_text", "content": "BOM成本预警"}, "template": "yellow"},
                    "elements": [
                        {"tag": "div", "text": {"tag": "lark_md", "content": "**{{material_name}}** 价格变动"}},
                        {"tag": "hr"},
                        {"tag": "div", "text": {"tag": "lark_md", "content": "原价: {{old_price}}\n新价: {{new_price}}\n变动幅度: {{change_rate}}%\n影响款号: {{affected_styles}}"}},
                    ],
                },
                "variables": ["material_name", "old_price", "new_price", "change_rate", "affected_styles"],
                "description": "BOM物料价格变动预警",
            },
        ]
        for t in message_templates:
            db.add(MessageTemplate(**t))
        db.commit()
        print(f"已初始化 {len(message_templates)} 个消息模板")

    # 3. 插入内置脱敏规则
    mask_rules = [
        {"name": "手机号脱敏", "field_pattern": "phone|mobile|tel", "mask_type": "phone", "mask_strategy": "partial", "is_builtin": True},
        {"name": "邮箱脱敏", "field_pattern": "email|mail", "mask_type": "email", "mask_strategy": "partial", "is_builtin": True},
        {"name": "身份证脱敏", "field_pattern": "idcard|id_card|identity", "mask_type": "idcard", "mask_strategy": "partial", "is_builtin": True},
        {"name": "姓名脱敏", "field_pattern": "name|username|designer|responsible|handlers", "mask_type": "name", "mask_strategy": "partial", "is_builtin": True},
        {"name": "地址脱敏", "field_pattern": "address|addr|factory_name|supplier", "mask_type": "address", "mask_strategy": "partial", "is_builtin": True},
    ]

    for rule in mask_rules:
        db.add(MaskRule(**rule))
    db.commit()
    print(f"已初始化 {len(mask_rules)} 个内置脱敏规则")

    # 4. 插入模拟数据源
    data_sources = [
        {"name": "ERP订单API", "source_type": "api", "api_url": "https://erp.internal/api/orders", "api_method": "GET", "auth_type": "bearer", "auth_token_env": "ERP_API_TOKEN", "is_readonly": True, "description": "ERP系统订单数据接口"},
        {"name": "生产系统API", "source_type": "api", "api_url": "https://mes.internal/api/production", "api_method": "GET", "auth_type": "bearer", "auth_token_env": "MES_API_TOKEN", "is_readonly": True, "description": "MES生产执行系统接口"},
        {"name": "WMS库存API", "source_type": "api", "api_url": "https://wms.internal/api/inventory", "api_method": "GET", "auth_type": "bearer", "auth_token_env": "WMS_API_TOKEN", "is_readonly": True, "description": "仓储管理系统接口"},
    ]
    for ds in data_sources:
        db.add(DataSource(**ds))
    db.commit()
    print(f"已初始化 {len(data_sources)} 个数据源")

    # 5. 插入模拟飞书用户
    feishu_users = [
        {"feishu_user_id": "ou_001", "name": "张小明", "en_name": "Xiaoming", "email": "zhangxm@company.com", "department": "运营部", "job_title": "运营经理"},
        {"feishu_user_id": "ou_002", "name": "李小红", "en_name": "Xiaohong", "email": "lixh@company.com", "department": "产品部", "job_title": "产品经理"},
        {"feishu_user_id": "ou_003", "name": "王大伟", "en_name": "Dawei", "email": "wangdw@company.com", "department": "技术部", "job_title": "开发工程师"},
        {"feishu_user_id": "ou_004", "name": "赵丽华", "en_name": "Lihua", "email": "zhaolh@company.com", "department": "设计部", "job_title": "UI设计师"},
        {"feishu_user_id": "ou_005", "name": "孙志强", "en_name": "Zhiqiang", "email": "sunzq@company.com", "department": "生产部", "job_title": "生产主管"},
        {"feishu_user_id": "ou_006", "name": "周美玲", "en_name": "Meiling", "email": "zhouml@company.com", "department": "采购部", "job_title": "采购经理"},
    ]
    from datetime import datetime
    for u in feishu_users:
        db.add(FeishuUser(**u, last_sync_at=datetime.now()))
    db.commit()
    print(f"已初始化 {len(feishu_users)} 个飞书用户")

    # 6. 插入模拟Bot（核心！让仪表盘有数据）
    from app.models import ScheduleType, BotStatus
    sample_bots = [
        {
            "name": "运营上架通知BOT",
            "description": "新品上架前2小时推送提醒，通知相关运营人员，联动飞书群",
            "platform_module": "operation_launch",
            "schedule_type": ScheduleType.INTERVAL,
            "interval_seconds": 7200,
            "status": BotStatus.ACTIVE,
            "is_active": True,
            "data_source_id": 1,
            "selected_fields": ["launch_code", "style_codes", "launch_time", "responsible", "channel", "price"],
            "trigger_conditions": [],
            "filter_rules": [],
            "output_type": "feishu_cli",
            "recipients": ["ou_001", "ou_002"],
            "run_count": 47,
            "error_count": 1,
            "last_run_at": datetime.now(),
            "last_run_status": "success",
        },
        {
            "name": "面辅料到货通知BOT",
            "description": "面辅料到货后实时推送，包含质检结果和供应商信息",
            "platform_module": "material_notice",
            "schedule_type": ScheduleType.INTERVAL,
            "interval_seconds": 1800,
            "status": BotStatus.ACTIVE,
            "is_active": True,
            "data_source_id": 2,
            "selected_fields": ["notice_no", "material_name", "notice_type", "supplier", "quantity", "arrival_date", "handlers"],
            "trigger_conditions": [{"field": "priority", "operator": "eq", "value": "高"}],
            "filter_rules": [],
            "output_type": "feishu_cli",
            "recipients": ["ou_005", "ou_006"],
            "run_count": 128,
            "error_count": 3,
            "last_run_at": datetime.now(),
            "last_run_status": "success",
        },
        {
            "name": "生产进度日报BOT",
            "description": "每日9点推送各工厂生产进度汇总，重点关注延期订单",
            "platform_module": "production_progress",
            "schedule_type": ScheduleType.CRON,
            "cron_expression": "0 9 * * 1-5",
            "status": BotStatus.ACTIVE,
            "is_active": True,
            "data_source_id": 2,
            "selected_fields": ["order_no", "style_name", "factory_name", "completion_rate", "delay_days", "status"],
            "trigger_conditions": [{"field": "delay_days", "operator": "gt", "value": 0}],
            "filter_rules": [],
            "output_type": "feishu_webhook",
            "feishu_webhook_url": "https://open.feishu.cn/open-apis/bot/v2/hook/xxx",
            "recipients": ["ou_005"],
            "run_count": 65,
            "error_count": 2,
            "last_run_at": datetime.now(),
            "last_run_status": "success",
        },
        {
            "name": "货盘研发周进度BOT",
            "description": "每周一推送货盘开发进度，评审状态更新",
            "platform_module": "product_plan",
            "schedule_type": ScheduleType.CRON,
            "cron_expression": "0 10 * * 1",
            "status": BotStatus.PAUSED,
            "is_active": False,
            "data_source_id": 1,
            "selected_fields": ["plan_code", "season", "style_count", "sample_completed", "review_status", "progress"],
            "trigger_conditions": [],
            "filter_rules": [],
            "output_type": "feishu_cli",
            "recipients": ["ou_002", "ou_004"],
            "run_count": 12,
            "error_count": 0,
            "last_run_at": datetime.now(),
            "last_run_status": "success",
        },
        {
            "name": "产品表现预警BOT",
            "description": "低售罄率、高库存款式实时预警，每日推送异常款号",
            "platform_module": "product_performance",
            "schedule_type": ScheduleType.INTERVAL,
            "interval_seconds": 21600,
            "status": BotStatus.ACTIVE,
            "is_active": True,
            "data_source_id": 3,
            "selected_fields": ["style_code", "style_name", "sell_through_rate", "total_sales", "stock_qty"],
            "trigger_conditions": [{"field": "sell_through_rate", "operator": "lt", "value": 30}],
            "filter_rules": [],
            "output_type": "feishu_cli",
            "recipients": ["ou_001", "ou_002", "ou_003"],
            "run_count": 89,
            "error_count": 5,
            "last_run_at": datetime.now(),
            "last_run_status": "success",
        },
        {
            "name": "BOM成本异动监控BOT",
            "description": "面料成本波动超过阈值时推送预警通知",
            "platform_module": "standard_bom",
            "schedule_type": ScheduleType.INTERVAL,
            "interval_seconds": 43200,
            "status": BotStatus.PAUSED,
            "is_active": False,
            "data_source_id": 1,
            "selected_fields": ["bom_code", "style_code", "material_name", "unit_price", "total_cost"],
            "trigger_conditions": [],
            "filter_rules": [],
            "output_type": "feishu_webhook",
            "feishu_webhook_url": "https://open.feishu.cn/open-apis/bot/v2/hook/yyy",
            "recipients": ["ou_006"],
            "run_count": 23,
            "error_count": 1,
            "last_run_at": datetime.now(),
            "last_run_status": "success",
        },
    ]
    for bot_data in sample_bots:
        db.add(Bot(**bot_data))
    db.commit()
    print(f"已初始化 {len(sample_bots)} 个模拟Bot")

    # 7. 初始化多维表格模拟数据
    from app.models import BitableTable, BitableField, FieldMapping

    if db.query(BitableTable).count() == 0:
        bitable_tables = [
            {
                "name": "生产进度跟踪表",
                "app_token": "bascn1234567890abcdef",
                "table_id": "tblProdProgress",
                "description": "大货生产进度跟踪，含工厂日产量、完成率、交期",
                "module_code": "production_progress",
            },
            {
                "name": "面辅料到货通知表",
                "app_token": "bascnabcdef1234567890",
                "table_id": "tblMaterialNotice",
                "description": "面辅料到货、检验、入库记录",
                "module_code": "material_notice",
            },
            {
                "name": "运营上架计划表",
                "app_token": "bascn9876543210fedcba",
                "table_id": "tblLaunchPlan",
                "description": "新品上架计划与执行跟踪",
                "module_code": "operation_launch",
            },
        ]
        for t in bitable_tables:
            db.add(BitableTable(**t))
        db.commit()
        print(f"已初始化 {len(bitable_tables)} 个多维表格")

        # 为每个表格添加模拟字段
        table_records = db.query(BitableTable).all()
        table_map = {t.module_code: t.id for t in table_records}

        bitable_fields = [
            # 生产进度表字段
            {"table_id": table_map.get("production_progress"), "field_id": "fld001", "field_name": "生产单号", "field_type": "text"},
            {"table_id": table_map.get("production_progress"), "field_id": "fld002", "field_name": "款号", "field_type": "text"},
            {"table_id": table_map.get("production_progress"), "field_id": "fld003", "field_name": "工厂名称", "field_type": "text"},
            {"table_id": table_map.get("production_progress"), "field_id": "fld004", "field_name": "完成率", "field_type": "percent"},
            {"table_id": table_map.get("production_progress"), "field_id": "fld005", "field_name": "延期天数", "field_type": "number"},
            {"table_id": table_map.get("production_progress"), "field_id": "fld006", "field_name": "状态", "field_type": "select", "property": {"options": [{"label": "生产中"}, {"label": "已完成"}, {"label": "延期"}]}},
            {"table_id": table_map.get("production_progress"), "field_id": "fld007", "field_name": "交期", "field_type": "date"},
            # 面辅料到货表字段
            {"table_id": table_map.get("material_notice"), "field_id": "fld101", "field_name": "通知单号", "field_type": "text"},
            {"table_id": table_map.get("material_notice"), "field_id": "fld102", "field_name": "物料名称", "field_type": "text"},
            {"table_id": table_map.get("material_notice"), "field_id": "fld103", "field_name": "通知类型", "field_type": "select", "property": {"options": [{"label": "到货"}, {"label": "检验"}, {"label": "入库"}]}},
            {"table_id": table_map.get("material_notice"), "field_id": "fld104", "field_name": "供应商", "field_type": "text"},
            {"table_id": table_map.get("material_notice"), "field_id": "fld105", "field_name": "数量", "field_type": "number"},
            {"table_id": table_map.get("material_notice"), "field_id": "fld106", "field_name": "到货日期", "field_type": "date"},
            {"table_id": table_map.get("material_notice"), "field_id": "fld107", "field_name": "经办人", "field_type": "text"},
            # 运营上架表字段
            {"table_id": table_map.get("operation_launch"), "field_id": "fld201", "field_name": "上架编码", "field_type": "text"},
            {"table_id": table_map.get("operation_launch"), "field_id": "fld202", "field_name": "款号列表", "field_type": "text"},
            {"table_id": table_map.get("operation_launch"), "field_id": "fld203", "field_name": "上架时间", "field_type": "date"},
            {"table_id": table_map.get("operation_launch"), "field_id": "fld204", "field_name": "负责人", "field_type": "text"},
            {"table_id": table_map.get("operation_launch"), "field_id": "fld205", "field_name": "渠道", "field_type": "select", "property": {"options": [{"label": "天猫"}, {"label": "京东"}, {"label": "抖音"}, {"label": "小红书"}]}},
            {"table_id": table_map.get("operation_launch"), "field_id": "fld206", "field_name": "售价", "field_type": "currency"},
        ]
        for f in bitable_fields:
            if f["table_id"]:
                db.add(BitableField(**f))
        db.commit()
        print(f"已初始化 {len(bitable_fields)} 个多维表格字段")

        # 创建字段关联映射
        field_records = db.query(BitableField).all()
        field_map = {(f.table_id, f.field_name): f.id for f in field_records}

        field_mappings = [
            # 生产进度映射
            {"bitable_field_id": field_map.get((table_map.get("production_progress"), "生产单号")), "module_code": "production_progress", "module_field_key": "order_no", "transform_rule": "direct"},
            {"bitable_field_id": field_map.get((table_map.get("production_progress"), "款号")), "module_code": "production_progress", "module_field_key": "style_name", "transform_rule": "direct"},
            {"bitable_field_id": field_map.get((table_map.get("production_progress"), "工厂名称")), "module_code": "production_progress", "module_field_key": "factory_name", "transform_rule": "direct"},
            {"bitable_field_id": field_map.get((table_map.get("production_progress"), "完成率")), "module_code": "production_progress", "module_field_key": "completion_rate", "transform_rule": "format", "transform_config": {"format": "percent"}},
            {"bitable_field_id": field_map.get((table_map.get("production_progress"), "延期天数")), "module_code": "production_progress", "module_field_key": "delay_days", "transform_rule": "direct"},
            {"bitable_field_id": field_map.get((table_map.get("production_progress"), "状态")), "module_code": "production_progress", "module_field_key": "status", "transform_rule": "direct"},
            # 面辅料到货映射
            {"bitable_field_id": field_map.get((table_map.get("material_notice"), "通知单号")), "module_code": "material_notice", "module_field_key": "notice_no", "transform_rule": "direct"},
            {"bitable_field_id": field_map.get((table_map.get("material_notice"), "物料名称")), "module_code": "material_notice", "module_field_key": "material_name", "transform_rule": "direct"},
            {"bitable_field_id": field_map.get((table_map.get("material_notice"), "通知类型")), "module_code": "material_notice", "module_field_key": "notice_type", "transform_rule": "direct"},
            {"bitable_field_id": field_map.get((table_map.get("material_notice"), "供应商")), "module_code": "material_notice", "module_field_key": "supplier", "transform_rule": "direct"},
            {"bitable_field_id": field_map.get((table_map.get("material_notice"), "数量")), "module_code": "material_notice", "module_field_key": "quantity", "transform_rule": "direct"},
            {"bitable_field_id": field_map.get((table_map.get("material_notice"), "到货日期")), "module_code": "material_notice", "module_field_key": "arrival_date", "transform_rule": "format", "transform_config": {"format": "date"}},
            # 运营上架映射
            {"bitable_field_id": field_map.get((table_map.get("operation_launch"), "上架编码")), "module_code": "operation_launch", "module_field_key": "launch_code", "transform_rule": "direct"},
            {"bitable_field_id": field_map.get((table_map.get("operation_launch"), "款号列表")), "module_code": "operation_launch", "module_field_key": "style_codes", "transform_rule": "direct"},
            {"bitable_field_id": field_map.get((table_map.get("operation_launch"), "上架时间")), "module_code": "operation_launch", "module_field_key": "launch_time", "transform_rule": "format", "transform_config": {"format": "datetime"}},
            {"bitable_field_id": field_map.get((table_map.get("operation_launch"), "负责人")), "module_code": "operation_launch", "module_field_key": "responsible", "transform_rule": "direct"},
            {"bitable_field_id": field_map.get((table_map.get("operation_launch"), "渠道")), "module_code": "operation_launch", "module_field_key": "channel", "transform_rule": "direct"},
            {"bitable_field_id": field_map.get((table_map.get("operation_launch"), "售价")), "module_code": "operation_launch", "module_field_key": "price", "transform_rule": "direct"},
        ]
        for m in field_mappings:
            if m["bitable_field_id"]:
                db.add(FieldMapping(**m))
        db.commit()
        print(f"已初始化 {len(field_mappings)} 个字段关联映射")

    print("\n初始化完成！")

except Exception as e:
    db.rollback()
    print(f"初始化失败: {e}")
    raise
finally:
    db.close()
