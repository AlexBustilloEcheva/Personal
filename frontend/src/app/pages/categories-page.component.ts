import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { CategoriesApiService } from '../core/categories-api.service';
import { Category, TransactionType } from '../core/models';

@Component({
  standalone: true,
  selector: 'app-categories-page',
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
          <h1 class="page-title">Categories</h1>
          <p class="page-subtitle">Clasifica ingresos, gastos, transferencias e inversiones.</p>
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
                  <mat-option *ngFor="let type of transactionTypes" [value]="type">{{ type }}</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Color</mat-label>
                <input matInput formControlName="color" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Icono</mat-label>
                <input matInput formControlName="icon" />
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
            <table mat-table [dataSource]="categories">
              <ng-container matColumnDef="name">
                <th mat-header-cell *matHeaderCellDef>Nombre</th>
                <td mat-cell *matCellDef="let category">{{ category.name }}</td>
              </ng-container>
              <ng-container matColumnDef="type">
                <th mat-header-cell *matHeaderCellDef>Tipo</th>
                <td mat-cell *matCellDef="let category">{{ category.type }}</td>
              </ng-container>
              <ng-container matColumnDef="color">
                <th mat-header-cell *matHeaderCellDef>Color</th>
                <td mat-cell *matCellDef="let category">{{ category.color || '-' }}</td>
              </ng-container>
              <ng-container matColumnDef="icon">
                <th mat-header-cell *matHeaderCellDef>Icono</th>
                <td mat-cell *matCellDef="let category">{{ category.icon || '-' }}</td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Acciones</th>
                <td mat-cell *matCellDef="let category">
                  <button mat-button type="button" (click)="edit(category)">Editar</button>
                  <button mat-button color="warn" type="button" (click)="remove(category)">Eliminar</button>
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
            </table>
          </div>
        </mat-card-content>
      </mat-card>
    </div>
  `
})
export class CategoriesPageComponent implements OnInit {
  categories: Category[] = [];
  editingId: string | null = null;
  displayedColumns = ['name', 'type', 'color', 'icon', 'actions'];
  transactionTypes = Object.values(TransactionType);

  form = this.fb.group({
    name: ['', Validators.required],
    type: [TransactionType.EXPENSE, Validators.required],
    color: [''],
    icon: ['']
  });

  constructor(private readonly fb: FormBuilder, private readonly api: CategoriesApiService) {}

  ngOnInit() {
    this.loadCategories();
  }

  loadCategories() {
    this.api.list().subscribe((categories) => (this.categories = categories));
  }

  save() {
    if (this.form.invalid) {
      return;
    }

    const value = this.form.getRawValue();
    const payload = {
      name: value.name ?? '',
      type: value.type ?? TransactionType.EXPENSE,
      color: value.color || undefined,
      icon: value.icon || undefined
    };

    const request = this.editingId ? this.api.update(this.editingId, payload) : this.api.create(payload);
    request.subscribe(() => {
      this.resetForm();
      this.loadCategories();
    });
  }

  edit(category: Category) {
    this.editingId = category.id;
    this.form.patchValue(category);
  }

  remove(category: Category) {
    if (!confirm(`Delete category "${category.name}"?`)) {
      return;
    }
    this.api.delete(category.id).subscribe(() => this.loadCategories());
  }

  resetForm() {
    this.editingId = null;
    this.form.reset({
      name: '',
      type: TransactionType.EXPENSE,
      color: '',
      icon: ''
    });
  }
}
