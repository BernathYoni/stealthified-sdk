"""Official zero-dependency Python SDK for Stealthified (https://stealthified.com).

Supports:
  - POST /v1/humanize ($0.28 / 1,000 input words) — rewrite text + optional live GPTZero headers
  - POST /v1/detect   ($0.02 / 1,000 input words) — standalone GPTZero JSON probability report
"""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Any, Dict, Optional


class StealthifiedError(RuntimeError):
    """Raised when the Stealthified API returns a non-2xx status code."""

    def __init__(self, message: str, status: int, body: str = "") -> None:
        super().__init__(message)
        self.status = status
        self.body = body


@dataclass(frozen=True)
class GptZeroScore:
    human_score: Optional[float]
    ai_score: Optional[float]
    mixed_score: Optional[float]
    verdict: Optional[str]


@dataclass(frozen=True)
class HumanizeResult:
    text: str
    gptzero: Optional[GptZeroScore]


def _parse_float(value: Optional[str]) -> Optional[float]:
    if value is None or value == "":
        return None
    try:
        return float(value)
    except ValueError:
        return None


class StealthifiedClient:
    """Zero-dependency client for Stealthified's AI Humanizer and GPTZero Detection API."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        base_url: str = "https://stealthified.com",
        timeout: float = 60.0,
    ) -> None:
        resolved = (api_key or os.environ.get("STEALTHIFIED_API_KEY") or "").strip()
        if not resolved:
            raise ValueError(
                "StealthifiedClient requires an api_key argument or STEALTHIFIED_API_KEY environment variable."
            )
        self.api_key = resolved
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    def humanize(self, text: str, *, detect: bool = True) -> HumanizeResult:
        """Humanize AI-generated prose (20-2,500 words) with optional live GPTZero verification."""
        if not isinstance(text, str) or not text.strip():
            raise ValueError("text must be a non-empty string")

        body_bytes, headers = self._post("/v1/humanize", {"text": text, "detect": detect})
        rewritten = body_bytes.decode("utf-8")

        human_score = _parse_float(headers.get("X-Humanize-Human-Score"))
        ai_score = _parse_float(headers.get("X-Humanize-AI-Score"))
        mixed_score = _parse_float(headers.get("X-Humanize-Mixed-Score"))
        verdict = headers.get("X-Humanize-AI-Detection")

        gptzero: Optional[GptZeroScore] = None
        if any(v is not None for v in (human_score, ai_score, mixed_score, verdict)):
            gptzero = GptZeroScore(
                human_score=human_score,
                ai_score=ai_score,
                mixed_score=mixed_score,
                verdict=verdict,
            )
        return HumanizeResult(text=rewritten, gptzero=gptzero)

    def detect(self, text: str) -> Dict[str, Any]:
        """Run a standalone GPTZero AI detection scan (25-2,500 words)."""
        if not isinstance(text, str) or not text.strip():
            raise ValueError("text must be a non-empty string")

        body_bytes, _ = self._post("/v1/detect", {"text": text})
        return json.loads(body_bytes.decode("utf-8"))

    def _post(self, path: str, payload: Dict[str, Any]) -> tuple[bytes, Any]:
        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            f"{self.base_url}{path}",
            data=data,
            method="POST",
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
                "User-Agent": "stealthified-python-sdk/1.0.0",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                return resp.read(), resp.headers
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", errors="replace")
            raise StealthifiedError(
                f"Stealthified {path} failed with HTTP {exc.code}",
                status=exc.code,
                body=err_body,
            ) from exc
