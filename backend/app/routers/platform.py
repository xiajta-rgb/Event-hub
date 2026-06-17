from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import PlatformModule, SampleBotTemplate, FeishuUser
from app.schemas import ActionResponse

router = APIRouter(prefix="/api/platform", tags=["中台模块管理"])


@router.get("/modules", response_model=List[dict])
def list_modules(db: Session = Depends(get_db)):
    """获取所有中台模块"""
    modules = db.query(PlatformModule).filter(PlatformModule.is_active == True).order_by(PlatformModule.sort_order).all()
    return [
        {
            "id": m.id,
            "name": m.name,
            "code": m.code,
            "icon": m.icon,
            "color": m.color,
            "description": m.description,
            "fields": m.fields,
        }
        for m in modules
    ]


@router.get("/modules/{code}", response_model=dict)
def get_module(code: str, db: Session = Depends(get_db)):
    """获取单个模块详情"""
    module = db.query(PlatformModule).filter(PlatformModule.code == code).first()
    if not module:
        raise HTTPException(404, "模块不存在")
    return {
        "id": module.id,
        "name": module.name,
        "code": module.code,
        "icon": module.icon,
        "color": module.color,
        "description": module.description,
        "fields": module.fields,
    }


@router.get("/templates", response_model=List[dict])
def list_templates(db: Session = Depends(get_db)):
    """获取示例Bot模板列表"""
    templates = db.query(SampleBotTemplate).filter(SampleBotTemplate.is_active == True).order_by(SampleBotTemplate.sort_order).all()
    return [
        {
            "id": t.id,
            "name": t.name,
            "description": t.description,
            "platform_module": t.platform_module,
            "default_schedule": t.default_schedule,
            "default_fields": t.default_fields,
            "default_conditions": t.default_conditions,
            "message_template": t.message_template,
        }
        for t in templates
    ]


@router.get("/templates/{template_id}", response_model=dict)
def get_template(template_id: int, db: Session = Depends(get_db)):
    """获取示例模板详情"""
    template = db.query(SampleBotTemplate).filter(SampleBotTemplate.id == template_id).first()
    if not template:
        raise HTTPException(404, "模板不存在")
    return {
        "id": template.id,
        "name": template.name,
        "description": template.description,
        "platform_module": template.platform_module,
        "default_schedule": template.default_schedule,
        "default_fields": template.default_fields,
        "default_conditions": template.default_conditions,
        "message_template": template.message_template,
    }


@router.get("/feishu/users", response_model=List[dict])
def list_feishu_users(keyword: str = None, db: Session = Depends(get_db)):
    """获取飞书用户列表（用于选择通知接收人）"""
    q = db.query(FeishuUser).filter(FeishuUser.is_active == True)
    if keyword:
        q = q.filter(FeishuUser.name.contains(keyword))
    users = q.order_by(FeishuUser.name).limit(50).all()
    return [
        {
            "id": u.feishu_user_id,
            "name": u.name,
            "en_name": u.en_name,
            "email": u.email,
            "avatar": u.avatar_url,
            "department": u.department,
            "job_title": u.job_title,
        }
        for u in users
    ]


@router.post("/feishu/sync-users", response_model=ActionResponse)
def sync_feishu_users(db: Session = Depends(get_db)):
    """同步飞书用户列表（调用飞书CLI）"""
    try:
        import subprocess
        import json
        from datetime import datetime
        
        # 调用飞书CLI获取用户列表
        result = subprocess.run(
            ["lark-cli", "user", "list", "--json"],
            capture_output=True,
            text=True,
            timeout=30
        )
        
        if result.returncode != 0:
            # 如果CLI不可用，添加一些模拟数据
            mock_users = [
                {"feishu_user_id": "ou_001", "name": "张小明", "en_name": "Xiaoming", "email": "zhangxm@example.com", "department": "运营部", "job_title": "运营经理"},
                {"feishu_user_id": "ou_002", "name": "李小红", "en_name": "Xiaohong", "email": "lixh@example.com", "department": "产品部", "job_title": "产品经理"},
                {"feishu_user_id": "ou_003", "name": "王大伟", "en_name": "Dawei", "email": "wangdw@example.com", "department": "技术部", "job_title": "开发工程师"},
                {"feishu_user_id": "ou_004", "name": "赵丽华", "en_name": "Lihua", "email": "zhaolh@example.com", "department": "设计部", "job_title": "UI设计师"},
                {"feishu_user_id": "ou_005", "name": "孙志强", "en_name": "Zhiqiang", "email": "sunzq@example.com", "department": "生产部", "job_title": "生产主管"},
            ]
            
            for u in mock_users:
                existing = db.query(FeishuUser).filter(FeishuUser.feishu_user_id == u["feishu_user_id"]).first()
                if existing:
                    existing.name = u["name"]
                    existing.en_name = u["en_name"]
                    existing.email = u["email"]
                    existing.department = u["department"]
                    existing.job_title = u["job_title"]
                    existing.last_sync_at = datetime.now()
                else:
                    db.add(FeishuUser(**u, last_sync_at=datetime.now()))
            db.commit()
            
            return ActionResponse(success=True, message=f"已同步 {len(mock_users)} 个飞书用户（模拟数据）")
        
        data = json.loads(result.stdout)
        users = data.get("data", {}).get("users", [])
        
        for u in users:
            existing = db.query(FeishuUser).filter(FeishuUser.feishu_user_id == u.get("open_id")).first()
            if existing:
                existing.name = u.get("name")
                existing.en_name = u.get("en_name")
                existing.email = u.get("email")
                existing.mobile = u.get("mobile")
                existing.avatar_url = u.get("avatar_url")
                existing.department = u.get("department_ids")
                existing.job_title = u.get("job_title")
                existing.last_sync_at = datetime.now()
            else:
                db.add(FeishuUser(
                    feishu_user_id=u.get("open_id"),
                    name=u.get("name"),
                    en_name=u.get("en_name"),
                    email=u.get("email"),
                    mobile=u.get("mobile"),
                    avatar_url=u.get("avatar_url"),
                    department=u.get("department_ids"),
                    job_title=u.get("job_title"),
                    last_sync_at=datetime.now()
                ))
        db.commit()
        
        return ActionResponse(success=True, message=f"已同步 {len(users)} 个飞书用户")
    
    except FileNotFoundError:
        return ActionResponse(success=False, message="飞书CLI未配置，请先安装lark-cli")
    except Exception as e:
        return ActionResponse(success=False, message=f"同步失败: {str(e)}")
