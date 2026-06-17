from pydantic import BaseModel, Field, field_validator
from typing import Optional, Any
from datetime import datetime
from app.models import ScheduleType, BotStatus, LogLevel


# ── DataSource ──
class DataSourceBase(BaseModel):
    name: str
    source_type: str = "api"
    api_url: Optional[str] = None
    api_method: str = "GET"
    api_headers: dict = {}
    api_params: dict = {}
    db_connection: Optional[str] = None
    auth_type: str = "bearer"
    auth_token_env: Optional[str] = None
    is_readonly: bool = True
    description: Optional[str] = None


class DataSourceCreate(DataSourceBase):
    pass


class DataSourceUpdate(BaseModel):
    name: Optional[str] = None
    source_type: Optional[str] = None
    api_url: Optional[str] = None
    api_method: Optional[str] = None
    api_headers: Optional[dict] = None
    api_params: Optional[dict] = None
    db_connection: Optional[str] = None
    auth_type: Optional[str] = None
    auth_token_env: Optional[str] = None
    is_readonly: Optional[bool] = None
    description: Optional[str] = None


class DataSourceOut(DataSourceBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Bot ──
class BotBase(BaseModel):
    name: str
    description: Optional[str] = None
    avatar: Optional[str] = None
    data_source_id: Optional[int] = None
    schedule_type: ScheduleType = ScheduleType.CRON
    cron_expression: Optional[str] = None
    interval_seconds: int = 300
    rules: Optional[list] = []
    mask_rules: Optional[list] = []
    filter_rules: Optional[list] = []
    transform_rules: Optional[dict] = {}
    output_type: str = "feishu_webhook"
    feishu_webhook_url: Optional[str] = None
    feishu_chat_id: Optional[str] = None
    message_template_id: Optional[int] = None
    platform_module: Optional[str] = None
    selected_fields: Optional[list] = []
    trigger_conditions: Optional[list] = []
    recipients: Optional[list] = []
    # 业务扩展
    tags: Optional[list] = []
    priority: str = "normal"
    silent_start: Optional[str] = None
    silent_end: Optional[str] = None
    retry_max: int = 0
    retry_interval: int = 60
    timeout_seconds: int = 30

    @field_validator('rules', 'mask_rules', 'filter_rules', 'selected_fields',
                     'trigger_conditions', 'recipients', 'tags', mode='before')
    @classmethod
    def _none_to_list(cls, v):
        return v if v is not None else []

    @field_validator('transform_rules', mode='before')
    @classmethod
    def _none_to_dict(cls, v):
        return v if v is not None else {}


class BotCreate(BotBase):
    pass


class BotUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    avatar: Optional[str] = None
    data_source_id: Optional[int] = None
    schedule_type: Optional[ScheduleType] = None
    cron_expression: Optional[str] = None
    interval_seconds: Optional[int] = None
    rules: Optional[list] = None
    mask_rules: Optional[list] = None
    filter_rules: Optional[list] = None
    transform_rules: Optional[dict] = None
    output_type: Optional[str] = None
    feishu_webhook_url: Optional[str] = None
    feishu_chat_id: Optional[str] = None
    message_template_id: Optional[int] = None
    is_active: Optional[bool] = None
    status: Optional[BotStatus] = None
    platform_module: Optional[str] = None
    selected_fields: Optional[list] = None
    trigger_conditions: Optional[list] = None
    recipients: Optional[list] = None
    tags: Optional[list] = None
    priority: Optional[str] = None
    silent_start: Optional[str] = None
    silent_end: Optional[str] = None
    retry_max: Optional[int] = None
    retry_interval: Optional[int] = None
    timeout_seconds: Optional[int] = None


class BotOut(BotBase):
    id: int
    status: BotStatus = BotStatus.PAUSED
    is_active: bool = False
    last_run_at: Optional[datetime] = None
    last_run_status: Optional[str] = None
    run_count: int = 0
    error_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── MessageTemplate ──
class MessageTemplateBase(BaseModel):
    name: str
    template_type: str = "interactive"
    content: dict
    variables: list = []
    description: Optional[str] = None


class MessageTemplateCreate(MessageTemplateBase):
    pass


class MessageTemplateUpdate(BaseModel):
    name: Optional[str] = None
    template_type: Optional[str] = None
    content: Optional[dict] = None
    variables: Optional[list] = None
    description: Optional[str] = None


class MessageTemplateOut(MessageTemplateBase):
    id: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── ExecutionLog ──
class ExecutionLogOut(BaseModel):
    id: int
    bot_id: int
    bot_name: Optional[str] = None
    level: LogLevel = LogLevel.INFO
    status: Optional[str] = None
    message: Optional[str] = None
    raw_data: Optional[dict] = None
    processed_data: Optional[dict] = None
    duration_ms: Optional[float] = None
    error_detail: Optional[str] = None
    pipeline_steps: Optional[list] = []
    retry_count: int = 0
    created_at: datetime

    @field_validator('raw_data', 'processed_data', mode='before')
    @classmethod
    def _none_to_empty_dict(cls, v):
        return v if v is not None else {}

    @field_validator('pipeline_steps', mode='before')
    @classmethod
    def _none_to_empty_list(cls, v):
        return v if v is not None else []

    @field_validator('level', mode='before')
    @classmethod
    def _normalize_level(cls, v):
        if isinstance(v, str):
            return v.lower()
        return v

    model_config = {"from_attributes": True}


# ── MaskRule ──
class MaskRuleBase(BaseModel):
    name: str
    field_pattern: Optional[str] = None
    mask_type: str = "custom"
    mask_strategy: str = "partial"
    custom_pattern: Optional[str] = None
    is_builtin: bool = False


class MaskRuleCreate(MaskRuleBase):
    pass


class MaskRuleOut(MaskRuleBase):
    id: int
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Common ──
class PaginatedResponse(BaseModel):
    items: list[Any]
    total: int
    page: int
    page_size: int


class ActionResponse(BaseModel):
    success: bool
    message: str = ""
    data: Optional[Any] = None


# ── BitableTable ──
class BitableTableBase(BaseModel):
    name: str
    app_token: Optional[str] = None
    table_id: Optional[str] = None
    description: Optional[str] = None
    module_code: Optional[str] = None


class BitableTableCreate(BitableTableBase):
    pass


class BitableTableUpdate(BaseModel):
    name: Optional[str] = None
    app_token: Optional[str] = None
    table_id: Optional[str] = None
    description: Optional[str] = None
    module_code: Optional[str] = None
    is_active: Optional[bool] = None


class BitableTableOut(BitableTableBase):
    id: int
    is_active: bool = True
    last_sync_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── BitableField ──
class BitableFieldBase(BaseModel):
    table_id: int
    field_id: Optional[str] = None
    field_name: str
    field_type: str = "text"
    property: dict = {}


class BitableFieldCreate(BitableFieldBase):
    pass


class BitableFieldUpdate(BaseModel):
    field_name: Optional[str] = None
    field_type: Optional[str] = None
    property: Optional[dict] = None
    is_active: Optional[bool] = None


class BitableFieldOut(BitableFieldBase):
    id: int
    is_active: bool = True
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── FieldMapping ──
class FieldMappingBase(BaseModel):
    bitable_field_id: int
    module_code: str
    module_field_key: str
    transform_rule: str = "direct"
    transform_config: dict = {}


class FieldMappingCreate(FieldMappingBase):
    pass


class FieldMappingUpdate(BaseModel):
    module_field_key: Optional[str] = None
    transform_rule: Optional[str] = None
    transform_config: Optional[dict] = None
    is_active: Optional[bool] = None


class FieldMappingOut(FieldMappingBase):
    id: int
    is_active: bool = True
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
