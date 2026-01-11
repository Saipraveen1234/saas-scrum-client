import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html'
})
export class LoginComponent {
  email = '';
  password = '';
  isSignUp = false;
  loading = false;
  message = '';
  error = '';

  constructor(private authService: AuthService, private router: Router) {}

  toggleMode() {
    this.isSignUp = !this.isSignUp;
    this.message = '';
    this.error = '';
  }

  handleLogin() {
    if (!this.email || !this.password) {
      this.error = 'Please enter both email and password.';
      return;
    }

    this.loading = true;
    this.message = '';
    this.error = '';

    if (this.isSignUp) {
      this.authService.signup({ email: this.email, password: this.password }).subscribe({
        next: () => {
          this.message = 'Registration successful! Please check your email to confirm your account.';
          this.loading = false;
        },
        error: (err) => {
          this.error = err.error_description || err.message || 'Registration failed';
          this.loading = false;
        }
      });
    } else {
      this.authService.login(this.email, this.password).subscribe({
        next: () => {
          this.router.navigate(['/']);
          this.loading = false;
        },
        error: (err) => {
          this.error = err.error_description || err.message || 'Login failed';
          this.loading = false;
        }
      });
    }
  }
}
