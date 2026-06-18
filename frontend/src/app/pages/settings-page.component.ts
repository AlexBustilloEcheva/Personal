import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { TransactionsApiService } from '../core/transactions-api.service';
import { TransactionsRecategorizeSummary } from '../core/models';

@Component({
  standalone: true,
  selector: 'app-settings-page',
  imports: [CommonModule, MatCardModule, MatButtonModule],
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Settings</h1>
          <p class="page-subtitle">Utilities for imports, recategorization and future configuration.</p>
        </div>
      </div>

      <mat-card class="panel">
        <mat-card-content class="stack">
          <p>Recategoriza movimientos historicos usando las reglas actuales de Trade Republic y categorizacion.</p>
          <button mat-flat-button color="primary" type="button" (click)="recategorize()" [disabled]="loading">
            Recategorizar movimientos existentes
          </button>

          <div class="summary" *ngIf="summary">
            <div>Checked: {{ summary.checked }}</div>
            <div>Updated: {{ summary.updated }}</div>
            <div>Investment updated: {{ summary.investmentUpdated }}</div>
            <div>Transfer updated: {{ summary.transferUpdated }}</div>
            <div>Income updated: {{ summary.incomeUpdated }}</div>
            <div>Expense category updated: {{ summary.expenseCategoryUpdated }}</div>
          </div>

          <div class="muted" *ngIf="error">{{ error }}</div>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .stack {
        display: grid;
        gap: 16px;
      }

      .summary {
        display: grid;
        gap: 4px;
        background: rgba(15, 23, 42, 0.04);
        border-radius: 12px;
        padding: 12px 16px;
      }
    `
  ]
})
export class SettingsPageComponent {
  loading = false;
  summary: TransactionsRecategorizeSummary | null = null;
  error: string | null = null;

  constructor(private readonly transactionsApi: TransactionsApiService) {}

  recategorize() {
    this.loading = true;
    this.error = null;
    this.transactionsApi.recategorize().subscribe({
      next: (summary) => {
        this.summary = summary;
        this.loading = false;
      },
      error: () => {
        this.error = 'No se pudo recategorizar en este momento.';
        this.loading = false;
      }
    });
  }
}
