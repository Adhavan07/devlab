"""
DevLab Backend — FastAPI Application
Entry point: all routers, middleware, startup/shutdown hooks.
"""
from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from api import labs, scenarios, eval as eval_router, progress, health
from db import init_db, engine, SessionLocal
from engines.lab_engine import LabEngine

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("devlab")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown logic."""
    logger.info("🚀 DevLab backend starting up...")
    await init_db()
    await _seed_default_user()
    # Clean up any orphaned lab containers from previous run
    engine_lab = LabEngine()
    await engine_lab.cleanup_orphaned_labs()
    logger.info("✅ Database ready. Lab engine online.")
    yield
    logger.info("🛑 DevLab backend shutting down...")


app = FastAPI(
    title="DevLab API",
    description="Local DevOps/MLOps/AIOps lab platform backend",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

# ── CORS (dev: allow all; prod: lock to your domain) ──────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────
app.include_router(health.router)
app.include_router(labs.router,      prefix="/api", tags=["Labs"])
app.include_router(scenarios.router, prefix="/api", tags=["Scenarios"])
app.include_router(eval_router.router, prefix="/api", tags=["Evaluation"])
app.include_router(progress.router,  prefix="/api", tags=["Progress"])


async def _seed_default_user():
    """Insert the anonymous user if it doesn't exist yet."""
    from models import User  # noqa: import here to avoid circular
    from sqlalchemy import select
    async with SessionLocal() as session:
        result = await session.execute(select(User).where(User.id == "anonymous"))
        if result.scalar_one_or_none() is None:
            session.add(User(id="anonymous", username="anonymous"))
            await session.commit()
            logger.info("Seeded anonymous user")
