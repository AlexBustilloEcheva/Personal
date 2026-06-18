import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { AccountsApiService } from '../core/accounts-api.service';
import { CategoriesApiService } from '../core/categories-api.service';
import { TransactionsApiService } from '../core/transactions-api.service';
import { Account, Category, Transaction, TransactionSource, TransactionType } from '../core/models';

@Component({
  standalone: true,
  selector: 'app-transactions-page',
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
          <h1 class="page-title">Transactions</h1>
          <p class="page-subtitle">Movimientos manuales y futuros imports CSV / open banking.</p>
        </div>
      </div>

      <mat-card class="panel">
        <mat-card-content>
          <form [formGroup]="filtersForm" (ngSubmit)="applyFilters()">
            <div class="form-grid">
              <mat-form-field appearance="outline">
                <mat-label>Mes</mat-label>
                <input matInput type="month" formControlName="month" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Cuenta</mat-label>
                <mat-select formControlName="accountId">
                  <mat-option value="">Todas</mat-option>
                  <mat-option *ngFor="let account of accounts" [value]="account.id">{{ account.name }}</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Categoría</mat-label>
                <mat-select formControlName="categoryId">
                  <mat-option value="">Todas</mat-option>
                  <mat-option *ngFor="let category of categories" [value]="category.id">{{ category.name }}</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Tipo</mat-label>
                <mat-select formControlName="type">
                  <mat-option value="">Todos</mat-option>
                  <mat-option *ngFor="let type of transactionTypes" [value]="type">{{ type }}</mat-option>
                </mat-select>
              </mat-form-field>
            </div>

            <div class="form-actions">
              <button mat-flat-button color="primary" type="submit">Aplicar filtros</button>
              <button mat-button type="button" (click)="resetFilters()">Limpiar</button>
            </div>
          </form>
        </mat-card-content>
      </mat-card>

      <mat-card class="panel">
        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="form-grid">
              <mat-form-field appearance="outline">
                <mat-label>Cuenta</mat-label>
                <mat-select formControlName="accountId">
                  <mat-option *ngFor="let account of accounts" [value]="account.id">{{ account.name }}</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Categoría</mat-label>
                <mat-select formControlName="categoryId">
                  <mat-option value="">Sin categoría</mat-option>
                  <mat-option *ngFor="let category of categories" [value]="category.id">{{ category.name }}</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Fecha</mat-label>
                <input matInput type="date" formControlName="date" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Descripción</mat-label>
                <input matInput formControlName="description" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Importe</mat-label>
                <input matInput type="number" formControlName="amount" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Tipo</mat-label>
                <mat-select formControlName="type">
                  <mat-option *ngFor="let type of transactionTypes" [value]="type">{{ type }}</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Origen</mat-label>
                <mat-select formControlName="source">
                  <mat-option *ngFor="let source of transactionSources" [value]="source">{{ source }}</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>External ID</mat-label>
                <input matInput formControlName="externalId" />
              </mat-form-field>
              <mat-form-field appearance="outline" style="grid-column: 1 / -1;">
                <mat-label>Notas</mat-label>
                <input matInput formControlName="notes" />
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
            <table mat-table [dataSource]="transactions">
              <ng-container matColumnDef="date">
                <th mat-header-cell *matHeaderCellDef>Fecha</th>
                <td mat-cell *matCellDef="let transaction">{{ transaction.date | date:'yyyy-MM-dd' }}</td>
              </ng-container>
              <ng-container matColumnDef="description">
                <th mat-header-cell *matHeaderCellDef>Descripción</th>
                <td mat-cell *matCellDef="let transaction">{{ transaction.description }}</td>
              </ng-container>
              <ng-container matColumnDef="account">
                <th mat-header-cell *matHeaderCellDef>Cuenta</th>
                <td mat-cell *matCellDef="let transaction">{{ transaction.account?.name || '-' }}</td>
              </ng-container>
              <ng-container matColumnDef="category">
                <th mat-header-cell *matHeaderCellDef>Categoría</th>
                <td mat-cell *matCellDef="let transaction">{{ transaction.category?.name || '-' }}</td>
              </ng-container>
              <ng-container matColumnDef="type">
                <th mat-header-cell *matHeaderCellDef>Tipo</th>
                <td mat-cell *matCellDef="let transaction">{{ transaction.type }}</td>
              </ng-container>
              <ng-container matColumnDef="amount">
                <th mat-header-cell *matHeaderCellDef class="right">Importe</th>
                <td mat-cell *matCellDef="let transaction" class="right">{{ displayAmount(transaction.amount) | number:'1.2-2' }}</td>
              </ng-container>
              <ng-container matColumnDef="source">
                <th mat-header-cell *matHeaderCellDef>Origen</th>
                <td mat-cell *matCellDef="let transaction">{{ transaction.source }}</td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Acciones</th>
                <td mat-cell *matCellDef="let transaction">
                  <button mat-button type="button" (click)="edit(transaction)">Editar</button>
                  <button mat-button color="warn" type="button" (click)="remove(transaction)">Eliminar</button>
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
export class TransactionsPageComponent implements OnInit {
  transactions: Transaction[] = [];
  accounts: Account[] = [];
  categories: Category[] = [];
  editingId: string | null = null;
  displayedColumns = ['date', 'description', 'account', 'category', 'type', 'amount', 'source', 'actions'];
  transactionTypes = Object.values(TransactionType);
  transactionSources = Object.values(TransactionSource);

  filtersForm = this.fb.group({
    month: [this.currentMonth()],
    accountId: [''],
    categoryId: [''],
    type: ['']
  });

  form = this.fb.group({
    accountId: ['', Validators.required],
    categoryId: [''],
    date: [this.today(), Validators.required],
    description: ['', Validators.required],
    amount: [0, Validators.required],
    type: [TransactionType.EXPENSE, Validators.required],
    source: [TransactionSource.MANUAL, Validators.required],
    externalId: [''],
    notes: ['']
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly transactionsApi: TransactionsApiService,
    private readonly accountsApi: AccountsApiService,
    private readonly categoriesApi: CategoriesApiService
  ) {}

  ngOnInit() {
    this.accountsApi.list().subscribe((accounts) => (this.accounts = accounts));
    this.categoriesApi.list().subscribe((categories) => (this.categories = categories));
    this.loadTransactions();
  }

  applyFilters() {
    this.loadTransactions();
  }

  resetFilters() {
    this.filtersForm.reset({
      month: this.currentMonth(),
      accountId: '',
      categoryId: '',
      type: ''
    });
    this.loadTransactions();
  }

  loadTransactions() {
    const filters = this.filtersForm.getRawValue();
    this.transactionsApi
      .list({
        month: filters.month ?? undefined,
        accountId: filters.accountId || undefined,
        categoryId: filters.categoryId || undefined,
        type: (filters.type as TransactionType) || undefined
      })
      .subscribe((transactions) => (this.transactions = transactions));
  }

  save() {
    if (this.form.invalid) {
      return;
    }

    const value = this.form.getRawValue();
    const categoryId = value.categoryId === '' ? null : value.categoryId || undefined;
    const payload = {
      accountId: value.accountId ?? '',
      categoryId,
      date: value.date ?? this.today(),
      description: value.description ?? '',
      amount: Number(value.amount ?? 0),
      type: value.type ?? TransactionType.EXPENSE,
      source: value.source ?? TransactionSource.MANUAL,
      externalId: value.externalId || undefined,
      notes: value.notes || undefined
    };

    const request = this.editingId ? this.transactionsApi.update(this.editingId, payload) : this.transactionsApi.create(payload);
    request.subscribe(() => {
      this.resetForm();
      this.loadTransactions();
    });
  }

  edit(transaction: Transaction) {
    this.editingId = transaction.id;
    this.form.patchValue({
      accountId: transaction.accountId,
      categoryId: transaction.categoryId ?? '',
      date: transaction.date.slice(0, 10),
      description: transaction.description,
      amount: Math.abs(transaction.amount),
      type: transaction.type,
      source: transaction.source,
      externalId: transaction.externalId ?? '',
      notes: transaction.notes ?? ''
    });
  }

  remove(transaction: Transaction) {
    if (!confirm(`Delete transaction "${transaction.description}"?`)) {
      return;
    }
    this.transactionsApi.delete(transaction.id).subscribe(() => this.loadTransactions());
  }

  resetForm() {
    this.editingId = null;
    this.form.reset({
      accountId: '',
      categoryId: '',
      date: this.today(),
      description: '',
      amount: 0,
      type: TransactionType.EXPENSE,
      source: TransactionSource.MANUAL,
      externalId: '',
      notes: ''
    });
  }

  private currentMonth() {
    return new Date().toISOString().slice(0, 7);
  }

  private today() {
    return new Date().toISOString().slice(0, 10);
  }

  displayAmount(amount: number) {
    return Math.abs(amount);
  }
}
