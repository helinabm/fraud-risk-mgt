import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { Observable, forkJoin, of } from 'rxjs';
import { finalize, map, switchMap } from 'rxjs/operators';

import { TeamFormService, TeamFormGroup } from './team-form.service';
import { ITeam } from '../team.model';
import { TeamService } from '../service/team.service';
import { ITeamLead } from 'app/entities/team-lead/team-lead.model';
import { TeamLeadService } from 'app/entities/team-lead/service/team-lead.service';
import { IManagerial } from 'app/entities/managerial/managerial.model';
import { ManagerialService } from 'app/entities/managerial/service/managerial.service';
import { EmployeeService } from 'app/entities/employee/service/employee.service';
import { IEmployee } from 'app/entities/employee/employee.model';
import { ApplicationConfigService } from 'app/core/config/application-config.service';

@Component({
  selector: 'jhi-team-update',
  templateUrl: './team-update.component.html',
})
export class TeamUpdateComponent implements OnInit {
  @Input() navigateOnSave = true;
  @Input() showCancelButton = true;
  @Output() teamSaved = new EventEmitter<ITeam>();
  
  isSaving = false;
  isSaved = false;
  team: ITeam | null = null;
  employee: IEmployee[] | undefined | null = [];
  teamLeadsSharedCollection: ITeamLead[] = [];
  managerialsSharedCollection: IManagerial[] = [];
  employeesSharedCollection: IEmployee[] = [];
  selectedEmployeeIds: string[] = [];
  editForm: TeamFormGroup = this.teamFormService.createTeamFormGroup();

  selectedEmployees: IEmployee[] = [];
  selectedItems: any[] = [];
  dropdownSettings = {};

  auditorOptions: { employeeId: string; fullName: string }[] = [];

  constructor(
    protected teamService: TeamService,
    protected teamFormService: TeamFormService,
    protected teamLeadService: TeamLeadService,
    protected managerialService: ManagerialService,
    protected activatedRoute: ActivatedRoute,
    private employeeService: EmployeeService,
    private http: HttpClient,
    private applicationConfigService: ApplicationConfigService,
  ) { }

  compareTeamLead = (o1: ITeamLead | null, o2: ITeamLead | null): boolean => this.teamLeadService.compareTeamLead(o1, o2);

  compareManagerial = (o1: IManagerial | null, o2: IManagerial | null): boolean => this.managerialService.compareManagerial(o1, o2);

  ngOnInit(): void {
    this.activatedRoute.data.subscribe(({ team }) => {
      this.team = team;
      if (team) {
        this.updateForm(team);
      }
      this.loadRelationshipsOptions();
      this.loadAuditorOptions();
      this.setSelectedEmployees();
    });
  }

  previousState(): void {
    window.history.back();
  }
  loadEmployees(): void {
    this.employeeService
      .query({ size: 10000 })
      .pipe(map((res: HttpResponse<IEmployee[]>) => res.body ?? []))
      .subscribe((employees: IEmployee[]) => {
        this.employee = employees;
        this.setSelectedEmployees();
      });
  }

  private loadAuditorOptions(): void {
    // Load all employees via pagination (size=100 per page) to avoid backend caps
    this.fetchAllEmployees().subscribe(allEmployees => {
      this.composeAuditorOptions(allEmployees);
    });
  }

  private fetchAllEmployees(pageSize: number = 100): Observable<IEmployee[]> {
    const pages: IEmployee[][] = [];
    const loadPage = (page: number): Observable<IEmployee[]> =>
      this.employeeService
        .query({ page, size: pageSize, eagerload: true, sort: ['id,asc'] })
        .pipe(map((res: HttpResponse<IEmployee[]>) => res.body ?? []));

    const loop = (page = 0): Observable<IEmployee[]> =>
      loadPage(page).pipe(
        switchMap(items => {
          pages.push(items);
          if (items.length < pageSize) {
            return of(pages.flat());
          }
          return loop(page + 1);
        })
      );

    return loop(0);
  }

  private composeAuditorOptions(employees: IEmployee[]): void {
    const allEmployees = employees ?? [];
    this.employee = allEmployees;
    this.auditorOptions = allEmployees.map(e => {
      const fullName = [e.name, e.user?.login].filter(Boolean).join(' ').trim();
      return { employeeId: e.id, fullName };
    });
    this.setSelectedEmployees();
  }
  setSelectedEmployees(): void {
    if (this.team && this.employee) {
      const selectedEmployeeIds = this.team.employee?.map(employee => employee.id) ?? [];
      this.selectedEmployeeIds = selectedEmployeeIds;
      this.selectedEmployees = this.employee.filter(employee => selectedEmployeeIds.includes(employee.id));
      this.selectedItems = this.selectedEmployees.map(employee => employee.id);
    }
  }
  save(): void {
    this.isSaving = true;
    // Ensure form employee field is set to array of id objects
    const selected = (this.selectedEmployeeIds || []).map(id => ({ id } as IEmployee));
    this.editForm.patchValue({ employee: selected });
    const team = this.teamFormService.getTeam(this.editForm);
    if (team.id !== null) {
      this.subscribeToSaveResponse(this.teamService.update(team));
    } else {
      this.subscribeToSaveResponse(this.teamService.create(team));
    }
  }



  /*   selectEmployee(employee: IEmployee): void {
      const index = this.selectedEmployees.findIndex((emp) => emp.id === employee.id);
      if (index === -1) {
        this.selectedEmployees.push(employee);
      } else {
        this.selectedEmployees.splice(index, 1);
      }
    } */

  trackTeamLeadById(index: number, item: ITeamLead): string {
    return item.id;
  }

  trackManagerialById(index: number, item: IManagerial): string {
    return item.id;
  }

  trackEmployeeById(index: number, item: IEmployee): string {
    return item.id;
  }

  // onEmployeeSelect(employee: IEmployee): void {
  //   const existingEmployee = this.selectedEmployees?.find((emp) => emp.id === employee.id);
  //   if (!existingEmployee) {
  //     this.selectedEmployees?.push({ id: employee.id, name: employee.name });
  //   }
  // }

  // onEmployeeRemove(employee: IEmployee): void {
  //   const employeeIndex = this.selectedEmployees?.findIndex((emp) => emp.id === employee.id);
  //   if (employeeIndex !== -1) {
  //     this.selectedEmployees?.splice(employeeIndex, 1);
  //   }
  // }

  getCheckedValue(event: Event): boolean {
    const target = event.target as HTMLInputElement;
    return target.checked;
  }

  onAuditorCheckboxChange(ev: Event, employeeId: string): void {
    const checked = (ev.target as HTMLInputElement).checked;
    if (checked) {
      if (!this.selectedEmployeeIds.includes(employeeId)) {
        this.selectedEmployeeIds = [...this.selectedEmployeeIds, employeeId];
      }
    } else {
      this.selectedEmployeeIds = this.selectedEmployeeIds.filter(id => id !== employeeId);
    }
    const selected = this.selectedEmployeeIds.map(id => ({ id } as IEmployee));
    this.editForm.patchValue({ employee: selected });
  }

  /*   onEmployeeChange(checked: boolean, employee: IEmployee): void {
      if (checked) {
        // Add the employee to the selectedEmployees array
        this.selectedEmployees.push(employee);
      } else {
        // Remove the employee from the selectedEmployees array
        const index = this.selectedEmployees.findIndex((emp) => emp.id === employee.id);
        if (index !== -1) {
          this.selectedEmployees.splice(index, 1);
        }
      }
    } */

    onEmployeeChange(event: Event): void {
      const selectedOptions = Array.from((event.target as HTMLSelectElement).selectedOptions);
      const selectedEmployeeIds: string[] = selectedOptions.map((option: HTMLOptionElement) => option.value);
    
      // Use the selectedEmployeeIds array
      // console.log(selectedEmployeeIds);
      // Use a logging mechanism instead of console.log()
    }

  protected getEmployees(): void {
    this.employeeService.query().subscribe(empl => {
      this.employee = empl.body;
    })
  }
/*   protected subscribeToSaveResponse(result: Observable<HttpResponse<ITeam>>): void {
    result.pipe(finalize(() => this.onSaveFinalize())).subscribe({
      next: () => this.onSaveSuccess(),
      error: () => this.onSaveError(),
    });
  } */
  protected subscribeToSaveResponse(result: Observable<HttpResponse<ITeam>>): void {
    result.pipe(finalize(() => this.onSaveFinalize())).subscribe({
      next: (res: HttpResponse<ITeam>) => this.onSaveSuccess(res.body!), // Pass the saved team
      error: () => this.onSaveError(),
    });
  }
  
  protected onSaveSuccess(team: ITeam): void {
    if (this.navigateOnSave) {
      this.previousState();
    } else {
      this.isSaving = false;
      this.isSaved = true;
      this.teamSaved.emit(team); // Emit the newly saved team
    }
  }
  

  protected onSaveError(): void {
    // Api for inheritance.
  }

  protected onSaveFinalize(): void {
    this.isSaving = false;
  }

  protected updateForm(team: ITeam): void {
    this.team = team;
    this.teamFormService.resetForm(this.editForm, team);
  
    this.teamLeadsSharedCollection = this.teamLeadService.addTeamLeadToCollectionIfMissing<ITeamLead>(
      this.teamLeadsSharedCollection,
      team.teamLead
    );
  
    this.managerialsSharedCollection = this.managerialService.addManagerialToCollectionIfMissing<IManagerial>(
      this.managerialsSharedCollection,
      team.managers
    );
  
    if (team.employee) {
      if (Array.isArray(team.employee)) {
        team.employee.forEach(employee => {
          this.employeesSharedCollection = this.employeeService.addEmployeeToCollectionIfMissing<IEmployee>(
            this.employeesSharedCollection,
            employee
          );
        });
      } else {
        this.employeesSharedCollection = this.employeeService.addEmployeeToCollectionIfMissing<IEmployee>(
          this.employeesSharedCollection,
          team.employee
        );
      }
    }
  
    this.selectedEmployees = team.employee ?? [];
  }
  

  protected loadRelationshipsOptions(): void {
    this.teamLeadService
      .query()
      .pipe(map((res: HttpResponse<ITeamLead[]>) => res.body ?? []))
      .pipe(
        map((teamLeads: ITeamLead[]) => this.teamLeadService.addTeamLeadToCollectionIfMissing<ITeamLead>(teamLeads, this.team?.teamLead))
      )
      .subscribe((teamLeads: ITeamLead[]) => (this.teamLeadsSharedCollection = teamLeads));

    this.managerialService
      .query()
      .pipe(map((res: HttpResponse<IManagerial[]>) => res.body ?? []))
      .pipe(
        map((managerials: IManagerial[]) =>
          this.managerialService.addManagerialToCollectionIfMissing<IManagerial>(managerials, this.team?.managers)
        )
      )
      .subscribe((managerials: IManagerial[]) => (this.managerialsSharedCollection = managerials));
  }
}
