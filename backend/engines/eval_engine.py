import logging
from engines.lab_engine import LabEngine

logger = logging.getLogger("devlab.eval_engine")

class EvalEngine:
    def __init__(self, lab_engine: LabEngine):
        self.lab = lab_engine

    async def run_checks(self, checks: list[dict], container_ids: dict, network_name: str) -> dict:
        results = []
        for check in checks:
            result = await self._run_single_check(check, container_ids)
            results.append(result)
            logger.info(f"  Check '{check['name']}': {'✅' if result['passed'] else '❌'} {result['message']}")
        passed_count = sum(1 for r in results if r["passed"])
        total = len(results)
        return {
            "passed": passed_count == total,
            "score": int((passed_count / total) * 100) if total else 0,
            "passed_count": passed_count,
            "total_checks": total,
            "results": results,
        }

    async def _run_single_check(self, check: dict, container_ids: dict) -> dict:
        name = check.get("name", "unnamed")
        try:
            t = check.get("type")
            if   t == "container_healthy":  passed, msg = await self._healthy(check, container_ids)
            elif t == "exec":               passed, msg = await self._exec(check, container_ids)
            elif t == "log_contains":       passed, msg = await self._log_has(check, container_ids, True)
            elif t == "log_not_contains":   passed, msg = await self._log_has(check, container_ids, False)
            elif t == "file_exists":        passed, msg = await self._file(check, container_ids)
            else: passed, msg = False, f"Unknown check type: {t}"
        except Exception as e:
            passed, msg = False, f"Check error: {e}"
        return {"check": name, "passed": passed, "message": msg}

    async def _healthy(self, check, cids):
        svc = check["service"]
        if svc not in cids: return False, f"Service '{svc}' not found"
        s = await self.lab.get_status({svc: cids[svc]})
        ok = s.get(svc) == "running"
        return ok, f"Container '{svc}' is {'running ✓' if ok else s.get(svc)}"

    async def _exec(self, check, cids):
        svc = check["service"]
        if svc not in cids: return False, f"Service '{svc}' not found"
        code, out = await self.lab.exec_in_container(cids[svc], check["command"])
        exp = check.get("expected_exit_code", 0)
        if code != exp: return False, f"Exit {code} (expected {exp})"
        if check.get("output_contains") and check["output_contains"] not in out:
            return False, f"Output missing: '{check['output_contains']}'"
        if check.get("output_not_contains") and check["output_not_contains"] in out:
            return False, f"Output should NOT contain: '{check['output_not_contains']}'"
        return True, check.get("success_message", "Command check passed ✓")

    async def _log_has(self, check, cids, should_contain: bool):
        svc = check["service"]
        if svc not in cids: return False, f"Service '{svc}' not found"
        logs = await self.lab.get_logs(cids[svc], tail=200)
        key = "contains" if should_contain else "not_contains"
        needle = check[key]
        found = needle in logs
        if should_contain:
            return found, f"Log {'has' if found else 'missing'} '{needle}'"
        return not found, f"Error '{needle}' {'still present' if found else 'gone ✓'}"

    async def _file(self, check, cids):
        svc = check["service"]
        if svc not in cids: return False, f"Service '{svc}' not found"
        code, _ = await self.lab.exec_in_container(cids[svc], f"test -f {check['path']}")
        return code == 0, f"File '{check['path']}' {'exists ✓' if code == 0 else 'not found'}"
