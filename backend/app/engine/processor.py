"""数据处理引擎 - 脱敏、过滤、转换"""
import re
import hashlib
from typing import Any


class DataProcessor:
    """数据处理管道: Filter → Transform → Mask"""

    def __init__(self, mask_rules: list = None, filter_rules: list = None, transform_rules: dict = None):
        self.mask_rules = mask_rules or []
        self.filter_rules = filter_rules or []
        self.transform_rules = transform_rules or {}

    def process(self, data: Any) -> Any:
        """执行完整处理管道"""
        result = data
        result = self.apply_filter(result)
        result = self.apply_transform(result)
        result = self.apply_mask(result)
        return result

    def apply_filter(self, data: Any) -> Any:
        """过滤规则"""
        if not self.filter_rules or not isinstance(data, list):
            return data

        filtered = []
        for item in data:
            keep = True
            for rule in self.filter_rules:
                field = rule.get("field", "")
                operator = rule.get("operator", "eq")
                value = rule.get("value")
                item_value = item.get(field) if isinstance(item, dict) else None

                if operator == "eq" and item_value != value:
                    keep = False
                elif operator == "neq" and item_value == value:
                    keep = False
                elif operator == "gt" and item_value is not None and item_value <= value:
                    keep = False
                elif operator == "lt" and item_value is not None and item_value >= value:
                    keep = False
                elif operator == "contains" and value not in str(item_value):
                    keep = False
                elif operator == "not_empty" and not item_value:
                    keep = False
            if keep:
                filtered.append(item)
        return filtered

    def apply_transform(self, data: Any) -> Any:
        """转换规则"""
        if not self.transform_rules or not isinstance(data, (list, dict)):
            return data

        # 字段映射
        field_map = self.transform_rules.get("field_map", {})
        if field_map and isinstance(data, list):
            mapped = []
            for item in data:
                new_item = {}
                for old_key, new_key in field_map.items():
                    if old_key in item:
                        new_item[new_key] = item[old_key]
                # 保留未映射字段
                for k, v in item.items():
                    if k not in field_map:
                        new_item[k] = v
                mapped.append(new_item)
            return mapped

        # 聚合
        aggregate = self.transform_rules.get("aggregate")
        if aggregate and isinstance(data, list):
            if aggregate == "count":
                return {"count": len(data)}
            elif aggregate == "sum":
                field = self.transform_rules.get("aggregate_field", "")
                return {"sum": sum(item.get(field, 0) for item in data)}

        return data

    def apply_mask(self, data: Any) -> Any:
        """脱敏规则"""
        if not self.mask_rules:
            return data

        if isinstance(data, list):
            return [self._mask_item(item) for item in data]
        elif isinstance(data, dict):
            return self._mask_item(data)
        return data

    def _mask_item(self, item: dict) -> dict:
        if not isinstance(item, dict):
            return item
        for rule in self.mask_rules:
            field = rule.get("field", "")
            mask_type = rule.get("type", "partial")
            if field in item:
                item[field] = self._mask_value(str(item[field]), mask_type)
        return item

    @staticmethod
    def _mask_value(value: str, mask_type: str) -> str:
        if mask_type == "phone":
            # 手机号: 138****1234
            if len(value) >= 7:
                return value[:3] + "****" + value[-4:]
        elif mask_type == "email":
            # 邮箱: a***@example.com
            parts = value.split("@")
            if len(parts) == 2:
                return parts[0][0] + "***@" + parts[1]
        elif mask_type == "idcard":
            # 身份证: 310***********1234
            if len(value) >= 8:
                return value[:3] + "*" * (len(value) - 7) + value[-4:]
        elif mask_type == "name":
            # 姓名: 张*
            if len(value) >= 1:
                return value[0] + "*" * (len(value) - 1)
        elif mask_type == "address":
            # 地址: 保留省市
            if len(value) > 6:
                return value[:6] + "***"
        elif mask_type == "full":
            return "*" * len(value)
        elif mask_type == "hash":
            return hashlib.md5(value.encode()).hexdigest()[:8]
        return value
