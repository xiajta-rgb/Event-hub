import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, Text, DateTime, JSON, Enum, Float
from app.database import Base


class ScheduleType(str, enum.Enum):
    CRON = "cron"
    INTERVAL = "interval"
    ONCE = "once"


class BotStatus(str, enum.Enum):
    ACTIVE = "active"
    PAUSED = "paused"
    ERROR = "error"


class LogLevel(str, enum.Enum):
    INFO = "info"
    WARNING = "warning"
    ERROR = "error"


class DataSource(Base):
    """数据源配置"""
    __tablename__ = "data_sources"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False, comment="数据源名称")
    source_type = Column(String(50), nullable=False, comment="类型: api/database/file")
    api_url = Column(Text, comment="API地址")
    api_method = Column(String(10), default="GET", comment="HTTP方法")
    api_headers = Column(JSON, default=dict, comment="请求头")
    api_params = Column(JSON, default=dict, comment="请求参数")
    db_connection = Column(Text, comment="数据库连接串(只读)")
    auth_type = Column(String(30), default="bearer", comment="认证类型")
    auth_token_env = Column(String(100), comment="Token环境变量名")
    is_readonly = Column(Boolean, default=True, comment="只读标记")
    description = Column(Text, comment="描述")
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)


class Bot(Base):
    """机器人配置"""
    __tablename__ = "bots"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False, comment="Bot名称")
    description = Column(Text, comment="描述")
    avatar = Column(String(500), comment="头像URL")

    # 数据源关联
    data_source_id = Column(Integer, comment="关联数据源ID")

    # 调度配置
    schedule_type = Column(Enum(ScheduleType), default=ScheduleType.CRON)
    cron_expression = Column(String(100), comment="Cron表达式")
    interval_seconds = Column(Integer, default=300, comment="间隔秒数")

    # 状态
    status = Column(Enum(BotStatus), default=BotStatus.PAUSED)
    is_active = Column(Boolean, default=False)

    # 规则配置
    rules = Column(JSON, default=list, comment="处理规则列表")
    mask_rules = Column(JSON, default=list, comment="脱敏规则")
    filter_rules = Column(JSON, default=list, comment="过滤规则")
    transform_rules = Column(JSON, default=dict, comment="转换规则")

    # 输出配置
    output_type = Column(String(30), default="feishu_webhook", comment="输出类型")
    feishu_webhook_url = Column(Text, comment="飞书Webhook地址")
    feishu_chat_id = Column(String(100), comment="飞书群ID")
    message_template_id = Column(Integer, comment="消息模板ID")

    # 中台模块扩展
    platform_module = Column(String(50), comment="关联中台模块")
    selected_fields = Column(JSON, default=list, comment="选择的字段列表")
    trigger_conditions = Column(JSON, default=list, comment="触发条件列表")
    recipients = Column(JSON, default=list, comment="通知接收人列表(飞书)")

    # 业务扩展（P4）- 分组/优先级/静默/重试
    tags = Column(JSON, default=list, comment="Bot标签(用于分组)")
    priority = Column(String(20), default="normal", comment="通知优先级: urgent/high/normal/low")
    silent_start = Column(String(8), comment="静默开始时间 HH:MM")
    silent_end = Column(String(8), comment="静默结束时间 HH:MM")
    retry_max = Column(Integer, default=0, comment="失败最大重试次数")
    retry_interval = Column(Integer, default=60, comment="重试间隔秒数")
    timeout_seconds = Column(Integer, default=30, comment="单次执行超时秒数")

    # 运行统计
    last_run_at = Column(DateTime)
    last_run_status = Column(String(20))
    run_count = Column(Integer, default=0)
    error_count = Column(Integer, default=0)

    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)


class MessageTemplate(Base):
    """消息模板"""
    __tablename__ = "message_templates"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False, comment="模板名称")
    template_type = Column(String(30), default="interactive", comment="interactive/text/rich_text")
    content = Column(JSON, nullable=False, comment="模板内容(飞书卡片JSON)")
    variables = Column(JSON, default=list, comment="模板变量列表")
    description = Column(Text)
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)


class ExecutionLog(Base):
    """执行日志"""
    __tablename__ = "execution_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    bot_id = Column(Integer, nullable=False, index=True)
    bot_name = Column(String(100))
    level = Column(Enum(LogLevel), default=LogLevel.INFO)
    status = Column(String(20), comment="success/failed/timeout")
    message = Column(Text)
    raw_data = Column(JSON, comment="原始数据快照")
    processed_data = Column(JSON, comment="处理后数据")
    duration_ms = Column(Float, comment="执行耗时(ms)")
    error_detail = Column(Text, comment="错误详情")
    pipeline_steps = Column(JSON, comment="执行链路步骤(用于可视化)")
    retry_count = Column(Integer, default=0, comment="实际重试次数")
    created_at = Column(DateTime, default=datetime.now)


class MaskRule(Base):
    """脱敏规则库"""
    __tablename__ = "mask_rules"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False, comment="规则名称")
    field_pattern = Column(String(200), comment="匹配字段名(支持正则)")
    mask_type = Column(String(30), comment="phone/email/idcard/address/custom")
    mask_strategy = Column(String(30), default="partial", comment="full/partial/hash")
    custom_pattern = Column(String(200), comment="自定义替换模式")
    is_builtin = Column(Boolean, default=False, comment="内置规则")
    created_at = Column(DateTime, default=datetime.now)


class PlatformModule(Base):
    """中台模块定义 - 服装行业业务模块"""
    __tablename__ = "platform_modules"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False, comment="模块名称")
    code = Column(String(50), nullable=False, unique=True, comment="模块编码")
    icon = Column(String(30), comment="图标")
    color = Column(String(20), default="#5E6AD2", comment="主题色")
    description = Column(Text, comment="描述")
    fields = Column(JSON, default=list, comment="模块字段列表")
    is_active = Column(Boolean, default=True)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.now)


class FeishuUser(Base):
    """飞书用户缓存"""
    __tablename__ = "feishu_users"

    id = Column(Integer, primary_key=True, autoincrement=True)
    feishu_user_id = Column(String(100), unique=True, comment="飞书用户ID")
    name = Column(String(50), comment="姓名")
    en_name = Column(String(50), comment="英文名")
    email = Column(String(100), comment="邮箱")
    mobile = Column(String(30), comment="手机号")
    avatar_url = Column(String(500), comment="头像")
    department = Column(String(100), comment="部门")
    job_title = Column(String(100), comment="职位")
    is_active = Column(Boolean, default=True)
    last_sync_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)


class SampleBotTemplate(Base):
    """示例Bot模板库"""
    __tablename__ = "sample_bot_templates"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(100), nullable=False, comment="模板名称")
    description = Column(Text, comment="描述")
    platform_module = Column(String(50), comment="关联模块")
    default_schedule = Column(JSON, default=dict, comment="默认调度配置")
    default_fields = Column(JSON, default=list, comment="默认字段列表")
    default_conditions = Column(JSON, default=list, comment="默认触发条件")
    message_template = Column(JSON, default=dict, comment="消息模板配置")
    is_active = Column(Boolean, default=True)
    sort_order = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.now)


class BitableTable(Base):
    """飞书多维表格"""
    __tablename__ = "bitable_tables"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(200), nullable=False, comment="表格名称")
    app_token = Column(String(200), comment="飞书多维表格App Token")
    table_id = Column(String(200), comment="飞书表格ID")
    description = Column(Text, comment="描述")
    module_code = Column(String(50), comment="关联中台模块code")
    is_active = Column(Boolean, default=True)
    last_sync_at = Column(DateTime, comment="最后同步时间")
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)


class BitableField(Base):
    """飞书多维表格字段"""
    __tablename__ = "bitable_fields"

    id = Column(Integer, primary_key=True, autoincrement=True)
    table_id = Column(Integer, nullable=False, index=True, comment="关联bitable_tables.id")
    field_id = Column(String(200), comment="飞书字段ID")
    field_name = Column(String(200), nullable=False, comment="字段名称")
    field_type = Column(String(50), nullable=False, comment="字段类型: text/number/date/select/link等")
    property = Column(JSON, default=dict, comment="字段属性(选项列表/关联表等)")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)


class FieldMapping(Base):
    """字段关联映射 - 多维表格字段与中台模块字段的关联"""
    __tablename__ = "field_mappings"

    id = Column(Integer, primary_key=True, autoincrement=True)
    bitable_field_id = Column(Integer, nullable=False, index=True, comment="关联bitable_fields.id")
    module_code = Column(String(50), nullable=False, comment="中台模块code")
    module_field_key = Column(String(100), nullable=False, comment="模块字段key")
    transform_rule = Column(String(50), default="direct", comment="转换规则: direct/format/lookup/compute")
    transform_config = Column(JSON, default=dict, comment="转换配置")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)
