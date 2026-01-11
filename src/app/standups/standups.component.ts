import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StandupService, Standup } from '../standup.service';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-standups',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <!-- Header -->
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">Daily Standups</h1>
          <p class="text-slate-500">Track team progress and blockers</p>
        </div>
        <div class="flex items-center gap-3">
          <input 
            type="date" 
            [ngModel]="selectedDate" 
            (ngModelChange)="onDateChange($event)"
            class="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500">
          
          <button 
            (click)="togglePostForm()"
            class="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
            </svg>
            Post Update
          </button>
        </div>
      </div>

      <!-- Post Form (Collapsible) -->
      <div *ngIf="showPostForm" class="bg-white rounded-xl shadow-sm border border-slate-200 p-6 animate-fade-in-down">
        <div class="flex justify-between items-start mb-4">
          <h3 class="text-lg font-semibold text-slate-900">Post Your Standup</h3>
          <button (click)="togglePostForm()" class="text-slate-400 hover:text-slate-600">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div class="space-y-2">
            <label class="block text-sm font-medium text-slate-700">Yesterday</label>
            <textarea [(ngModel)]="newStandup.yesterday" rows="3" class="w-full rounded-lg border-slate-200 focus:ring-indigo-500 focus:border-indigo-500 text-sm" placeholder="What did you complete?"></textarea>
          </div>
          <div class="space-y-2">
            <label class="block text-sm font-medium text-slate-700">Today</label>
            <textarea [(ngModel)]="newStandup.today" rows="3" class="w-full rounded-lg border-slate-200 focus:ring-indigo-500 focus:border-indigo-500 text-sm" placeholder="What will you work on?"></textarea>
          </div>
          <div class="space-y-2">
            <label class="block text-sm font-medium text-slate-700">Blockers</label>
            <textarea [(ngModel)]="newStandup.blockers" rows="3" class="w-full rounded-lg border-slate-200 focus:ring-indigo-500 focus:border-indigo-500 text-sm" placeholder="Any impediments?"></textarea>
          </div>
        </div>

        <div class="mt-4 flex justify-end">
          <button 
            (click)="submitStandup()" 
            [disabled]="isSubmitting"
            class="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors">
            {{ isSubmitting ? 'Posting...' : 'Post Update' }}
          </button>
        </div>
      </div>

      <!-- AI Summary Section -->
      <!-- AI Summary Section -->
      <div class="relative overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-lg shadow-indigo-100/50 transition-all hover:shadow-xl hover:shadow-indigo-100/60 p-0">
        <!-- Decorative Background Gradient -->
        <div class="absolute inset-0 bg-gradient-to-br from-indigo-50/50 via-white to-purple-50/30"></div>
        <div class="absolute top-0 right-0 p-12 bg-indigo-500/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
        
        <div class="relative p-6">
          <div class="flex items-center justify-between mb-6">
            <div class="flex items-center gap-4">
              <div class="relative">
                <div class="absolute inset-0 bg-indigo-400 blur-lg opacity-20 rounded-full"></div>
                <div class="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
                  <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
              </div>
              <div>
                <h3 class="text-lg font-bold text-slate-900 flex items-center gap-2">
                  AI Daily Summary
                  <span class="px-2 py-0.5 rounded-full bg-indigo-50 text-[10px] font-bold text-indigo-600 border border-indigo-100 tracking-wide uppercase">Beta</span>
                </h3>
                <p class="text-sm text-slate-500">Auto-generated insights, risks, and progress from today's updates</p>
              </div>
            </div>
            
            <div class="flex items-center gap-3">
              <button 
                (click)="generateSummary()" 
                [disabled]="isGeneratingSummary"
                class="group relative px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-medium hover:border-indigo-300 hover:text-indigo-600 disabled:opacity-50 transition-all shadow-sm">
                <span class="flex items-center gap-2">
                   <svg class="w-4 h-4 transition-transform group-hover:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                   {{ isGeneratingSummary ? 'Analyzing...' : 'Regenerate' }}
                </span>
              </button>
              
              <button 
                *ngIf="summary"
                (click)="postToSlack()"
                class="px-4 py-2 bg-[#4A154B] text-white rounded-xl text-sm font-medium hover:bg-[#3b113c] transition-all shadow-md shadow-[#4A154B]/20 flex items-center gap-2 hover:-translate-y-0.5 active:translate-y-0">
                <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.52v-6.315zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.165 18.956a2.528 2.528 0 0 1 2.523 2.521A2.527 2.527 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.52h2.52zM15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z"/>
                </svg>
                Post to Slack
              </button>
            </div>
          </div>
          
          <div class="relative min-h-[100px] bg-slate-50/50 rounded-xl border border-slate-100 p-5">
            <div *ngIf="summary" [innerHTML]="formattedSummary" class="text-slate-700 text-sm"></div>
            
            <div *ngIf="!summary && !isGeneratingSummary" class="flex flex-col items-center justify-center py-8 text-center">
               <div class="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-3">
                 <svg class="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
               </div>
               <p class="text-slate-500 font-medium text-sm">No summary yet</p>
               <p class="text-slate-400 text-xs mt-1">Updates will appear here once the team posts their standups</p>
               <button (click)="generateSummary()" class="mt-4 text-indigo-600 hover:text-indigo-700 text-sm font-medium hover:underline">Generate now</button>
            </div>

            <div *ngIf="isGeneratingSummary" class="py-8 flex flex-col items-center justify-center space-y-4">
              <div class="flex gap-1.5">
                <div class="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"></div>
                <div class="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-75"></div>
                <div class="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-150"></div>
              </div>
              <p class="text-indigo-600 text-sm font-medium animate-pulse">Analyzing team inputs...</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Standups List -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div *ngFor="let standup of filteredStandups" class="bg-white rounded-xl shadow-sm border border-slate-200 p-5 hover:shadow-md transition-shadow">
          <div class="flex items-center gap-3 mb-4">
            <div class="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold">
              {{ standup.user_name.charAt(0) | uppercase }}
            </div>
            <div>
              <h4 class="font-semibold text-slate-900">{{ standup.user_name }}</h4>
              <p class="text-xs text-slate-500">{{ standup.created_at | date:'shortTime' }}</p>
            </div>
          </div>
          
          <div class="space-y-3 text-sm">
            <div>
              <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Yesterday</span>
              <p class="text-slate-700 mt-1">{{ standup.yesterday }}</p>
            </div>
            <div>
              <span class="text-xs font-bold text-slate-400 uppercase tracking-wider">Today</span>
              <p class="text-slate-700 mt-1">{{ standup.today }}</p>
            </div>
            <div *ngIf="standup.blockers && standup.blockers !== 'None'">
              <span class="text-xs font-bold text-red-500 uppercase tracking-wider">Blockers</span>
              <p class="text-red-600 mt-1 bg-red-50 p-2 rounded">{{ standup.blockers }}</p>
            </div>
          </div>
        </div>
      </div>
      
      <div *ngIf="filteredStandups.length === 0" class="text-center py-12 bg-white rounded-xl border border-slate-200 border-dashed">
        <p class="text-slate-500">No standups posted for this date.</p>
      </div>
    </div>
  `,
  styles: [`
    .animate-fade-in-down {
      animation: fadeInDown 0.3s ease-out;
    }
    @keyframes fadeInDown {
      from { opacity: 0; transform: translateY(-10px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class StandupsComponent implements OnInit {
  standups: Standup[] = [];
  filteredStandups: Standup[] = [];
  selectedDate: string = '';
  
  showPostForm = false;
  isSubmitting = false;
  newStandup: Partial<Standup> = { yesterday: '', today: '', blockers: '' };
  
  summary: string = '';
  isGeneratingSummary = false;

  private standupService = inject(StandupService);
  private authService = inject(AuthService);

  ngOnInit() {
    this.setToday();
    this.loadData();
    
    // Pre-fill user name
    this.authService.userProfile$.subscribe(profile => {
      if (profile?.name) this.newStandup.user_name = profile.name;
    });
  }

  setToday() {
    this.selectedDate = new Date().toISOString().split('T')[0];
  }

  loadData() {
    this.standupService.getStandups().subscribe(data => {
      this.standups = data;
      this.filterByDate();
      
      // Auto-generate summary if we have data for today and no summary yet
      if (this.isToday() && this.filteredStandups.length > 0 && !this.summary) {
        this.generateSummary();
      }
    });
  }

  onDateChange(date: string) {
    this.selectedDate = date;
    this.filterByDate();
    this.summary = ''; // Clear summary on date change
  }

  filterByDate() {
    if (!this.selectedDate) return;
    this.filteredStandups = this.standups.filter(s => {
      if (!s.created_at) return false;
      return s.created_at.startsWith(this.selectedDate);
    });
  }

  isToday(): boolean {
    return this.selectedDate === new Date().toISOString().split('T')[0];
  }

  togglePostForm() {
    this.showPostForm = !this.showPostForm;
  }

  submitStandup() {
    if (!this.newStandup.yesterday || !this.newStandup.today) {
      alert('Please fill in Yesterday and Today');
      return;
    }

    this.isSubmitting = true;
    // Ensure user_name is set
    if (!this.newStandup.user_name) {
       const user = this.authService.currentUserValue;
       this.newStandup.user_name = (user as any)?.user_metadata?.name || user?.email?.split('@')[0] || 'Unknown';
    }

    this.standupService.postStandup(this.newStandup).subscribe({
      next: (res) => {
        this.standups.unshift(res);
        this.filterByDate();
        this.isSubmitting = false;
        this.showPostForm = false;
        this.newStandup = { user_name: this.newStandup.user_name, yesterday: '', today: '', blockers: '' };
        
        // Regenerate summary
        if (this.isToday()) this.generateSummary();
      },
      error: () => {
        alert('Failed to post standup');
        this.isSubmitting = false;
      }
    });
  }

  generateSummary() {
    this.isGeneratingSummary = true;
    this.standupService.generateSummary(this.selectedDate).subscribe({
      next: (res) => {
        this.summary = res.summary;
        this.isGeneratingSummary = false;
      },
      error: () => {
        this.isGeneratingSummary = false;
      }
    });
  }

  postToSlack() {
    if (!this.summary) return;
    
    this.standupService.postToSlack(this.summary).subscribe({
      next: () => alert('Posted to Slack!'),
      error: () => alert('Failed to post to Slack')
    });
  }

  get formattedSummary(): string {
    if (!this.summary) return '';
    
    let html = this.summary
      // Escape HTML first to prevent XSS (basic)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      // Bold: **text**
      .replace(/\*\*(.*?)\*\*/g, '<strong class="text-indigo-900 font-bold">$1</strong>')
      // Italic: *text*
      .replace(/\*(.*?)\*/g, '<em class="text-slate-600">$1</em>');

    // Handle lists and paragraphs
    return html.split('\n').map(line => {
      line = line.trim();
      if (!line) return '<br>';
      
      // Bullet points
      if (line.startsWith('* ') || line.startsWith('- ')) {
        const content = line.substring(2);
        return `<div class="flex items-start gap-2 mb-1 pl-1">
                  <span class="text-indigo-500 mt-1.5 px-0.5"><div class="w-1.5 h-1.5 rounded-full bg-indigo-500"></div></span>
                  <span class="text-slate-700 leading-relaxed">${content}</span>
                </div>`;
      }
      
      // Headers (simple check)
      if (line.startsWith('#')) {
         return `<h4 class="text-lg font-bold text-indigo-950 mt-4 mb-2">${line.replace(/^#+\s*/, '')}</h4>`;
      }

      return `<p class="text-slate-700 mb-2 leading-relaxed">${line}</p>`;
    }).join('');
  }
}
