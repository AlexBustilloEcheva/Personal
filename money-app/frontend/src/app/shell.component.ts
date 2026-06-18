import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatButtonModule,
    MatDividerModule
  ],
  template: `
    <mat-sidenav-container class="app-shell">
      <mat-sidenav class="shell-sidenav" mode="side" opened>
        <mat-toolbar color="primary">Money App</mat-toolbar>
        <mat-nav-list>
          <a mat-list-item routerLink="/dashboard" routerLinkActive="active">Dashboard</a>
          <a mat-list-item routerLink="/accounts" routerLinkActive="active">Accounts</a>
          <a mat-list-item routerLink="/categories" routerLinkActive="active">Categories</a>
          <a mat-list-item routerLink="/transactions" routerLinkActive="active">Transactions</a>
          <a mat-list-item routerLink="/imports" routerLinkActive="active">Importaciones</a>
          <a mat-list-item routerLink="/budgets" routerLinkActive="active">Budgets</a>
          <a mat-list-item routerLink="/settings" routerLinkActive="active">Settings</a>
        </mat-nav-list>
        <mat-divider></mat-divider>
        <div style="padding: 16px;" class="muted">
          Personal finance workspace
        </div>
      </mat-sidenav>

      <mat-sidenav-content>
        <mat-toolbar class="app-toolbar">Money App</mat-toolbar>
        <main class="shell-content">
          <router-outlet></router-outlet>
        </main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `
})
export class ShellComponent {}
