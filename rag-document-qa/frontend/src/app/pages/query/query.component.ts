import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { ToastService } from '../../services/toast.service';
import { Document, QueryResponse, SourceChunk } from '../../models/api.models';

@Component({
  selector: 'app-query',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="page-wrapper fade-up">
      <div class="page-header">
        <h1>Query Documents</h1>
        <p>Ask a natural language question. The system retrieves relevant chunks and generates a grounded answer.</p>
      </div>

      <div class="query-layout">
        <!-- Query Panel -->
        <div class="query-panel">
          <div class="card query-card">
            <div class="query-card-header">
              <span class="query-card-title">Ask a Question</span>
              @if (readyDocs.length > 0) {
                <span class="doc-count">{{ readyDocs.length }} doc{{ readyDocs.length > 1 ? 's' : '' }} available</span>
              }
            </div>

            @if (loadingDocs) {
              <div class="loading-row"><div class="spinner"></div><span>Loading documents…</span></div>
            } @else if (readyDocs.length === 0) {
              <div class="no-docs-notice">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.5"/><line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" stroke-width="1.5"/><line x1="12" y1="16" x2="12.01" y2="16" stroke="currentColor" stroke-width="2"/></svg>
                <span>No documents ready. <a routerLink="/documents">Upload one first →</a></span>
              </div>
            } @else {
              <!-- Doc selector -->
              <div class="form-group">
                <label class="form-label">Scope (optional)</label>
                <select class="form-control" [(ngModel)]="selectedDocId">
                  <option [ngValue]="null">Search all documents</option>
                  @for (doc of readyDocs; track doc.id) {
                    <option [ngValue]="doc.id">{{ doc.original_name }}</option>
                  }
                </select>
              </div>

              <!-- Top K -->
              <div class="form-group">
                <label class="form-label">Context chunks (top_k): <strong>{{ topK }}</strong></label>
                <input type="range" min="1" max="10" [(ngModel)]="topK" class="range-input">
                <div class="range-labels"><span>1 (faster)</span><span>10 (more context)</span></div>
              </div>

              <!-- Question -->
              <div class="form-group">
                <label class="form-label">Your Question</label>
                <textarea
                  class="form-control question-input"
                  rows="4"
                  [(ngModel)]="question"
                  placeholder="e.g. What are the key terms of the contract?"
                  (keydown.ctrl.enter)="submitQuery()"
                  (keydown.meta.enter)="submitQuery()"
                ></textarea>
                <div class="input-hint">Press Ctrl+Enter to submit</div>
              </div>

              <button class="btn btn-primary submit-btn"
                      (click)="submitQuery()"
                      [disabled]="!question.trim() || loading">
                @if (loading) {
                  <div class="spinner"></div>
                  <span>Thinking…</span>
                } @else {
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="8" stroke="currentColor" stroke-width="1.5"/><line x1="21" y1="21" x2="16.65" y2="16.65" stroke="currentColor" stroke-width="1.5"/></svg>
                  <span>Ask Question</span>
                }
              </button>
            }
          </div>

          <!-- Example questions -->
          @if (readyDocs.length > 0) {
            <div class="examples-card card">
              <div class="examples-title">Example questions</div>
              @for (ex of examples; track ex) {
                <button class="example-pill" (click)="question = ex">{{ ex }}</button>
              }
            </div>
          }
        </div>

        <!-- Answer Panel -->
        <div class="answer-panel">
          @if (!result && !loading && !error) {
            <div class="answer-placeholder card">
              <div class="placeholder-icon">💬</div>
              <div class="placeholder-title">Your answer will appear here</div>
              <div class="placeholder-desc">Ask a question about your documents to see a grounded, sourced answer.</div>
            </div>
          }

          @if (loading) {
            <div class="answer-loading card">
              <div class="thinking-dots">
                <span></span><span></span><span></span>
              </div>
              <span class="thinking-text">Searching and reasoning…</span>
            </div>
          }

          @if (error) {
            <div class="answer-error card">
              <div class="error-icon">⚠</div>
              <div class="error-message">{{ error }}</div>
            </div>
          }

          @if (result && !loading) {
            <div class="answer-card card fade-up">
              <!-- Question echo -->
              <div class="answer-question">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="8" stroke="currentColor" stroke-width="1.5"/><line x1="21" y1="21" x2="16.65" y2="16.65" stroke="currentColor" stroke-width="1.5"/></svg>
                {{ result.question }}
              </div>

              <!-- Answer -->
              <div class="answer-body">
                <div class="answer-label">Answer</div>
                <div class="answer-text">{{ result.answer }}</div>
              </div>

              <!-- Meta -->
              <div class="answer-meta">
                <span class="meta-pill">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.5"/><polyline points="12 6 12 12 16 14" stroke="currentColor" stroke-width="1.5"/></svg>
                  {{ result.latency_ms }}ms
                </span>
                <span class="meta-pill">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" stroke-width="1.5"/></svg>
                  {{ result.model_used }}
                </span>
                <span class="meta-pill">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M4 6h16M4 10h16M4 14h16M4 18h16" stroke="currentColor" stroke-width="1.5"/></svg>
                  {{ result.sources.length }} sources
                </span>
              </div>

              <div class="divider"></div>

              <!-- Sources -->
              <div class="sources-label">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="currentColor" stroke-width="1.5"/></svg>
                Source Chunks
              </div>
              <div class="sources-list">
                @for (src of result.sources; track src.chunk_id; let i = $index) {
                  <div class="source-item" [class.expanded]="expandedSource === src.chunk_id" (click)="toggleSource(src.chunk_id)">
                    <div class="source-header">
                      <div class="source-left">
                        <span class="source-num">{{ i + 1 }}</span>
                        <div class="source-info">
                          <span class="source-doc">{{ src.document_name }}</span>
                          <span class="source-meta">Chunk #{{ src.chunk_index }} · {{ (src.similarity_score * 100).toFixed(1) }}% match</span>
                        </div>
                      </div>
                      <div class="source-right">
                        <div class="similarity-bar">
                          <div class="similarity-fill" [style.width.%]="src.similarity_score * 100"></div>
                        </div>
                        <svg class="chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" [class.rotated]="expandedSource === src.chunk_id">
                          <polyline points="6 9 12 15 18 9" stroke="currentColor" stroke-width="1.5"/>
                        </svg>
                      </div>
                    </div>
                    @if (expandedSource === src.chunk_id) {
                      <div class="source-content">{{ src.content }}</div>
                    }
                  </div>
                }
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .query-layout {
      display: grid;
      grid-template-columns: 380px 1fr;
      gap: 24px;
      align-items: start;
    }

    .query-card { padding: 24px; }

    .query-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }

    .query-card-title {
      font-family: var(--mono);
      font-weight: 700;
      font-size: 0.85rem;
      color: var(--text);
    }

    .doc-count {
      font-size: 0.75rem;
      color: var(--success);
      background: var(--success-dim);
      padding: 3px 8px;
      border-radius: 12px;
    }

    .no-docs-notice {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 14px;
      background: var(--warning-dim);
      border: 1px solid rgba(255,184,48,0.2);
      border-radius: var(--radius);
      font-size: 0.85rem;
      color: var(--warning);

      a { color: var(--accent); text-decoration: none; font-weight: 500; &:hover { text-decoration: underline; } }
    }

    .form-group { margin-bottom: 18px; }

    .form-label {
      display: block;
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--text-secondary);
      margin-bottom: 7px;
      letter-spacing: 0.02em;
      strong { color: var(--accent); }
    }

    .range-input {
      width: 100%;
      accent-color: var(--accent);
      cursor: pointer;
    }

    .range-labels {
      display: flex;
      justify-content: space-between;
      font-size: 0.72rem;
      color: var(--text-muted);
      margin-top: 4px;
    }

    .question-input { min-height: 100px; }

    .input-hint { font-size: 0.72rem; color: var(--text-muted); margin-top: 5px; }

    .submit-btn { width: 100%; justify-content: center; }

    .loading-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 16px 0;
      color: var(--text-secondary);
      font-size: 0.88rem;
    }

    .examples-card {
      padding: 18px;
      margin-top: 16px;
    }

    .examples-title {
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--text-muted);
      font-family: var(--mono);
      margin-bottom: 10px;
    }

    .example-pill {
      display: block;
      width: 100%;
      text-align: left;
      padding: 8px 12px;
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      border-radius: 8px;
      color: var(--text-secondary);
      font-size: 0.82rem;
      cursor: pointer;
      margin-bottom: 6px;
      transition: all var(--transition);
      font-family: var(--sans);

      &:hover { border-color: var(--accent); color: var(--accent); background: var(--accent-glow); }
    }

    /* Answer panel */
    .answer-placeholder, .answer-loading, .answer-error {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 300px;
      text-align: center;
      gap: 12px;
      padding: 48px;
    }

    .placeholder-icon { font-size: 3rem; opacity: 0.3; }
    .placeholder-title { font-weight: 600; color: var(--text); }
    .placeholder-desc { font-size: 0.85rem; color: var(--text-secondary); max-width: 280px; line-height: 1.6; }

    .thinking-dots {
      display: flex;
      gap: 6px;

      span {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--accent);
        animation: thinking 1.2s ease-in-out infinite;

        &:nth-child(2) { animation-delay: 0.2s; }
        &:nth-child(3) { animation-delay: 0.4s; }
      }
    }

    @keyframes thinking {
      0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
      40% { opacity: 1; transform: scale(1.2); }
    }

    .thinking-text { font-size: 0.88rem; color: var(--text-secondary); }

    .error-icon { font-size: 2rem; }
    .error-message { color: var(--danger); font-size: 0.88rem; max-width: 360px; line-height: 1.6; }

    .answer-card { padding: 28px; }

    .answer-question {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      font-size: 0.88rem;
      color: var(--text-secondary);
      font-style: italic;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 20px;
      svg { flex-shrink: 0; margin-top: 2px; color: var(--accent); }
    }

    .answer-body { margin-bottom: 20px; }

    .answer-label {
      font-family: var(--mono);
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--accent);
      margin-bottom: 10px;
    }

    .answer-text {
      font-size: 0.95rem;
      line-height: 1.8;
      color: var(--text);
      white-space: pre-wrap;
    }

    .answer-meta {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 20px;
    }

    .meta-pill {
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      border-radius: 20px;
      font-size: 0.75rem;
      color: var(--text-secondary);
      font-family: var(--mono);
      svg { opacity: 0.6; }
    }

    .sources-label {
      display: flex;
      align-items: center;
      gap: 7px;
      font-family: var(--mono);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--text-muted);
      margin-bottom: 12px;
    }

    .sources-list { display: flex; flex-direction: column; gap: 8px; }

    .source-item {
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
      cursor: pointer;
      transition: border-color var(--transition);

      &:hover { border-color: var(--border-bright); }
      &.expanded { border-color: var(--accent); }
    }

    .source-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 14px;
      background: var(--bg-elevated);
    }

    .source-left { display: flex; align-items: center; gap: 10px; }

    .source-num {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: var(--accent-glow);
      border: 1px solid rgba(61,111,255,0.25);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: var(--mono);
      font-size: 0.7rem;
      font-weight: 700;
      color: var(--accent);
      flex-shrink: 0;
    }

    .source-info { display: flex; flex-direction: column; gap: 2px; }

    .source-doc {
      font-size: 0.82rem;
      font-weight: 500;
      color: var(--text);
      max-width: 200px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .source-meta { font-size: 0.72rem; color: var(--text-secondary); font-family: var(--mono); }

    .source-right { display: flex; align-items: center; gap: 10px; }

    .similarity-bar {
      width: 60px;
      height: 4px;
      background: var(--border);
      border-radius: 2px;
      overflow: hidden;
    }

    .similarity-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--accent), var(--success));
      border-radius: 2px;
      transition: width 0.5s ease;
    }

    .chevron {
      color: var(--text-muted);
      transition: transform var(--transition);
      &.rotated { transform: rotate(180deg); }
    }

    .source-content {
      padding: 14px;
      font-size: 0.83rem;
      line-height: 1.7;
      color: var(--text-secondary);
      border-top: 1px solid var(--border);
      white-space: pre-wrap;
      background: var(--bg-card);
    }

    @media (max-width: 900px) {
      .query-layout { grid-template-columns: 1fr; }
    }
  `]
})
export class QueryComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  readyDocs: Document[] = [];
  loadingDocs = false;
  selectedDocId: number | null = null;
  question = '';
  topK = 5;
  loading = false;
  result: QueryResponse | null = null;
  error: string | null = null;
  expandedSource: number | null = null;

  examples = [
    'What is the main topic of this document?',
    'Summarize the key points mentioned.',
    'What are the important dates or deadlines?',
    'List the main conclusions or recommendations.',
    'What risks or challenges are described?'
  ];

  ngOnInit() { this.loadDocs(); }

  loadDocs() {
    this.loadingDocs = true;
    this.api.listDocuments().subscribe({
      next: (res) => {
        this.readyDocs = res.documents.filter(d => d.status === 'ready');
        this.loadingDocs = false;
      },
      error: () => { this.loadingDocs = false; }
    });
  }

  submitQuery() {
    if (!this.question.trim() || this.loading) return;
    this.loading = true;
    this.result = null;
    this.error = null;
    this.expandedSource = null;

    this.api.query({
      question: this.question.trim(),
      document_id: this.selectedDocId,
      top_k: this.topK
    }).subscribe({
      next: (res) => {
        this.result = res;
        this.loading = false;
        if (res.sources.length > 0) this.expandedSource = res.sources[0].chunk_id;
      },
      error: (err) => {
        this.error = err.message;
        this.loading = false;
        this.toast.error(err.message);
      }
    });
  }

  toggleSource(id: number) {
    this.expandedSource = this.expandedSource === id ? null : id;
  }
}
