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
import { Account, AccountType } from '../core/models';

@Component({
  standalone: true,
  selector: 'app-accounts-page',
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
          <h1 class="page-title">Accounts</h1>
          <p class="page-subtitle">Gestiona tus cuentas personales.</p>
        </div>
      </div>

      <mat-card class="panel">
        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="save()">
            <div class="form-grid">
              <mat-form-field appearance="outline">
                <mat-label>Nombre</mat-label>
                <input matInput formControlName="name" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Tipo</mat-label>
                <mat-select formControlName="type">
                  <mat-option *ngFor="let type of accountTypes" [value]="type">{{ type }}</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Moneda</mat-label>
                <input matInput formControlName="currency" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Saldo inicial</mat-label>
                <input matInput type="number" formControlName="initialBalance" />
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
            <table mat-table [dataSource]="accounts" class="mat-elevation-z0">
              <ng-container matColumnDef="name">
                <th mat-header-cell *matHeaderCellDef>Nombre</th>
                <td mat-cell *matCellDef="let account">{{ account.name }}</td>
              </ng-container>
              <ng-container matColumnDef="type">
                <th mat-header-cell *matHeaderCellDef>Tipo</th>
                <td mat-cell *matCellDef="let account">{{ account.type }}</td>
              </ng-container>
              <ng-container matColumnDef="currency">
                <th mat-header-cell *matHeaderCellDef>Moneda</th>
                <td mat-cell *matCellDef="let account">{{ account.currency }}</td>
              </ng-container>
              <ng-container matColumnDef="balance">
                <th mat-header-cell *matHeaderCellDef class="right">Saldo inicial</th>
                <td mat-cell *matCellDef="let account" class="right">{{ account.initialBalance | number:'1.2-2' }}</td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Acciones</th>
                <td mat-cell *matCellDef="let account">
                  <button mat-button type="button" (click)="edit(account)">Editar</button>
                  <button mat-button color="warn" type="button" (click)="remove(account)">Eliminar</button>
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
export class AccountsPageComponent implements OnInit {
  accounts: Account[] = [];
  editingId: string | null = null;
  displayedColumns = ['name', 'type', 'currency', 'balance', 'actions'];
  accountTypes = Object.values(AccountType);

  form = this.fb.group({
    name: ['', Validators.required],
    type: [AccountType.BANK, Validators.required],
    currency: ['EUR', Validators.required],
    initialBalance: [0, Validators.required]
  });

  constructor(private readonly fb: FormBuilder, private readonly api: AccountsApiService) {}

  ngOnInit() {
    this.loadAccounts();
  }

  loadAccounts() {
    this.api.list().subscribe((accounts) => (this.accounts = accounts));
  }

  save() {
    if (this.form.invalid) {
      return;
    }

    const value = this.form.getRawValue();
    const payload = {
      name: value.name ?? '',
      type: value.type ?? AccountType.BANK,
      currency: value.currency ?? 'EUR',
      initialBalance: Number(value.initialBalance ?? 0)
    };

    const request = this.editingId ? this.api.update(this.editingId, payload) : this.api.create(payload);
    request.subscribe(() => {
      this.resetForm();
      this.loadAccounts();
    });
  }

  edit(account: Account) {
    this.editingId = account.id;
    this.form.patchValue({
      name: account.name,
      type: account.type,
      currency: account.currency,
      initialBalance: account.initialBalance
    });
  }

  remove(account: Account) {
    if (!confirm(`Delete account "${account.name}"?`)) {
      return;
    }
    this.api.delete(account.id).subscribe(() => this.loadAccounts());
  }

  resetForm() {
    this.editingId = null;
    this.form.reset({
      name: '',
      type: AccountType.BANK,
      currency: 'EUR',
      initialBalance: 0
    });
  }
}
