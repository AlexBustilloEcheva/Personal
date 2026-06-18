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
import {
  Account,
  ImportBatch,
  ImportBatchDetail,
  ImportPreviewResponse,
  ImportSource,
  ImportSummary
} from '../core/models';
import { ImportsApiService } from '../core/imports-api.service';

@Component({
  standalone: true,
  selector: 'app-imports-page',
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
          <h1 class="page-title">Importaciones</h1>
          <p class="page-subtitle">Sube CSV genéricos o de Trade Republic, revisa el preview y confirma si todo está correcto.</p>
        </div>
      </div>

      <mat-card class="panel">
        <mat-card-content>
          <form [formGroup]="form" class="form-grid import-form">
            <mat-form-field appearance="outline">
              <mat-label>Cuenta destino</mat-label>
              <mat-select formControlName="accountId">
                <mat-option *ngFor="let account of accounts" [value]="account.id">{{ account.name }}</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Origen CSV</mat-label>
              <mat-select formControlName="source">
                <mat-option *ngFor="let source of importSources" [value]="source">{{ source }}</mat-option>
              </mat-select>
            </mat-form-field>

            <div class="file-field">
              <label class="file-label">Archivo CSV</label>
              <input type="file" accept=".csv,text/csv" (change)="onFileSelected($event)" />
              <div class="muted" *ngIf="selectedFile">{{ selectedFile.name }}</div>
            </div>
          </form>

          <div class="form-actions">
            <button mat-flat-button color="primary" type="button" (click)="preview()" [disabled]="!canPreview">Previsualizar</button>
          </div>
        </mat-card-content>
      </mat-card>

      <mat-card class="panel" *ngIf="previewResult">
        <mat-card-content>
          <div class="page-header" style="margin-bottom: 12px;">
            <div>
              <h2 style="margin: 0;">Preview</h2>
              <p class="page-subtitle">
                {{ previewResult.fileName }} - {{ previewResult.validRows }} filas válidas / {{ previewResult.errorRows }} con error
              </p>
            </div>
          </div>

          <div class="alert" *ngIf="previewResult.globalErrors?.length">
            <div *ngFor="let error of previewResult.globalErrors">{{ error }}</div>
          </div>

          <div class="table-wrap">
            <table mat-table [dataSource]="previewResult.rows">
              <ng-container matColumnDef="rowNumber">
                <th mat-header-cell *matHeaderCellDef>#</th>
                <td mat-cell *matCellDef="let row">{{ row.rowNumber }}</td>
              </ng-container>

              <ng-container matColumnDef="date">
                <th mat-header-cell *matHeaderCellDef>Fecha</th>
                <td mat-cell *matCellDef="let row">{{ row.date || '-' }}</td>
              </ng-container>

              <ng-container matColumnDef="description">
                <th mat-header-cell *matHeaderCellDef>Descripción</th>
                <td mat-cell *matCellDef="let row">{{ row.description }}</td>
              </ng-container>

              <ng-container matColumnDef="amount">
                <th mat-header-cell *matHeaderCellDef class="right">Importe</th>
                <td mat-cell *matCellDef="let row" class="right">{{ row.amount | number:'1.2-2' }}</td>
              </ng-container>

              <ng-container matColumnDef="type">
                <th mat-header-cell *matHeaderCellDef>Tipo</th>
                <td mat-cell *matCellDef="let row">{{ row.type }}</td>
              </ng-container>

              <ng-container matColumnDef="categoryGuess">
                <th mat-header-cell *matHeaderCellDef>Categoría sugerida</th>
                <td mat-cell *matCellDef="let row">{{ row.categoryGuess }}</td>
              </ng-container>

              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Estado</th>
                <td mat-cell *matCellDef="let row">
                  <span *ngIf="row.isValid">Válida</span>
                  <span *ngIf="!row.isValid">{{ row.errors.join(', ') }}</span>
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="previewColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: previewColumns;"></tr>
            </table>
          </div>

          <div class="form-actions">
            <button
              mat-flat-button
              color="primary"
              type="button"
              (click)="confirm()"
              [disabled]="!previewResult.validRows"
            >
              Confirmar importación
            </button>
          </div>

          <div class="summary-box" *ngIf="confirmationSummary">
            <strong>Importación confirmada</strong>
            <div>Batch: {{ confirmationSummary.batchId }}</div>
            <div>Total: {{ confirmationSummary.totalRows }}</div>
            <div>Importadas: {{ confirmationSummary.importedRows }}</div>
            <div>Saltadas: {{ confirmationSummary.skippedRows }}</div>
            <div>Con error: {{ confirmationSummary.errorRows }}</div>
          </div>
        </mat-card-content>
      </mat-card>

      <mat-card class="panel">
        <mat-card-content>
          <div class="page-header" style="margin-bottom: 12px;">
            <div>
              <h2 style="margin: 0;">Historial de importaciones</h2>
              <p class="page-subtitle">Consulta lotes anteriores y abre el detalle de cada importación.</p>
            </div>
          </div>

          <div class="table-wrap">
            <table mat-table [dataSource]="batches">
              <ng-container matColumnDef="fileName">
                <th mat-header-cell *matHeaderCellDef>Archivo</th>
                <td mat-cell *matCellDef="let batch">{{ batch.fileName }}</td>
              </ng-container>

              <ng-container matColumnDef="source">
                <th mat-header-cell *matHeaderCellDef>Origen</th>
                <td mat-cell *matCellDef="let batch">{{ batch.source }}</td>
              </ng-container>

              <ng-container matColumnDef="status">
                <th mat-header-cell *matHeaderCellDef>Estado</th>
                <td mat-cell *matCellDef="let batch">{{ batch.status }}</td>
              </ng-container>

              <ng-container matColumnDef="rows">
                <th mat-header-cell *matHeaderCellDef>Filas</th>
                <td mat-cell *matCellDef="let batch">{{ batch.totalRows }}</td>
              </ng-container>

              <ng-container matColumnDef="imported">
                <th mat-header-cell *matHeaderCellDef>Importadas</th>
                <td mat-cell *matCellDef="let batch">{{ batch.importedRows }}</td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Acciones</th>
                <td mat-cell *matCellDef="let batch">
                  <button mat-button type="button" (click)="openBatch(batch.id)">Ver detalle</button>
                </td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="historyColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: historyColumns;"></tr>
            </table>
          </div>
        </mat-card-content>
      </mat-card>

      <mat-card class="panel" *ngIf="selectedBatch">
        <mat-card-content>
          <div class="page-header" style="margin-bottom: 12px;">
            <div>
              <h2 style="margin: 0;">Detalle de importación</h2>
              <p class="page-subtitle">
                {{ selectedBatch.fileName }} - {{ selectedBatch.status }} - {{ selectedBatch.transactions.length }} transacciones
              </p>
            </div>
          </div>

          <div class="summary-box">
            <div>Cuenta: {{ selectedBatch.account?.name }}</div>
            <div>Total: {{ selectedBatch.totalRows }}</div>
            <div>Importadas: {{ selectedBatch.importedRows }}</div>
            <div>Saltadas: {{ selectedBatch.skippedRows }}</div>
            <div>Con error: {{ selectedBatch.errorRows }}</div>
          </div>

          <div class="table-wrap">
            <table mat-table [dataSource]="selectedBatch.transactions">
              <ng-container matColumnDef="date">
                <th mat-header-cell *matHeaderCellDef>Fecha</th>
                <td mat-cell *matCellDef="let transaction">{{ transaction.date | date:'yyyy-MM-dd' }}</td>
              </ng-container>

              <ng-container matColumnDef="description">
                <th mat-header-cell *matHeaderCellDef>Descripción</th>
                <td mat-cell *matCellDef="let transaction">{{ transaction.description }}</td>
              </ng-container>

              <ng-container matColumnDef="amount">
                <th mat-header-cell *matHeaderCellDef class="right">Importe</th>
                <td mat-cell *matCellDef="let transaction" class="right">{{ transaction.amount | number:'1.2-2' }}</td>
              </ng-container>

              <ng-container matColumnDef="type">
                <th mat-header-cell *matHeaderCellDef>Tipo</th>
                <td mat-cell *matCellDef="let transaction">{{ transaction.type }}</td>
              </ng-container>

              <ng-container matColumnDef="category">
                <th mat-header-cell *matHeaderCellDef>Categoría</th>
                <td mat-cell *matCellDef="let transaction">{{ transaction.category?.name || '-' }}</td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="detailColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: detailColumns;"></tr>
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

      .import-form {
        align-items: end;
      }

      .file-field {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .file-label {
        font-weight: 600;
      }

      .alert {
        background: rgba(220, 53, 69, 0.08);
        border: 1px solid rgba(220, 53, 69, 0.2);
        border-radius: 12px;
        color: #8b1e2d;
        margin-bottom: 16px;
        padding: 12px 16px;
      }

      .summary-box {
        background: rgba(15, 23, 42, 0.04);
        border-radius: 12px;
        display: grid;
        gap: 4px;
        margin-bottom: 16px;
        padding: 12px 16px;
      }
    `
  ]
})
export class ImportsComponent implements OnInit {
  accounts: Account[] = [];
  batches: ImportBatch[] = [];
  selectedBatch: ImportBatchDetail | null = null;
  previewResult: ImportPreviewResponse | null = null;
  confirmationSummary: ImportSummary | null = null;
  selectedFile: File | null = null;
  importSources = Object.values(ImportSource);
  previewColumns = ['rowNumber', 'date', 'description', 'amount', 'type', 'categoryGuess', 'status'];
  historyColumns = ['fileName', 'source', 'status', 'rows', 'imported', 'actions'];
  detailColumns = ['date', 'description', 'amount', 'type', 'category'];

  form = this.fb.group({
    accountId: ['', Validators.required],
    source: [ImportSource.GENERIC_CSV, Validators.required]
  });

  constructor(
    private readonly fb: FormBuilder,
    private readonly accountsApi: AccountsApiService,
    private readonly importsApi: ImportsApiService
  ) {}

  ngOnInit() {
    this.accountsApi.list().subscribe((accounts) => (this.accounts = accounts));
    this.loadBatches();
  }

  get canPreview() {
    return this.form.valid && !!this.selectedFile;
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
  }

  preview() {
    if (!this.canPreview || !this.selectedFile) {
      return;
    }

    const value = this.form.getRawValue();
    if (!value.accountId || !value.source) {
      return;
    }

    this.importsApi.preview(this.selectedFile, value.source, value.accountId).subscribe((result) => {
      this.previewResult = result;
      this.confirmationSummary = null;
    });
  }

  confirm() {
    if (!this.previewResult) {
      return;
    }

    const value = this.form.getRawValue();
    if (!value.accountId || !value.source) {
      return;
    }

    this.importsApi
      .confirm({
        source: value.source,
        accountId: value.accountId,
        fileName: this.previewResult.fileName,
        rows: this.previewResult.rows
      })
      .subscribe((summary) => {
        this.confirmationSummary = summary;
        this.loadBatches();
        this.openLatestBatch();
      });
  }

  openBatch(id: string) {
    this.importsApi.get(id).subscribe((batch) => (this.selectedBatch = batch));
  }

  private openLatestBatch() {
    this.importsApi.list().subscribe((batches) => {
      this.batches = batches;
      if (batches[0]) {
        this.openBatch(batches[0].id);
      }
    });
  }

  private loadBatches() {
    this.importsApi.list().subscribe((batches) => (this.batches = batches));
  }
}
