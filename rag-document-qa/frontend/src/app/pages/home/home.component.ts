import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { Document } from '../../models/api.models';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page-wrapper fade-up">
      <!-- Hero -->
      <div class="hero">
        <div class="hero-badge">
          <span class="badge-dot"></span>
          Powered by OpenAI + pgvector
        </div>
        <h1 class="hero-title">
          Ask anything about<br>
          <span class="gradient-text">your documents</span>
        </h1>
        <p class="hero-subtitle">
          Upload PDFs, text files, or markdown — then query them with natural language.
          Semantic search + GPT-4o-mini returns grounded, sourced answers instantly.
        </p>
        <div class="hero-actions">
          <a routerLink="/documents" class="btn btn-primary btn-lg">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="currentColor" stroke-width="1.5"/><polyline points="14 2 14 8 20 8" stroke="currentColor" stroke-width="1.5"/><line x1="12" y1="18" x2="12" y2="12" stroke="currentColor" stroke-width="1.5"/><line x1="9" y1="15" x2="15" y2="15" stroke="currentColor" stroke-width="1.5"/></svg>
            Upload Document
          </a>
          <a routerLink="/query" class="btn btn-ghost btn-lg">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="8" stroke="currentColor" stroke-width="1.5"/><line x1="21" y1="21" x2="16.65" y2="16.65" stroke="currentColor" stroke-width="1.5"/></svg>
            Start Querying
          </a>
        </div>
      </div>

      <!-- Stats -->
      <div class="stats-row">
        <div class="stat-card card">
          <div class="stat-icon docs">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="currentColor" stroke-width="1.5"/></svg>
          </div>
          <div class="stat-value">{{ stats.total }}</div>
          <div class="stat-label">Documents</div>
        </div>
        <div class="stat-card card">
          <div class="stat-icon ready">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M22 11.08V12a10 10 0 11-5.93-9.14" stroke="currentColor" stroke-width="1.5"/><polyline points="22 4 12 14.01 9 11.01" stroke="currentColor" stroke-width="1.5"/></svg>
          </div>
          <div class="stat-value">{{ stats.ready }}</div>
          <div class="stat-label">Ready to Query</div>
        </div>
        <div class="stat-card card">
          <div class="stat-icon processing">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><polyline points="23 4 23 10 17 10" stroke="currentColor" stroke-width="1.5"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10" stroke="currentColor" stroke-width="1.5"/></svg>
          </div>
          <div class="stat-value">{{ stats.processing }}</div>
          <div class="stat-label">Processing</div>
        </div>
        <div class="stat-card card">
          <div class="stat-icon chunks">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4 6h16M4 10h16M4 14h16M4 18h16" stroke="currentColor" stroke-width="1.5"/></svg>
          </div>
          <div class="stat-value">{{ stats.totalChunks }}</div>
          <div class="stat-label">Total Chunks</div>
        </div>
      </div>

      <!-- How it works -->
      <div class="section-title">How it works</div>
      <div class="steps-grid">
        <div class="step-card card">
          <div class="step-num">01</div>
          <div class="step-content">
            <h3>Upload</h3>
            <p>Upload PDF, TXT, or Markdown files. The system parses and chunks your document automatically.</p>
          </div>
        </div>
        <div class="step-card card">
          <div class="step-num">02</div>
          <div class="step-content">
            <h3>Embed</h3>
            <p>Each chunk is embedded using <code>text-embedding-3-small</code> and stored in pgvector for fast retrieval.</p>
          </div>
        </div>
        <div class="step-card card">
          <div class="step-num">03</div>
          <div class="step-content">
            <h3>Query</h3>
            <p>Your question is embedded and matched to the most semantically similar chunks via cosine similarity.</p>
          </div>
        </div>
        <div class="step-card card">
          <div class="step-num">04</div>
          <div class="step-content">
            <h3>Answer</h3>
            <p>GPT-4o-mini generates a grounded answer from the retrieved context. Sources are always shown.</p>
          </div>
        </div>
      </div>

      <!-- Recent Documents -->
      @if (recentDocs.length > 0) {
        <div class="section-header">
          <div class="section-title">Recent Documents</div>
          <a routerLink="/documents" class="btn btn-ghost btn-sm">View All</a>
        </div>
        <div class="recent-list">
          @for (doc of recentDocs; track doc.id) {
            <div class="recent-item card hoverable">
              <div class="doc-icon">
                <span class="file-ext">{{ doc.file_type }}</span>
              </div>
              <div class="doc-info">
                <div class="doc-name">{{ doc.original_name }}</div>
                <div class="doc-meta">
                  {{ formatSize(doc.file_size_bytes) }} · {{ doc.total_chunks }} chunks · {{ formatDate(doc.created_at) }}
                </div>
              </div>
              <span class="badge {{ doc.status }}">{{ doc.status }}</span>
            </div>
          }
        </div>
      }

      <!-- Tech stack -->
      <div class="tech-section">
        <div class="section-title">Tech Stack</div>
        <div class="tech-grid">
          <div class="tech-pill">FastAPI</div>
          <div class="tech-pill">SQLAlchemy ORM</div>
          <div class="tech-pill">PostgreSQL + pgvector</div>
          <div class="tech-pill">OpenAI Embeddings</div>
          <div class="tech-pill">GPT-4o-mini</div>
          <div class="tech-pill">Angular 17</div>
          <div class="tech-pill">TypeScript</div>
          <div class="tech-pill">Docker</div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .hero {
      padding: 48px 0 56px;
      text-align: center;
      max-width: 680px;
      margin: 0 auto 40px;
    }

    .hero-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 14px;
      background: var(--accent-glow);
      border: 1px solid rgba(61, 111, 255, 0.2);
      border-radius: 20px;
      font-size: 0.78rem;
      color: var(--accent);
      font-weight: 500;
      letter-spacing: 0.02em;
      margin-bottom: 24px;
    }

    .badge-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--success);
      animation: pulse-dot 2s ease-in-out infinite;
    }

    .hero-title {
      font-family: var(--mono);
      font-size: 2.8rem;
      font-weight: 700;
      line-height: 1.15;
      letter-spacing: -0.03em;
      color: var(--text);
      margin-bottom: 16px;
    }

    .gradient-text {
      background: linear-gradient(135deg, var(--accent) 0%, var(--success) 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }

    .hero-subtitle {
      font-size: 1.05rem;
      color: var(--text-secondary);
      line-height: 1.7;
      margin-bottom: 32px;
    }

    .hero-actions {
      display: flex;
      gap: 12px;
      justify-content: center;
      flex-wrap: wrap;
    }

    .stats-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 40px;
    }

    .stat-card {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .stat-icon {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;

      &.docs       { background: rgba(61,111,255,0.1); color: var(--accent); }
      &.ready      { background: var(--success-dim); color: var(--success); }
      &.processing { background: var(--warning-dim); color: var(--warning); }
      &.chunks     { background: rgba(180, 120, 255, 0.1); color: #b47aff; }
    }

    .stat-value {
      font-family: var(--mono);
      font-size: 2rem;
      font-weight: 700;
      color: var(--text);
    }

    .stat-label {
      font-size: 0.8rem;
      color: var(--text-secondary);
    }

    .section-title {
      font-family: var(--mono);
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--text-muted);
      margin-bottom: 16px;
    }

    .section-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
      .section-title { margin: 0; }
    }

    .steps-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 48px;
    }

    .step-card {
      padding: 24px 20px;
      position: relative;
      overflow: hidden;
    }

    .step-num {
      font-family: var(--mono);
      font-size: 2.5rem;
      font-weight: 700;
      color: var(--border-bright);
      line-height: 1;
      margin-bottom: 16px;
    }

    .step-content {
      h3 {
        font-weight: 600;
        font-size: 0.95rem;
        color: var(--text);
        margin-bottom: 8px;
      }
      p {
        font-size: 0.83rem;
        color: var(--text-secondary);
        line-height: 1.6;
      }
      code {
        font-family: var(--mono);
        font-size: 0.78rem;
        background: var(--bg-elevated);
        padding: 1px 5px;
        border-radius: 4px;
        color: var(--accent);
      }
    }

    .recent-list { display: flex; flex-direction: column; gap: 10px; margin-bottom: 48px; }

    .recent-item {
      padding: 16px 20px;
      display: flex;
      align-items: center;
      gap: 14px;
      cursor: default;
    }

    .doc-icon {
      width: 42px;
      height: 42px;
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .file-ext {
      font-family: var(--mono);
      font-size: 0.65rem;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--accent);
    }

    .doc-info { flex: 1; min-width: 0; }

    .doc-name {
      font-size: 0.9rem;
      font-weight: 500;
      color: var(--text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .doc-meta {
      font-size: 0.78rem;
      color: var(--text-secondary);
      margin-top: 3px;
    }

    .tech-section { margin-bottom: 32px; }

    .tech-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .tech-pill {
      padding: 6px 14px;
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      border-radius: 20px;
      font-size: 0.8rem;
      color: var(--text-secondary);
      font-weight: 500;
      transition: all var(--transition);

      &:hover { border-color: var(--accent); color: var(--accent); background: var(--accent-glow); }
    }

    @media (max-width: 900px) {
      .stats-row { grid-template-columns: repeat(2, 1fr); }
      .steps-grid { grid-template-columns: repeat(2, 1fr); }
      .hero-title { font-size: 2rem; }
    }
  `]
})
export class HomeComponent implements OnInit {
  private api = inject(ApiService);
  recentDocs: Document[] = [];
  stats = { total: 0, ready: 0, processing: 0, totalChunks: 0 };

  ngOnInit() {
    this.api.listDocuments().subscribe({
      next: (res) => {
        this.recentDocs = res.documents.slice(0, 3);
        this.stats.total = res.total;
        this.stats.ready = res.documents.filter(d => d.status === 'ready').length;
        this.stats.processing = res.documents.filter(d => d.status === 'processing').length;
        this.stats.totalChunks = res.documents.reduce((acc, d) => acc + d.total_chunks, 0);
      },
      error: () => {}
    });
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  }
}
