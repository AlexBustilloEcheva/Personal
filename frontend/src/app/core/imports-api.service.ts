import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ImportBatch,
  ImportBatchDetail,
  ImportPreviewResponse,
  ImportSource,
  ImportSummary,
  ImportPreviewRow
} from './models';

export interface ImportConfirmPayload {
  source: ImportSource;
  accountId: string;
  fileName: string;
  rows: ImportPreviewRow[];
}

@Injectable({ providedIn: 'root' })
export class ImportsApiService {
  private readonly baseUrl = `${environment.apiUrl}/imports`;

  constructor(private readonly http: HttpClient) {}

  preview(file: File, source: ImportSource, accountId: string): Observable<ImportPreviewResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('source', source);
    formData.append('accountId', accountId);
    return this.http.post<ImportPreviewResponse>(`${this.baseUrl}/preview`, formData);
  }

  confirm(payload: ImportConfirmPayload): Observable<ImportSummary> {
    return this.http.post<ImportSummary>(`${this.baseUrl}/confirm`, payload);
  }

  list(): Observable<ImportBatch[]> {
    return this.http.get<ImportBatch[]>(this.baseUrl);
  }

  get(id: string): Observable<ImportBatchDetail> {
    return this.http.get<ImportBatchDetail>(`${this.baseUrl}/${id}`);
  }
}
