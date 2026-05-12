from __future__ import annotations

from collections.abc import Sequence

from app.config import settings
from app.services.embedding_service import generate_embeddings


COLLECTION_NAME = "smart_study_materials"

_client = None
_collection = None


def get_client():
    global _client

    if _client is None:
        import chromadb

        _client = chromadb.PersistentClient(path=settings.chroma_db_dir)

    return _client


def get_collection():
    global _collection

    if _collection is None:
        _collection = get_client().get_or_create_collection(name=COLLECTION_NAME)

    return _collection


def add_material_chunks(
    *,
    material_id: int,
    title: str,
    chunks: Sequence[dict[str, int | str]],
) -> list[dict[str, str]]:
    if not chunks:
        return []

    collection = get_collection()
    documents = [str(chunk["text"]) for chunk in chunks]
    embeddings = generate_embeddings(documents)
    ids = [f"material-{material_id}-chunk-{chunk['chunk_id']}" for chunk in chunks]
    metadatas = [
        {
            "material_id": material_id,
            "chunk_id": int(chunk["chunk_id"]),
            "chunk_index": int(chunk["chunk_index"]),
            "title": title,
        }
        for chunk in chunks
    ]

    collection.add(
        ids=ids,
        documents=documents,
        embeddings=embeddings,
        metadatas=metadatas,
    )

    return [
        {
            "chunk_id": str(chunk["chunk_id"]),
            "document_id": document_id,
            "collection_name": COLLECTION_NAME,
        }
        for chunk, document_id in zip(chunks, ids, strict=True)
    ]


def delete_material_vectors(material_id: int) -> None:
    collection = get_collection()
    collection.delete(where={"material_id": material_id})


def search_material_chunks(query: str, material_id: int | None = None, top_k: int = 4) -> list[dict]:
    collection = get_collection()
    query_embedding = generate_embeddings([query])[0]

    where = {"material_id": material_id} if material_id is not None else None
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=top_k,
        where=where,
        include=["documents", "metadatas", "distances"],
    )

    documents = results.get("documents", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]
    distances = results.get("distances", [[]])[0]
    ids = results.get("ids", [[]])[0]

    matches: list[dict] = []

    for document_id, document, metadata, distance in zip(ids, documents, metadatas, distances, strict=False):
        matches.append(
            {
                "document_id": document_id,
                "chunk_text": document,
                "chunk_index": metadata.get("chunk_index") if metadata else None,
                "distance": distance,
                "metadata": metadata or {},
            }
        )

    return matches
