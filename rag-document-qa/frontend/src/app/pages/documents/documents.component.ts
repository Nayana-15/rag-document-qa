import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { ToastService } from '../../services/toast.service';
import { Document } from '../../models/api.models';

@Component({
  selector: 'app-documents',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page-wrapper fade-up">
      <div class="page-header">
        <h1>Documents</h1>
        <p>Upload PDF, TXT, or Markdown files to index them for semantic search.</p>
      </div>

      <!-- Upload Zone -->
      <div class="upload-zone card"
           [class.drag-over]="isDragging"
           (dragover)="onDragOver($event)"
           (dragleave)="isDragging = false"
           (drop)="onDrop($event)"
           (click)="fileInput.click()">
        <input #fileInput type="file" accept=".pdf,.txt,.md" style="display:none" (change)="onFileSelected($event)">
        @if (!uploading) {
          <div class="upload-icon">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              <polyline points="17 8 12 3 7 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              <line x1="12" y1="3" x2="12" y2="15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
          </div>
          <div class="upload-text">
            <strong>Drag & drop or click to upload</strong>
            <span>PDF, TXT, or Markdown · Max 20 MB</span>
          </div>
        } @else {
          <div class="upload-progress">
            <div class="spinner"></div>
            <span>Uploading <strong>{{ uploadingName }}</strong>…</span>
          </div>
        }
      </div>

      <!-- Document List -->
      <div class="list-header">
        <div class="section-title">All Documents ({{ documents.length }})</div>
        <button class="btn btn-ghost btn-sm" (click)="loadDocuments()" [disabled]="loading">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><polyline points="23 4 23 10 17 10" stroke="currentColor" stroke-width="1.5"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10" stroke="currentColor" stroke-width="1.5"/></svg>
          Refresh
        </button>
      </div>

      @if (loading) {
        <div class="loading-row">
          <div class="spinner"></div>
          <span>Loading documents…</span>
        </div>
      } @else if (documents.length === 0) {
        <div class="empty-state card">
          <div class="empty-icon">📄</div>
          <div class="empty-title">No documents yet</div>
          <div class="empty-desc">Upload your first document to get started with semantic search.</div>
        </div>
      } @else {
        <div class="doc-table card">
          <div class="doc-table-header">
            <span>Name</span>
            <span>Type</span>
            <span>Size</span>
            <span>Chunks</span>
            <span>Status</span>
            <span>Uploaded</span>
            <span></span>
          </div>
          @for (doc of documents; track doc.id) {
            <div class="doc-row" [class.processing]="doc.status === 'processing'">
              <div class="doc-name-cell">
                <div class="file-badge {{ doc.file_type }}">{{ doc.file_type }}</div>
                <span class="doc-name-text" [title]="doc.original_name">{{ doc.original_name }}</span>
              </div>
              <span class="mono text-sm">{{ doc.file_type }}</span>
              <span class="text-sm secondary">{{ formatSize(doc.file_size_bytes) }}</span>
              <span class="mono text-sm">{{ doc.total_chunks }}</span>
              <span class="badge {{ doc.status }}">{{ doc.status }}</span>
              <span class="text-sm secondary">{{ formatDate(doc.created_at) }}</span>
              <div class="doc-actions">
                @if (doc.status === 'ready') {
                  <a routerLink="/query" class="btn btn-ghost btn-sm" title="Query this document">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="8" stroke="currentColor" stroke-width="1.5"/><line x1="21" y1="21" x2="16.65" y2="16.65" stroke="currentColor" stroke-width="1.5"/></svg>
                    Query
                  </a>
                }
                <button class="btn btn-danger btn-sm" (click)="confirmDelete(doc)" title="Delete">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><polyline points="3 6 5 6 21 6" stroke="currentColor" stroke-width="1.5"/><path d="M19 6l-1 14H6L5 6" stroke="currentColor" stroke-width="1.5"/><path d="M10 11v6M14 11v6M9 6V4h6v2" stroke="currentColor" stroke-width="1.5"/></svg>
                </button>
              </div>
            </div>
            @if (doc.error_message) {
              <div class="error-row">⚠ {{ doc.error_message }}</div>
            }
          }
        </div>
      }
    </div>

    <!-- Delete Modal -->
    @if (deleteTarget) {
      <div class="modal-overlay" (click)="deleteTarget = null">
        <div class="modal card" (click)="$event.stopPropagation()">
          <div class="modal-icon danger">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" stroke="currentColor" stroke-width="1.5"/><line x1="12" y1="9" x2="12" y2="13" stroke="currentColor" stroke-width="1.5"/><line x1="12" y1="17" x2="12.01" y2="17" stroke="currentColor" stroke-width="2"/></svg>
          </div>
          <h3>Delete document?</h3>
          <p>This will permanently delete <strong>{{ deleteTarget.original_name }}</strong> and all {{ deleteTarget.total_chunks }} associated chunks. This cannot be undone.</p>
          <div class="modal-actions">
            <button class="btn btn-ghost" (click)="deleteTarget = null">Cancel</button>
            <button class="btn btn-danger" (click)="deleteDoc()" [disabled]="deleting">
              @if (deleting) { <div class="spinner"></div> }
              Delete
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .upload-zone {
      padding: 48px 32px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      cursor: pointer;
      border-style: dashed;
      border-width: 2px;
      transition: all var(--transition);
      margin-bottom: 32px;
      text-align: center;

      &:hover, &.drag-over {
        border-color: var(--accent);
        background: var(--accent-glow);
        box-shadow: 0 0 0 4px var(--accent-glow);
      }
    }

    .upload-icon {
      width: 72px;
      height: 72px;
      border-radius: 50%;
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--accent);
    }

    .upload-text {
      display: flex;
      flex-direction: column;
      gap: 6px;

      strong { font-size: 1rem; color: var(--text); }
      span   { font-size: 0.82rem; color: var(--text-secondary); }
    }

    .upload-progress {
      display: flex;
      align-items: center;
      gap: 12px;
      color: var(--text-secondary);
      font-size: 0.9rem;
    }

    .list-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
      .section-title { margin: 0; }
    }

    .section-title {
      font-family: var(--mono);
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--text-muted);
    }

    .loading-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 32px;
      color: var(--text-secondary);
      justify-content: center;
    }

    .doc-table { overflow: hidden; }

    .doc-table-header {
      display: grid;
      grid-template-columns: 2.5fr 0.6fr 0.7fr 0.7fr 1fr 1fr 1.4fr;
      gap: 12px;
      padding: 12px 20px;
      background: var(--bg-elevated);
      border-bottom: 1px solid var(--border);
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--text-muted);
      font-family: var(--mono);
    }

    .doc-row {
      display: grid;
      grid-template-columns: 2.5fr 0.6fr 0.7fr 0.7fr 1fr 1fr 1.4fr;
      gap: 12px;
      padding: 14px 20px;
      align-items: center;
      border-bottom: 1px solid var(--border);
      transition: background var(--transition);

      &:last-child { border-bottom: none; }
      &:hover { background: var(--bg-elevated); }
      &.processing { opacity: 0.7; }
    }

    .doc-name-cell {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .file-badge {
      padding: 2px 7px;
      border-radius: 5px;
      font-family: var(--mono);
      font-size: 0.62rem;
      font-weight: 700;
      text-transform: uppercase;
      flex-shrink: 0;

      &.pdf { background: rgba(255,71,87,0.15); color: #ff6b6b; }
      &.txt { background: rgba(61,111,255,0.15); color: var(--accent); }
      &.md  { background: rgba(0,229,160,0.15);  color: var(--success); }
    }

    .doc-name-text {
      font-size: 0.88rem;
      color: var(--text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .doc-actions {
      display: flex;
      gap: 6px;
      align-items: center;
    }

    .error-row {
      padding: 8px 20px;
      font-size: 0.78rem;
      color: var(--danger);
      background: var(--danger-dim);
      border-bottom: 1px solid var(--border);
    }

    .text-sm { font-size: 0.82rem; }
    .secondary { color: var(--text-secondary); }

    /* Modal */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.6);
      backdrop-filter: blur(4px);
      z-index: 100;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }

    .modal {
      padding: 32px;
      max-width: 420px;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 12px;
      animation: fadeUp 0.2s ease;

      h3 { font-size: 1.1rem; font-weight: 600; color: var(--text); }
      p  { font-size: 0.85rem; color: var(--text-secondary); line-height: 1.6; strong { color: var(--text); } }
    }

    .modal-icon {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 4px;

      &.danger { background: var(--danger-dim); color: var(--danger); }
    }

    .modal-actions { display: flex; gap: 10px; margin-top: 8px; width: 100%; button { flex: 1; justify-content: center; } }

    @media (max-width: 900px) {
      .doc-table-header { display: none; }
      .doc-row {
        grid-template-columns: 1fr auto;
        grid-template-rows: auto auto;
        gap: 8px;
        .doc-name-cell { grid-column: 1; }
        .doc-actions   { grid-column: 2; grid-row: 1 / 3; align-items: flex-start; }
        span.mono, span.secondary { display: none; }
        .badge { grid-column: 1; justify-self: start; }
      }
    }
  `]
})
export class DocumentsComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  documents: Document[] = [];
  loading = false;
  uploading = false;
  uploadingName = '';
  isDragging = false;
  deleteTarget: Document | null = null;
  deleting = false;
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  ngOnInit() { this.loadDocuments(); }
  ngOnDestroy() { this.clearPoll(); }

  loadDocuments() {
    this.loading = true;
    this.api.listDocuments().subscribe({
      next: (res) => {
        this.documents = res.documents;
        this.loading = false;
        this.managePoll();
      },
      error: (err) => {
        this.toast.error(err.message);
        this.loading = false;
      }
    });
  }

  private managePoll() {
    const hasProcessing = this.documents.some(d => d.status === 'processing');
    if (hasProcessing && !this.pollTimer) {
      this.pollTimer = setInterval(() => this.pollProcessing(), 3000);
    } else if (!hasProcessing) {
      this.clearPoll();
    }
  }

  private pollProcessing() {
    const processing = this.documents.filter(d => d.status === 'processing');
    processing.forEach(doc => {
      this.api.getDocument(doc.id).subscribe({
        next: (updated) => {
          const idx = this.documents.findIndex(d => d.id === doc.id);
          if (idx !== -1) {
            this.documents[idx] = updated;
            if (updated.status === 'ready') {
              this.toast.success(`"${updated.original_name}" is ready to query!`);
            } else if (updated.status === 'failed') {
              this.toast.error(`Processing failed for "${updated.original_name}"`);
            }
          }
          this.managePoll();
        }
      });
    });
  }

  private clearPoll() {
    if (this.pollTimer) { clearInterval(this.pollTimer); this.pollTimer = null; }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) this.upload(input.files[0]);
    input.value = '';
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.isDragging = true;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
    const file = event.dataTransfer?.files[0];
    if (file) this.upload(file);
  }

  upload(file: File) {
    const allowed = ['.pdf', '.txt', '.md'];
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!allowed.includes(ext)) {
      this.toast.error(`File type "${ext}" not supported. Use PDF, TXT, or MD.`);
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      this.toast.error('File too large. Max 20 MB.');
      return;
    }
    this.uploading = true;
    this.uploadingName = file.name;
    this.api.uploadDocument(file).subscribe({
      next: (doc) => {
        this.uploading = false;
        this.documents = [doc, ...this.documents];
        this.toast.info(`"${doc.original_name}" uploaded — processing in background…`);
        this.managePoll();
      },
      error: (err) => {
        this.uploading = false;
        this.toast.error(err.message);
      }
    });
  }

  confirmDelete(doc: Document) { this.deleteTarget = doc; }

  deleteDoc() {
    if (!this.deleteTarget) return;
    this.deleting = true;
    this.api.deleteDocument(this.deleteTarget.id).subscribe({
      next: () => {
        this.toast.success(`"${this.deleteTarget!.original_name}" deleted.`);
        this.documents = this.documents.filter(d => d.id !== this.deleteTarget!.id);
        this.deleteTarget = null;
        this.deleting = false;
      },
      error: (err) => {
        this.toast.error(err.message);
        this.deleting = false;
      }
    });
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' });
  }
}
