import logging, os
from pathlib import Path
from typing import Optional
import yaml

logger = logging.getLogger("devlab.scenario_engine")
SCENARIOS_PATH = os.getenv("SCENARIOS_PATH", "/scenarios")

class ScenarioEngine:
    def __init__(self):
        self.root = Path(SCENARIOS_PATH)

    def list_scenarios(self, track: Optional[str] = None) -> list[dict]:
        scenarios = []
        dirs = [self.root / track] if track else [d for d in self.root.iterdir() if d.is_dir()]
        for track_dir in dirs:
            if not track_dir.exists(): continue
            for scenario_dir in sorted(track_dir.iterdir()):
                yaml_file = scenario_dir / "scenario.yaml"
                if not yaml_file.exists(): continue
                try:
                    with open(yaml_file) as f:
                        data = yaml.safe_load(f)
                    scenarios.append({
                        "id": f"{track_dir.name}/{scenario_dir.name}",
                        "track": track_dir.name, "slug": scenario_dir.name,
                        "title": data.get("title", scenario_dir.name),
                        "description": data.get("description", ""),
                        "difficulty": data.get("difficulty", "beginner"),
                        "duration_minutes": data.get("duration_minutes", 30),
                        "tags": data.get("tags", []),
                        "objectives": data.get("objectives", []),
                    })
                except Exception as e:
                    logger.warning(f"Skipping {yaml_file}: {e}")
        return scenarios

    def get_scenario(self, scenario_id: str) -> Optional[dict]:
        yaml_file = self.root / scenario_id / "scenario.yaml"
        if not yaml_file.exists(): return None
        with open(yaml_file) as f:
            data = yaml.safe_load(f)
        data["id"] = scenario_id
        return data

    def get_lab_config(self, scenario_id: str) -> Optional[dict]:
        s = self.get_scenario(scenario_id)
        return s.get("lab", {}) if s else None

    def get_eval_checks(self, scenario_id: str) -> list[dict]:
        s = self.get_scenario(scenario_id)
        return s.get("eval_checks", []) if s else []
