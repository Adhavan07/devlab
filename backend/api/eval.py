import logging
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from db import get_db
from engines.eval_engine import EvalEngine
from engines.lab_engine import LabEngine
from engines.scenario_engine import ScenarioEngine
from models import LabSession, ScenarioProgress

router = APIRouter()
logger = logging.getLogger("devlab.api.eval")

@router.post("/eval/{session_id}/check")
async def check_solution(session_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(LabSession).where(LabSession.id == session_id))
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(404, "Session not found")
    if session.status != "running":
        raise HTTPException(400, f"Lab not running (status: {session.status})")
    checks = ScenarioEngine().get_eval_checks(session.scenario_id)
    if not checks:
        raise HTTPException(400, "No eval checks defined")
    eval_result = await EvalEngine(LabEngine()).run_checks(
        checks=checks, container_ids=session.container_ids or {},
        network_name=f"devlab-session-{session_id}")
    pr = await db.execute(select(ScenarioProgress).where(
        ScenarioProgress.user_id == session.user_id,
        ScenarioProgress.scenario_id == session.scenario_id))
    progress = pr.scalar_one_or_none()
    if not progress:
        progress = ScenarioProgress(user_id=session.user_id, scenario_id=session.scenario_id)
        db.add(progress)
    progress.attempts += 1
    progress.last_attempted = datetime.now(timezone.utc)
    if eval_result["passed"]:
        progress.completed = True
    return eval_result
