import { Component, Input } from '@angular/core';
import { NgFor, NgStyle } from '@angular/common';
@Component({
  selector: 'app-step-progress',
  templateUrl: './step-progress.component.html',
  styleUrl: './step-progress.component.css',
  imports: [NgFor, NgStyle],
})
export class StepProgressComponent {
  @Input() currentStep = 1;
  @Input() totalSteps = 6;
  @Input() stepLabels: String[] = [
    'Basic Information',
    'Life Journey',
    'Family Members',
    'Photo Gallery',
    'Life Events',
    'Preview & Submit'
  ];
}
