import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CategoryBreakdownItem, MonthlySummary } from './models';

@Injectable({ providedIn: 'root' })
export class DashboardApiService {
  private readonly baseUrl = `${environment.apiUrl}/dashboard`;

  constructor(private readonly http: HttpClient) {}

  monthlySummary(month: string): Observable<MonthlySummary> {
    return this.http.get<MonthlySummary>(`${this.baseUrl}/monthly-summary`, {
      params: new HttpParams().set('month', month)
    });
  }

  categoryBreakdown(month: string): Observable<CategoryBreakdownItem[]> {
    return this.http.get<CategoryBreakdownItem[]>(`${this.baseUrl}/category-breakdown`, {
      params: new HttpParams().set('month', month)
    });
  }
}
