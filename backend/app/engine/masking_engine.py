"""
Masking Engine - 专业脱敏引擎（执行链中间层）

架构位置：
Data Source → Bot → Processing Rules → Masking Engine → Output Template → Feishu

设计原则：
- 按数据类型自动绑定策略，无需手动选规则
- 策略可复用，字段级匹配规则
- 支持扩展自定义脱敏器
"""
import re
import hashlib
from typing import Any, Dict, List, Optional
from dataclasses import dataclass, field
from enum import Enum


class MaskType(str, Enum):
    """脱敏类型"""
    PARTIAL = "partial"      # 部分遮盖
    FULL = "full"            # 全遮盖
    HASH = "hash"            # 哈希
    REMOVE = "remove"        # 移除字段
    KEEP = "keep"            # 保留（白名单）


class DataCategory(str, Enum):
    """数据分类（内置标准）"""
    # 个人信息
    PHONE = "phone"
    EMAIL = "email"
    NAME = "name"
    ID_CARD = "id_card"
    ADDRESS = "address"
    
    # 商业敏感
    PRICE = "price"
    COST = "cost"
    SUPPLIER = "supplier"
    CUSTOMER = "customer"
    
    # 一般数据
    GENERAL = "general"


@dataclass
class MaskRule:
    """脱敏规则（字段级）"""
    field_pattern: str           # 字段名匹配（正则）
    category: DataCategory       # 数据分类
    mask_type: MaskType          # 脱敏类型
    pattern: Optional[str] = None  # 自定义正则（仅partial模式）


@dataclass
class MaskingPolicy:
    """脱敏策略（数据类型级）"""
    policy_id: str               # 策略ID
    name: str                    # 策略名称
    description: str             # 描述
    rules: List[MaskRule] = field(default_factory=list)  # 规则列表
    
    def add_rule(self, field_pattern: str, category: DataCategory, mask_type: MaskType, pattern: str = None):
        """添加字段规则"""
        self.rules.append(MaskRule(field_pattern, category, mask_type, pattern))


# ============================================
# 内置脱敏策略库（服装行业标准）
# ============================================

class MaskingPolicyLibrary:
    """脱敏策略库 - 预设服装行业标准"""
    
    @staticmethod
    def strict_customer_privacy() -> MaskingPolicy:
        """严格客户隐私策略（订单/客户数据）"""
        policy = MaskingPolicy(
            policy_id="strict_customer_privacy",
            name="严格客户隐私",
            description="遮盖手机号、邮箱、姓名等个人信息，适合对外推送"
        )
        policy.add_rule(r"phone|mobile|tel", DataCategory.PHONE, MaskType.PARTIAL)
        policy.add_rule(r"email|mail", DataCategory.EMAIL, MaskType.PARTIAL)
        policy.add_rule(r"customer_name|buyer_name|contact|customer|contact_person", DataCategory.NAME, MaskType.PARTIAL)
        policy.add_rule(r"address|addr|shipping_address", DataCategory.ADDRESS, MaskType.PARTIAL)
        policy.add_rule(r"id_card|identity", DataCategory.ID_CARD, MaskType.PARTIAL)
        return policy
    
    @staticmethod
    def supplier_protection() -> MaskingPolicy:
        """供应商保护策略（面辅料/采购数据）"""
        policy = MaskingPolicy(
            policy_id="supplier_protection",
            name="供应商保护",
            description="隐藏供应商名称、成本价、报价等敏感商业信息"
        )
        policy.add_rule(r"supplier|vendor|factory", DataCategory.SUPPLIER, MaskType.PARTIAL)
        policy.add_rule(r"cost|cost_price|purchase_price", DataCategory.COST, MaskType.PARTIAL)
        policy.add_rule(r"quote|quotation_price", DataCategory.PRICE, MaskType.PARTIAL)
        policy.add_rule(r"contact_person|contact|sales", DataCategory.NAME, MaskType.PARTIAL)
        policy.add_rule(r"supplier_phone|factory_tel", DataCategory.PHONE, MaskType.PARTIAL)
        return policy
    
    @staticmethod
    def internal_only() -> MaskingPolicy:
        """内部数据策略（不脱敏，仅记录）"""
        policy = MaskingPolicy(
            policy_id="internal_only",
            name="内部数据（不脱敏）",
            description="所有字段保留原样，适合内部群推送"
        )
        # 空规则 = 全部保留
        return policy
    
    @staticmethod
    def operation_safe() -> MaskingPolicy:
        """运营安全策略（运营上架/销售数据）"""
        policy = MaskingPolicy(
            policy_id="operation_safe",
            name="运营安全",
            description="隐藏成本价、供应商信息，保留销售数据"
        )
        policy.add_rule(r"cost|cost_price", DataCategory.COST, MaskType.FULL)
        policy.add_rule(r"supplier|vendor", DataCategory.SUPPLIER, MaskType.PARTIAL)
        policy.add_rule(r"factory_contact", DataCategory.NAME, MaskType.PARTIAL)
        return policy
    
    @staticmethod
    def get_all_policies() -> List[MaskingPolicy]:
        """获取所有预设策略"""
        return [
            MaskingPolicyLibrary.strict_customer_privacy(),
            MaskingPolicyLibrary.supplier_protection(),
            MaskingPolicyLibrary.operation_safe(),
            MaskingPolicyLibrary.internal_only(),
        ]
    
    @staticmethod
    def get_policy(policy_id: str) -> Optional[MaskingPolicy]:
        """按ID获取策略"""
        for p in MaskingPolicyLibrary.get_all_policies():
            if p.policy_id == policy_id:
                return p
        return None


# ============================================
# 脱敏执行器
# ============================================

class MaskingEngine:
    """脱敏引擎 - 执行链中间层"""
    
    def __init__(self, policy: MaskingPolicy):
        self.policy = policy
        self._compiled_patterns = {}
        # 预编译正则
        for rule in policy.rules:
            self._compiled_patterns[rule.field_pattern] = re.compile(rule.field_pattern, re.IGNORECASE)
    
    def process(self, data: Any) -> Any:
        """
        执行脱敏处理
        
        Args:
            data: 原始数据（支持dict/list/基本类型）
        
        Returns:
            脱敏后的数据
        """
        if isinstance(data, dict):
            return {k: self._process_field(k, v) for k, v in data.items()}
        elif isinstance(data, list):
            return [self.process(item) for item in data]
        else:
            return data
    
    def _process_field(self, field_name: str, value: Any) -> Any:
        """处理单个字段"""
        if value is None:
            return None
        
        # 查找匹配的规则
        matched_rule = None
        for pattern, regex in self._compiled_patterns.items():
            if regex.search(field_name):
                matched_rule = next(r for r in self.policy.rules if r.field_pattern == pattern)
                break
        
        if not matched_rule:
            # 无匹配规则 - 原样返回
            return value
        
        # 执行脱敏
        str_value = str(value)
        
        if matched_rule.mask_type == MaskType.REMOVE:
            return None  # 移除字段
        
        if matched_rule.mask_type == MaskType.KEEP:
            return value
        
        if matched_rule.mask_type == MaskType.FULL:
            return "***"
        
        if matched_rule.mask_type == MaskType.HASH:
            return hashlib.md5(str_value.encode()).hexdigest()[:8]
        
        if matched_rule.mask_type == MaskType.PARTIAL:
            return self._partial_mask(field_name, str_value, matched_rule.category)
        
        return value
    
    def _partial_mask(self, field_name: str, value: str, category: DataCategory) -> str:
        """部分遮盖脱敏 - 按数据类型智能处理"""
        if len(value) <= 2:
            return value[0] + "*"
        
        # 按数据分类智能脱敏
        if category == DataCategory.PHONE:
            if len(value) >= 11:
                return value[:3] + "****" + value[-4:]
            return value[:2] + "***" + value[-1:]
        
        if category == DataCategory.EMAIL:
            parts = value.split("@")
            if len(parts) == 2:
                name, domain = parts
                if len(name) <= 2:
                    return name + "***@" + domain
                return name[:2] + "***@" + domain
            return "***@" + value.split("@")[-1]
        
        if category == DataCategory.NAME:
            return value[0] + "*" * (len(value) - 1)
        
        if category == DataCategory.ID_CARD:
            if len(value) >= 10:
                return value[:6] + "****" + value[-4:]
            return value[:2] + "***"
        
        if category == DataCategory.ADDRESS:
            if len(value) > 8:
                return value[:8] + "***"
            return value[:3] + "***"
        
        if category in [DataCategory.PRICE, DataCategory.COST]:
            # 价格类 - 保留位数但模糊
            if len(value) > 3:
                return "***" + value[-2:]
            return "***"
        
        # 默认遮盖中间部分
        if len(value) <= 4:
            return value[0] + "**"
        mid = len(value) // 2
        return value[:max(1, mid-1)] + "**" + value[mid+1:]


# ============================================
# 模块与策略的默认绑定（服装行业）
# ============================================

MODULE_POLICY_BINDING = {
    # 模块code → 默认策略ID
    "production_progress": "supplier_protection",     # 生产进度 - 保护供应商
    "product_plan": "internal_only",                  # 研发规划 - 内部数据
    "product_performance": "operation_safe",          # 产品表现 - 运营安全
    "style_detail": "operation_safe",                 # 款式明细 - 运营安全
    "standard_bom": "supplier_protection",            # 标准BOM - 保护供应商
    "fabric_bom": "supplier_protection",              # 面料BOM - 保护供应商
    "operation_launch": "operation_safe",             # 运营上架 - 运营安全
    "material_notice": "supplier_protection",         # 面辅料通知 - 保护供应商
}


def get_policy_for_module(module_code: str) -> MaskingPolicy:
    """获取模块对应的默认脱敏策略"""
    policy_id = MODULE_POLICY_BINDING.get(module_code, "operation_safe")
    policy = MaskingPolicyLibrary.get_policy(policy_id)
    if not policy:
        policy = MaskingPolicyLibrary.operation_safe()
    return policy
