export interface Document {
  id: number;
  filename: string;
  original_name: string;
  file_type: string;
  file_size_bytes: number;
  total_chunks: number;
  status: 'processing' | 'ready' | 'failed';
  error_message: string | null;
  created_at: string;
}

export interface DocumentListResponse {
  total: number;
  documents: Document[];
}

export interface SourceChunk {
  chunk_id: number;
  document_id: number;
  document_name: string;
  chunk_index: number;
  content: string;
  similarity_score: number;
}

export interface QueryRequest {
  question: string;
  document_id?: number | null;
  top_k?: number;
}

export interface QueryResponse {
  question: string;
  answer: string;
  sources: SourceChunk[];
  model_used: string;
  latency_ms: number;
}

export interface QueryLogEntry {
  id: number;
  question: string;
  answer: string;
  document_id: number | null;
  model_used: string | null;
  latency_ms: number | null;
  created_at: string;
}

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export interface HealthResponse {
  status: string;
  version: string;
}
