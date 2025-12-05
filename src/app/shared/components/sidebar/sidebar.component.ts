import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {
  @Input() isOpen: boolean = false;
  @Output() toggleSidebar = new EventEmitter<void>();
  isTokenExist: boolean = false;

  constructor() {
    if (localStorage.getItem('iron-gym-token'))
      this.isTokenExist = true
  }

  onToggle(): void {
    this.toggleSidebar.emit();
  }

  logout(){
    localStorage.removeItem('iron-gym-token')
    window.location.reload()
  }
}
