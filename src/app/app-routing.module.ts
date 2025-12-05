import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MainComponent } from './main/components/main/main.component';
import { MembersComponent } from './members/components/members/members.component';
import { AddMemberComponent } from './members/components/add-member/add-member.component';
import { LoginComponent } from './auth/components/login/login.component';
import { MemberDetailsComponent } from './members/components/member-details/member-details.component';
import { ReportsComponent } from './members/components/reports/reports.component';
import { BarcodeScannerComponent } from './members/components/barcode-scanner/barcode-scanner.component';

const routes: Routes = [
  {
    path: '',
    redirectTo: '/dashboard',
    pathMatch: 'full'
  },
  {
    path: 'dashboard',
    component: MainComponent
  },
  {
    path: 'members',
    component: MembersComponent
  },
  {
    path: 'add-member',
    component: AddMemberComponent
  },
  {
    path: 'login',
    component: LoginComponent
  },
  {
    path: 'reports',
    component: ReportsComponent
  },
  {
    path: 'scan',
    component: BarcodeScannerComponent
  },
  { path: 'member-details/:id', component: MemberDetailsComponent },
  {
    path: '**',
    redirectTo: '/dashboard'
  }
];
@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
