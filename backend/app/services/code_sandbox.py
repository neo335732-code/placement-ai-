import time
from typing import Any
import httpx

from app.core.config import get_settings


PISTON_RUNTIMES = {
    "python": {"language": "python", "version": "3.10.0", "filename": "main.py"},
    "javascript": {"language": "javascript", "version": "18.15.0", "filename": "main.js"},
    "java": {"language": "java", "version": "15.0.2", "filename": "Main.java"},
    "c": {"language": "c", "version": "10.2.0", "filename": "main.c"},
}

JUDGE0_LANGUAGE_IDS = {
    "c": 50,
    "java": 62,
    "javascript": 63,
    "python": 71,
}


class SandboxExecutionError(RuntimeError):
    """Raised when the external sandboxed code execution provider is unconfigured or unreachable."""


class CodeSandboxService:
    """Executes user-submitted code strictly via external sandbox providers (Piston or Judge0).
    Never executes untrusted code locally in the FastAPI application server process.
    """

    def __init__(self):
        self.settings = get_settings()

    def status(self) -> dict[str, Any]:
        provider = self.settings.code_sandbox_provider
        configured = (
            (provider == "piston" and bool(self.settings.piston_api_url))
            or (provider == "judge0" and bool(self.settings.judge0_api_url))
        )
        return {
            "provider": provider,
            "configured": configured,
            "endpoint_set": bool(
                self.settings.piston_api_url
                if provider == "piston"
                else self.settings.judge0_api_url
            ),
        }

    async def execute_against_test_cases(
        self,
        language: str,
        source_code: str,
        test_cases: list[dict[str, Any]],
    ) -> dict[str, Any]:
        provider = self.settings.code_sandbox_provider
        if provider == "disabled":
            raise SandboxExecutionError(
                "Sandboxed code execution is disabled (`CODE_SANDBOX_PROVIDER=disabled`). "
                "Configure `CODE_SANDBOX_PROVIDER=piston` or `judge0` in `.env`."
            )

        results: list[dict[str, Any]] = []
        total_ms = 0.0
        passed_count = 0

        for idx, tc in enumerate(test_cases, start=1):
            stdin_data = str(tc.get("input", ""))
            expected = str(tc.get("expected_output", "")).strip()
            t0 = time.perf_counter()

            if provider == "piston":
                run_out = await self._run_piston(language, source_code, stdin_data)
            elif provider == "judge0":
                run_out = await self._run_judge0(language, source_code, stdin_data)
            else:
                raise SandboxExecutionError(f"Unsupported CODE_SANDBOX_PROVIDER: {provider}")

            elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)
            total_ms += elapsed_ms
            actual = run_out["stdout"].strip()
            stderr = run_out["stderr"].strip()
            passed = (actual == expected) and run_out["exit_code"] == 0 and not stderr
            if passed:
                passed_count += 1

            is_hidden = bool(tc.get("is_hidden", False))
            results.append(
                {
                    "case": idx,
                    "hidden": is_hidden,
                    "passed": passed,
                    "input": "[Hidden]" if is_hidden else stdin_data,
                    "expected": "[Hidden]" if is_hidden else expected,
                    "actual": "[Hidden]" if is_hidden else actual,
                    "stderr": stderr[:400],
                    "time_ms": elapsed_ms,
                }
            )

        overall_status = (
            "passed"
            if passed_count == len(test_cases) and len(test_cases) > 0
            else "failed"
        )
        return {
            "status": overall_status,
            "passed_count": passed_count,
            "total_count": len(test_cases),
            "execution_time_ms": round(total_ms, 1),
            "test_results": results,
            "stdout": results[0]["actual"] if results else "",
            "stderr": next((r["stderr"] for r in results if r["stderr"]), ""),
        }

    async def _run_piston(
        self, language: str, source_code: str, stdin_data: str
    ) -> dict[str, Any]:
        if not self.settings.piston_api_url:
            raise SandboxExecutionError("PISTON_API_URL is not configured.")
        runtime = PISTON_RUNTIMES[language]
        payload = {
            "language": runtime["language"],
            "version": runtime["version"],
            "files": [{"name": runtime["filename"], "content": source_code}],
            "stdin": stdin_data,
            "run_timeout": 4000,
        }
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                resp = await client.post(self.settings.piston_api_url, json=payload)
        except httpx.RequestError as exc:
            raise SandboxExecutionError(
                f"Sandbox provider unreachable ({exc}). Check network access or self-hosted Piston/Judge0 URL."
            ) from exc

        if resp.status_code >= 400:
            raise SandboxExecutionError(
                f"Piston sandbox returned HTTP {resp.status_code}: {resp.text[:300]}"
            )
        data = resp.json()
        compile_out = data.get("compile") or {}
        if compile_out.get("code", 0) != 0:
            return {
                "stdout": compile_out.get("stdout", ""),
                "stderr": compile_out.get("stderr") or compile_out.get("output", "Compile error"),
                "exit_code": compile_out.get("code", 1),
            }
        run_out = data.get("run") or {}
        return {
            "stdout": run_out.get("stdout", ""),
            "stderr": run_out.get("stderr", ""),
            "exit_code": run_out.get("code", 0),
        }

    async def _run_judge0(
        self, language: str, source_code: str, stdin_data: str
    ) -> dict[str, Any]:
        if not self.settings.judge0_api_url:
            raise SandboxExecutionError("JUDGE0_API_URL is not configured.")
        url = f"{self.settings.judge0_api_url.rstrip('/')}/submissions?base64_encoded=false&wait=true"
        headers = {"Content-Type": "application/json"}
        if self.settings.judge0_api_key:
            headers["X-Auth-Token"] = self.settings.judge0_api_key
            headers["X-RapidAPI-Key"] = self.settings.judge0_api_key
        payload = {
            "language_id": JUDGE0_LANGUAGE_IDS[language],
            "source_code": source_code,
            "stdin": stdin_data,
        }
        try:
            async with httpx.AsyncClient(timeout=20) as client:
                resp = await client.post(url, headers=headers, json=payload)
        except httpx.RequestError as exc:
            raise SandboxExecutionError(
                f"Judge0 sandbox unreachable ({exc}). Check JUDGE0_API_URL."
            ) from exc

        if resp.status_code >= 400:
            raise SandboxExecutionError(
                f"Judge0 sandbox returned HTTP {resp.status_code}: {resp.text[:300]}"
            )
        data = resp.json()
        stderr = (
            data.get("compile_output")
            or data.get("stderr")
            or ""
        )
        status_id = (data.get("status") or {}).get("id", 3)
        return {
            "stdout": data.get("stdout") or "",
            "stderr": stderr,
            "exit_code": 0 if status_id == 3 else 1,
        }
