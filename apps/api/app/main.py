from fastapi import FastAPI

from app.routes import demo_requests, feedback, health, qr

app = FastAPI(title="Voice Feedback API")
app.include_router(health.router)
app.include_router(feedback.router)
app.include_router(qr.router)
app.include_router(demo_requests.router)
