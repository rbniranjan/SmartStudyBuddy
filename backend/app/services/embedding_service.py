from app.config import settings


_embedding_model = None


def get_embedding_model():
    global _embedding_model

    if _embedding_model is None:
        from sentence_transformers import SentenceTransformer

        _embedding_model = SentenceTransformer(settings.embedding_model_name)

    return _embedding_model


def generate_embeddings(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []

    try:
        model = get_embedding_model()
        return model.encode(texts, convert_to_numpy=True).tolist()
    except Exception as exc:
        raise RuntimeError(f"Failed to generate embeddings: {exc}") from exc
