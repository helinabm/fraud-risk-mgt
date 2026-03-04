import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { SessionStorageService } from 'ngx-webstorage';

import { VERSION } from 'app/app.constants';
import { LANGUAGES } from 'app/config/language.constants';
import { Account } from 'app/core/auth/account.model';
import { AccountService } from 'app/core/auth/account.service';
import { LoginService } from 'app/login/login.service';
import { ProfileService } from 'app/layouts/profiles/profile.service';
import { EntityNavbarItems } from 'app/entities/entity-navbar-items';
import { AssignTaskService } from 'app/entities/assign-task/service/assign-task.service';
import { EmployeeService } from 'app/entities/employee/service/employee.service';
import { HttpResponse } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { IEmployee } from 'app/entities/employee/employee.model';
import { TeamService } from 'app/entities/team/service/team.service';
import { ITeam } from 'app/entities/team/team.model';
import { Authority } from 'app/config/authority.constants';
import { DirectorService } from 'app/entities/director/service/director.service';
import { IDirector } from 'app/entities/director/director.model';
import { ManagerialService } from 'app/entities/managerial/service/managerial.service';
import { IManagerial } from 'app/entities/managerial/managerial.model';
import { TeamLeadService } from 'app/entities/team-lead/service/team-lead.service';
import { ITeamLead } from 'app/entities/team-lead/team-lead.model';

@Component({
  selector: 'jhi-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
})
export class NavbarComponent implements OnInit {
 
  inProduction?: boolean;
  isNavbarCollapsed = true;
  languages = LANGUAGES;

  currentLanguage: string = 'en';

  openAPIEnabled?: boolean;
  version = '';
  account: Account | null = null;
  entitiesNavbarItems: any[] = [];

  notificationCount = 0;
  private lastNotifiedUrl?: string;

  constructor(
    private loginService: LoginService,
    private translateService: TranslateService,
    private sessionStorageService: SessionStorageService,
    private accountService: AccountService,
    private profileService: ProfileService,
    private router: Router,
    private assignTaskService: AssignTaskService,
    private employeeService: EmployeeService,
    private teamService: TeamService,
    private directorService: DirectorService,
    private managerialService: ManagerialService,
    private teamLeadService: TeamLeadService,
  ) {
    if (VERSION) {
      this.version = VERSION.toLowerCase().startsWith('v') ? VERSION : `v${VERSION}`;
    }
  }


  ngOnInit(): void {
    this.entitiesNavbarItems = EntityNavbarItems;
    this.profileService.getProfileInfo().subscribe(profileInfo => {
      this.inProduction = profileInfo.inProduction;
      this.openAPIEnabled = profileInfo.openAPIEnabled;

  document.body.classList.remove('dark-theme', 'purple-theme'); // Ensure no theme is applied initially
    document.body.classList.add('light-theme'); // Add light theme initially
    });

    this.accountService.getAuthenticationState().subscribe(account => {
      this.account = account;
      this.loadAssignTaskNotifications();
    });

    this.router.events.subscribe(evt => {
      if (evt instanceof NavigationEnd) {
        if (evt.urlAfterRedirects !== this.lastNotifiedUrl) {
          this.lastNotifiedUrl = evt.urlAfterRedirects;
          // Recalculate badge only once per navigation end
          this.loadAssignTaskNotifications();
        }
      }
    });

    this.currentLanguage = this.translateService.currentLang || this.sessionStorageService.retrieve('locale') || 'en';
    this.translateService.onLangChange.subscribe((event) => {
    this.currentLanguage = event.lang;
  });
  }

  private loadAssignTaskNotifications(): void {
    try {
      // If there is no authenticated account, do not show any badge
      if (!this.accountService.isAuthenticated()) {
        this.notificationCount = 0;
        return;
      }

      const userRaw = localStorage.getItem('user');

      let userId: string | undefined;
      let login: string | undefined;
      let authorities: string[] = [];

      if (userRaw) {
        const user = JSON.parse(userRaw);
        userId = user?.id;
        login = user?.login;
        authorities = Array.isArray(user?.authorities) ? user.authorities : [];
      }

      // Fallback to Account object if localStorage user is not yet populated or incomplete
      if (!login && this.account) {
        login = this.account.login;
      }
      if (!authorities.length && this.account && Array.isArray(this.account.authorities)) {
        authorities = this.account.authorities;
      }

      if (!userId && !login) {
        this.notificationCount = 0;
        return;
      }

      // Determine primary role for hierarchical badge behavior
      if (authorities.includes(Authority.DIRECTOR)) {
        this.loadDirectorNotifications(userId, login);
        return;
      }
      if (authorities.includes(Authority.MANAGER)) {
        this.loadManagerNotifications(userId, login);
        return;
      }
      if (authorities.includes(Authority.TEAM_LEADER)) {
        this.loadTeamLeaderNotifications(userId, login);
        return;
      }

      // Default: employee / auditor path (team- or employee-based assignments)
      this.employeeService
        .query({ size: 10000 })
        .pipe(map((res: HttpResponse<IEmployee[]>) => res.body ?? []))
        .subscribe((employees: IEmployee[]) => {
          const me = employees.find(
            e => (userId && e.user?.id === userId) || (login && e.user?.login === login)
          );

          if (!me) {
            this.notificationCount = 0;
            return;
          }

          const employeeId = me.id;
          const initialTeamId = me.team?.id;
          const lastSeenKey = userId ? `assignTask_lastSeen_${userId}` : undefined;
          const lastSeen = lastSeenKey ? localStorage.getItem(lastSeenKey) : null;
          const lastSeenDate = lastSeen ? new Date(lastSeen) : new Date(0);

          const processTasks = (resolvedTeamId?: string): void => {
            const effectiveTeamId = resolvedTeamId ?? initialTeamId;
            this.assignTaskService
              .query({ size: 10000, eagerload: true })
              .pipe(map((resp: HttpResponse<any>) => resp.body ?? []))
              .subscribe((tasks: any[]) => {
                const unseen = tasks
                  .filter(t => {
                    const byTeam = effectiveTeamId && t.team?.id === effectiveTeamId;
                    const byEmployee = employeeId && t.employee?.id === employeeId;
                    return byTeam || byEmployee;
                  })
                  .filter(t => {
                    const assignedAt = t.taskAssignmentDate ? new Date(t.taskAssignmentDate) : undefined;
                    return assignedAt ? assignedAt > lastSeenDate : false;
                  });
                this.notificationCount = unseen.length;
              });
          };

          if (!initialTeamId && employeeId) {
            this.teamService
              .query({ size: 10000, eagerload: true })
              .pipe(map((res: HttpResponse<ITeam[]>) => res.body ?? []))
              .subscribe((teams: ITeam[]) => {
                const myTeam = teams.find(t =>
                  Array.isArray(t.employee) && t.employee.some(e => e && e.id === employeeId)
                );
                processTasks(myTeam?.id);
              });
          } else {
            processTasks();
          }
        });
    } catch (_e) {
      this.notificationCount = 0;
    }
  }

  private getLastSeenDate(userId?: string): Date {
    if (!userId) {
      return new Date(0);
    }
    const lastSeenKey = `assignTask_lastSeen_${userId}`;
    const lastSeen = localStorage.getItem(lastSeenKey);
    return lastSeen ? new Date(lastSeen) : new Date(0);
  }

  private loadDirectorNotifications(userId?: string, login?: string): void {
    this.directorService
      .query()
      .pipe(map((res: HttpResponse<IDirector[]>) => res.body ?? []))
      .subscribe((directors: IDirector[]) => {
        const me = directors.find(
          d => (userId && (d as any).user?.id === userId) || (login && (d as any).user?.login === login)
        );
        if (!me) {
          this.notificationCount = 0;
          return;
        }
        const directorId = me.id;
        const lastSeenDate = this.getLastSeenDate(userId);
        this.assignTaskService
          .query({ size: 10000, eagerload: true })
          .pipe(map((resp: HttpResponse<any>) => resp.body ?? []))
          .subscribe((tasks: any[]) => {
            const unseen = tasks
              .filter(t => t.director?.id === directorId)
              .filter(t => {
                const assignedAt = t.taskAssignmentDate ? new Date(t.taskAssignmentDate) : undefined;
                return assignedAt ? assignedAt > lastSeenDate : false;
              });
            this.notificationCount = unseen.length;
          });
      });
  }

  private loadManagerNotifications(userId?: string, login?: string): void {
    this.managerialService
      .query()
      .pipe(map((res: HttpResponse<IManagerial[]>) => res.body ?? []))
      .subscribe((managers: IManagerial[]) => {
        let managerId: string | undefined;

        const managerByUser = managers.find(
          m => (userId && (m as any).user?.id === userId) || (login && (m as any).user?.login === login)
        );

        if (managerByUser) {
          managerId = managerByUser.id;
        }

        const resolveAndCount = (resolvedManagerId?: string): void => {
          if (!resolvedManagerId) {
            this.notificationCount = 0;
            return;
          }
          const lastSeenDate = this.getLastSeenDate(userId);
          this.assignTaskService
            .query({ size: 10000, eagerload: true })
            .pipe(map((resp: HttpResponse<any>) => resp.body ?? []))
            .subscribe((tasks: any[]) => {
              const unseen = tasks
                .filter(t => t.manager?.id === resolvedManagerId)
                .filter(t => {
                  const assignedAt = t.taskAssignmentDate ? new Date(t.taskAssignmentDate) : undefined;
                  return assignedAt ? assignedAt > lastSeenDate : false;
                });
              this.notificationCount = unseen.length;
            });
        };

        if (managerId) {
          resolveAndCount(managerId);
          return;
        }

        // Fallback: resolve manager via Employee.manager for the current user
        if (userId || login) {
          this.employeeService
            .query({ size: 10000 })
            .pipe(map((res: HttpResponse<IEmployee[]>) => res.body ?? []))
            .subscribe((employees: IEmployee[]) => {
              const emp = employees.find(
                e => (userId && e.user?.id === userId) || (login && e.user?.login === login)
              );
              const managerFromEmployee = emp?.manager?.id;
              resolveAndCount(managerFromEmployee);
            });
        } else {
          this.notificationCount = 0;
        }
      });
  }

  private loadTeamLeaderNotifications(userId?: string, login?: string): void {
    this.teamLeadService
      .query({ size: 10000, eagerload: true })
      .pipe(map((res: HttpResponse<ITeamLead[]>) => res.body ?? []))
      .subscribe((teamLeads: ITeamLead[]) => {
        const me = teamLeads.find(
          tl => (userId && (tl as any).user?.id === userId) || (login && (tl as any).user?.login === login)
        );
        if (!me) {
          this.notificationCount = 0;
          return;
        }
        const teamLeadId = me.id;
        const lastSeenDate = this.getLastSeenDate(userId);
        this.assignTaskService
          .query({ size: 10000, eagerload: true })
          .pipe(map((resp: HttpResponse<any>) => resp.body ?? []))
          .subscribe((tasks: any[]) => {
            const unseen = tasks
              .filter(t => t.teamLead?.id === teamLeadId)
              .filter(t => {
                const assignedAt = t.taskAssignmentDate ? new Date(t.taskAssignmentDate) : undefined;
                return assignedAt ? assignedAt > lastSeenDate : false;
              });
            this.notificationCount = unseen.length;
          });
      });
  }

  shouldDisplayNavbar(): boolean {
    const currentUrl = this.router.url;
    const isLoggedIn = this.accountService.isAuthenticated(); // Replace with the logic to check if the user is signed in

    return !(currentUrl === '/whistle-blower-report/new' && !isLoggedIn);
  }

  shouldExcludeTab(): boolean {
    const currentUrl = this.router.url;
    // Add any additional logic to determine whether to exclude the tab
    return currentUrl === '/specific-path';
  }

  isNavbarVisible(): boolean {
    const currentUrl = this.router.url;
    const isLoggedIn = this.accountService.isAuthenticated();
    return !(currentUrl === 'https://fraudmgt.cbe.com.et/whistle-blower-report/new' && !isLoggedIn);
  }
  

  //  currentTheme = 'light'; // Default theme
  //   toggleTheme() {
  //   if (this.currentTheme === 'light') {
  //     this.currentTheme = 'dark';
  //     document.body.classList.add('dark-theme');
  //     document.body.classList.remove('light-theme');
  //   } else {
  //     this.currentTheme = 'light';
  //     document.body.classList.remove('dark-theme');
  //     document.body.classList.add('light-theme');
  //   }
  // }
  changeLanguage(languageKey: string): void {
    this.sessionStorageService.store('locale', languageKey);
    this.translateService.use(languageKey);
  }

  collapseNavbar(): void {
    this.isNavbarCollapsed = true;
  }

  login(): void {
    this.router.navigate(['/login']);
  }

  logout(): void {
    this.collapseNavbar();
    this.loginService.logout();
    // Clear any in-memory notification state on logout
    this.notificationCount = 0;
    this.router.navigate(['']);
  }

  toggleNavbar(): void {
    this.isNavbarCollapsed = !this.isNavbarCollapsed;
  }
}
