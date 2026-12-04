import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CiforaLogoComponent } from '../../../../shared/components/cifora-logo/cifora-logo.component';

@Component({
  selector: 'app-splash',
  imports: [CiforaLogoComponent],
  templateUrl: './splash.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplashComponent {}
