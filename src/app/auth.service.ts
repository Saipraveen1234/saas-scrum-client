import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, from } from 'rxjs';
import { map, switchMap, tap } from 'rxjs/operators';

interface User {
  id?: string;
  email?: string;
  name?: string;
  [key: string]: any;
}

interface Session {
  access_token: string;
  user: User;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  
  private currentUserSubject: BehaviorSubject<User | null>;
  public currentUser$: Observable<User | null>;
  
  private userProfileSubject = new BehaviorSubject<any>(null);
  public userProfile$ = this.userProfileSubject.asObservable();

  private loadingSubject = new BehaviorSubject<boolean>(true);
  public loading$ = this.loadingSubject.asObservable();

  constructor(private http: HttpClient) {
    this.currentUserSubject = new BehaviorSubject<User | null>(null);
    this.currentUser$ = this.currentUserSubject.asObservable();

    this.initialize();
  }

  private async initialize() {
    this.loadingSubject.next(true);
    const token =localStorage.getItem('token');
    if (token) {
      // Optimistically set user if we have a token, or fetch profile
      this.fetchProfile(token);
    } else {
      this.loadingSubject.next(false);
    }
  }

  private handleSession(session: Session | null) {
    if (session?.user) {
      this.currentUserSubject.next(session.user);
      this.fetchProfile(session.access_token);
    } else {
      this.currentUserSubject.next(null);
      this.userProfileSubject.next(null);
      this.loadingSubject.next(false);
    }
  }

  public get currentUserValue(): User | null {
    return this.currentUserSubject.value;
  }

  public get userRole$(): Observable<string> {
    return this.userProfile$.pipe(map(p => p?.role || 'employee'));
  }

  async login(email: string, password: string) {
    const response = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Login failed');
    
    // Save token manually!
    localStorage.setItem('token', data.token);
    this.currentUserSubject.next(data.user);
    return data.user;
  }

  async signup(item: { email: string; password: string; name?: string }) {
    const response = await fetch('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Signup failed');
      return data;
    } else {
      if (!response.ok) {
         const text = await response.text();
         throw new Error(`Server returned ${response.status}: ${text.slice(0, 50)}...`); 
      }
      return {}; // Fallback for 2xx with no JSON
    }
  }

  logout() {
    localStorage.removeItem('token');
    this.currentUserSubject.next(null);
    this.userProfileSubject.next(null);
    return from(Promise.resolve());
  }

  getToken(): Promise<string | null> {
    return Promise.resolve(localStorage.getItem('token'));
  }

  fetchProfile(token?: string) {
    const tokenPromise = token ? Promise.resolve(token) : this.getToken();
    
    tokenPromise.then(t => {
      if (!t) {
          this.loadingSubject.next(false);
          return;
      }
      this.http.get('http://localhost:3000/api/users/me', {
        headers: { Authorization: `Bearer ${t}` }
      }).subscribe({
        next: (profile) => {
            this.userProfileSubject.next(profile);
            this.currentUserSubject.next(profile);
            this.loadingSubject.next(false);
        },
        error: (err) => {
            console.error('Profile fetch failed', err);
            // Even if profile fails, we stop loading
            this.loadingSubject.next(false);
        }
      });
    });
  }

  getProfile(): Observable<any> {
      return from(this.getToken()).pipe(
        switchMap(token => {
           if (!token) throw new Error('No token');
           return this.http.get('http://localhost:3000/api/users/me', {
              headers: { Authorization: `Bearer ${token}` }
           });
        }),
        tap(profile => this.userProfileSubject.next(profile))
      );
  }

  updateProfile(data: any): Observable<any> {
      return from(this.getToken()).pipe(
        switchMap(token => {
           if (!token) throw new Error('No token');
           return this.http.put('http://localhost:3000/api/users/me', data, {
              headers: { Authorization: `Bearer ${token}` }
           });
        }),
        tap(updated => this.userProfileSubject.next(updated)) 
      );
  }
}
