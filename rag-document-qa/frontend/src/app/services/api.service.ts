import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  Document,
  DocumentListResponse,
  QueryRequest,
  QueryResponse,
  QueryLogEntry,
  HealthResponse
} from '../models/api.models';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // ── Health ────────────────────────────────────────────────────
  health(): Observable<HealthResponse> {
    return this.http.get<HealthResponse>(`${this.base}/health`).pipe(catchError(this.handleError));
  }

  // ── Documents ─────────────────────────────────────────────────
  uploadDocument(file: File): Observable<Document> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<Document>(`${this.base}/documents/upload`, form).pipe(catchError(this.handleError));
  }

  listDocuments(): Observable<DocumentListResponse> {
    return this.http.get<DocumentListResponse>(`${this.base}/documents/`).pipe(catchError(this.handleError));
  }

  getDocument(id: number): Observable<Document> {
    return this.http.get<Document>(`${this.base}/documents/${id}`).pipe(catchError(this.handleError));
  }

  deleteDocument(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/documents/${id}`).pipe(catchError(this.handleError));
  }

  // ── Query ─────────────────────────────────────────────────────
  query(payload: QueryRequest): Observable<QueryResponse> {
    return this.http.post<QueryResponse>(`${this.base}/query/`, payload).pipe(catchError(this.handleError));
  }

  queryHistory(limit = 20): Observable<QueryLogEntry[]> {
    return this.http.get<QueryLogEntry[]>(`${this.base}/query/history?limit=${limit}`).pipe(catchError(this.handleError));
  }

  // ── Error Handling ────────────────────────────────────────────
  private handleError(error: HttpErrorResponse) {
    let message = 'An unexpected error occurred';
    if (error.status === 0) {
      message = 'Cannot reach the API server. Is the backend running?';
    } else if (error.error?.detail) {
      message = typeof error.error.detail === 'string'
        ? error.error.detail
        : JSON.stringify(error.error.detail);
    } else if (error.message) {
      message = error.message;
    }
    return throwError(() => new Error(message));
  }
}
