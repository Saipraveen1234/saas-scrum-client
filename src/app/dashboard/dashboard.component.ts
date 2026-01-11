import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StandupService, Standup } from '../standup.service';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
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
    teamMembers: 0
  };

  // New Metrics
  sprint: any = null;
  burnupData: any[] = [];
  risk: any = null;
  velocityData: any[] = [];

  // Chart Helpers
  maxBurnupPoints = 100;
  burnupPath = '';
  burnupAreaPath = '';
  velocityMax = 0;
  velocityChange = 0;
  velocityBars: { x: number, y: number, height: number, value: number, label: string }[] = [];

  // Gauge & Donut Helpers
  progressCircumference = 2 * Math.PI * 40; // r=40
  progressDashOffset = 0;
  
  riskRotation = -90; // Start at -90deg
  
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
    this.progressDashOffset = this.progressCircumference; // Init to 0%
    this.loadData();
    this.loadTeamCount();
    this.loadSprintMetrics();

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
        this.aiTip = 'Keep communication open and frequent!';
        this.isTipLoading = false;
      }
    });
  }

  loadSprintMetrics() {
    this.standupService.getSprintCurrent().subscribe({
      next: (res) => {
        this.sprint = res;
        this.updateProgressChart();
      },
      error: (err) => {
        // If 404, it just means no active sprint
        if (err.status !== 404) console.error('Sprint fetch failed', err);
        this.sprint = { name: 'Active', progress: 0, scopeChange: 0 };
        this.updateProgressChart();
      }
    });

    this.standupService.getSprintBurnup().subscribe({
      next: (res) => {
        this.burnupData = res;
        this.calculateBurnupPath();
      },
      error: (err) => {
         if (err.status !== 404) console.error('Burnup fetch failed', err);
         this.burnupData = [];
         this.calculateBurnupPath();
      }
    });

    this.standupService.getSprintRisk().subscribe({
      next: (res) => {
        this.risk = res;
        this.updateRiskChart();
      },
      error: (err) => {
         if (err.status !== 404) console.error('Risk fetch failed', err);
         this.risk = { risk_score: 0, risk_level: 'Low', analysis: { summary: 'No active sprint data' } };
         this.updateRiskChart();
      }
    });

    this.standupService.getSprintVelocity().subscribe({
      next: (res) => {
        this.velocityData = res;
        this.calculateVelocityChart();
      },
      error: (err) => console.error('Velocity fetch failed', err)
    });
  }

  updateProgressChart() {
    if (!this.sprint) return;
    const progress = this.sprint.progress || 0;
    // Stroke dashoffset: circumference - (percent * circumference)
    this.progressDashOffset = this.progressCircumference - ((progress / 100) * this.progressCircumference);
  }

  updateRiskChart() {
    if (!this.risk) return;
    const score = this.risk.risk_score || 0;
    // Map 0-100 to -90deg to 90deg rotation
    // 0 -> -90, 50 -> 0, 100 -> 90
    this.riskRotation = -90 + (score / 100) * 180;
  }

  calculateVelocityChart() {
    if (!this.velocityData || this.velocityData.length === 0) return;
    
    this.velocityMax = Math.max(...this.velocityData.map((v: any) => v.points_completed), 10);
    // Use last 5 sprints max
    const recent = this.velocityData.slice(-5);
    
    // SVG viewbox 150x60
    const width = 150;
    const height = 60;
    const barWidth = 20;
    const gap = (width - (recent.length * barWidth)) / (recent.length + 1);

    this.velocityBars = recent.map((d: any, i: number) => {
        const barHeight = (d.points_completed / this.velocityMax) * height;
        return {
            x: gap + (i * (barWidth + gap)),
            y: height - barHeight,
            height: barHeight,
            value: d.points_completed,
            label: d.sprint_name
        };
    });

    // Calculate change
    if (this.velocityData.length >= 2) {
      const current = this.velocityData[this.velocityData.length - 1].points_completed;
      const previous = this.velocityData[this.velocityData.length - 2].points_completed;
      if (previous > 0) {
        this.velocityChange = Math.round(((current - previous) / previous) * 100);
      }
    }
  }

  calculateBurnupPath() {
    if (!this.burnupData.length) return;

    // Simple SVG path calculation
    // Assuming 100% width and height for the chart area
    // X axis: date (index), Y axis: points

    const width = 100;
    const height = 100;
    this.maxBurnupPoints = Math.max(...this.burnupData.map(d => d.total_points), 100);

    const points = this.burnupData.map((d, i) => {
      const x = (i / (this.burnupData.length - 1)) * width;
      const y = height - ((d.completed_points / this.maxBurnupPoints) * height);
      return `${x},${y}`;
    });

    const lineCmd = `M ${points.join(' L ')}`;
    this.burnupPath = lineCmd;
    
    // Close the area path for fill
    this.burnupAreaPath = `${lineCmd} L 100 100 L 0 100 Z`;
  }

  loadTeamCount() {
    this.standupService.getTeamCount().subscribe({
      next: (res) => {
        this.todayStats.teamMembers = res.count;
      },
      error: (err) => console.error('Failed to load team count', err)
    });
  }

  loadData() {
    this.standupService.getStandups().subscribe((data) => {
      this.standups = data;
      this.filterByDate();
      this.calculateStats();
    });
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

  filterByDate() {
    if (!this.selectedDate) return;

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
        console.error(err);
        this.summary = 'Failed to generate summary. Please try again.';
        this.isLoading = false;
      },
    });
  }

  escalateBlocker(blocker: any) {
    alert(`Escalated blocker: ${blocker.description}`);
  }
}
