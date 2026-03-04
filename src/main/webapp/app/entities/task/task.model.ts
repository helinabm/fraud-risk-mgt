import dayjs from 'dayjs/esm';
import { StatusEnum } from 'app/entities/enumerations/status-enum.model';
import { IWhistleBlowerReport } from '../whistle-blower-report/whistle-blower-report.model';
import { ReportStatus } from '../enumerations/report-status';

export enum TaskSourceType {
  // BOD_CONCERN = 'BOD_CONCERN',
  // INTERNAL_AUDIT_VP = 'INTERNAL_AUDIT_VP',
  PRESIDENT_POLICE = 'PRESIDENT_POLICE',
  // PRESIDENT_ITSELF = 'PRESIDENT_ITSELF',
  PRESIDENT_WHISTLEBLOWER = 'PRESIDENT_WHISTLEBLOWER',
  PRESIDENT_DIRECT_DISTRICT = 'PRESIDENT_DIRECT_DISTRICT',
}

export interface ITask {
  id: string;
  title?: string | null;
  description?: string | null;
  dueDate?: dayjs.Dayjs | null;
  attachment?: string | null;
  attachmentContentType?: string | null;
  status?: ReportStatus | null;
  whistleBlowerReport?: Pick<IWhistleBlowerReport, 'id' | 'subject'> | null;
  sourceType?: TaskSourceType | null;
  auditReferenceId?: string | null;
  auditDepartmentDivision?: string | null;
  auditReportType?: string | null;
  boardMemberName?: string | null;
  boardPriorityLevel?: string | null;
  boardReportType?: string | null;
  // Police source
  policeCaseNumber?: string | null;
  reportingOfficerName?: string | null;
  policeStationDepartment?: string | null;
  officerContactInformation?: string | null;
  policeFraudType?: string | null;
  // Branch-to-District source
  branchName?: string | null;
  districtName?: string | null;
  submitterName?: string | null;
  submitterRolePosition?: string | null;
  transactionIds?: string | null;
  branchFraudType?: string | null;
  policeDistrict?: string | null;
  policeStation?: string | null;
  branch?: string | null;
  district?: string | null;

  // Lifecycle timestamps (as ISO strings from backend)
  initiatedAt?: string | null;
  startedAt?: string | null;
  onProgressAt?: string | null;
  submittedAt?: string | null;
  approvedAt?: string | null;
  implementedAt?: string | null;
  closedAt?: string | null;

  // Current lifecycle owner (backend stores login + role)
  currentOwnerId?: string | null;
  currentOwnerRole?: string | null;
}

export type NewTask = Omit<ITask, 'id'> & { id: null };
