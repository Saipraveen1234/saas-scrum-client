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

  async handleLogin() {
    if (!this.email || !this.password) {
      this.error = 'Please enter both email and password.';
      return;
    }

    this.loading = true;
    this.message = '';
    this.error = '';

    if (this.isSignUp) {
      try {
        await this.authService.signup({ email: this.email, password: this.password });
        this.message = 'Registration successful! You can now login.';
        this.loading = false;
      } catch (err: any) {
        this.error = err.message || 'Registration failed';
        this.loading = false;
      }
    } else {
      try {
        await this.authService.login(this.email, this.password);
        this.router.navigate(['/']);
        this.loading = false;
      } catch (err: any) {
        this.error = err.message || 'Login failed';
        this.loading = false;
      }
    }
  }
}
