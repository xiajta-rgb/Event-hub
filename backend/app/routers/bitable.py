"""多维表格管理 - 表格/字段/关联映射"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel
from app.database import get_db
from app.models import BitableTable, BitableField, FieldMapping, PlatformModule
from app.schemas import (
    BitableTableCreate, BitableTableUpdate, BitableTableOut,
    BitableFieldCreate, BitableFieldUpdate, BitableFieldOut,
    FieldMappingCreate, FieldMappingUpdate, FieldMappingOut,
    ActionResponse,
)

router = APIRouter(prefix="/api/bitable", tags=["多维表格管理"])


# ── 多维表格 CRUD ──

@router.get("/tables", response_model=List[BitableTableOut])
def list_tables(module_code: Optional[str] = None, db: Session = Depends(get_db)):
    """获取多维表格列表"""
    q = db.query(BitableTable).filter(BitableTable.is_active == True)
    if module_code:
        q = q.filter(BitableTable.module_code == module_code)
    return q.order_by(BitableTable.id.desc()).all()


@router.get("/tables/{table_id}", response_model=dict)
def get_table(table_id: int, db: Session = Depends(get_db)):
    """获取表格详情（含字段列表）"""
    table = db.query(BitableTable).filter(BitableTable.id == table_id).first()
    if not table:
        raise HTTPException(404, "表格不存在")
    fields = db.query(BitableField).filter(
        BitableField.table_id == table_id,
        BitableField.is_active == True,
    ).all()
    return {
        **BitableTableOut.model_validate(table).model_dump(),
        "fields": [BitableFieldOut.model_validate(f).model_dump() for f in fields],
    }


@router.post("/tables", response_model=BitableTableOut)
def create_table(data: BitableTableCreate, db: Session = Depends(get_db)):
    """创建多维表格"""
    table = BitableTable(**data.model_dump())
    db.add(table)
    db.commit()
    db.refresh(table)
    return table


@router.put("/tables/{table_id}", response_model=BitableTableOut)
def update_table(table_id: int, data: BitableTableUpdate, db: Session = Depends(get_db)):
    """更新多维表格"""
    table = db.query(BitableTable).filter(BitableTable.id == table_id).first()
    if not table:
        raise HTTPException(404, "表格不存在")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(table, k, v)
    db.commit()
    db.refresh(table)
    return table


@router.delete("/tables/{table_id}", response_model=ActionResponse)
def delete_table(table_id: int, db: Session = Depends(get_db)):
    """删除多维表格（软删除）"""
    table = db.query(BitableTable).filter(BitableTable.id == table_id).first()
    if not table:
        raise HTTPException(404, "表格不存在")
    table.is_active = False
    # 同时软删除关联字段
    db.query(BitableField).filter(BitableField.table_id == table_id).update({"is_active": False})
    db.commit()
    return ActionResponse(success=True, message="已删除")


# ── 字段 CRUD ──

@router.get("/tables/{table_id}/fields", response_model=List[BitableFieldOut])
def list_fields(table_id: int, db: Session = Depends(get_db)):
    """获取表格字段列表"""
    return db.query(BitableField).filter(
        BitableField.table_id == table_id,
        BitableField.is_active == True,
    ).all()


class BitableFieldCreateNoTableId(BaseModel):
    field_id: Optional[str] = None
    field_name: str
    field_type: str = "text"
    property: dict = {}


@router.post("/tables/{table_id}/fields", response_model=BitableFieldOut)
def create_field(table_id: int, data: BitableFieldCreateNoTableId, db: Session = Depends(get_db)):
    """添加字段"""
    field = BitableField(table_id=table_id, **data.model_dump())
    db.add(field)
    db.commit()
    db.refresh(field)
    return field


@router.put("/fields/{field_id}", response_model=BitableFieldOut)
def update_field(field_id: int, data: BitableFieldUpdate, db: Session = Depends(get_db)):
    """更新字段"""
    field = db.query(BitableField).filter(BitableField.id == field_id).first()
    if not field:
        raise HTTPException(404, "字段不存在")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(field, k, v)
    db.commit()
    db.refresh(field)
    return field


@router.delete("/fields/{field_id}", response_model=ActionResponse)
def delete_field(field_id: int, db: Session = Depends(get_db)):
    """删除字段（软删除）"""
    field = db.query(BitableField).filter(BitableField.id == field_id).first()
    if not field:
        raise HTTPException(404, "字段不存在")
    field.is_active = False
    # 同时删除关联映射
    db.query(FieldMapping).filter(FieldMapping.bitable_field_id == field_id).update({"is_active": False})
    db.commit()
    return ActionResponse(success=True, message="已删除")


# ── 字段关联映射 CRUD ──

@router.get("/mappings", response_model=List[dict])
def list_mappings(
    module_code: Optional[str] = None,
    table_id: Optional[int] = None,
    db: Session = Depends(get_db),
):
    """获取字段关联映射列表"""
    q = db.query(FieldMapping).filter(FieldMapping.is_active == True)
    if module_code:
        q = q.filter(FieldMapping.module_code == module_code)
    if table_id:
        q = q.filter(FieldMapping.bitable_field_id.in_(
            db.query(BitableField.id).filter(BitableField.table_id == table_id)
        ))
    mappings = q.all()
    result = []
    for m in mappings:
        field = db.query(BitableField).filter(BitableField.id == m.bitable_field_id).first()
        result.append({
            **FieldMappingOut.model_validate(m).model_dump(),
            "bitable_field_name": field.field_name if field else "",
            "bitable_field_type": field.field_type if field else "",
        })
    return result


@router.post("/mappings", response_model=FieldMappingOut)
def create_mapping(data: FieldMappingCreate, db: Session = Depends(get_db)):
    """创建字段关联映射"""
    # 检查字段是否存在
    field = db.query(BitableField).filter(BitableField.id == data.bitable_field_id).first()
    if not field:
        raise HTTPException(400, "关联的多维表格字段不存在")
    # 检查是否已存在同模块同字段的映射
    existing = db.query(FieldMapping).filter(
        FieldMapping.bitable_field_id == data.bitable_field_id,
        FieldMapping.module_code == data.module_code,
        FieldMapping.is_active == True,
    ).first()
    if existing:
        raise HTTPException(400, "该字段已存在同模块的关联映射")
    mapping = FieldMapping(**data.model_dump())
    db.add(mapping)
    db.commit()
    db.refresh(mapping)
    return mapping


@router.put("/mappings/{mapping_id}", response_model=FieldMappingOut)
def update_mapping(mapping_id: int, data: FieldMappingUpdate, db: Session = Depends(get_db)):
    """更新字段关联映射"""
    mapping = db.query(FieldMapping).filter(FieldMapping.id == mapping_id).first()
    if not mapping:
        raise HTTPException(404, "映射不存在")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(mapping, k, v)
    db.commit()
    db.refresh(mapping)
    return mapping


@router.delete("/mappings/{mapping_id}", response_model=ActionResponse)
def delete_mapping(mapping_id: int, db: Session = Depends(get_db)):
    """删除字段关联映射"""
    mapping = db.query(FieldMapping).filter(FieldMapping.id == mapping_id).first()
    if not mapping:
        raise HTTPException(404, "映射不存在")
    mapping.is_active = False
    db.commit()
    return ActionResponse(success=True, message="已删除")


@router.post("/mappings/batch", response_model=ActionResponse)
def batch_create_mappings(mappings: List[FieldMappingCreate], db: Session = Depends(get_db)):
    """批量创建字段关联映射"""
    created = 0
    for data in mappings:
        existing = db.query(FieldMapping).filter(
            FieldMapping.bitable_field_id == data.bitable_field_id,
            FieldMapping.module_code == data.module_code,
            FieldMapping.is_active == True,
        ).first()
        if not existing:
            db.add(FieldMapping(**data.model_dump()))
            created += 1
    db.commit()
    return ActionResponse(success=True, message=f"已创建 {created} 条映射（跳过 {len(mappings) - created} 条重复）")


# ── 模块字段视图：查看某模块下所有关联 ──

@router.get("/module/{module_code}/overview", response_model=dict)
def module_field_overview(module_code: str, db: Session = Depends(get_db)):
    """获取某模块的字段关联总览：模块字段 + 关联的多维表格字段"""
    module = db.query(PlatformModule).filter(PlatformModule.code == module_code).first()
    if not module:
        raise HTTPException(404, "模块不存在")

    module_fields = module.fields or []
    # 获取该模块的所有映射
    mappings = db.query(FieldMapping).filter(
        FieldMapping.module_code == module_code,
        FieldMapping.is_active == True,
    ).all()

    mapping_by_key = {}
    for m in mappings:
        field = db.query(BitableField).filter(BitableField.id == m.bitable_field_id).first()
        table = db.query(BitableTable).filter(
            BitableTable.id == field.table_id if field else 0
        ).first() if field else None
        mapping_by_key.setdefault(m.module_field_key, []).append({
            "mapping_id": m.id,
            "bitable_field_id": m.bitable_field_id,
            "bitable_field_name": field.field_name if field else "",
            "bitable_field_type": field.field_type if field else "",
            "bitable_table_name": table.name if table else "",
            "transform_rule": m.transform_rule,
            "transform_config": m.transform_config,
        })

    # 组装结果
    result_fields = []
    for mf in module_fields:
        key = mf.get("key", "")
        result_fields.append({
            "key": key,
            "label": mf.get("label", ""),
            "type": mf.get("type", "string"),
            "mappings": mapping_by_key.get(key, []),
        })

    # 关联的多维表格
    tables = db.query(BitableTable).filter(
        BitableTable.module_code == module_code,
        BitableTable.is_active == True,
    ).all()

    return {
        "module": {
            "name": module.name,
            "code": module.code,
            "icon": module.icon,
            "color": module.color,
        },
        "fields": result_fields,
        "tables": [
            {
                "id": t.id,
                "name": t.name,
                "app_token": t.app_token,
                "table_id": t.table_id,
                "last_sync_at": t.last_sync_at.isoformat() if t.last_sync_at else None,
            }
            for t in tables
        ],
    }
