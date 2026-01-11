import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, from } from 'rxjs';
import { map, switchMap, tap } from 'rxjs/operators';
import { createClient, SupabaseClient, User, Session } from '@supabase/supabase-js';

// TODO: Replace with your actual Supabase credentials found in .env or environment files
const SUPABASE_URL = 'https://replace-me.supabase.co'; 
const SUPABASE_KEY = 'replace-me-anon-key';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private supabase: SupabaseClient;
  
  private currentUserSubject: BehaviorSubject<User | null>;
  public currentUser$: Observable<User | null>;
  
  private userProfileSubject = new BehaviorSubject<any>(null);
  public userProfile$ = this.userProfileSubject.asObservable();

  private loadingSubject = new BehaviorSubject<boolean>(true);
  public loading$ = this.loadingSubject.asObservable();

  constructor(private http: HttpClient) {
    this.supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
    
    this.currentUserSubject = new BehaviorSubject<User | null>(null);
    this.currentUser$ = this.currentUserSubject.asObservable();

    this.initialize();
  }

  private async initialize() {
    this.loadingSubject.next(true);
    const { data: { session } } = await this.supabase.auth.getSession();
    this.handleSession(session);
    
    this.supabase.auth.onAuthStateChange((_event, session) => {
      this.handleSession(session);
    });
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

  login(email: string, password: string): Observable<any> {
    return from(this.supabase.auth.signInWithPassword({ email, password })).pipe(
      map(({ data, error }) => {
        if (error) throw error;
        return data; // Returns { user, session }
      })
    );
  }

  signup(item: { email: string; password: string; name?: string }): Observable<any> {
     // Register with Supabase
     return from(this.supabase.auth.signUp({ 
       email: item.email, 
       password: item.password,
       options: {
         data: { name: item.name }
       }
     })).pipe(
       map(({ data, error }) => {
         if (error) throw error;
         return data;
       })
     );
  }

  logout() {
    return from(this.supabase.auth.signOut());
  }

  getToken(): Promise<string | null> {
    return this.supabase.auth.getSession().then(({ data }) => data.session?.access_token || null);
  }

  fetchProfile(token?: string) {
    const tokenPromise = token ? Promise.resolve(token) : this.getToken();
    
    tokenPromise.then(t => {
      if (!t) {
          this.loadingSubject.next(false);
          return;
      }
      this.http.get('/api/users/me', {
        headers: { Authorization: `Bearer ${t}` }
      }).subscribe({
        next: (profile) => {
            this.userProfileSubject.next(profile);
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
           return this.http.get('/api/users/me', {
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
           return this.http.put('/api/users/me', data, {
              headers: { Authorization: `Bearer ${token}` }
           });
        }),
        tap(updated => this.userProfileSubject.next(updated)) 
      );
  }
}
