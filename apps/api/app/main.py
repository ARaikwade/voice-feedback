from fastapi import FastAPI

from app.routes import demo_requests, health

app = FastAPI(title="Voice Feedback API")
app.include_router(health.router)
app.include_router(demo_requests.router)
