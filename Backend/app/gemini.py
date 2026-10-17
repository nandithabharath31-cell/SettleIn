# gemini.py: talks to Google's Gemini API (used by Ask SettleIn, app/ask.py).
# Needs GEMINI_API_KEY in Backend/.env (free key from https://aistudio.google.com/apikey).
#
# Google renames models every few months, so instead of trusting one fixed name
# we ask Google which "flash" models this key may use, and try them in order
# (GEMINI_MODEL in .env can force a specific model or list).
# Any failure returns None, and Ask SettleIn falls back to quoting the verified tip.

import os
import re

import httpx

API = "https://generativelanguage.googleapis.com/v1beta"
FALLBACK_MODELS = ["gemini-2.5-flash", "gemini-flash-latest", "gemini-2.0-flash"]
_found_models: list[str] | None = None    # remembered after the first lookup


def api_key() -> str:
    return os.getenv("GEMINI_API_KEY", "").strip()


def list_flash_models() -> list[str]:
    """Asks Google which models this key can use for text, keeps the 'flash' ones
    (fast and free-tier friendly), newest version first. Returns [] if the lookup fails."""
    r = httpx.get(f"{API}/models", headers={"x-goog-api-key": api_key()}, params={"pageSize": 200}, timeout=15)
    r.raise_for_status()
    names = []
    for m in r.json().get("models", []):
        name = m["name"].removeprefix("models/")
        if "generateContent" not in m.get("supportedGenerationMethods", []):
            continue
        if "flash" not in name or any(bad in name for bad in ("image", "tts", "audio", "live", "embedding", "thinking")):
            continue
        names.append(name)

    def rank(name: str):
        # newest version first ("2.5" > "2.0"); stable before "preview"/"exp"; full before "lite"
        version = [int(x) for x in re.findall(r"(\d+)\.(\d+)", name)[0]] if re.search(r"\d+\.\d+", name) else [0, 0]
        return (-version[0], -version[1], "preview" in name or "exp" in name, "lite" in name, len(name))

    return sorted(names, key=rank)


def candidate_models() -> list[str]:
    """Models to try, in order: GEMINI_MODEL from .env if set, else the ones Google lists."""
    global _found_models
    forced = os.getenv("GEMINI_MODEL", "").strip()
    if forced:
        return [m.strip() for m in forced.split(",") if m.strip()]
    if _found_models is None:
        try:
            _found_models = list_flash_models()[:4] or FALLBACK_MODELS
        except Exception:
            _found_models = FALLBACK_MODELS
    return _found_models


def generate(prompt: str) -> tuple[str | None, str]:
    """Sends the prompt to Gemini. Returns (reply text, model used) or (None, reason).
    Tries the next model when one is retired (404) or busy (429/503)."""
    if not api_key():
        return None, "no GEMINI_API_KEY"
    reason = "no model answered"
    for model in candidate_models():
        try:
            r = httpx.post(
                f"{API}/models/{model}:generateContent",
                headers={"x-goog-api-key": api_key()},   # key in a header, not in the URL
                json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    # low temperature = stick closely to the sources; room for "thinking" models
                    "generationConfig": {"temperature": 0.2, "maxOutputTokens": 1024},
                },
                timeout=25,
            )
            if r.status_code != 200:
                reason = f"{model}: HTTP {r.status_code} {r.text[:150]}"
                continue
            candidate = r.json().get("candidates", [{}])[0]
            text = "".join(p.get("text", "") for p in candidate.get("content", {}).get("parts", [])).strip()
            if text:
                return text, model
            reason = f"{model}: empty reply ({candidate.get('finishReason')})"
        except Exception as err:   # network problem, timeout...
            reason = f"{model}: {type(err).__name__}"
    print(f"Gemini not used, falling back to quoting tips. Reason: {reason}", flush=True)
    return None, reason
