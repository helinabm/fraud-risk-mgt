import { Component, OnDestroy, OnInit, ViewChild, ElementRef, AfterViewInit } from "@angular/core";
import { Router } from "@angular/router";
import { NgbTooltipConfig } from "@ng-bootstrap/ng-bootstrap";
import { TranslateService } from "@ngx-translate/core";
import { Account } from "app/core/auth/account.model";
import { AccountService } from "app/core/auth/account.service";
import { WhistleBlowerReportService, EntityArrayResponseType } from "../entities/whistle-blower-report/service/whistle-blower-report.service";
import { IWhistleBlowerReport } from "../entities/whistle-blower-report/whistle-blower-report.model";
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { interval, Subscription } from 'rxjs';
import { faExclamationTriangle, faCheckCircle, faClock, faMoneyBillWave, faExclamationCircle } from '@fortawesome/free-solid-svg-icons';

// Register Chart.js components
Chart.register(...registerables);

interface Activity {
  type: string;
  description: string;
  timestamp: Date;
}

interface Alert {
  message: string;
  timestamp: Date;
  priority: 'high' | 'medium' | 'low';
}

@Component({
    selector: 'jhi-dashboard',
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.scss'],
    providers: [NgbTooltipConfig]
  })
  export class DashboardComponent implements OnInit, OnDestroy, AfterViewInit {
    account: Account | null = null;
    
    // Dashboard metrics
    lastUpdated: Date = new Date();
    totalFraudReports = 0;
    resolvedReports = 0;
    averageResolutionTime = 0;
    totalAmountRecovered = 0;

    // Recent activities and alerts
    recentActivities: Activity[] = [];
    highPriorityAlerts: Alert[] = [];

    // Font Awesome icons
    faExclamationCircle = faExclamationCircle;
    faExclamationTriangle = faExclamationTriangle;
    faCheckCircle = faCheckCircle;
    faClock = faClock;
    faMoneyBillWave = faMoneyBillWave;

    // View children
    @ViewChild('fraudTrendChart') fraudTrendChartRef!: ElementRef;
    @ViewChild('fraudTypesChart') fraudTypesChartRef!: ElementRef;

    // Charts
    private fraudTrendChart!: Chart;
    private fraudTypesChart!: Chart;
    private dataSubscription!: Subscription;

    constructor(
      private accountService: AccountService,
      private router: Router,
      private tooltipConfig: NgbTooltipConfig,
      private translateService: TranslateService,
      private whistleBlowerReportService: WhistleBlowerReportService
    ) {
      this.translateService.setDefaultLang('en');
      tooltipConfig.container = 'body';
    }

    ngOnInit(): void {
      this.loadDashboardData();
      // Update data every 30 seconds
      this.dataSubscription = interval(30000).subscribe(() => {
        this.loadDashboardData();
      });
    }

    ngAfterViewInit(): void {
      this.initializeCharts();
    }

    ngOnDestroy(): void {
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (this.dataSubscription) {
        this.dataSubscription.unsubscribe();
      }
      if (this.fraudTrendChart) {
        this.fraudTrendChart.destroy();
      }
      if (this.fraudTypesChart) {
        this.fraudTypesChart.destroy();
      }
    }

    getActivityIcon(type: string): any {
      switch (type) {
        case 'report':
          return this.faExclamationTriangle;
        case 'resolution':
          return this.faCheckCircle;
        case 'alert':
          return this.faExclamationCircle;
        default:
          return this.faExclamationTriangle;
      }
    }

    private initializeCharts(): void {
      if (!this.fraudTrendChartRef.nativeElement || !this.fraudTypesChartRef.nativeElement) {
        return;
      }

      // Fraud Trend Chart
      const fraudTrendConfig: ChartConfiguration = {
        type: 'line',
        data: {
          labels: [],
          datasets: [
            {
              label: 'Fraud Reports',
              data: [],
              borderColor: '#dc3545',
              backgroundColor: 'rgba(220, 53, 69, 0.1)',
              tension: 0.4,
              fill: true
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: false
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                stepSize: 1
              }
            }
          }
        }
      };

      // Fraud Types Chart
      const fraudTypesConfig: ChartConfiguration = {
        type: 'doughnut',
        data: {
          labels: ['Fraud', 'Other'],
          datasets: [
            {
              data: [0, 0],
              backgroundColor: ['#dc3545', '#6c757d']
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom'
            }
          }
        }
      };

      this.fraudTrendChart = new Chart(this.fraudTrendChartRef.nativeElement, fraudTrendConfig);
      this.fraudTypesChart = new Chart(this.fraudTypesChartRef.nativeElement, fraudTypesConfig);
    }

    private loadDashboardData(): void {
      this.whistleBlowerReportService.query().subscribe((response: EntityArrayResponseType) => {
        const reports = response.body ?? [];
        
        // Update metrics
        this.totalFraudReports = reports.filter(r => r.reportStatus !== 'RESOLVED').length;
        this.resolvedReports = reports.filter(r => r.reportStatus === 'RESOLVED').length;
        
        // Calculate average resolution time
        const resolvedReports = reports.filter(r => r.reportStatus === 'RESOLVED');
        if (resolvedReports.length > 0) {
          const totalDays = resolvedReports.reduce((acc, report) => {
            const createdDate = new Date(report.date || '');
            return acc + (new Date().getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24);
          }, 0);
          this.averageResolutionTime = Math.round(totalDays / resolvedReports.length);
        }

        // Update charts
        this.updateFraudTrendChart(reports);
        this.updateFraudTypesChart(reports);

        // Update last updated timestamp
        this.lastUpdated = new Date();
      });
    }

    private updateFraudTrendChart(reports: IWhistleBlowerReport[]): void {
      if (!this.fraudTrendChart) {
        return;
      }

      // Group reports by date
      const reportsByDate = reports.reduce((acc, report) => {
        const date = new Date(report.date || '').toLocaleDateString();
        acc[date] = (acc[date] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Sort dates
      const sortedDates = Object.keys(reportsByDate).sort();

      this.fraudTrendChart.data.labels = sortedDates;
      this.fraudTrendChart.data.datasets[0].data = sortedDates.map(date => reportsByDate[date]);
      this.fraudTrendChart.update();
    }

    private updateFraudTypesChart(reports: IWhistleBlowerReport[]): void {
      if (!this.fraudTypesChart) {
        return;
      }

      const fraudTypes = reports.reduce((acc, report) => {
        const type = report.reportType ?? 'other';
        acc[type] = (acc[type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      this.fraudTypesChart.data.datasets[0].data = [
        fraudTypes['fraud'] || 0,
        fraudTypes['other'] || 0
      ];
      this.fraudTypesChart.update();
    }
  }