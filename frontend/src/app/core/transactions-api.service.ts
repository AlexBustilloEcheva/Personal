import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Transaction, TransactionSource, TransactionType, TransactionsRecategorizeSummary } from './models';

export interface TransactionFilters {
  month?: string;
  accountId?: string;
  categoryId?: string;
  type?: TransactionType;
}

export interface TransactionPayload {
  accountId: string;
  categoryId?: string | null;
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  source?: TransactionSource;
  externalId?: string;
  notes?: string;
}

@Injectable({ providedIn: 'root' })
export class TransactionsApiService {
  private readonly baseUrl = `${environment.apiUrl}/transactions`;

  constructor(private readonly http: HttpClient) {}

  list(filters: TransactionFilters = {}): Observable<Transaction[]> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return this.http.get<Transaction[]>(this.baseUrl, { params });
  }

  get(id: string): Observable<Transaction> {
    return this.http.get<Transaction>(`${this.baseUrl}/${id}`);
  }

  create(payload: TransactionPayload): Observable<Transaction> {
    return this.http.post<Transaction>(this.baseUrl, payload);
  }

  update(id: string, payload: Partial<TransactionPayload>): Observable<Transaction> {
    return this.http.patch<Transaction>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  recategorize(): Observable<TransactionsRecategorizeSummary> {
    return this.http.post<TransactionsRecategorizeSummary>(`${this.baseUrl}/recategorize`, {});
  }
}
