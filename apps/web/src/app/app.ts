import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AppNavbar } from './core/app-navbar/app-navbar';

@Component({
  selector: 'app-root',
  imports: [AppNavbar, RouterOutlet],
  template: '<app-navbar /><router-outlet />',
})
export class App {}
