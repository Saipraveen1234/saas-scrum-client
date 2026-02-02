import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StandupService, Standup } from '../standup.service';
import { AuthService } from '../auth.service';

// --- DEMO MODE MOCK DATA ---


const MOCK_STANDUPS = [
  {
    user_name: 'Sarah Chen',
    today: 'Completed the API Auth middleware. Starting on the Rate Limiter today.',
    yesterday: 'Researched JWT best practices.',
    blockers: 'None',
    created_at: new Date().toISOString()
  },
  {
    user_name: 'Mike Ross',
    today: 'Refactoring the dashboard charts to use D3.js for better performance.',
    yesterday: 'Fixed the layout bug on mobile.',
    blockers: 'Waiting for design assets.',
    created_at: new Date().toISOString()
  },
  {
    user_name: 'Jessica Pearson',
    today: 'Reviewing the PRs for the new payment gateway.',
    yesterday: 'Client meeting all day.',
    blockers: 'None',
    created_at: new Date().toISOString()
  }
];

import { BotControlComponent } from '../bot-control/bot-control.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, BotControlComponent],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit {
  standupService = inject(StandupService);
  authService = inject(AuthService);

  standups: any[] = [];
  recentUpdates: any[] = [];
  summary: string = '';
  isLoading = false;
  selectedDate: string = new Date().toISOString().split('T')[0];

  userTeam: string | null = null;
  userRole: 'admin' | 'employee' | null = null;

  todayStats = {
    totalUpdates: 0,
    blockers: 0,
    completionRate: 100,
    teamMembers: 8 // Hardcoded ideal team size for demo context
  };



  // UI Helpers
  currentDate = new Date();
  greeting = '';

  tooltips = {
    progress: 'Percentage of story points completed vs total committed points.',
    velocity: 'Average story points completed over the last 5 sprints.',
    team: 'Number of team members who posted a standup update today.',
    risk: 'AI-calculated risk score based on blockers, scope creep, and velocity trends.',
    scope: 'Percentage of new story points added after the sprint started.',
    burnup: 'Ideal vs Actual progress. The area represents completed work over time.'
  };

  aiTip = '';
  isTipLoading = false;

  ngOnInit() {
    this.updateGreeting();


    // DEMO MODE: Load data with robust fallbacks
    this.loadData();
    this.loadTeamCount();

    this.loadAiTip();
  }

  updateGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) this.greeting = 'Good morning';
    else if (hour < 18) this.greeting = 'Good afternoon';
    else this.greeting = 'Good evening';
  }

  loadAiTip() {
    this.isTipLoading = true;
    this.standupService.sendChatMessage('Give me a short, inspiring agile tip for the team.').subscribe({
      next: (res) => {
        this.aiTip = res.response;
        this.isTipLoading = false;
      },
      error: () => {
        console.warn('Demo Mode: Using mock AI tip');
        this.aiTip = 'Focus on finishing work, not just starting it. Stop starting, start finishing!';
        this.isTipLoading = false;
      }
    });
  }





  loadTeamCount() {
    this.standupService.getTeamCount().subscribe({
      next: (res) => {
        this.todayStats.teamMembers = res.count;
      },
      error: (err) => {
        console.warn('Demo Mode: Using default team count');
        // Keep the default/init value or set to mock
        this.todayStats.teamMembers = 8;
      }
    });
  }

  loadData() {
    this.standupService.getStandups().subscribe({
      next: (data) => {
        this.standups = data;
        this.filterByDate();
        this.calculateStats();
      },
      error: (err) => {
        console.warn('Demo Mode: Using mock standups');
        this.standups = MOCK_STANDUPS;
        this.filterByDate(true); // Force mock date match
        this.calculateStats();
      }
    });

    // Mock summary if backend fails
    this.summary = 'The team is moving fast! Velocity is up by 15% compared to last sprint. However, scope creep is a concern with 12pts added mid-sprint. Watch out for the "API Auth" blocker which might delay the release.';
  }

  setToday() {
    const today = new Date();
    this.selectedDate = today.toISOString().split('T')[0];
    this.filterByDate();
  }

  isToday(): boolean {
    const today = new Date().toISOString().split('T')[0];
    return this.selectedDate === today;
  }

  onDateChange() {
    this.filterByDate();
    this.calculateStats();
  }

  filterByDate(forceMock = false) {
    if (!this.selectedDate) return;

    if (forceMock) {
      this.recentUpdates = this.standups;
      return;
    }

    this.recentUpdates = this.standups
      .filter((standup) => {
        if (!standup.created_at) return false;
        const standupDate = new Date(standup.created_at).toISOString().split('T')[0];
        return standupDate === this.selectedDate;
      })
      .slice(0, 10);
  }

  calculateStats() {
    const todayUpdates = this.recentUpdates;
    this.todayStats.totalUpdates = todayUpdates.length;

    this.todayStats.blockers = todayUpdates.filter(u => {
      if (!u.blockers) return false;
      const lower = u.blockers.trim().toLowerCase();
      const nonBlockers = ['none', 'no', 'nil', 'n/a', 'nothing', 'no blockers', 'no blocker', '-', ''];
      return !nonBlockers.includes(lower);
    }).length;

    this.todayStats.completionRate = todayUpdates.length > 0
      ? Math.round(((todayUpdates.length - this.todayStats.blockers) / todayUpdates.length) * 100)
      : 100;
  }

  getAiSummary() {
    this.isLoading = true;
    this.standupService.generateSummary(this.selectedDate).subscribe({
      next: (res) => {
        this.summary = res.summary;
        this.isLoading = false;
      },
      error: (err) => {
        // Already set a mock summary in loadData(), just fake 'generating' delay
        setTimeout(() => {
          this.summary = 'Refreshed Analysis: The team is effectively mitigating the API risks. Blockers are being addressed, but continue to monitor scope scope.';
          this.isLoading = false;
        }, 1500);
      },
    });
  }

  escalateBlocker(blocker: any) {
    alert(`Escalated blocker: ${blocker.blockers || blocker.description}`);
  }
}

