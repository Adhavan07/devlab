from typing import Optional
from fastapi import APIRouter, HTTPException
from engines.scenario_engine import ScenarioEngine

router = APIRouter()

@router.get("/scenarios")
async def list_scenarios(track: Optional[str] = None):
    engine = ScenarioEngine()
    return {"scenarios": engine.list_scenarios(track=track)}

@router.get("/scenarios/{track}/{slug}")
async def get_scenario(track: str, slug: str):
    engine = ScenarioEngine()
    scenario = engine.get_scenario(f"{track}/{slug}")
    if not scenario:
        raise HTTPException(404, f"Scenario '{track}/{slug}' not found")
    return scenario
