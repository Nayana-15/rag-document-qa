import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { QueryLogEntry } from '../../models/api.models';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="page-wrapper fade-up">
      <div class="page-header">
        <h1>Query History</h1>
        <p>All past questions and answers logged for review and debugging.</p>
      </div>

      <div class="history-controls">
        <div class="limit-select">
          <label>Show last</label>
          <select class="form-control form-control-sm" [(ngModel)]="limit" (change)="load()">
            <option [ngValue]="10">10</option>
            <option [ngValue]="20">20</option>
            <option [ngValue]="50">50</option>
            <option [ngValue]="100">100</option>
          </select>
          <span>queries</span>
        </div>
        <button class="btn btn-ghost btn-sm" (click)="load()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><polyline points="23 4 23 10 17 10" stroke="currentColor" stroke-width="1.5"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10" stroke="currentColor" stroke-width="1.5"/></svg>
          Refresh
        </button>
      </div>

      @if (loading) {
        <div class="loading-center"><div class="spinner"></div><span>Loading history…</span></div>
      } @else if (entries.length === 0) {
        <div class="empty-state card">
          <div class="empty-icon">🕐</div>
          <div class="empty-title">No query history yet</div>
          <div class="empty-desc">Once you start asking questions, they'll appear here.</div>
          <a routerLink="/query" class="btn btn-primary" style="margin-top:8px">Ask a Question</a>
        </div>
      } @else {
        <div class="history-list">
          @for (entry of entries; track entry.id; let i = $index) {
            <div class="history-card card hoverable" (click)="toggle(entry.id)">
              <div class="history-header">
                <div class="history-left">
                  <span class="history-num mono">#{{ entry.id }}</span>
                  <div class="history-q">{{ entry.question }}</div>
                </div>
                <div class="history-right">
                  @if (entry.latency_ms) {
                    <span class="meta-chip">{{ entry.latency_ms }}ms</span>
                  }
                  @if (entry.model_used) {
                    <span class="meta-chip model">{{ entry.model_used }}</span>
                  }
                  <span class="meta-chip time">{{ formatDate(entry.created_at) }}</span>
                  <svg class="chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" [class.rotated]="expanded === entry.id">
                    <polyline points="6 9 12 15 18 9" stroke="currentColor" stroke-width="1.5"/>
                  </svg>
                </div>
              </div>

              @if (expanded === entry.id) {
                <div class="history-body">
                  <div class="answer-label">Answer</div>
                  <div class="answer-text">{{ entry.answer }}</div>
                  @if (entry.document_id) {
                    <div class="doc-ref">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="currentColor" stroke-width="1.5"/></svg>
                      Document ID: {{ entry.document_id }}
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .history-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 20px;
    }

    .limit-select {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.85rem;
      color: var(--text-secondary);

      select { width: auto; padding: 6px 30px 6px 10px; }
    }

    .loading-center {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 48px;
      color: var(--text-secondary);
    }

    .history-list { display: flex; flex-direction: column; gap: 10px; }

    .history-card {
      padding: 18px 20px;
      cursor: pointer;
      transition: all var(--transition);
    }

    .history-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
    }

    .history-left { display: flex; align-items: flex-start; gap: 12px; flex: 1; min-width: 0; }

    .history-num {
      font-size: 0.72rem;
      color: var(--text-muted);
      padding-top: 2px;
      flex-shrink: 0;
    }

    .history-q {
      font-size: 0.9rem;
      color: var(--text);
      font-weight: 500;
      line-height: 1.5;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .history-right {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }

    .meta-chip {
      padding: 2px 8px;
      border-radius: 12px;
      font-size: 0.72rem;
      font-family: var(--mono);
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      color: var(--text-secondary);
      white-space: nowrap;

      &.model { color: var(--accent); border-color: rgba(61,111,255,0.2); background: var(--accent-glow); }
      &.time  { color: var(--text-muted); }
    }

    .chevron {
      color: var(--text-muted);
      transition: transform var(--transition);
      &.rotated { transform: rotate(180deg); }
    }

    .history-body {
      margin-top: 16px;
      padding-top: 16px;
      border-top: 1px solid var(--border);
    }

    .answer-label {
      font-family: var(--mono);
      font-size: 0.65rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--accent);
      margin-bottom: 8px;
    }

    .answer-text {
      font-size: 0.88rem;
      line-height: 1.75;
      color: var(--text-secondary);
      white-space: pre-wrap;
    }

    .doc-ref {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 12px;
      font-size: 0.75rem;
      color: var(--text-muted);
      font-family: var(--mono);
    }
  `]
})
export class HistoryComponent implements OnInit {
  private api = inject(ApiService);

  entries: QueryLogEntry[] = [];
  loading = false;
  limit = 20;
  expanded: number | null = null;

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.api.queryHistory(this.limit).subscribe({
      next: (data) => { this.entries = data; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  toggle(id: number) { this.expanded = this.expanded === id ? null : id; }

  formatDate(dateStr: string): string {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ' ' +
           d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  }
}
