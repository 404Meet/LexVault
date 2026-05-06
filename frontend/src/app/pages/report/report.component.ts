import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { trigger, transition, style, animate, query, stagger } from '@angular/animations';
import { AnalysisService } from '../../services/analysis.service';
import {
  FinalReport, ScoredClause, BenchmarkResult, TranslatedClause,
  CATEGORY_LABELS, BENCHMARK_LABELS,
} from '../../models/report.model';

@Component({
  selector: 'app-report',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './report.component.html',
  styleUrl: './report.component.scss',
  animations: [
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(16px)' }),
        animate('500ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ]),
    trigger('cardStagger', [
      transition('* => *', [
        query(':enter', [
          style({ opacity: 0, transform: 'translateY(20px)' }),
          stagger(80, animate('400ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 1, transform: 'translateY(0)' }))),
        ], { optional: true }),
      ]),
    ]),
    trigger('expand', [
      transition(':enter', [
        style({ opacity: 0, height: 0, overflow: 'hidden' }),
        animate('280ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 1, height: '*' })),
      ]),
      transition(':leave', [
        style({ opacity: 1, height: '*', overflow: 'hidden' }),
        animate('200ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 0, height: 0 })),
      ]),
    ]),
  ],
})
export class ReportComponent implements OnInit {
  report: FinalReport | null = null;
  isLoading = true;
  error = '';

  expandedClauses = new Set<number>();
  expandedTranslations = new Set<number>();
  activeTab: 'risks' | 'benchmarks' | 'translations' | 'recommendations' = 'risks';

  readonly CATEGORY_LABELS = CATEGORY_LABELS;
  readonly BENCHMARK_LABELS = BENCHMARK_LABELS;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private analysisService: AnalysisService,
  ) {}

  ngOnInit(): void {
    const jobId = this.route.snapshot.paramMap.get('jobId') ?? '';
    if (!jobId) { this.router.navigate(['/']); return; }

    this.analysisService.getReport(jobId).subscribe({
      next: (r) => { this.report = r; this.isLoading = false; },
      error: () => { this.error = 'Could not load the report.'; this.isLoading = false; },
    });
  }

  get scoreColor(): string {
    if (!this.report) return '#888';
    const s = this.report.overall_risk_score;
    if (s <= 3) return 'var(--risk-low)';
    if (s <= 6) return 'var(--risk-medium)';
    if (s <= 8) return 'var(--risk-high)';
    return 'var(--risk-critical)';
  }

  get signColor(): string {
    if (!this.report) return '#888';
    const r = this.report.sign_recommendation;
    if (r === 'sign') return 'var(--sign-sign)';
    if (r === 'negotiate') return 'var(--sign-negotiate)';
    return 'var(--sign-walk)';
  }

  get signLabel(): string {
    if (!this.report) return '';
    const r = this.report.sign_recommendation;
    if (r === 'sign') return 'Safe to Sign';
    if (r === 'negotiate') return 'Negotiate First';
    return 'Walk Away';
  }

  get circumference(): number { return 2 * Math.PI * 52; }

  get dashOffset(): number {
    if (!this.report) return this.circumference;
    const pct = this.report.overall_risk_score / 10;
    return this.circumference * (1 - pct);
  }

  clauseRiskClass(clause: ScoredClause): string {
    return clause.risk_level;
  }

  benchmarkClass(r: BenchmarkResult): string {
    if (r.assessment === 'above_market') return 'high';
    if (r.assessment === 'below_market') return 'low';
    if (r.assessment === 'unusual') return 'medium';
    return 'neutral';
  }

  toggleClause(i: number): void {
    this.expandedClauses.has(i) ? this.expandedClauses.delete(i) : this.expandedClauses.add(i);
  }

  toggleTranslation(i: number): void {
    this.expandedTranslations.has(i) ? this.expandedTranslations.delete(i) : this.expandedTranslations.add(i);
  }

  setTab(tab: typeof this.activeTab): void { this.activeTab = tab; }

  get sortedClauses(): ScoredClause[] {
    return [...(this.report?.scored_clauses ?? [])].sort((a, b) => b.risk_score - a.risk_score);
  }

  trackByIndex(i: number): number { return i; }

  goHome(): void { this.router.navigate(['/']); }
}
