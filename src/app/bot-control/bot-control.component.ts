import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-bot-control',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="p-6 rounded-2xl border border-slate-100 bg-white shadow-sm hover:shadow-md transition-shadow">
      <div class="flex items-center gap-3 mb-4">
        <div class="p-2 bg-indigo-50 rounded-lg text-indigo-600">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
          </svg>
        </div>
        <h3 class="text-lg font-bold text-slate-900">Meeting Bot</h3>
      </div>
      
      <p class="text-sm text-slate-500 mb-4">
        Send our AI bot to join your Google Meet, record audio, and generate notes automatically.
      </p>

      <div *ngIf="status === 'idle' || status === 'left'" class="space-y-3">
        <div>
          <label class="block text-xs font-semibold text-slate-500 uppercase mb-1">Meeting URL</label>
          <input type="text" [(ngModel)]="meetingUrl" placeholder="https://meet.google.com/..." 
            class="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all">
        </div>
        
        <button (click)="joinMeeting()" [disabled]="!meetingUrl || isLoading"
          class="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
          <svg *ngIf="isLoading" class="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          {{ isLoading ? 'Joining...' : 'Join Meeting' }}
        </button>
      </div>

      <div *ngIf="status === 'joining' || status === 'active'" class="animate-fade-in">
        <div class="p-4 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-between mb-4">
          <div class="flex items-center gap-3">
            <span class="relative flex h-3 w-3">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span class="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <div>
              <div class="text-sm font-bold text-emerald-800">Bot Active</div>
              <div class="text-xs text-emerald-600">Recording audio...</div>
            </div>
          </div>
          <button (click)="leaveMeeting()" 
            class="px-3 py-1.5 bg-white border border-emerald-200 text-emerald-700 text-xs font-bold rounded-lg hover:bg-emerald-50 transition-colors">
            End
          </button>
        </div>
        <p class="text-xs text-center text-slate-400">
          Make sure to "Admit" the bot in the meeting!
        </p>
      </div>

      <div *ngIf="error" class="mt-3 p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-600">
        {{ error }}
      </div>
    </div>
  `
})
export class BotControlComponent {
  meetingUrl = '';
  status: 'idle' | 'joining' | 'active' | 'left' = 'idle';
  isLoading = false;
  error = '';

  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private apiUrl = 'http://localhost:3000/api';

  joinMeeting() {
    if (!this.meetingUrl) return;

    this.isLoading = true;
    this.error = '';
    this.status = 'joining';

    const token = this.authService.currentUserValue?.['token']; // Assuming simple access
    // Fix: We should use the async getToken() usually, but for speed in this component:
    // simpler to just inject AuthService properly or use the interceptor if available.
    // Let's assume we use the promise way

    this.authService.getToken().then(token => {
      const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);

      this.http.post(`${this.apiUrl}/bot/join`, { meetingUrl: this.meetingUrl }, { headers })
        .subscribe({
          next: (res: any) => {
            this.isLoading = false;
            this.status = 'active';
          },
          error: (err) => {
            this.isLoading = false;
            this.status = 'idle';
            this.error = err.error?.error || 'Failed to join meeting';
          }
        });
    });
  }

  leaveMeeting() {
    this.authService.getToken().then(token => {
      const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
      this.http.post(`${this.apiUrl}/bot/leave`, {}, { headers }).subscribe(() => {
        this.status = 'left';
        this.meetingUrl = '';
      });
    });
  }
}
