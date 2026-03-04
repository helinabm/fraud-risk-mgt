import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { ITask } from '../task.model';
import { DataUtils } from 'app/core/util/data-util.service';
import { TaskService, ITaskStatusHistory } from '../service/task.service';

@Component({
  selector: 'jhi-task-detail',
  templateUrl: './task-detail.component.html',
})
export class TaskDetailComponent implements OnInit {
  task: ITask | null = null;
  history: ITaskStatusHistory[] = [];

  constructor(
    protected dataUtils: DataUtils,
    protected activatedRoute: ActivatedRoute,
    protected taskService: TaskService
  ) {}

  ngOnInit(): void {
    this.activatedRoute.data.subscribe(({ task }) => {
      this.task = task;
      if (this.task?.id) {
        this.taskService.getHistory(this.task.id).subscribe(history => (this.history = history ?? []));
      }
    });
  }

  byteSize(base64String: string): string {
    return this.dataUtils.byteSize(base64String);
  }

  openFile(base64String: string, contentType: string | null | undefined): void {
    this.dataUtils.openFile(base64String, contentType);
  }

  previousState(): void {
    window.history.back();
  }
}
