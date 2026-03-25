import { Component, OnInit, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ToastService } from './services/toast.service';
import { ApiService } from './services/api.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule],
  template: `
    <div class="app-shell">
      <!-- Sidebar Navigation -->
      <nav class="sidebar">
        <div class="logo">
          <div class="logo-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
          </div>
          <span class="logo-text">RAG<span class="accent">.QA</span></span>
        </div>

        <div class="nav-section">
          <span class="nav-label">Navigation</span>
          <a routerLink="/home" routerLinkActive="active" class="nav-item">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" stroke="currentColor" stroke-width="1.5"/></svg>
            <span>Overview</span>
          </a>
          <a routerLink="/documents" routerLinkActive="active" class="nav-item">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" stroke="currentColor" stroke-width="1.5"/><polyline points="14 2 14 8 20 8" stroke="currentColor" stroke-width="1.5"/></svg>
            <span>Documents</span>
          </a>
          <a routerLink="/query" routerLinkActive="active" class="nav-item">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="8" stroke="currentColor" stroke-width="1.5"/><line x1="21" y1="21" x2="16.65" y2="16.65" stroke="currentColor" stroke-width="1.5"/></svg>
            <span>Query</span>
          </a>
          <a routerLink="/history" routerLinkActive="active" class="nav-item">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.5"/><polyline points="12 6 12 12 16 14" stroke="currentColor" stroke-width="1.5"/></svg>
            <span>History</span>
          </a>
        </div>

        <div class="sidebar-footer">
          <div class="api-status" [class.online]="apiOnline" [class.offline]="!apiOnline">
            <span class="status-dot"></span>
            <span>API {{ apiOnline ? 'Online' : 'Offline' }}</span>
          </div>
          <div class="version">v1.0.0</div>
        </div>
      </nav>

      <!-- Main content -->
      <main class="main-content">
        <router-outlet />
      </main>
    </div>

    <!-- Toast Notifications -->
    <div class="toast-container">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast {{ toast.type }}" (click)="toastService.dismiss(toast.id)">
          <span class="toast-icon">
            @if (toast.type === 'success') { ✓ }
            @else if (toast.type === 'error') { ✕ }
            @else { ℹ }
          </span>
          <span>{{ toast.message }}</span>
        </div>
      }
    </div>
  `,
  styles: [`
    .app-shell {
      display: flex;
      min-height: 100vh;
    }

    .sidebar {
      width: 220px;
      min-height: 100vh;
      background: var(--bg-card);
      border-right: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      padding: 20px 0;
      position: sticky;
      top: 0;
      height: 100vh;
      overflow: hidden;
      flex-shrink: 0;
      z-index: 10;
    }

    .logo {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 20px 20px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 8px;
    }

    .logo-icon {
      width: 36px;
      height: 36px;
      background: var(--accent-glow);
      border: 1px solid rgba(61, 111, 255, 0.3);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--accent);
      flex-shrink: 0;
    }

    .logo-text {
      font-family: var(--mono);
      font-size: 1.1rem;
      font-weight: 700;
      color: var(--text);
      letter-spacing: -0.02em;
    }

    .logo-text .accent { color: var(--accent); }

    .nav-section {
      padding: 8px 12px;
      flex: 1;
    }

    .nav-label {
      display: block;
      font-size: 0.68rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--text-muted);
      padding: 0 8px;
      margin-bottom: 4px;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 12px;
      border-radius: 8px;
      color: var(--text-secondary);
      text-decoration: none;
      font-size: 0.88rem;
      font-weight: 500;
      transition: all var(--transition);
      margin-bottom: 2px;

      svg { flex-shrink: 0; opacity: 0.7; }

      &:hover {
        background: var(--bg-elevated);
        color: var(--text);
        svg { opacity: 1; }
      }

      &.active {
        background: var(--accent-glow);
        color: var(--accent);
        border: 1px solid rgba(61, 111, 255, 0.2);
        svg { opacity: 1; color: var(--accent); }
      }
    }

    .sidebar-footer {
      padding: 16px 20px 0;
      border-top: 1px solid var(--border);
      margin-top: auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .api-status {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.75rem;
      color: var(--text-secondary);

      .status-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--text-muted);
        flex-shrink: 0;
      }

      &.online { color: var(--success); .status-dot { background: var(--success); box-shadow: 0 0 0 3px var(--success-dim); } }
      &.offline { color: var(--danger); .status-dot { background: var(--danger); } }
    }

    .version {
      font-family: var(--mono);
      font-size: 0.7rem;
      color: var(--text-muted);
    }

    .main-content {
      flex: 1;
      overflow-y: auto;
      min-height: 100vh;
    }

    .toast-icon {
      font-size: 0.85rem;
      font-weight: 700;
      flex-shrink: 0;
    }

    @media (max-width: 768px) {
      .sidebar { width: 60px; }
      .nav-label, .logo-text, .nav-item span, .api-status span, .version { display: none; }
      .logo { justify-content: center; padding: 0 0 16px; }
      .nav-item { justify-content: center; padding: 10px; }
      .sidebar-footer { justify-content: center; padding: 12px 0 0; }
    }
  `]
})
export class AppComponent implements OnInit {
  toastService = inject(ToastService);
  private api = inject(ApiService);
  apiOnline = false;

  ngOnInit() {
    this.checkHealth();
    setInterval(() => this.checkHealth(), 30000);
  }

  checkHealth() {
    this.api.health().subscribe({
      next: () => this.apiOnline = true,
      error: () => this.apiOnline = false
    });
  }
}
