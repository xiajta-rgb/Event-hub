import os
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    APP_NAME: str = "低代码机器人管理中台"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True

    # Database
    DATABASE_URL: str = "sqlite:///./bot_platform.db"

    # CORS
    CORS_ORIGINS: list[str] = ["http://localhost:6541", "http://127.0.0.1:6541"]

    # Feishu
    FEISHU_APP_ID: str = ""
    FEISHU_APP_SECRET: str = ""
    FEISHU_CLI_PATH: str = "lark-cli"

    # Scheduler
    SCHEDULER_TIMEZONE: str = "Asia/Shanghai"

    # Security
    API_TOKEN: str = ""

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


@lru_cache()
def get_settings() -> Settings:
    return Settings()
