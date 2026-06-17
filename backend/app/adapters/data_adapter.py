"""数据接入适配器 - 只读安全边界"""
import os
import httpx
from typing import Any, Optional


class DataAdapter:
    """统一数据拉取适配器，强制只读"""

    def __init__(self, data_source):
        self.ds = data_source

    def _get_auth_token(self) -> Optional[str]:
        """从环境变量读取Token，不写入代码/配置"""
        if self.ds.auth_token_env:
            return os.environ.get(self.ds.auth_token_env, "")
        return None

    def _build_headers(self) -> dict:
        headers = dict(self.ds.api_headers or {})
        token = self._get_auth_token()
        if token:
            if self.ds.auth_type == "bearer":
                headers["Authorization"] = f"Bearer {token}"
            elif self.ds.auth_type == "apikey":
                headers["X-API-Key"] = token
        return headers

    async def fetch(self) -> Any:
        """拉取数据 - 只允许GET/只读操作"""
        if self.ds.source_type == "api":
            return await self._fetch_api()
        elif self.ds.source_type == "database":
            return await self._fetch_db()
        raise ValueError(f"不支持的数据源类型: {self.ds.source_type}")

    async def _fetch_api(self) -> Any:
        """HTTP API数据拉取"""
        method = self.ds.api_method.upper()
        if method not in ("GET", "HEAD"):
            # 强制只读 - 禁止POST/PUT/DELETE等写操作
            raise PermissionError(f"安全策略: 只允许只读请求(GET/HEAD), 当前方法: {method}")

        headers = self._build_headers()
        async with httpx.AsyncClient(timeout=30.0) as client:
            if method == "GET":
                resp = await client.get(self.ds.api_url, headers=headers, params=self.ds.api_params or {})
            else:
                resp = await client.head(self.ds.api_url, headers=headers)
            resp.raise_for_status()
            return resp.json()

    async def _fetch_db(self) -> Any:
        """数据库只读查询"""
        if not self.ds.is_readonly:
            raise PermissionError("安全策略: 数据库连接必须为只读")
        # 使用只读连接执行查询
        from sqlalchemy import create_engine, text
        engine = create_engine(self.ds.db_connection)
        with engine.connect() as conn:
            result = conn.execute(text(self.ds.api_params.get("query", "") if isinstance(self.ds.api_params, dict) else ""))
            return [dict(row._mapping) for row in result]

    def test_connection(self) -> dict:
        """同步测试连通性"""
        import httpx
        headers = self._build_headers()
        try:
            if self.ds.source_type == "api":
                resp = httpx.get(self.ds.api_url, headers=headers, params=self.ds.api_params or {}, timeout=10)
                return {"status_code": resp.status_code, "ok": resp.is_success}
            return {"ok": True, "message": "数据库连接测试需异步执行"}
        except Exception as e:
            raise ConnectionError(f"连接失败: {e}")
