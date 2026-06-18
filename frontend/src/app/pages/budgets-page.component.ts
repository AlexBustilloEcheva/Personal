import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { BudgetsApiService } from '../core/budgets-api.service';
import { CategoriesApiService } from '../core/categories-api.service';
import { Budget, Category, TransactionType } from '../core/models';

@Component({
  standalone: true,
  selector: 'app-budgets-page',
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
          <h1 class="page-title">Budgets</h1>
          <p class="page-subtitle">Presupuestos mensuales por categoría.</p>
        </div>
      </div>

      <mat-card class="panel">
        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="form-grid">
              <mat-form-field appearance="outline">
                <mat-label>Categoría</mat-label>
                <mat-select formControlName="categoryId">
                  <mat-option *ngFor="let category of expenseCategories" [value]="category.id">{{ category.name }}</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Mes</mat-label>
                <input matInput type="month" formControlName="month" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Límite</mat-label>
                <input matInput type="number" formControlName="limitAmount" />
              </mat-form-field>
            </div>

            <div class="form-actions">
              <button mat-flat-button color="primary" type="submit">
                {{ editingId ? 'Actualizar' : 'Crear' }}
              </button>
              <button mat-button type="button" (click)="resetForm()" *ngIf="editingId">Cancelar</button>
            </div>
          </form>
        </mat-card-content>
      </mat-card>

      <mat-card class="panel">
        <mat-card-content>
          <div class="table-wrap">
            <table mat-table [dataSource]="budgets">
              <ng-container matColumnDef="category">
                <th mat-header-cell *matHeaderCellDef>Categoría</th>
                <td mat-cell *matCellDef="let budget">{{ budget.category?.name || '-' }}</td>
              </ng-container>
              <ng-container matColumnDef="month">
                <th mat-header-cell *matHeaderCellDef>Mes</th>
                <td mat-cell *matCellDef="let budget">{{ budget.month }}</td>
              </ng-container>
              <ng-container matColumnDef="limitAmount">
                <th mat-header-cell *matHeaderCellDef class="right">Límite</th>
                <td mat-cell *matCellDef="let budget" class="right">{{ budget.limitAmount | number:'1.2-2' }} €</td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Acciones</th>
                <td mat-cell *matCellDef="let budget">
                  <button mat-button type="button" (click)="edit(budget)">Editar</button>
                  <button mat-button color="warn" type="button" (click)="remove(budget)">Eliminar</button>
                </td>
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
export class BudgetsPageComponent implements OnInit {
  budgets: Budget[] = [];
  categories: Category[] = [];
  expenseCategories: Category[] = [];
  editingId: string | null = null;
  displayedColumns = ['category', 'month', 'limitAmount', 'actions'];

  form = this.fb.group({
    categoryId: ['', Validators.required],
    month: [this.currentMonth(), Validators.required],
    limitAmount: [0, Validators.required]
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly budgetsApi: BudgetsApiService,
    private readonly categoriesApi: CategoriesApiService
  ) {}

  ngOnInit() {
    this.categoriesApi.list().subscribe((categories) => {
      this.categories = categories;
      this.expenseCategories = categories.filter((category) => category.type === TransactionType.EXPENSE);
    });
    this.loadBudgets();
  }

  loadBudgets() {
    this.budgetsApi.list().subscribe((budgets) => (this.budgets = budgets));
  }

  save() {
    if (this.form.invalid) {
      return;
    }

    const value = this.form.getRawValue();
    const payload = {
      categoryId: value.categoryId ?? '',
      month: value.month ?? this.currentMonth(),
      limitAmount: Number(value.limitAmount ?? 0)
    };

    const request = this.editingId ? this.budgetsApi.update(this.editingId, payload) : this.budgetsApi.create(payload);
    request.subscribe(() => {
      this.resetForm();
      this.loadBudgets();
    });
  }

  edit(budget: Budget) {
    this.editingId = budget.id;
    this.form.patchValue({
      categoryId: budget.categoryId,
      month: budget.month,
      limitAmount: budget.limitAmount
    });
  }

  remove(budget: Budget) {
    if (!confirm(`Delete budget for ${budget.month}?`)) {
      return;
    }
    this.budgetsApi.delete(budget.id).subscribe(() => this.loadBudgets());
  }

  resetForm() {
    this.editingId = null;
    this.form.reset({
      categoryId: '',
      month: this.currentMonth(),
      limitAmount: 0
    });
  }

  private currentMonth() {
    return new Date().toISOString().slice(0, 7);
  }
}
