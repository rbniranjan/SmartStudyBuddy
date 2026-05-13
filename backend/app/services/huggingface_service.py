from __future__ import annotations

from dataclasses import dataclass

from openai import OpenAI

from app.config import settings


REQUEST_TIMEOUT_SECONDS = 45

_client: OpenAI | None = None


@dataclass
class HuggingFaceResult:
    answer: str
    model_name: str
    used_fallback: bool = False


def generate_answer(prompt: str) -> HuggingFaceResult:
    model_name = settings.huggingface_model_id

    if not settings.huggingface_api_key:
        return HuggingFaceResult(
            answer=(
                "I could not reach the AI model because the Hugging Face API key is missing. "
                "The study material was retrieved successfully, so you can review the source "
                "chunks below and add `HUGGINGFACE_API_KEY` in the backend `.env` to enable AI answers."
            ),
            model_name=f"{model_name} (fallback)",
            used_fallback=True,
        )

    try:
        completion = get_client().chat.completions.create(
            model=model_name,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are Smart Study Buddy, a helpful tutor. Answer clearly, simply, "
                        "and only with the provided study context when possible."
                    ),
                },
                {
                    "role": "user",
                    "content": prompt,
                },
            ],
            temperature=0.3,
            max_tokens=280,
            timeout=REQUEST_TIMEOUT_SECONDS,
        )

        answer = (completion.choices[0].message.content or "").strip()

        if not answer:
            raise ValueError("The Hugging Face router response did not contain generated text.")

        return HuggingFaceResult(answer=answer, model_name=model_name)
    except Exception as exc:
        return HuggingFaceResult(
            answer=(
                "I could not generate a live AI explanation right now because the Hugging Face "
                f"request failed. You can still review the retrieved study chunks below. Error: {exc}"
            ),
            model_name=f"{model_name} (fallback)",
            used_fallback=True,
        )


def get_client() -> OpenAI:
    global _client

    if _client is None:
        _client = OpenAI(
            base_url=settings.huggingface_api_base_url,
            api_key=settings.huggingface_api_key,
        )

    return _client
