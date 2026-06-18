import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { DashboardApiService } from '../core/dashboard-api.service';
import { getDateRangeForDashboardPreset } from '../core/dashboard-ranges';
import {
  DashboardAccountBalanceItem,
  DashboardCashFlowByAccountItem,
  DashboardCategoryBreakdownRangeItem,
  DashboardDateRange,
  DashboardMonthlyEvolutionItem,
  DashboardPeriodPreset,
  DashboardSummaryRange,
  DashboardTopExpenseItem,
  DashboardUncategorizedResponse
} from '../core/models';

@Component({
  standalone: true,
  selector: 'app-dashboard-page',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatTableModule
  ],
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Dashboard</h1>
          <p class="page-subtitle">Financial overview by period with income, expenses, transfers and investments separated.</p>
        </div>

        <div class="period-controls">
          <mat-form-field appearance="outline">
            <mat-label>Periodo</mat-label>
            <mat-select [formControl]="periodForm.controls.preset">
              <mat-option *ngFor="let preset of presets" [value]="preset.value">{{ preset.label }}</mat-option>
            </mat-select>
          </mat-form-field>

          <div class="range-label" *ngIf="selectedRange">
            <span>Rango aplicado</span>
            <strong>{{ selectedRange.startDate }} to {{ selectedRange.endDate }}</strong>
          </div>
        </div>
      </div>

      <div class="custom-range" *ngIf="periodForm.controls.preset.value === 'CUSTOM'" [formGroup]="periodForm">
        <mat-form-field appearance="outline">
          <mat-label>Fecha inicio</mat-label>
          <input matInput type="date" formControlName="customStart" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Fecha fin</mat-label>
          <input matInput type="date" formControlName="customEnd" />
        </mat-form-field>

        <button mat-flat-button color="primary" type="button" (click)="applyPeriod()">Aplicar</button>
      </div>

      <div class="alert" *ngIf="error">{{ error }}</div>
      <div class="alert neutral" *ngIf="loading">Loading dashboard...</div>

      <ng-container *ngIf="summary && !loading">
        <section class="stats-grid">
          <mat-card class="panel">
            <mat-card-content>
              <div class="muted">Ingresos</div>
              <div class="stat-value">{{ summary.income | number:'1.2-2' }} EUR</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="panel">
            <mat-card-content>
              <div class="muted">Gastos</div>
              <div class="stat-value">{{ summary.expenses | number:'1.2-2' }} EUR</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="panel">
            <mat-card-content>
              <div class="muted">Ahorro</div>
              <div class="stat-value">{{ summary.savings | number:'1.2-2' }} EUR</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="panel">
            <mat-card-content>
              <div class="muted">Tasa de ahorro</div>
              <div class="stat-value">{{ summary.savingRate | percent:'1.0-1' }}</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="panel">
            <mat-card-content>
              <div class="muted">Movimientos</div>
              <div class="stat-value">{{ summary.transactionCount }}</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="panel">
            <mat-card-content>
              <div class="muted">Saldo total estimado</div>
              <div class="stat-value">{{ summary.estimatedTotalBalance | number:'1.2-2' }} EUR</div>
            </mat-card-content>
          </mat-card>
        </section>

        <section class="stats-grid secondary">
          <mat-card class="panel">
            <mat-card-content>
              <div class="muted">Transferencias</div>
              <div class="stat-value">{{ summary.transferAmount | number:'1.2-2' }} EUR</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="panel">
            <mat-card-content>
              <div class="muted">Total inversiones</div>
              <div class="stat-value">{{ summary.investmentAmount | number:'1.2-2' }} EUR</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="panel">
            <mat-card-content>
              <div class="muted">Nº movimientos de inversión</div>
              <div class="stat-value">{{ summary.investmentCount }}</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="panel">
            <mat-card-content>
              <div class="muted">Compras de inversión</div>
              <div class="stat-value">{{ summary.investmentBuyAmount | number:'1.2-2' }} EUR</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="panel">
            <mat-card-content>
              <div class="muted">Ventas de inversión</div>
              <div class="stat-value">{{ summary.investmentSellAmount | number:'1.2-2' }} EUR</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="panel">
            <mat-card-content>
              <div class="muted">Balance neto de inversión</div>
              <div class="stat-value">{{ summary.investmentNetAmount | number:'1.2-2' }} EUR</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="panel">
            <mat-card-content>
              <div class="muted">Gasto medio diario</div>
              <div class="stat-value">{{ summary.averageDailyExpense | number:'1.2-2' }} EUR</div>
            </mat-card-content>
          </mat-card>
          <mat-card class="panel">
            <mat-card-content>
              <div class="muted">Gasto medio mensual</div>
              <div class="stat-value">{{ summary.averageMonthlyExpense | number:'1.2-2' }} EUR</div>
            </mat-card-content>
          </mat-card>
        </section>

        <section class="grid-layout">
          <mat-card class="panel">
            <mat-card-content>
              <div class="section-header">
                <div>
                  <h2>Saldos estimados por cuenta</h2>
                  <p class="page-subtitle">Calculado con el saldo inicial y los movimientos acumulados hasta la fecha fin seleccionada.</p>
                </div>
              </div>

              <div class="table-wrap" *ngIf="accountBalances.length; else noAccountBalances">
                <table mat-table [dataSource]="accountBalances">
                  <ng-container matColumnDef="accountName">
                    <th mat-header-cell *matHeaderCellDef>Cuenta</th>
                    <td mat-cell *matCellDef="let item">{{ item.accountName }}</td>
                  </ng-container>

                  <ng-container matColumnDef="initialBalance">
                    <th mat-header-cell *matHeaderCellDef class="right">Saldo inicial</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.initialBalance | number:'1.2-2' }} EUR</td>
                  </ng-container>

                  <ng-container matColumnDef="inflows">
                    <th mat-header-cell *matHeaderCellDef class="right">Entradas</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.inflows | number:'1.2-2' }} EUR</td>
                  </ng-container>

                  <ng-container matColumnDef="outflows">
                    <th mat-header-cell *matHeaderCellDef class="right">Salidas</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.outflows | number:'1.2-2' }} EUR</td>
                  </ng-container>

                  <ng-container matColumnDef="estimatedBalance">
                    <th mat-header-cell *matHeaderCellDef class="right">Saldo estimado</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.estimatedBalance | number:'1.2-2' }} EUR</td>
                  </ng-container>

                  <tr mat-header-row *matHeaderRowDef="balanceColumns"></tr>
                  <tr mat-row *matRowDef="let row; columns: balanceColumns;"></tr>
                </table>
              </div>
              <ng-template #noAccountBalances>
                <div class="empty-state">No account balances available for this range.</div>
              </ng-template>
            </mat-card-content>
          </mat-card>

          <mat-card class="panel">
            <mat-card-content>
              <div class="section-header">
                <div>
                  <h2>Gasto por categoria</h2>
                  <p class="page-subtitle">Solo EXPENSE dentro del rango seleccionado.</p>
                </div>
              </div>

              <div class="table-wrap" *ngIf="categoryBreakdown.length; else noCategoryBreakdown">
                <table mat-table [dataSource]="categoryBreakdown">
                  <ng-container matColumnDef="categoryName">
                    <th mat-header-cell *matHeaderCellDef>Categoría</th>
                    <td mat-cell *matCellDef="let item">{{ item.categoryName }}</td>
                  </ng-container>

                  <ng-container matColumnDef="amount">
                    <th mat-header-cell *matHeaderCellDef class="right">Importe</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.amount | number:'1.2-2' }} EUR</td>
                  </ng-container>

                  <ng-container matColumnDef="percentage">
                    <th mat-header-cell *matHeaderCellDef class="right">%</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.percentage | percent:'1.0-1' }}</td>
                  </ng-container>

                  <ng-container matColumnDef="transactionCount">
                    <th mat-header-cell *matHeaderCellDef class="right">Nº movimientos</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.transactionCount }}</td>
                  </ng-container>

                  <tr mat-header-row *matHeaderRowDef="categoryColumns"></tr>
                  <tr mat-row *matRowDef="let row; columns: categoryColumns;"></tr>
                </table>
              </div>
              <ng-template #noCategoryBreakdown>
                <div class="empty-state">No expense data for this range.</div>
              </ng-template>
            </mat-card-content>
          </mat-card>

          <mat-card class="panel">
            <mat-card-content>
              <div class="section-header">
                <div>
                  <h2>Evolucion mensual</h2>
                  <p class="page-subtitle">Income and expense only. Transfers and investments are excluded.</p>
                </div>
              </div>

              <div class="table-wrap" *ngIf="monthlyEvolution.length; else noMonthlyEvolution">
                <table mat-table [dataSource]="monthlyEvolution">
                  <ng-container matColumnDef="month">
                    <th mat-header-cell *matHeaderCellDef>Mes</th>
                    <td mat-cell *matCellDef="let item">{{ item.month }}</td>
                  </ng-container>

                  <ng-container matColumnDef="income">
                    <th mat-header-cell *matHeaderCellDef class="right">Ingresos</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.income | number:'1.2-2' }} EUR</td>
                  </ng-container>

                  <ng-container matColumnDef="expenses">
                    <th mat-header-cell *matHeaderCellDef class="right">Gastos</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.expenses | number:'1.2-2' }} EUR</td>
                  </ng-container>

                  <ng-container matColumnDef="savings">
                    <th mat-header-cell *matHeaderCellDef class="right">Ahorro</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.savings | number:'1.2-2' }} EUR</td>
                  </ng-container>

                  <ng-container matColumnDef="savingRate">
                    <th mat-header-cell *matHeaderCellDef class="right">Tasa</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.savingRate | percent:'1.0-1' }}</td>
                  </ng-container>

                  <tr mat-header-row *matHeaderRowDef="monthlyColumns"></tr>
                  <tr mat-row *matRowDef="let row; columns: monthlyColumns;"></tr>
                </table>
              </div>
              <ng-template #noMonthlyEvolution>
                <div class="empty-state">No monthly evolution data for this range.</div>
              </ng-template>
            </mat-card-content>
          </mat-card>

          <mat-card class="panel">
            <mat-card-content>
              <div class="section-header">
                <div>
                  <h2>Top gastos</h2>
                  <p class="page-subtitle">Largest expense transactions within the selected range.</p>
                </div>
              </div>

              <div class="table-wrap" *ngIf="topExpenses.length; else noTopExpenses">
                <table mat-table [dataSource]="topExpenses">
                  <ng-container matColumnDef="date">
                    <th mat-header-cell *matHeaderCellDef>Fecha</th>
                    <td mat-cell *matCellDef="let item">{{ item.date }}</td>
                  </ng-container>

                  <ng-container matColumnDef="description">
                    <th mat-header-cell *matHeaderCellDef>Descripción</th>
                    <td mat-cell *matCellDef="let item">{{ item.description }}</td>
                  </ng-container>

                  <ng-container matColumnDef="accountName">
                    <th mat-header-cell *matHeaderCellDef>Cuenta</th>
                    <td mat-cell *matCellDef="let item">{{ item.accountName }}</td>
                  </ng-container>

                  <ng-container matColumnDef="categoryName">
                    <th mat-header-cell *matHeaderCellDef>Categoría</th>
                    <td mat-cell *matCellDef="let item">{{ item.categoryName }}</td>
                  </ng-container>

                  <ng-container matColumnDef="amount">
                    <th mat-header-cell *matHeaderCellDef class="right">Importe</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.amount | number:'1.2-2' }} EUR</td>
                  </ng-container>

                  <tr mat-header-row *matHeaderRowDef="topExpenseColumns"></tr>
                  <tr mat-row *matRowDef="let row; columns: topExpenseColumns;"></tr>
                </table>
              </div>
              <ng-template #noTopExpenses>
                <div class="empty-state">No expense items found.</div>
              </ng-template>
            </mat-card-content>
          </mat-card>

          <mat-card class="panel">
            <mat-card-content>
              <div class="section-header">
                <div>
                  <h2>Movimientos por revisar</h2>
                  <p class="page-subtitle">Rows categorized as Otros or without category.</p>
                </div>
              </div>

              <div class="review-summary">
                <div>
                  <span class="muted">Otros</span>
                  <strong>{{ uncategorized.summary.otherCount }}</strong>
                </div>
                <div>
                  <span class="muted">Importe en Otros</span>
                  <strong>{{ uncategorized.summary.otherAmount | number:'1.2-2' }} EUR</strong>
                </div>
                <div>
                  <span class="muted">Sin categoria</span>
                  <strong>{{ uncategorized.summary.uncategorizedCount }}</strong>
                </div>
                <div>
                  <span class="muted">Importe sin categoria</span>
                  <strong>{{ uncategorized.summary.uncategorizedAmount | number:'1.2-2' }} EUR</strong>
                </div>
              </div>

              <div class="table-wrap" *ngIf="uncategorized.items.length; else noUncategorized">
                <table mat-table [dataSource]="uncategorized.items">
                  <ng-container matColumnDef="date">
                    <th mat-header-cell *matHeaderCellDef>Fecha</th>
                    <td mat-cell *matCellDef="let item">{{ item.date }}</td>
                  </ng-container>

                  <ng-container matColumnDef="description">
                    <th mat-header-cell *matHeaderCellDef>Descripción</th>
                    <td mat-cell *matCellDef="let item">{{ item.description }}</td>
                  </ng-container>

                  <ng-container matColumnDef="accountName">
                    <th mat-header-cell *matHeaderCellDef>Cuenta</th>
                    <td mat-cell *matCellDef="let item">{{ item.accountName }}</td>
                  </ng-container>

                  <ng-container matColumnDef="categoryName">
                    <th mat-header-cell *matHeaderCellDef>Categoría</th>
                    <td mat-cell *matCellDef="let item">{{ item.categoryName }}</td>
                  </ng-container>

                  <ng-container matColumnDef="amount">
                    <th mat-header-cell *matHeaderCellDef class="right">Importe</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.amount | number:'1.2-2' }} EUR</td>
                  </ng-container>

                  <tr mat-header-row *matHeaderRowDef="reviewColumns"></tr>
                  <tr mat-row *matRowDef="let row; columns: reviewColumns;"></tr>
                </table>
              </div>
              <ng-template #noUncategorized>
                <div class="empty-state">No review items found.</div>
              </ng-template>
            </mat-card-content>
          </mat-card>

          <mat-card class="panel">
            <mat-card-content>
              <div class="section-header">
                <div>
                  <h2>Flujo por cuenta</h2>
                  <p class="page-subtitle">Income, expenses, transfers and investments per account.</p>
                </div>
              </div>

              <div class="table-wrap" *ngIf="cashFlowByAccount.length; else noCashFlow">
                <table mat-table [dataSource]="cashFlowByAccount">
                  <ng-container matColumnDef="accountName">
                    <th mat-header-cell *matHeaderCellDef>Cuenta</th>
                    <td mat-cell *matCellDef="let item">{{ item.accountName }}</td>
                  </ng-container>

                  <ng-container matColumnDef="income">
                    <th mat-header-cell *matHeaderCellDef class="right">Ingresos</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.income | number:'1.2-2' }} EUR</td>
                  </ng-container>

                  <ng-container matColumnDef="expenses">
                    <th mat-header-cell *matHeaderCellDef class="right">Gastos</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.expenses | number:'1.2-2' }} EUR</td>
                  </ng-container>

                  <ng-container matColumnDef="transfers">
                    <th mat-header-cell *matHeaderCellDef class="right">Transferencias</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.transfers | number:'1.2-2' }} EUR</td>
                  </ng-container>

                  <ng-container matColumnDef="investments">
                    <th mat-header-cell *matHeaderCellDef class="right">Inversiones</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.investments | number:'1.2-2' }} EUR</td>
                  </ng-container>

                  <ng-container matColumnDef="netDailyCashFlow">
                    <th mat-header-cell *matHeaderCellDef class="right">Balance diario</th>
                    <td mat-cell *matCellDef="let item" class="right">{{ item.netDailyCashFlow | number:'1.2-2' }} EUR</td>
                  </ng-container>

                  <tr mat-header-row *matHeaderRowDef="cashFlowColumns"></tr>
                  <tr mat-row *matRowDef="let row; columns: cashFlowColumns;"></tr>
                </table>
              </div>
              <ng-template #noCashFlow>
                <div class="empty-state">No account cash flow data for this range.</div>
              </ng-template>
            </mat-card-content>
          </mat-card>
        </section>
      </ng-container>

      <mat-card class="panel" *ngIf="!loading && summary && summary.transactionCount === 0">
        <mat-card-content class="empty-state">
          No transactions were found for the selected period.
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .right {
        text-align: right;
      }

      .period-controls {
        display: grid;
        gap: 12px;
        justify-items: end;
      }

      .range-label {
        display: grid;
        gap: 2px;
        text-align: right;
      }

      .custom-range {
        display: grid;
        gap: 12px;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        margin-bottom: 16px;
      }

      .alert {
        background: rgba(15, 23, 42, 0.06);
        border-radius: 12px;
        margin-bottom: 16px;
        padding: 12px 16px;
      }

      .alert.neutral {
        background: rgba(59, 130, 246, 0.08);
      }

      .secondary {
        margin-top: 16px;
      }

      .grid-layout {
        display: grid;
        gap: 16px;
        margin-top: 16px;
      }

      .section-header {
        margin-bottom: 12px;
      }

      .empty-state {
        color: rgba(15, 23, 42, 0.68);
        padding: 12px 0;
      }

      .review-summary {
        display: grid;
        gap: 12px;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        margin-bottom: 16px;
      }

      .review-summary div {
        background: rgba(15, 23, 42, 0.04);
        border-radius: 12px;
        display: grid;
        gap: 4px;
        padding: 12px 16px;
      }
    `
  ]
})
export class DashboardPageComponent implements OnInit {
  presets: Array<{ value: DashboardPeriodPreset; label: string }> = [
    { value: 'THIS_MONTH', label: 'Este mes' },
    { value: 'PREVIOUS_MONTH', label: 'Mes anterior' },
    { value: 'LAST_3_MONTHS', label: 'Últimos 3 meses' },
    { value: 'LAST_6_MONTHS', label: 'Últimos 6 meses' },
    { value: 'THIS_YEAR', label: 'Este año' },
    { value: 'PREVIOUS_YEAR', label: 'Año anterior' },
    { value: 'CUSTOM', label: 'Personalizado' }
  ];

  loading = false;
  error: string | null = null;
  selectedRange: DashboardDateRange = getDateRangeForDashboardPreset('THIS_MONTH');
  summary: DashboardSummaryRange | null = null;
  categoryBreakdown: DashboardCategoryBreakdownRangeItem[] = [];
  monthlyEvolution: DashboardMonthlyEvolutionItem[] = [];
  topExpenses: DashboardTopExpenseItem[] = [];
  accountBalances: DashboardAccountBalanceItem[] = [];
  uncategorized: DashboardUncategorizedResponse = {
    summary: {
      otherCount: 0,
      otherAmount: 0,
      uncategorizedCount: 0,
      uncategorizedAmount: 0
    },
    items: []
  };
  cashFlowByAccount: DashboardCashFlowByAccountItem[] = [];

  categoryColumns = ['categoryName', 'amount', 'percentage', 'transactionCount'];
  monthlyColumns = ['month', 'income', 'expenses', 'savings', 'savingRate'];
  topExpenseColumns = ['date', 'description', 'accountName', 'categoryName', 'amount'];
  reviewColumns = ['date', 'description', 'accountName', 'categoryName', 'amount'];
  cashFlowColumns = ['accountName', 'income', 'expenses', 'transfers', 'investments', 'netDailyCashFlow'];
  balanceColumns = ['accountName', 'initialBalance', 'inflows', 'outflows', 'estimatedBalance'];

  periodForm = this.fb.group({
    preset: ['THIS_MONTH' as DashboardPeriodPreset, Validators.required],
    customStart: [''],
    customEnd: ['']
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly dashboardApi: DashboardApiService
  ) {}

  ngOnInit() {
    this.periodForm.controls.preset.valueChanges.subscribe((preset) => {
      if (preset && preset !== 'CUSTOM') {
        this.applyPeriod();
      }
    });

    this.loadDashboard(this.selectedRange);
  }

  applyPeriod() {
    const preset = this.periodForm.controls.preset.value as DashboardPeriodPreset;
    const range = this.resolveRange(preset);
    if (!range) {
      return;
    }

    this.selectedRange = range;
    this.loadDashboard(range);
  }

  private resolveRange(preset: DashboardPeriodPreset): DashboardDateRange | null {
    if (preset === 'CUSTOM') {
      const startDate = this.periodForm.controls.customStart.value;
      const endDate = this.periodForm.controls.customEnd.value;

      if (!startDate || !endDate) {
        this.error = 'Select both start and end dates for a custom period.';
        return null;
      }

      this.error = null;
      return { startDate, endDate };
    }

    this.error = null;
    return getDateRangeForDashboardPreset(preset);
  }

  private loadDashboard(range: DashboardDateRange) {
    this.loading = true;
    this.error = null;

    forkJoin({
      summary: this.dashboardApi.summaryRange(range),
      categoryBreakdown: this.dashboardApi.categoryBreakdownRange(range),
      monthlyEvolution: this.dashboardApi.monthlyEvolution(range),
      topExpenses: this.dashboardApi.topExpenses(range, 10),
      uncategorized: this.dashboardApi.uncategorized(range),
      cashFlowByAccount: this.dashboardApi.cashFlowByAccount(range),
      accountBalances: this.dashboardApi.accountBalances(range)
    }).subscribe({
      next: (result) => {
        this.summary = result.summary;
        this.categoryBreakdown = result.categoryBreakdown;
        this.monthlyEvolution = result.monthlyEvolution;
        this.topExpenses = result.topExpenses;
        this.uncategorized = result.uncategorized;
        this.cashFlowByAccount = result.cashFlowByAccount;
        this.accountBalances = result.accountBalances;
        this.selectedRange = range;
        this.loading = false;
      },
      error: () => {
        this.error = 'Could not load dashboard data.';
        this.loading = false;
      }
    });
  }
}
