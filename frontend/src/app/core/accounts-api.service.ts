import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Account, AccountType } from './models';

export interface AccountPayload {
  name: string;
  type: AccountType;
  currency?: string;
  initialBalance: number;
}

@Injectable({ providedIn: 'root' })
export class AccountsApiService {
  private readonly baseUrl = `${environment.apiUrl}/accounts`;

  constructor(private readonly http: HttpClient) {}

  list(): Observable<Account[]> {
    return this.http.get<Account[]>(this.baseUrl);
  }

  get(id: string): Observable<Account> {
    return this.http.get<Account>(`${this.baseUrl}/${id}`);
  }

  create(payload: AccountPayload): Observable<Account> {
    return this.http.post<Account>(this.baseUrl, payload);
  }

  update(id: string, payload: Partial<AccountPayload>): Observable<Account> {
    return this.http.patch<Account>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
