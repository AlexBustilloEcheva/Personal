import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  DashboardAccountBalanceItem,
  DashboardCashFlowByAccountItem,
  DashboardCategoryBreakdownRangeItem,
  DashboardDateRange,
  DashboardMonthlyEvolutionItem,
  DashboardSummaryRange,
  DashboardTopExpenseItem,
  DashboardUncategorizedResponse,
  CategoryBreakdownItem,
  MonthlySummary
} from './models';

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

  summaryRange(range: DashboardDateRange): Observable<DashboardSummaryRange> {
    return this.http.get<DashboardSummaryRange>(`${this.baseUrl}/summary`, {
      params: this.rangeParams(range)
    });
  }

  categoryBreakdownRange(range: DashboardDateRange): Observable<DashboardCategoryBreakdownRangeItem[]> {
    return this.http.get<DashboardCategoryBreakdownRangeItem[]>(`${this.baseUrl}/category-breakdown-range`, {
      params: this.rangeParams(range)
    });
  }

  monthlyEvolution(range: DashboardDateRange): Observable<DashboardMonthlyEvolutionItem[]> {
    return this.http.get<DashboardMonthlyEvolutionItem[]>(`${this.baseUrl}/monthly-evolution`, {
      params: this.rangeParams(range)
    });
  }

  topExpenses(range: DashboardDateRange, limit = 10): Observable<DashboardTopExpenseItem[]> {
    return this.http.get<DashboardTopExpenseItem[]>(`${this.baseUrl}/top-expenses`, {
      params: this.rangeParams(range).set('limit', String(limit))
    });
  }

  uncategorized(range: DashboardDateRange): Observable<DashboardUncategorizedResponse> {
    return this.http.get<DashboardUncategorizedResponse>(`${this.baseUrl}/uncategorized`, {
      params: this.rangeParams(range)
    });
  }

  cashFlowByAccount(range: DashboardDateRange): Observable<DashboardCashFlowByAccountItem[]> {
    return this.http.get<DashboardCashFlowByAccountItem[]>(`${this.baseUrl}/cash-flow-by-account`, {
      params: this.rangeParams(range)
    });
  }

  accountBalances(range: DashboardDateRange): Observable<DashboardAccountBalanceItem[]> {
    return this.http.get<DashboardAccountBalanceItem[]>(`${this.baseUrl}/account-balances`, {
      params: this.rangeParams(range)
    });
  }

  private rangeParams(range: DashboardDateRange) {
    return new HttpParams().set('startDate', range.startDate).set('endDate', range.endDate);
  }
}
