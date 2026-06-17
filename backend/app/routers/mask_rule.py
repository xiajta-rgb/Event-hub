from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List, Optional, Any
from pydantic import BaseModel
from app.database import get_db
from app.models import MaskRule
from app.schemas import MaskRuleCreate, MaskRuleOut, ActionResponse
from app.response import NotFoundError, BizError
from app.engine.masking_engine import (
    MaskingPolicyLibrary,
    MaskingEngine,
    get_policy_for_module,
    MODULE_POLICY_BINDING,
)

router = APIRouter(prefix="/api/mask-rules", tags=["脱敏规则"])


@router.get("", response_model=list[MaskRuleOut])
def list_mask_rules(db: Session = Depends(get_db)):
    return db.query(MaskRule).order_by(MaskRule.id.desc()).all()


@router.post("", response_model=MaskRuleOut)
def create_mask_rule(data: MaskRuleCreate, db: Session = Depends(get_db)):
    rule = MaskRule(**data.model_dump())
    db.add(rule)
    db.commit()
    db.refresh(rule)
    return rule


@router.delete("/{rule_id}", response_model=ActionResponse)
def delete_mask_rule(rule_id: int, db: Session = Depends(get_db)):
    rule = db.query(MaskRule).filter(MaskRule.id == rule_id).first()
    if not rule:
        raise NotFoundError("脱敏规则")
    db.delete(rule)
    db.commit()
    return ActionResponse(success=True, message="删除成功")


# ============ 脱敏策略 ============

@router.get("/policies")
def list_policies():
    """获取所有脱敏策略及绑定关系"""
    policies = []
    for p in MaskingPolicyLibrary.get_all_policies():
        # 找出绑定的模块
        bound_modules = [code for code, pid in MODULE_POLICY_BINDING.items() if pid == p.policy_id]
        policies.append({
            "id": p.policy_id,
            "name": p.name,
            "description": p.description,
            "rules_count": len(p.rules),
            "rules": [
                {
                    "field_pattern": r.field_pattern,
                    "category": r.category.value,
                    "mask_type": r.mask_type.value,
                }
                for r in p.rules
            ],
            "bound_modules": bound_modules,
            "is_builtin": True,
        })
    return policies


class MaskTestRequest(BaseModel):
    """脱敏测试请求"""
    policy_id: Optional[str] = None
    module_code: Optional[str] = None
    data: Any


@router.post("/test")
def test_mask(req: MaskTestRequest):
    """测试脱敏效果 - 输入数据 + 策略，返回脱敏后结果"""
    if not req.policy_id and not req.module_code:
        raise BizError("请指定 policy_id 或 module_code")

    if req.policy_id:
        policy = MaskingPolicyLibrary.get_policy(req.policy_id)
        if not policy:
            raise NotFoundError("脱敏策略")
    else:
        policy = get_policy_for_module(req.module_code)

    engine = MaskingEngine(policy)
    result = engine.process(req.data)
    return {
        "policy_id": policy.policy_id,
        "policy_name": policy.name,
        "original": req.data,
        "masked": result,
    }
