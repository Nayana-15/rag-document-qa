import { Injectable, signal } from '@angular/core';
import { Toast } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class ToastService {
  toasts = signal<Toast[]>([]);

  show(type: Toast['type'], message: string, duration = 4000) {
    const id = Math.random().toString(36).slice(2);
    this.toasts.update(t => [...t, { id, type, message }]);
    setTimeout(() => this.dismiss(id), duration);
  }

  dismiss(id: string) {
    this.toasts.update(t => t.filter(x => x.id !== id));
  }

  success(msg: string) { this.show('success', msg); }
  error(msg: string)   { this.show('error', msg, 6000); }
  info(msg: string)    { this.show('info', msg); }
}
