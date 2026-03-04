package org.audit.app.service.dto;

import org.audit.app.domain.enumeration.ReportStatus;
import org.audit.app.domain.enumeration.TaskSourceType;

import java.io.Serializable;
import java.time.LocalDate;
import java.time.Instant;
import java.util.Objects;
import javax.validation.constraints.*;

/**
 * A DTO for the {@link org.audit.app.domain.Task} entity.
 */
@SuppressWarnings("common-java:DuplicatedBlocks")
public class TaskDTO implements Serializable {

    private String id;

    @NotNull
    private String title;

    private String description;

    private LocalDate dueDate;

    private byte[] attachment;

    private String attachmentContentType;
    private ReportStatus status;

    // Lifecycle timestamps
    private Instant initiatedAt;
    private Instant startedAt;
    private Instant onProgressAt;
    private Instant submittedAt;
    private Instant approvedAt;
    private Instant implementedAt;
    private Instant closedAt;

    private WhistleBlowerReportDTO whistleBlowerReport;

    // Police source
    private String policeCaseNumber;
    private String reportingOfficerName;
    private String policeStationDepartment;
    private String officerContactInformation;
    private String policeFraudType;

    // Branch-to-District source
    private String branch;
    private String district;
    private String submitterName;
    private String submitterRolePosition;
    private String transactionIds;
    private String branchFraudType;

    private TaskSourceType sourceType;

    // Current lifecycle owner (login + role) used for routing and UI permissions
    private String currentOwnerId;
    private String currentOwnerRole;

    public TaskDTO() {
        // default constructor
    }

    public TaskDTO(String id) {
        this.id = id;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public void setDueDate(LocalDate dueDate) {
        this.dueDate = dueDate;
    }

    public byte[] getAttachment() {
        return attachment;
    }

    public void setAttachment(byte[] attachment) {
        this.attachment = attachment;
    }

    public String getAttachmentContentType() {
        return attachmentContentType;
    }

    public void setAttachmentContentType(String attachmentContentType) {
        this.attachmentContentType = attachmentContentType;
    }

    public ReportStatus getStatus() {
        return status;
    }

    public void setStatus(ReportStatus status) {
        this.status = status;
    }

    public Instant getInitiatedAt() {
        return initiatedAt;
    }

    public void setInitiatedAt(Instant initiatedAt) {
        this.initiatedAt = initiatedAt;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public void setStartedAt(Instant startedAt) {
        this.startedAt = startedAt;
    }

    public Instant getOnProgressAt() {
        return onProgressAt;
    }

    public void setOnProgressAt(Instant onProgressAt) {
        this.onProgressAt = onProgressAt;
    }

    public Instant getSubmittedAt() {
        return submittedAt;
    }

    public void setSubmittedAt(Instant submittedAt) {
        this.submittedAt = submittedAt;
    }

    public Instant getApprovedAt() {
        return approvedAt;
    }

    public void setApprovedAt(Instant approvedAt) {
        this.approvedAt = approvedAt;
    }

    public Instant getImplementedAt() {
        return implementedAt;
    }

    public void setImplementedAt(Instant implementedAt) {
        this.implementedAt = implementedAt;
    }

    public Instant getClosedAt() {
        return closedAt;
    }

    public void setClosedAt(Instant closedAt) {
        this.closedAt = closedAt;
    }

    public WhistleBlowerReportDTO getWhistleBlowerReport() {
        return whistleBlowerReport;
    }

    public void setWhistleBlowerReport(WhistleBlowerReportDTO whistleBlowerReport) {
        this.whistleBlowerReport = whistleBlowerReport;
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

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof TaskDTO)) {
            return false;
        }

        TaskDTO taskDTO = (TaskDTO) o;
        if (this.id == null) {
            return false;
        }
        return Objects.equals(this.id, taskDTO.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(this.id);
    }

    // prettier-ignore
    @Override
    public String toString() {
        return "TaskDTO{" +
            "id='" + getId() + "'" +
            ", title='" + getTitle() + "'" +
            ", description='" + getDescription() + "'" +
            ", dueDate='" + getDueDate() + "'" +
            ", attachment='" + getAttachment() + "'" +
            ", status='" + getStatus() + "'" +
            "}";
    }

    public TaskSourceType getSourceType() {
        return sourceType;
    }

    public void setSourceType(TaskSourceType sourceType) {
        this.sourceType = sourceType;
    }
}
