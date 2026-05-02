import { Component } from '@angular/core';
import { MatCardModule } from '@angular/material/card';

@Component({
  standalone: true,
  selector: 'app-settings-page',
  imports: [MatCardModule],
  template: `
    <div class="page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Settings</h1>
          <p class="page-subtitle">Espacio reservado para funciones futuras.</p>
        </div>
      </div>

      <mat-card class="panel">
        <mat-card-content>
          Aquí irán futuras opciones de importación CSV, Open Banking, IA y configuración general.
        </mat-card-content>
      </mat-card>
    </div>
  `
})
export class SettingsPageComponent {}
