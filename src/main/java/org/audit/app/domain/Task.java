package org.audit.app.domain;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.io.Serializable;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;
import javax.validation.constraints.*;

import org.audit.app.domain.enumeration.ReportStatus;
import org.audit.app.domain.enumeration.TaskSourceType;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.DBRef;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

/**
 * A Task.
 */
@Document(collection = "task")
@SuppressWarnings("common-java:DuplicatedBlocks")
public class Task extends AbstractAuditingEntity<String> implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    private String id;

    @NotNull
    @Field("title")
    private String title;

    @Field("description")
    private String description;

    @Field("due_date")
    private LocalDate dueDate;

    @Field("attachment")
    private byte[] attachment;

    @Field("attachment_content_type")
    private String attachmentContentType;

    @Field("status")
    private ReportStatus status;

    // Current lifecycle owner (login + role) for routing and permission checks
    @Field("current_owner_id")
    private String currentOwnerId;

    @Field("current_owner_role")
    private String currentOwnerRole;

    // Lifecycle timestamps for auditability of key status transitions
    @Field("initiated_at")
    private Instant initiatedAt;

    @Field("initiated_by")
    private String initiatedBy;

    @Field("started_at")
    private Instant startedAt;

    @Field("started_by")
    private String startedBy;

    @Field("on_progress_at")
    private Instant onProgressAt;

    @Field("on_progress_by")
    private String onProgressBy;

    @Field("submitted_at")
    private Instant submittedAt;

    @Field("submitted_by")
    private String submittedBy;

    @Field("approved_at")
    private Instant approvedAt;

    @Field("approved_by")
    private String approvedBy;

    @Field("implemented_at")
    private Instant implementedAt;

    @Field("implemented_by")
    private String implementedBy;

    @Field("closed_at")
    private Instant closedAt;

    @Field("closed_by")
    private String closedBy;

    @DBRef
    @Field("assignedTask")
    @JsonIgnoreProperties(value = { "director", "manager", "teamLead", "employee", "task", "team" }, allowSetters = true)
    private Set<AssignTask> assignedTasks = new HashSet<>();

    /*@DBRef
    @Field("whistleBlowerReport")
    @JsonIgnoreProperties(value = { "task" }, allowSetters = true)
    private Set<WhistleBlowerReport> whistleBlowerReports = new HashSet<>();*/
    @DBRef
    @Field("whistle_blower_report")
    private WhistleBlowerReport whistleBlowerReport;
    // jhipster-needle-entity-add-field - JHipster will add fields here

    // Police source fields
    @Field("police_case_number")
    private String policeCaseNumber;

    @Field("reporting_officer_name")
    private String reportingOfficerName;

    @Field("police_station_department")
    private String policeStationDepartment;

    @Field("officer_contact_information")
    private String officerContactInformation;

    @Field("police_fraud_type")
    private String policeFraudType;

    // Branch-to-District source fields
    @Field("police_district")
    private String policeDistrict;

    @Field("police_station")
    private String policeStation;

    @Field("branch")
    private String branch;

    @Field("district")
    private String district;

    @Field("submitter_name")
    private String submitterName;

    @Field("submitter_role_position")
    private String submitterRolePosition;

    @Field("transaction_ids")
    private String transactionIds;

    @Field("branch_fraud_type")
    private String branchFraudType;

    @Field("source_type")
    private TaskSourceType sourceType;

    public String getId() {
        return this.id;
    }

    public Task id(String id) {
        this.setId(id);
        return this;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getTitle() {
        return this.title;
    }

    public Task title(String title) {
        this.setTitle(title);
        return this;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return this.description;
    }

    public Task description(String description) {
        this.setDescription(description);
        return this;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public LocalDate getDueDate() {
        return this.dueDate;
    }

    public Task dueDate(LocalDate dueDate) {
        this.setDueDate(dueDate);
        return this;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }

    public byte[] getAttachment() {
        return this.attachment;
    }

    public Task attachment(byte[] attachment) {
        this.setAttachment(attachment);
        return this;
    }

    public void setAttachment(byte[] attachment) {
        this.attachment = attachment;
    }

    public String getAttachmentContentType() {
        return this.attachmentContentType;
    }

    public Task attachmentContentType(String attachmentContentType) {
        this.attachmentContentType = attachmentContentType;
        return this;
    }

    public void setAttachmentContentType(String attachmentContentType) {
        this.attachmentContentType = attachmentContentType;
    }

    public ReportStatus getStatus() {
        return this.status;
    }

    public Task status(ReportStatus status) {
        this.setStatus(status);
        return this;
    }

    public void setStatus(ReportStatus status) {
        this.status = status;
    }

    public String getCurrentOwnerId() {
        return currentOwnerId;
    }

    public void setCurrentOwnerId(String currentOwnerId) {
        this.currentOwnerId = currentOwnerId;
    }

    public String getCurrentOwnerRole() {
        return currentOwnerRole;
    }

    public void setCurrentOwnerRole(String currentOwnerRole) {
        this.currentOwnerRole = currentOwnerRole;
    }

    public Instant getInitiatedAt() {
        return initiatedAt;
    }

    public void setInitiatedAt(Instant initiatedAt) {
        this.initiatedAt = initiatedAt;
    }

    public String getInitiatedBy() {
        return initiatedBy;
    }

    public void setInitiatedBy(String initiatedBy) {
        this.initiatedBy = initiatedBy;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public void setStartedAt(Instant startedAt) {
        this.startedAt = startedAt;
    }

    public String getStartedBy() {
        return startedBy;
    }

    public void setStartedBy(String startedBy) {
        this.startedBy = startedBy;
    }

    public Instant getOnProgressAt() {
        return onProgressAt;
    }

    public void setOnProgressAt(Instant onProgressAt) {
        this.onProgressAt = onProgressAt;
    }

    public String getOnProgressBy() {
        return onProgressBy;
    }

    public void setOnProgressBy(String onProgressBy) {
        this.onProgressBy = onProgressBy;
    }

    public Instant getSubmittedAt() {
        return submittedAt;
    }

    public void setSubmittedAt(Instant submittedAt) {
        this.submittedAt = submittedAt;
    }

    public String getSubmittedBy() {
        return submittedBy;
    }

    public void setSubmittedBy(String submittedBy) {
        this.submittedBy = submittedBy;
    }

    public Instant getApprovedAt() {
        return approvedAt;
    }

    public void setApprovedAt(Instant approvedAt) {
        this.approvedAt = approvedAt;
    }

    public String getApprovedBy() {
        return approvedBy;
    }

    public void setApprovedBy(String approvedBy) {
        this.approvedBy = approvedBy;
    }

    public Instant getImplementedAt() {
        return implementedAt;
    }

    public void setImplementedAt(Instant implementedAt) {
        this.implementedAt = implementedAt;
    }

    public String getImplementedBy() {
        return implementedBy;
    }

    public void setImplementedBy(String implementedBy) {
        this.implementedBy = implementedBy;
    }

    public Instant getClosedAt() {
        return closedAt;
    }

    public void setClosedAt(Instant closedAt) {
        this.closedAt = closedAt;
    }

    public String getClosedBy() {
        return closedBy;
    }

    public void setClosedBy(String closedBy) {
        this.closedBy = closedBy;
    }

    public Set<AssignTask> getAssignedTasks() {
        return this.assignedTasks;
    }

    public void setAssignedTasks(Set<AssignTask> assignTasks) {
        if (this.assignedTasks != null) {
            this.assignedTasks.forEach(i -> i.setTask(null));
        }
        if (assignTasks != null) {
            assignTasks.forEach(i -> i.setTask(this));
        }
        this.assignedTasks = assignTasks;
    }

    public Task assignedTasks(Set<AssignTask> assignTasks) {
        this.setAssignedTasks(assignTasks);
        return this;
    }

    public Task addAssignedTask(AssignTask assignTask) {
        this.assignedTasks.add(assignTask);
        assignTask.setTask(this);
        return this;
    }

    public Task removeAssignedTask(AssignTask assignTask) {
        this.assignedTasks.remove(assignTask);
        assignTask.setTask(null);
        return this;
    }

    public WhistleBlowerReport getWhistleBlowerReport() {
        return whistleBlowerReport;
    }

    public void setWhistleBlowerReport(WhistleBlowerReport whistleBlowerReport) {
        this.whistleBlowerReport = whistleBlowerReport;
    }

    public Task whistleBlowerReport(WhistleBlowerReport whistleBlowerReport) {
        this.setWhistleBlowerReport(whistleBlowerReport);
        return this;
    }

    public String getPoliceCaseNumber() {
        return policeCaseNumber;
    }

    public void setPoliceCaseNumber(String policeCaseNumber) {
        this.policeCaseNumber = policeCaseNumber;
    }

    public String getReportingOfficerName() {
        return reportingOfficerName;
    }

    public void setReportingOfficerName(String reportingOfficerName) {
        this.reportingOfficerName = reportingOfficerName;
    }

    public String getPoliceStationDepartment() {
        return policeStationDepartment;
    }

    public void setPoliceStationDepartment(String policeStationDepartment) {
        this.policeStationDepartment = policeStationDepartment;
    }

    public String getOfficerContactInformation() {
        return officerContactInformation;
    }

    public void setOfficerContactInformation(String officerContactInformation) {
        this.officerContactInformation = officerContactInformation;
    }

    public String getPoliceFraudType() {
        return policeFraudType;
    }

    public void setPoliceFraudType(String policeFraudType) {
        this.policeFraudType = policeFraudType;
    }

    public String getSubmitterName() {
        return submitterName;
    }

    public void setSubmitterName(String submitterName) {
        this.submitterName = submitterName;
    }

    public String getSubmitterRolePosition() {
        return submitterRolePosition;
    }

    public void setSubmitterRolePosition(String submitterRolePosition) {
        this.submitterRolePosition = submitterRolePosition;
    }

    public String getTransactionIds() {
        return transactionIds;
    }

    public void setTransactionIds(String transactionIds) {
        this.transactionIds = transactionIds;
    }

    public String getBranchFraudType() {
        return branchFraudType;
    }

    public void setBranchFraudType(String branchFraudType) {
        this.branchFraudType = branchFraudType;
    }

    // jhipster-needle-entity-add-getters-setters - JHipster will add getters and setters here

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Task)) {
            return false;
        }
        return id != null && id.equals(((Task) o).id);
    }

    @Override
    public int hashCode() {
        // see https://vladmihalcea.com/how-to-implement-equals-and-hashcode-using-the-jpa-entity-identifier/
        return getClass().hashCode();
    }

    // prettier-ignore
    @Override
    public String toString() {
        return "Task{" +
            "id=" + getId() +
            ", title='" + getTitle() + "'" +
            ", description='" + getDescription() + "'" +
            ", dueDate='" + getDueDate() + "'" +
            ", attachment='" + getAttachment() + "'" +
            ", attachmentContentType='" + getAttachmentContentType() + "'" +
            ", status='" + getStatus() + "'" +
            ", whistleBlowerReport = '" + getWhistleBlowerReport() + "'" +
            "}";
    }

    public String getPoliceDistrict() {
        return policeDistrict;
    }

    public void setPoliceDistrict(String policeDistrict) {
        this.policeDistrict = policeDistrict;
    }

    public String getPoliceStation() {
        return policeStation;
    }

    public void setPoliceStation(String policeStation) {
        this.policeStation = policeStation;
    }

    public String getBranch() {
        return branch;
    }

    public void setBranch(String branch) {
        this.branch = branch;
    }

    public String getDistrict() {
        return district;
    }

    public void setDistrict(String district) {
        this.district = district;
    }

    public TaskSourceType getSourceType() {
        return sourceType;
    }

    public void setSourceType(TaskSourceType sourceType) {
        this.sourceType = sourceType;
    }
}
