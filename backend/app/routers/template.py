from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime
from app.database import get_db
from app.models import MessageTemplate
from app.schemas import MessageTemplateCreate, MessageTemplateUpdate, MessageTemplateOut, ActionResponse

router = APIRouter(prefix="/api/templates", tags=["消息模板"])


@router.get("", response_model=list[MessageTemplateOut])
def list_templates(db: Session = Depends(get_db)):
    return db.query(MessageTemplate).order_by(MessageTemplate.id.desc()).all()


@router.get("/{tpl_id}", response_model=MessageTemplateOut)
def get_template(tpl_id: int, db: Session = Depends(get_db)):
    tpl = db.query(MessageTemplate).filter(MessageTemplate.id == tpl_id).first()
    if not tpl:
        raise HTTPException(404, "模板不存在")
    return tpl


@router.post("", response_model=MessageTemplateOut)
def create_template(data: MessageTemplateCreate, db: Session = Depends(get_db)):
    tpl = MessageTemplate(**data.model_dump())
    db.add(tpl)
    db.commit()
    db.refresh(tpl)
    return tpl


@router.put("/{tpl_id}", response_model=MessageTemplateOut)
def update_template(tpl_id: int, data: MessageTemplateUpdate, db: Session = Depends(get_db)):
    tpl = db.query(MessageTemplate).filter(MessageTemplate.id == tpl_id).first()
    if not tpl:
        raise HTTPException(404, "模板不存在")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(tpl, k, v)
    db.commit()
    db.refresh(tpl)
    return tpl


@router.delete("/{tpl_id}", response_model=ActionResponse)
def delete_template(tpl_id: int, db: Session = Depends(get_db)):
    tpl = db.query(MessageTemplate).filter(MessageTemplate.id == tpl_id).first()
    if not tpl:
        raise HTTPException(404, "模板不存在")
    db.delete(tpl)
    db.commit()
    return ActionResponse(success=True, message="删除成功")


@router.post("/{tpl_id}/preview", response_model=ActionResponse)
def preview_template(tpl_id: int, sample_data: dict = {}, db: Session = Depends(get_db)):
    """预览模板渲染结果"""
    tpl = db.query(MessageTemplate).filter(MessageTemplate.id == tpl_id).first()
    if not tpl:
        raise HTTPException(404, "模板不存在")
    from app.engine.template_renderer import render_template
    rendered = render_template(tpl, sample_data)
    return ActionResponse(success=True, data=rendered)
