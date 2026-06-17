from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from app.database import get_db
from app.models import DataSource
from app.schemas import DataSourceCreate, DataSourceUpdate, DataSourceOut, ActionResponse

router = APIRouter(prefix="/api/datasources", tags=["数据源管理"])


@router.get("", response_model=list[DataSourceOut])
def list_datasources(db: Session = Depends(get_db)):
    return db.query(DataSource).order_by(DataSource.id.desc()).all()


@router.get("/{ds_id}", response_model=DataSourceOut)
def get_datasource(ds_id: int, db: Session = Depends(get_db)):
    ds = db.query(DataSource).filter(DataSource.id == ds_id).first()
    if not ds:
        raise HTTPException(404, "数据源不存在")
    return ds


@router.post("", response_model=DataSourceOut)
def create_datasource(data: DataSourceCreate, db: Session = Depends(get_db)):
    ds = DataSource(**data.model_dump())
    db.add(ds)
    db.commit()
    db.refresh(ds)
    return ds


@router.put("/{ds_id}", response_model=DataSourceOut)
def update_datasource(ds_id: int, data: DataSourceUpdate, db: Session = Depends(get_db)):
    ds = db.query(DataSource).filter(DataSource.id == ds_id).first()
    if not ds:
        raise HTTPException(404, "数据源不存在")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(ds, k, v)
    db.commit()
    db.refresh(ds)
    return ds


@router.delete("/{ds_id}", response_model=ActionResponse)
def delete_datasource(ds_id: int, db: Session = Depends(get_db)):
    ds = db.query(DataSource).filter(DataSource.id == ds_id).first()
    if not ds:
        raise HTTPException(404, "数据源不存在")
    db.delete(ds)
    db.commit()
    return ActionResponse(success=True, message="删除成功")


@router.post("/{ds_id}/test", response_model=ActionResponse)
def test_datasource_connection(ds_id: int, db: Session = Depends(get_db)):
    """测试数据源连通性"""
    ds = db.query(DataSource).filter(DataSource.id == ds_id).first()
    if not ds:
        raise HTTPException(404, "数据源不存在")
    try:
        from app.adapters.data_adapter import DataAdapter
        adapter = DataAdapter(ds)
        result = adapter.test_connection()
        return ActionResponse(success=True, message="连接成功", data=result)
    except Exception as e:
        return ActionResponse(success=False, message=f"连接失败: {str(e)}")
