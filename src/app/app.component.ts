import { Component, OnInit } from '@angular/core';
import { MembersService } from './members/services/members.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  standalone: false,
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {
  title = 'IronGym';

  constructor(private barcodeScanner: MembersService) { }

  ngOnInit(): void {

  }
}
