package org.audit.app.domain;

import java.io.Serializable;
import java.time.Instant;

import org.audit.app.domain.enumeration.ReportStatus;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

/**
 * History entry for Task status transitions.
 */
@Document(collection = "task_status_history")
public class TaskStatusHistory implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    private String id;

    @Field("task_id")
    private String taskId;

    @Field("from_status")
    private ReportStatus fromStatus;

    @Field("to_status")
    private ReportStatus toStatus;

    @Field("performed_by")
    private String performedBy;

    @Field("performed_at")
    private Instant performedAt;

    @Field("comment")
    private String comment;

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getTaskId() {
        return taskId;
    }

    public void setTaskId(String taskId) {
        this.taskId = taskId;
    }

    public ReportStatus getFromStatus() {
        return fromStatus;
    }

    public void setFromStatus(ReportStatus fromStatus) {
        this.fromStatus = fromStatus;
    }

    public ReportStatus getToStatus() {
        return toStatus;
    }

    public void setToStatus(ReportStatus toStatus) {
        this.toStatus = toStatus;
    }

    public String getPerformedBy() {
        return performedBy;
    }

    public void setPerformedBy(String performedBy) {
        this.performedBy = performedBy;
    }

    public Instant getPerformedAt() {
        return performedAt;
    }

    public void setPerformedAt(Instant performedAt) {
        this.performedAt = performedAt;
    }

    public String getComment() {
        return comment;
    }

    public void setComment(String comment) {
        this.comment = comment;
    }
}
