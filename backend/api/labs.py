import logging
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from db import get_db
from engines.lab_engine import LabEngine
from engines.scenario_engine import ScenarioEngine
from models import LabSession

router = APIRouter()
logger = logging.getLogger("devlab.api.labs")

class StartLabRequest(BaseModel):
    scenario_id: str
    user_id: str = "anonymous"

@router.post("/labs/start")
async def start_lab(req: StartLabRequest, db: AsyncSession = Depends(get_db)):
    scenario_engine = ScenarioEngine()
    lab_engine = LabEngine()
    scenario = scenario_engine.get_scenario(req.scenario_id)
    if not scenario:
        raise HTTPException(404, f"Scenario '{req.scenario_id}' not found")
    lab_config = scenario.get("lab", {})
    if not lab_config.get("services"):
        raise HTTPException(400, "Scenario has no lab services defined")
    session = LabSession(user_id=req.user_id, scenario_id=req.scenario_id, status="starting")
    db.add(session)
    await db.flush()
    session_id = session.id
    try:
        result = await lab_engine.start_lab(session_id, lab_config)
        session.container_ids = result["container_ids"]
        session.network_id = result["network_id"]
        session.status = "running"
        return {"session_id": session_id, "scenario_id": req.scenario_id,
                "status": "running", "services": {n: "running" for n in result["container_ids"]}}
    except Exception as e:
        session.status = "failed"
        raise HTTPException(500, f"Failed to start lab: {e}")

@router.delete("/labs/{session_id}")
async def stop_lab(session_id: str, db: AsyncSession = Depends(get_db)):
    session = await _get_session(session_id, db)
    await LabEngine().stop_lab(session_id, session.container_ids or {}, f"devlab-session-{session_id}")
    session.status = "stopped"
    session.stopped_at = datetime.now(timezone.utc)
    return {"status": "stopped", "session_id": session_id}

@router.post("/labs/{session_id}/reset")
async def reset_lab(session_id: str, db: AsyncSession = Depends(get_db)):
    session = await _get_session(session_id, db)
    scenario = ScenarioEngine().get_scenario(session.scenario_id)
    if not scenario:
        raise HTTPException(404, "Scenario not found")
    result = await LabEngine().reset_lab(session_id, session.container_ids or {},
                                         f"devlab-session-{session_id}", scenario.get("lab", {}))
    session.container_ids = result["container_ids"]
    session.status = "running"
    return {"status": "reset", "session_id": session_id}

@router.get("/labs/{session_id}/status")
async def lab_status(session_id: str, db: AsyncSession = Depends(get_db)):
    session = await _get_session(session_id, db)
    statuses = await LabEngine().get_status(session.container_ids or {})
    return {"session_id": session_id, "services": statuses}

@router.get("/labs/{session_id}/logs/{service}")
async def lab_logs(session_id: str, service: str, tail: int = 100, db: AsyncSession = Depends(get_db)):
    session = await _get_session(session_id, db)
    container_ids = session.container_ids or {}
    if service not in container_ids:
        raise HTTPException(404, f"Service '{service}' not in this lab")
    logs = await LabEngine().get_logs(container_ids[service], tail=tail)
    return {"service": service, "logs": logs}

async def _get_session(session_id: str, db: AsyncSession) -> LabSession:
    result = await db.execute(select(LabSession).where(LabSession.id == session_id))
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(404, f"Session '{session_id}' not found")
    return session
