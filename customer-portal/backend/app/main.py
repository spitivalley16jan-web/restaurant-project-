"""FastAPI entry point for the shared Savora Food Delivery Marketplace API."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, RedirectResponse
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

BACKEND_DIR = Path(__file__).resolve().parent.parent
UPLOADS_DIR = BACKEND_DIR / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

# Look for portal-hub.html in parent repo root or container /app
HUB_HTML_PATH = next(
    (
        p
        for p in [
            BACKEND_DIR / "portal-hub.html",
            BACKEND_DIR.parent.parent / "portal-hub.html",
        ]
        if p.exists()
    ),
    None,
)

STATIC_PORTALS_DIR = BACKEND_DIR / "static_portals"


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
    allow_origin_regex=settings.CORS_ORIGIN_REGEX or None,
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
    if HUB_HTML_PATH and HUB_HTML_PATH.exists():
        return HTMLResponse(content=HUB_HTML_PATH.read_text(encoding="utf-8"))
    return HTMLResponse(content="<h1>Savora Marketplace API</h1><p>Visit /docs for Swagger UI.</p>")


@app.get("/api/health", tags=["Health"])
def health_check():
    """Simple health check endpoint."""
    return {"status": "ok", "service": "savora-marketplace-api"}


def _serve_spa_file(portal_name: str, full_path: str = ""):
    portal_dir = (STATIC_PORTALS_DIR / portal_name).resolve()
    index_file = portal_dir / "index.html"
    if not index_file.exists():
        raise HTTPException(status_code=404, detail=f"{portal_name} portal build not found.")

    if full_path:
        candidate = (portal_dir / full_path).resolve()
        if str(candidate).startswith(str(portal_dir)) and candidate.is_file():
            return FileResponse(candidate)

    return FileResponse(index_file)


for _portal in ("customer", "admin", "restaurant", "delivery"):
    def _make_redirect(p: str):
        async def _redirect():
            return RedirectResponse(url=f"/{p}/")
        return _redirect

    def _make_handler(p: str):
        async def _handler(full_path: str = ""):
            return _serve_spa_file(p, full_path)
        return _handler

    app.add_api_route(f"/{_portal}", _make_redirect(_portal), methods=["GET"], include_in_schema=False)
    app.add_api_route(f"/{_portal}/", _make_handler(_portal), methods=["GET"], include_in_schema=False)
    app.add_api_route(
        f"/{_portal}/{{full_path:path}}", _make_handler(_portal), methods=["GET"], include_in_schema=False
    )
