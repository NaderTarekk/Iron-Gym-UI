import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MembersComponent } from './components/members/members.component';
import { FormsModule } from '@angular/forms';
import { AddMemberComponent } from './components/add-member/add-member.component';
import { AppRoutingModule } from '../app-routing.module';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { MemberDetailsComponent } from './components/member-details/member-details.component';
import { ReportsComponent } from './components/reports/reports.component';
import { BarcodeScannerComponent } from './components/barcode-scanner/barcode-scanner.component';

@NgModule({
  declarations: [
    AddMemberComponent,
    MembersComponent,
    MemberDetailsComponent,
    ReportsComponent,
    BarcodeScannerComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    AppRoutingModule,
    MatPaginatorModule,
    MatTableModule
]
})
export class MembersModule { }
