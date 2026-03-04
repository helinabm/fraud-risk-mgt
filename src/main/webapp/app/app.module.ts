import { NgModule, LOCALE_ID } from '@angular/core';
import { CommonModule, registerLocaleData } from '@angular/common';
import { HttpClientModule } from '@angular/common/http';
import locale from '@angular/common/locales/en';
import { BrowserModule, Title } from '@angular/platform-browser';
import { ServiceWorkerModule } from '@angular/service-worker';
import { FaIconLibrary } from '@fortawesome/angular-fontawesome';
import { NgxWebstorageModule } from 'ngx-webstorage';
import dayjs from 'dayjs/esm';
import { NgbDateAdapter, NgbDatepickerConfig } from '@ng-bootstrap/ng-bootstrap';

import { ApplicationConfigService } from 'app/core/config/application-config.service';
import './config/dayjs';
import { SharedModule } from 'app/shared/shared.module';
import { TranslationModule } from 'app/shared/language/translation.module';
import { AppRoutingModule } from './app-routing.module';
import { HomeModule } from './home/home.module';
// jhipster-needle-angular-add-module-import JHipster will add new module here
import { NgbDateDayjsAdapter } from './config/datepicker-adapter';
import { fontAwesomeIcons } from './config/font-awesome-icons';
import { httpInterceptorProviders } from 'app/core/interceptor/index';
import { MainComponent } from './layouts/main/main.component';
import { NavbarComponent } from './layouts/navbar/navbar.component';
import { FooterComponent } from './layouts/footer/footer.component';
import { PageRibbonComponent } from './layouts/profiles/page-ribbon.component';
import { ActiveMenuDirective } from './layouts/navbar/active-menu.directive';
import { ErrorComponent } from './layouts/error/error.component';
import { NgxDatatableModule } from '@swimlane/ngx-datatable';
import { MatDialogModule } from '@angular/material/dialog';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBarModule } from '@angular/material/snack-bar'; // Import MatSnackBarModule
import { OverlayModule } from '@angular/cdk/overlay';
import { DashboardModule } from './dashboard/dashboard.module';
import { QuillModule } from 'ngx-quill';
import { ThemeToggleComponent } from './theme-toggle/theme-toggle.component';
import { ThemeToggleModule } from './theme-toggle/theme-toggle.module';


/* import { AngularFireModule } from '@angular/fire'; // Import AngularFireModule
import { AngularFireMessagingModule } from '@angular/fire/messaging'; // Import AngularFireMessagingModule */

@NgModule({
  imports: [
    BrowserModule,
    MatDialogModule,
    BrowserAnimationsModule,
    MatIconModule,
    MatSnackBarModule,
    OverlayModule,
    SharedModule,
    HomeModule,
    DashboardModule,
    ThemeToggleModule,
    // jhipster-needle-angular-add-module JHipster will add new module here
    AppRoutingModule,
    // Set this to true to enable service worker (PWA)
    ServiceWorkerModule.register('ngsw-worker.js', { enabled: false }),
    HttpClientModule,
    NgxWebstorageModule.forRoot({ prefix: 'jhi', separator: '-', caseSensitive: true }),
    TranslationModule,
    NgxDatatableModule,
    CommonModule,
    
    QuillModule.forRoot(),
    
/*     AngularFireModule.initializeApp(firebaseConfig), // Initialize Firebase
    AngularFireMessagingModule, // Add AngularFireMessagingModule   */  
  ],
  providers: [
    Title,
    { provide: LOCALE_ID, useValue: 'en' },
    { provide: NgbDateAdapter, useClass: NgbDateDayjsAdapter },
    httpInterceptorProviders,
    /* FirebaseConfigurationService,
    FirebaseMessagingService, */
  ],
  declarations: [MainComponent, NavbarComponent, ErrorComponent, PageRibbonComponent, ActiveMenuDirective, FooterComponent, ThemeToggleComponent],
  bootstrap: [MainComponent],
})
export class AppModule {
  constructor(applicationConfigService: ApplicationConfigService, iconLibrary: FaIconLibrary, dpConfig: NgbDatepickerConfig,
    /* firebaseConfigurationService: FirebaseConfigurationService,
    angularFireMessaging: AngularFireMessaging,
    firebaseMessagingService: FirebaseMessagingService */
  ) {
    applicationConfigService.setEndpointPrefix(SERVER_API_URL);
    registerLocaleData(locale);
    iconLibrary.addIcons(...fontAwesomeIcons);
    dpConfig.minDate = { year: dayjs().subtract(100, 'year').year(), month: 1, day: 1 };
    // const app = initializeApp(firebaseConfigurationService.getConfig());
  }
}
