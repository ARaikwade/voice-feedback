from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Settings from environment variables, falling back to apps/api/.env."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/voice_feedback"

    # Any S3-compatible storage. The defaults are the storage container in docker-compose.yml.
    s3_endpoint_url: str = "http://localhost:9090"
    s3_bucket: str = "feedback-audio"
    s3_access_key_id: str = "local"
    s3_secret_access_key: str = "local"

    # For speech-to-text. Without it, the worker leaves recordings waiting.
    sarvam_api_key: str = ""

    # Feedback requests allowed in each 10 minutes. Customers on a shop's Wi-Fi or on
    # the same mobile network can share an IP address, so do not set that one too low.
    rate_limit_per_qr_code: int = 30
    rate_limit_per_ip: int = 20


settings = Settings()
