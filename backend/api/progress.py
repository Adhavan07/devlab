from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from db import get_db
from models import ScenarioProgress

router = APIRouter()

@router.get("/progress/{user_id}")
async def get_progress(user_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ScenarioProgress).where(ScenarioProgress.user_id == user_id))
    records = result.scalars().all()
    return {
        "user_id": user_id,
        "total_completed": sum(1 for r in records if r.completed),
        "scenarios": [
            {"scenario_id": r.scenario_id, "completed": r.completed,
             "attempts": r.attempts, "hints_used": r.hints_used}
            for r in records
        ],
    }
