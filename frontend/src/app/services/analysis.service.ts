import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { FinalReport, ProgressMessage } from '../models/report.model';

const API = 'http://localhost:8000';

@Injectable({ providedIn: 'root' })
export class AnalysisService {
  private ws: WebSocket | null = null;

  constructor(private http: HttpClient) {}

  upload(file: File): Observable<{ job_id: string; filename: string }> {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<{ job_id: string; filename: string }>(`${API}/upload`, form);
  }

  connectProgress(jobId: string): Observable<ProgressMessage> {
    const subject = new Subject<ProgressMessage>();

    this.ws = new WebSocket(`ws://localhost:8000/ws/${jobId}`);

    this.ws.onmessage = (event) => {
      try {
        const msg: ProgressMessage = JSON.parse(event.data);
        subject.next(msg);
        if (msg.type === 'complete' || msg.type === 'error') {
          subject.complete();
          this.ws?.close();
        }
      } catch {
        // ignore parse errors
      }
    };

    this.ws.onerror = () => {
      subject.error(new Error('WebSocket connection failed'));
    };

    this.ws.onclose = () => {
      if (!subject.closed) subject.complete();
    };

    return subject.asObservable();
  }

  getReport(jobId: string): Observable<FinalReport> {
    return this.http.get<FinalReport>(`${API}/report/${jobId}`);
  }

  disconnect(): void {
    this.ws?.close();
    this.ws = null;
  }
}
