import { Routes } from '@angular/router';
import { AccountsPageComponent } from './pages/accounts-page.component';
import { BudgetsPageComponent } from './pages/budgets-page.component';
import { CategoriesPageComponent } from './pages/categories-page.component';
import { DashboardPageComponent } from './pages/dashboard-page.component';
import { ImportsComponent } from './pages/imports-page.component';
import { SettingsPageComponent } from './pages/settings-page.component';
import { TransactionsPageComponent } from './pages/transactions-page.component';
import { ShellComponent } from './shell.component';

export const routes: Routes = [
  {
    path: '',
    component: ShellComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: DashboardPageComponent },
      { path: 'accounts', component: AccountsPageComponent },
      { path: 'categories', component: CategoriesPageComponent },
      { path: 'transactions', component: TransactionsPageComponent },
      { path: 'imports', component: ImportsComponent },
      { path: 'budgets', component: BudgetsPageComponent },
      { path: 'settings', component: SettingsPageComponent }
    ]
  }
];
