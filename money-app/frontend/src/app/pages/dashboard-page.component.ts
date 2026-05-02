import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { DashboardApiService } from '../core/dashboard-api.service';
import { CategoryBreakdownItem, MonthlySummary } from '../core/models';

@Component({
  standalone: true,
  selector: 'app-dashboard-page',
  imports: [CommonModule, ReactiveFormsModule, MatCardModule, MatFormFieldModule, MatInputModule, MatTableModule],
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Dashboard</h1>
          <p class="page-subtitle">Resumen mensual de tu situación financiera.</p>
        </div>
        <mat-form-field appearance="outline">
          <mat-label>Mes</mat-label>
          <input matInput [formControl]="monthControl" type="month" />
        </mat-form-field>
      </div>

      <section class="stats-grid">
        <mat-card class="panel">
          <mat-card-content>
            <div class="muted">Ingresos</div>
            <div class="stat-value">{{ (summary?.income ?? 0) | number:'1.2-2' }} €</div>
          </mat-card-content>
        </mat-card>
        <mat-card class="panel">
          <mat-card-content>
            <div class="muted">Gastos</div>
            <div class="stat-value">{{ (summary?.expenses ?? 0) | number:'1.2-2' }} €</div>
          </mat-card-content>
        </mat-card>
        <mat-card class="panel">
          <mat-card-content>
            <div class="muted">Ahorro</div>
            <div class="stat-value">{{ (summary?.savings ?? 0) | number:'1.2-2' }} €</div>
          </mat-card-content>
        </mat-card>
        <mat-card class="panel">
          <mat-card-content>
            <div class="muted">Tasa de ahorro</div>
            <div class="stat-value">{{ (summary?.savingRate ?? 0) | percent:'1.0-1' }}</div>
          </mat-card-content>
        </mat-card>
        <mat-card class="panel">
          <mat-card-content>
            <div class="muted">Movimientos</div>
            <div class="stat-value">{{ summary?.transactionCount ?? 0 }}</div>
          </mat-card-content>
        </mat-card>
      </section>

      <mat-card class="panel">
        <mat-card-content>
          <div class="page-header" style="margin-bottom: 12px;">
            <div>
              <h2 style="margin: 0;">Gasto por categoría</h2>
              <p class="page-subtitle">Solo se muestran movimientos tipo EXPENSE del mes seleccionado.</p>
            </div>
          </div>

          <div class="table-wrap">
            <table mat-table [dataSource]="breakdown" class="mat-elevation-z0">
              <ng-container matColumnDef="category">
                <th mat-header-cell *matHeaderCellDef>Categoría</th>
                <td mat-cell *matCellDef="let item">{{ item.categoryName }}</td>
              </ng-container>

              <ng-container matColumnDef="amount">
                <th mat-header-cell *matHeaderCellDef class="right">Gasto</th>
                <td mat-cell *matCellDef="let item" class="right">{{ item.amount | number:'1.2-2' }} €</td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
            </table>
          </div>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .right {
        text-align: right;
      }
    `
  ]
})
export class DashboardPageComponent implements OnInit {
  monthControl = new FormControl(this.currentMonth(), { nonNullable: true });
  summary: MonthlySummary | null = null;
  breakdown: CategoryBreakdownItem[] = [];
  displayedColumns = ['category', 'amount'];

  constructor(private readonly dashboardApi: DashboardApiService) {}

  ngOnInit() {
    this.loadDashboard();
    this.monthControl.valueChanges.subscribe(() => this.loadDashboard());
  }

  private currentMonth() {
    return new Date().toISOString().slice(0, 7);
  }

  loadDashboard() {
    const month = this.monthControl.value;
    this.dashboardApi.monthlySummary(month).subscribe((summary) => (this.summary = summary));
    this.dashboardApi.categoryBreakdown(month).subscribe((breakdown) => (this.breakdown = breakdown));
  }
}
