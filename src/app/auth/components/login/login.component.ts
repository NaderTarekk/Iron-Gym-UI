import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../servicess/auth.service';

@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  email = '';
  password = '';
  isLoading = false;
  showPassword = false;
  rememberMe = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private toastr: ToastrService
  ) {
    if (localStorage.getItem('iron-gym-token'))
      router.navigate(['/dashboard'])
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  onSubmit(): void {
    // if (!this.isValidEmail(this.email)) {
    //   this.toastr.error('البريد الإلكتروني غير صحيح');
    //   return;
    // }

    this.isLoading = true;
    console.log(this.email, this.password);
    
    this.authService.login({ email: this.email, password: this.password }).subscribe({
      next: (res) => {
        this.toastr.success('تم تسجيل الدخول بنجاح');
        localStorage.setItem('iron-gym-token', res.token)
        window.location.reload()
      },
      error: (err: any) => {
        this.isLoading = false;
        this.toastr.error(err.error?.message || 'البريد الإلكتروني أو كلمة المرور غير صحيحة');
      }
    });
  }
}