import { Injectable } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import dayjs from 'dayjs/esm';

import { isPresent } from 'app/core/util/operators';
import { DATE_FORMAT } from 'app/config/input.constants';
import { ApplicationConfigService } from 'app/core/config/application-config.service';
import { createRequestOption } from 'app/core/request/request-util';
import { ITask, NewTask } from '../task.model';
import { ReportStatus } from 'app/entities/enumerations/report-status';

export type PartialUpdateTask = Partial<ITask> & Pick<ITask, 'id'>;

type RestOf<T extends ITask | NewTask> = Omit<T, 'dueDate'> & {
  dueDate?: string | null;
};

export type RestTask = RestOf<ITask>;

export type NewRestTask = RestOf<NewTask>;

export type PartialUpdateRestTask = RestOf<PartialUpdateTask>;

export type EntityResponseType = HttpResponse<ITask>;
export type EntityArrayResponseType = HttpResponse<ITask[]>;

export interface ITaskStatusHistory {
  id?: string;
  taskId?: string;
  fromStatus?: ReportStatus | null;
  toStatus?: ReportStatus | null;
  performedBy?: string | null;
  performedAt?: string | null;
  comment?: string | null;
}

@Injectable({ providedIn: 'root' })
export class TaskService {

  selectedReportSubject = new BehaviorSubject<ITask | null>(null);
  selectedReport$ = this.selectedReportSubject.asObservable();
  protected resourceUrl = this.applicationConfigService.getEndpointFor('api/tasks');
  private selectedReport: ITask | null = null;
  
  constructor(protected http: HttpClient, protected applicationConfigService: ApplicationConfigService) {}

  create(task: NewTask): Observable<EntityResponseType> {
    const copy = this.convertDateFromClient(task);
    return this.http.post<RestTask>(this.resourceUrl, copy, { observe: 'response' }).pipe(map(res => this.convertResponseFromServer(res)));
  }

  update(task: ITask): Observable<EntityResponseType> {
    const copy = this.convertDateFromClient(task);
    return this.http
      .put<RestTask>(`${this.resourceUrl}/${this.getTaskIdentifier(task)}`, copy, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  partialUpdate(task: PartialUpdateTask): Observable<EntityResponseType> {
    const copy = this.convertDateFromClient(task);
    return this.http
      .patch<RestTask>(`${this.resourceUrl}/${this.getTaskIdentifier(task)}`, copy, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  find(id: string): Observable<EntityResponseType> {
    return this.http
      .get<RestTask>(`${this.resourceUrl}/${id}`, { observe: 'response' })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  query(req?: any): Observable<EntityArrayResponseType> {
    const options = createRequestOption(req);
    return this.http
      .get<RestTask[]>(this.resourceUrl, { params: options, observe: 'response' })
      .pipe(map(res => this.convertResponseArrayFromServer(res)));
  }

  delete(id: string): Observable<HttpResponse<{}>> {
    return this.http.delete(`${this.resourceUrl}/${id}`, { observe: 'response' });
  }

  /**
   * Update the lifecycle status of a task using the dedicated backend endpoint.
   */
  updateStatus(id: string, newStatus: ReportStatus): Observable<EntityResponseType> {
    // The backend expects the enum NAME (e.g. "INITIATED", "ON_PROGRESS"),
    // not the string value ('Initiated' / 'On Progress'). Find the key
    // matching the provided enum value and send that as the request param.
    const statusKey = (Object.keys(ReportStatus) as Array<keyof typeof ReportStatus>).find(
      k => ReportStatus[k] === newStatus
    );
    const paramValue = statusKey ?? String(newStatus);
    return this.http
      .put<RestTask>(`${this.resourceUrl}/${id}/status`, null, {
        params: { newStatus: paramValue },
        observe: 'response',
      })
      .pipe(map(res => this.convertResponseFromServer(res)));
  }

  /**
   * Fetch the status history entries for a given task.
   */
  getHistory(id: string): Observable<ITaskStatusHistory[]> {
    return this.http.get<ITaskStatusHistory[]>(`${this.resourceUrl}/${id}/history`);
  }

  getTaskIdentifier(task: Pick<ITask, 'id'>): string {
    return task.id;
  }

  compareTask(o1: Pick<ITask, 'id'> | null, o2: Pick<ITask, 'id'> | null): boolean {
    return o1 && o2 ? this.getTaskIdentifier(o1) === this.getTaskIdentifier(o2) : o1 === o2;
  }

  addTaskToCollectionIfMissing<Type extends Pick<ITask, 'id'>>(
    taskCollection: Type[],
    ...tasksToCheck: (Type | null | undefined)[]
  ): Type[] {
    const tasks: Type[] = tasksToCheck.filter(isPresent);
    if (tasks.length > 0) {
      const taskCollectionIdentifiers = taskCollection.map(taskItem => this.getTaskIdentifier(taskItem)!);
      const tasksToAdd = tasks.filter(taskItem => {
        const taskIdentifier = this.getTaskIdentifier(taskItem);
        if (taskCollectionIdentifiers.includes(taskIdentifier)) {
          return false;
        }
        taskCollectionIdentifiers.push(taskIdentifier);
        return true;
      });
      return [...tasksToAdd, ...taskCollection];
    }
    return taskCollection;
  }

  protected convertDateFromClient<T extends ITask | NewTask | PartialUpdateTask>(task: T): RestOf<T> {
    return {
      ...task,
      dueDate: task.dueDate?.format(DATE_FORMAT) ?? null,
    };
  }

  protected convertDateFromServer(restTask: RestTask): ITask {
    return {
      ...restTask,
      dueDate: restTask.dueDate ? dayjs(restTask.dueDate) : undefined,
    };
  }

  protected convertResponseFromServer(res: HttpResponse<RestTask>): HttpResponse<ITask> {
    return res.clone({
      body: res.body ? this.convertDateFromServer(res.body) : null,
    });
  }

  protected convertResponseArrayFromServer(res: HttpResponse<RestTask[]>): HttpResponse<ITask[]> {
    return res.clone({
      body: res.body ? res.body.map(item => this.convertDateFromServer(item)) : null,
    });
  }
}
