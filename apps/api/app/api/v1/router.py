from fastapi import APIRouter

from app.api.v1.endpoints.health import router as health_router
from app.api.v1.endpoints.chat import router as chat_router
from app.api.v1.endpoints.auth import router as auth_router
from app.api.v1.endpoints.faqs import router as faq_router
from app.api.v1.endpoints.feedback import router as feedback_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(chat_router)
api_router.include_router(auth_router)
api_router.include_router(faq_router)
api_router.include_router(feedback_router)
