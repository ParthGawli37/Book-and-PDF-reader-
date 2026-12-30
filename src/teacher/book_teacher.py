"""A teacher for one book, built on DocIntel.

DocIntel does the reading, cutting up, indexing, searching and citing, with its
own code unchanged. The classes here are the pieces it asks its host to supply:
where pages come from, where vectors are kept, and which models to use. Here
they are the open book, plain memory, and two small models in the browser.
"""

import re

import numpy as np
import structlog
from docintel.citations.builder import DefaultCitationBuilder
from docintel.core.models import EmbeddedChunk, GenerationChunk, KnowledgeBase, RawDocument, SearchResult, SourceType
from docintel.indexing.indexer import IncrementalIndexer
from docintel.ingestion.chunking.recursive_chunker import RecursiveChunker
from docintel.ingestion.pipeline import IngestionPipeline
from docintel.retrieval._tokenize import tokenize
from docintel.retrieval.hybrid_retriever import HybridRetriever
from docintel.retrieval.sparse_retriever import BM25SparseRetriever

structlog.configure(wrapper_class=structlog.make_filtering_bound_logger(40))

COMMON = set(tokenize(
    "a about an and are as at be book by can could did do does explain for from give had has have he her him his how i "
    "in into is it its many me mean means more much my of on one or page say says she should so tell than that the their "
    "them then there they this to us was we were what when where which who whom why will with would you your"
))


def page_of(chunk):
    return int(chunk.metadata.source_uri.removeprefix("page:"))


def worth_quoting(text):
    """Leaves out scraps, contents pages and indexes, which match many words
    but explain nothing."""
    words = text.split()
    numbers = sum(1 for word in words if re.fullmatch(r"[\d.,–-]*\d[\d.,–-]*", word))
    return len(words) >= 25 and numbers < len(words) * 0.15 and not re.match(r"(?:table of )?contents\b", text, re.IGNORECASE)


class BookPages:
    """Loader: hands DocIntel the pages that the reader has open."""

    supported_extensions = ()

    def __init__(self):
        self.waiting = []

    def can_load(self, source):
        return source == "book"

    async def load(self, source, knowledge_base_id):
        pages, self.waiting = self.waiting, []
        return [
            RawDocument(content=text, source_uri=f"page:{number}", source_type=SourceType.TXT, knowledge_base_id=knowledge_base_id)
            for number, text in pages
        ]


class SeenPages:
    """HashRegistry in memory."""

    def __init__(self):
        self.hashes = {}

    async def get_hash(self, knowledge_base_id, source_uri):
        return self.hashes.get((knowledge_base_id, source_uri))

    async def set_hash(self, knowledge_base_id, source_uri, content_hash):
        self.hashes[knowledge_base_id, source_uri] = content_hash

    async def has_changed(self, knowledge_base_id, source_uri, current_hash):
        return await self.get_hash(knowledge_base_id, source_uri) != current_hash


class BookStore:
    """VectorStore in memory. A chunk can be found by its words at once, and by
    its meaning as soon as its vector has been worked out."""

    def __init__(self):
        self.chunks = {}
        self.vectors = {}

    async def ensure_collection(self, collection, dimensions):
        pass

    async def drop_collection(self, collection):
        self.chunks.clear()
        self.vectors.clear()

    async def upsert(self, collection, embedded_chunks):
        for item in embedded_chunks:
            self.chunks[item.chunk.id] = item.chunk
            if item.vector:
                self.vectors[item.chunk.id] = np.array(item.vector, dtype=np.float32)

    async def delete_by_document_id(self, collection, document_id):
        self.drop(lambda chunk: chunk.document_id == document_id)

    async def delete_by_source_uri(self, collection, source_uri):
        return self.drop(lambda chunk: chunk.metadata.source_uri == source_uri)

    def drop(self, unwanted):
        gone = [key for key, chunk in self.chunks.items() if unwanted(chunk)]
        for key in gone:
            del self.chunks[key]
            self.vectors.pop(key, None)
        return len(gone)

    async def search(self, collection, query_vector, top_k, filters=None):
        if not self.vectors or not query_vector:
            return []
        keys = list(self.vectors)
        scores = np.stack([self.vectors[key] for key in keys]) @ np.array(query_vector, dtype=np.float32)
        best = np.argsort(-scores)[:top_k]
        return [SearchResult(chunk=self.chunks[keys[i]], score=float(scores[i])) for i in best]

    async def get_existing_content_hashes(self, collection):
        return {chunk.metadata.content_hash for chunk in self.chunks.values()}

    async def get_all_chunks(self, collection):
        return list(self.chunks.values())


class KeyWords:
    """SparseRetriever: DocIntel's, asked only for the words that matter. In a
    single book "what" and "does" are rarer than you would think."""

    def __init__(self, store):
        self.bm25 = BM25SparseRetriever(store)
        self.invalidate = self.bm25.invalidate

    async def search(self, collection, query, top_k):
        words = [word for word in tokenize(query) if word not in COMMON]
        return await self.bm25.search(collection, " ".join(words) or query, top_k)


class SmallEmbedder:
    """Embedder: BGE small, in the browser. Chunks are stored without a vector
    first, so a long book can be asked about straight away."""

    model_id = "bge-small-en-v1.5"
    dimensions = 384

    def __init__(self, embed):
        self.embed = embed

    async def embed_chunks(self, chunks):
        return [EmbeddedChunk(chunk=chunk, vector=[], model_id=self.model_id) for chunk in chunks]

    async def embed_query(self, query):
        vectors = await self.embed([f"Represent this sentence for searching relevant passages: {query}"])
        return list(vectors.to_py()[0])


class SmallModel:
    """LLM: Qwen3.5 0.8B, in the browser."""

    model_id = "qwen3.5-0.8b"

    def __init__(self, generate):
        self.generate = generate
        self.citations = DefaultCitationBuilder()

    async def stream_generate(self, query, context, system_prompt=None):
        passages = "\n\n".join(f"[Page {page_of(r.chunk)}]\n{r.chunk.content[:1600]}" for r in context)
        async for text in self.generate(system_prompt, f"{passages}\n\n{query}"):
            yield GenerationChunk(text=text)
        yield GenerationChunk(text="", citations=self.citations.build(context), is_final=True)


class Teacher:
    def __init__(self, embed, generate):
        self.embedder = SmallEmbedder(embed)
        self.model = SmallModel(generate)
        self.open()

    def open(self):
        self.book = KnowledgeBase(
            name="Open book", embedding_model_id=self.embedder.model_id, embedding_dimensions=self.embedder.dimensions
        )
        self.pages = BookPages()
        self.store = BookStore()
        self.words = KeyWords(self.store)
        self.indexer = IncrementalIndexer(
            self.pages,
            IngestionPipeline(chunker=RecursiveChunker(chunk_size_tokens=200, overlap_tokens=25)),
            self.embedder,
            self.store,
            SeenPages(),
        )
        self.indexer.add_invalidate_callback(self.words.invalidate)

    async def add(self, pages):
        self.pages.waiting = list(pages.to_py())
        result = await self.indexer.index_source("book", self.book.id)
        if result.error:
            raise RuntimeError(result.error)

    async def learn(self, page, count):
        """Works out the meaning of the next few chunks, nearest to `page` first."""
        store = self.store
        left = [chunk for key, chunk in store.chunks.items() if key not in store.vectors]
        left.sort(key=lambda chunk: abs(page_of(chunk) - page))
        batch = left[:count]
        if batch:
            vectors = (await self.embedder.embed([chunk.content for chunk in batch])).to_py()
            await store.upsert(self.book.id, [
                EmbeddedChunk(chunk=chunk, vector=list(vector), model_id=self.embedder.model_id)
                for chunk, vector in zip(batch, vectors) if chunk.id in store.chunks
            ])
        return len(left) - len(batch)

    async def find(self, question, count):
        """The passages for a question, and whether they look like an answer to it."""
        # Meaning counts for as much of the book as has been worked out so far.
        # Otherwise the pages done first would win whatever they say.
        known = len(self.store.vectors) / max(1, len(self.store.chunks))
        retriever = HybridRetriever(self.embedder, self.store, self.words, alpha=0.6 * known)
        results = await retriever.retrieve(self.book.id, question, count * 5)
        found = [result for result in results if worth_quoting(result.chunk.content)][:count]
        words = set(tokenize(question)) - COMMON
        texts = [set(tokenize(result.chunk.content)) for result in found]
        shared = max((len(words & text) / len(words) for text in texts), default=0) if words else 0
        vector = await self.embedder.embed_query(question)
        near = await self.store.search(self.book.id, vector, 1)
        return found, shared, near[0].score if near else None

    async def answer(self, question, search, style, page, page_only, count, tell):
        if page_only:
            here = [chunk for chunk in self.store.chunks.values() if page_of(chunk) == page]
            wanted = set(tokenize(search))
            here.sort(key=lambda chunk: (-len(wanted & set(tokenize(chunk.content))), chunk.chunk_index))
            found = [SearchResult(chunk=chunk, score=1) for chunk in here[:count]]
        else:
            found, shared, near = await self.find(search, count)
            # Weak matches are turned away here, because a small model given the
            # wrong pages would rather make something up than say so.
            if shared < 0.34 and (near is None or near < 0.72):
                found = []
        tell("strength", [0, 0] if page_only else [shared, near or 0])
        tell("passages", [[page_of(result.chunk), result.chunk.content] for result in found])
        if not found:
            return
        async for piece in self.model.stream_generate(question, found, style):
            if piece.text:
                tell("text", piece.text)


def make_teacher(embed, generate, tell):
    from pyodide.ffi import to_js

    teacher = Teacher(embed, generate)
    plain = teacher.answer

    async def answer(*request):
        await plain(*request, lambda kind, value: tell(kind, to_js(value)))

    teacher.answer = answer
    return teacher
