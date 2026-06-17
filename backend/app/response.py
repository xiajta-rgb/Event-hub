"""统一响应模型与工具

设计目标：
- 所有 API 返回统一结构 {code, message, data}
- 业务异常通过 BizError 抛出，由全局异常处理器统一捕获
- 分页响应统一通过 PaginatedData 包装
"""
from typing import Any, Generic, List, Optional, TypeVar
from pydantic import BaseModel, Field

T = TypeVar("T")


class ApiResponse(BaseModel):
    """统一响应格式"""
    code: int = Field(default=0, description="0=成功, 非0=业务错误码")
    message: str = Field(default="ok")
    data: Optional[Any] = None

    @classmethod
    def ok(cls, data: Any = None, message: str = "ok") -> "ApiResponse":
        return cls(code=0, message=message, data=data)

    @classmethod
    def fail(cls, message: str, code: int = 1, data: Any = None) -> "ApiResponse":
        return cls(code=code, message=message, data=data)


class PageMeta(BaseModel):
    """分页元信息"""
    page: int = 1
    page_size: int = 20
    total: int = 0
    total_pages: int = 0


class PaginatedData(BaseModel, Generic[T]):
    """分页数据包装"""
    items: List[T]
    meta: PageMeta


def build_page(items: List[Any], total: int, page: int, page_size: int) -> dict:
    """构造分页响应数据"""
    total_pages = (total + page_size - 1) // page_size if page_size > 0 else 0
    return {
        "items": items,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": total_pages,
        },
    }


class BizError(Exception):
    """业务异常 - 用于在业务逻辑中抛出可预期的错误"""

    def __init__(self, message: str, code: int = 1, status_code: int = 400, data: Any = None):
        self.message = message
        self.code = code
        self.status_code = status_code
        self.data = data
        super().__init__(message)


class NotFoundError(BizError):
    """资源不存在"""

    def __init__(self, resource: str = "资源", data: Any = None):
        super().__init__(message=f"{resource}不存在", code=4040, status_code=404, data=data)


class ValidationError(BizError):
    """参数校验失败"""

    def __init__(self, message: str = "参数校验失败", data: Any = None):
        super().__init__(message=message, code=4000, status_code=422, data=data)


class ConflictError(BizError):
    """资源冲突"""

    def __init__(self, message: str = "资源已存在", data: Any = None):
        super().__init__(message=message, code=4090, status_code=409, data=data)
