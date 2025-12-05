import { Component, EventEmitter, Output } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-navbar',
  standalone: false,
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent {
  isMobileMenuOpen = false;
  isTokenExist: boolean = false;

  @Output() menuToggle = new EventEmitter<void>();

  constructor(private router: Router) {
    if (localStorage.getItem('iron-gym-token'))
      this.isTokenExist = true
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
    this.menuToggle.emit();
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen = false;
  }

  onRegister(): void {
    this.router.navigate(['/register']);
  }

  logout(){
    localStorage.removeItem('iron-gym-token')
    window.location.reload()
  }
}
