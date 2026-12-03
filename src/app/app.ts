import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { Notifications } from './shared/components/notifications/notifications';
import { Capacitor } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    Notifications,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit, OnDestroy {
  private readonly router = inject(Router);

  private backButtonListener: PluginListenerHandle | null = null;

  async ngOnInit(): Promise<void> {
    if (Capacitor.getPlatform() !== 'android') return;

    this.backButtonListener = await CapacitorApp.addListener(
      'backButton',
      (event: { canGoBack: boolean }) => {
        if (event.canGoBack) {
          window.history.back();
          return;
        }

        if (this.router.url !== '/') {
          void this.router.navigateByUrl('/');
          return;
        }

        void CapacitorApp.exitApp();
      }
    );
  }

  ngOnDestroy(): void {
    void this.backButtonListener?.remove();
  }
}
