import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { trigger, transition, style, animate, query, stagger } from '@angular/animations';
import { AnalysisService } from '../../services/analysis.service';
import { ProgressMessage } from '../../models/report.model';

interface AgentStep {
  id: number;
  name: string;
  label: string;
  icon: string;
  status: 'pending' | 'running' | 'done' | 'error';
  messages: string[];
}

@Component({
  selector: 'app-analysis',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './analysis.component.html',
  styleUrl: './analysis.component.scss',
  animations: [
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(12px)' }),
        animate('400ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ]),
    trigger('slideIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(-8px)' }),
        animate('300ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 1, transform: 'translateX(0)' })),
      ]),
    ]),
    trigger('listStagger', [
      transition('* => *', [
        query(':enter', [
          style({ opacity: 0, transform: 'translateY(8px)' }),
          stagger(60, animate('250ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))),
        ], { optional: true }),
      ]),
    ]),
  ],
})
export class AnalysisComponent implements OnInit, OnDestroy {
  jobId = '';
  steps: AgentStep[] = [
    { id: 0, name: 'Parser',      label: 'Document Parser',  icon: 'file',    status: 'pending', messages: [] },
    { id: 1, name: 'Extractor',   label: 'Clause Extractor', icon: 'search',  status: 'pending', messages: [] },
    { id: 2, name: 'RiskScorer',  label: 'Risk Scorer',      icon: 'alert',   status: 'pending', messages: [] },
    { id: 3, name: 'Benchmarker', label: 'Benchmarker',      icon: 'chart',   status: 'pending', messages: [] },
    { id: 4, name: 'Translator',  label: 'Translator',       icon: 'book',    status: 'pending', messages: [] },
    { id: 5, name: 'Reporter',    label: 'Report Generator', icon: 'report',  status: 'pending', messages: [] },
  ];

  overallProgress = 0;
  hasError = false;
  errorMessage = '';

  private sub?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private analysisService: AnalysisService,
  ) {}

  ngOnInit(): void {
    this.jobId = this.route.snapshot.paramMap.get('jobId') ?? '';
    if (!this.jobId) { this.router.navigate(['/']); return; }
    this.connect();
  }

  private connect(): void {
    this.sub = this.analysisService.connectProgress(this.jobId).subscribe({
      next: (msg) => this.handleMessage(msg),
      error: () => {
        this.hasError = true;
        this.errorMessage = 'Lost connection to the backend.';
      },
    });
  }

  private handleMessage(msg: ProgressMessage): void {
    if (msg.type === 'ping') return;

    if (msg.type === 'error') {
      this.hasError = true;
      this.errorMessage = msg.message ?? 'An unexpected error occurred.';
      return;
    }

    if (msg.type === 'progress' && msg.step !== undefined && msg.agent && msg.message) {
      const step = this.steps.find(s => s.name === msg.agent || s.id === msg.step);
      if (step) {
        step.status = 'running';
        step.messages.push(msg.message);
        // Mark previous step done
        const prev = this.steps.find(s => s.id === (step.id - 1));
        if (prev && prev.status === 'running') prev.status = 'done';
        this.overallProgress = Math.round((this.doneCount / this.steps.length) * 100);
      }
    }

    if (msg.type === 'complete' && msg.report) {
      this.steps.forEach(s => { if (s.status !== 'pending') s.status = 'done'; });
      this.overallProgress = 100;
      setTimeout(() => this.router.navigate(['/report', this.jobId]), 800);
    }
  }

  get doneCount(): number {
    return this.steps.filter(s => s.status === 'done').length;
  }

  get runningStep(): AgentStep | undefined {
    return this.steps.find(s => s.status === 'running');
  }

  retry(): void {
    this.router.navigate(['/']);
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.analysisService.disconnect();
  }
}
