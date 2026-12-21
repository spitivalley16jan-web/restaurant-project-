"""FastAPI entry point for the shared Savora Food Delivery Marketplace API."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import SessionLocal, sync_schema
from app.routers import (
    admin_router,
    auth_router,
    cart_router,
    catalog_router,
    delivery_router,
    order_router,
    restaurant_router,
    user_router,
)
from app.seed import seed_database

UPLOADS_DIR = Path(__file__).resolve().parent.parent / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
HUB_HTML_PATH = Path(__file__).resolve().parent.parent.parent.parent / "portal-hub.html"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Synchronize PostgreSQL schema and seed marketplace data on startup."""
    sync_schema()
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Savora Multi-Restaurant Food Delivery API",
    description=(
        "Shared PostgreSQL + FastAPI backend powering the Customer Portal, "
        "Admin Portal, Restaurant Partner Portal, and Delivery Partner Portal."
    ),
    version="1.3.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

app.include_router(auth_router.router)
app.include_router(user_router.router)
app.include_router(catalog_router.router)
app.include_router(cart_router.router)
app.include_router(order_router.router)
app.include_router(admin_router.router)
app.include_router(restaurant_router.router)
app.include_router(delivery_router.router)


@app.get("/", response_class=HTMLResponse, include_in_schema=False)
@app.get("/hub", response_class=HTMLResponse, include_in_schema=False)
def portal_hub():
    """Serve the unified 4-portal launch & split-view hub."""
    if HUB_HTML_PATH.exists():
        return HTMLResponse(content=HUB_HTML_PATH.read_text(encoding="utf-8"))
    return HTMLResponse(content="<h1>Savora Marketplace API</h1><p>Visit /docs for Swagger UI.</p>")


@app.get("/api/health", tags=["Health"])
def health_check():
    """Simple health check endpoint."""
    return {"status": "ok", "service": "savora-marketplace-api"}
