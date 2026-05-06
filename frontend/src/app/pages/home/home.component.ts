import { Component, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  trigger, state, style, transition, animate, keyframes,
} from '@angular/animations';
import { AnalysisService } from '../../services/analysis.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  animations: [
    trigger('fadeUp', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(16px)' }),
        animate('500ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 1, transform: 'translateY(0)' })),
      ]),
    ]),
    trigger('stagger', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('600ms {{delay}}ms cubic-bezier(0.4,0,0.2,1)', style({ opacity: 1, transform: 'translateY(0)' })),
      ], { params: { delay: 0 } }),
    ]),
    trigger('shake', [
      transition('* => shaking', [
        animate('400ms', keyframes([
          style({ transform: 'translateX(0)',   offset: 0 }),
          style({ transform: 'translateX(-8px)', offset: 0.2 }),
          style({ transform: 'translateX(8px)',  offset: 0.4 }),
          style({ transform: 'translateX(-6px)', offset: 0.6 }),
          style({ transform: 'translateX(6px)',  offset: 0.8 }),
          style({ transform: 'translateX(0)',    offset: 1 }),
        ])),
      ]),
    ]),
  ],
})
export class HomeComponent {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  isDragging = false;
  isUploading = false;
  selectedFile: File | null = null;
  error = '';
  shakeState = 'idle';

  readonly ACCEPTED = ['.pdf', '.docx', '.doc'];

  readonly agents = [
    { name: 'Extractor', desc: 'Parses clause structure' },
    { name: 'Risk Scorer', desc: 'Flags dangerous clauses' },
    { name: 'Benchmarker', desc: 'Compares rates to market' },
    { name: 'Translator', desc: 'Rewrites in plain English' },
    { name: 'Reporter', desc: 'Synthesises final report' },
  ];

  constructor(
    private analysisService: AnalysisService,
    private router: Router,
  ) {}

  onDragOver(e: DragEvent): void {
    e.preventDefault();
    this.isDragging = true;
  }

  onDragLeave(): void {
    this.isDragging = false;
  }

  onDrop(e: DragEvent): void {
    e.preventDefault();
    this.isDragging = false;
    const file = e.dataTransfer?.files[0];
    if (file) this.setFile(file);
  }

  onFileSelected(e: Event): void {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file) this.setFile(file);
  }

  private setFile(file: File): void {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!this.ACCEPTED.includes(ext)) {
      this.error = 'Only PDF and DOCX files are accepted.';
      this.shakeState = 'shaking';
      setTimeout(() => (this.shakeState = 'idle'), 500);
      return;
    }
    this.error = '';
    this.selectedFile = file;
  }

  triggerInput(): void {
    this.fileInput.nativeElement.click();
  }

  clearFile(): void {
    this.selectedFile = null;
    this.fileInput.nativeElement.value = '';
  }

  get fileSizeLabel(): string {
    if (!this.selectedFile) return '';
    const bytes = this.selectedFile.size;
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  }

  analyse(): void {
    if (!this.selectedFile || this.isUploading) return;
    this.isUploading = true;
    this.error = '';

    this.analysisService.upload(this.selectedFile).subscribe({
      next: ({ job_id }) => this.router.navigate(['/analysis', job_id]),
      error: () => {
        this.isUploading = false;
        this.error = 'Upload failed — make sure the LexVault backend is running on port 8000.';
      },
    });
  }
}
