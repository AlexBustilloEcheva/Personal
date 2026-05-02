import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Budget } from './models';

export interface BudgetPayload {
  categoryId: string;
  month: string;
  limitAmount: number;
}

@Injectable({ providedIn: 'root' })
export class BudgetsApiService {
  private readonly baseUrl = `${environment.apiUrl}/budgets`;

  constructor(private readonly http: HttpClient) {}

  list(): Observable<Budget[]> {
    return this.http.get<Budget[]>(this.baseUrl);
  }

  create(payload: BudgetPayload): Observable<Budget> {
    return this.http.post<Budget>(this.baseUrl, payload);
  }

  update(id: string, payload: Partial<BudgetPayload>): Observable<Budget> {
    return this.http.patch<Budget>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
