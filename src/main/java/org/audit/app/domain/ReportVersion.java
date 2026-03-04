package org.audit.app.domain;

import java.io.Serializable;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

/**
 * A ReportVersion document storing uploaded docx versions and extracted comments.
 */
@Document(collection = "report_version")
public class ReportVersion implements Serializable {
    private static final long serialVersionUID = 1L;

    @Id
    private String id;

    @Field("report_id")
    private String reportId;

    @Field("version_number")
    private Integer versionNumber;

    @Field("uploaded_by")
    private String uploadedBy;

    @Field("uploaded_at")
    private Instant uploadedAt;

    @Field("file_path")
    private String filePath;

    @Field("comments")
    private List<ExtractedComment> comments = new ArrayList<>();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getReportId() { return reportId; }
    public void setReportId(String reportId) { this.reportId = reportId; }

    public Integer getVersionNumber() { return versionNumber; }
    public void setVersionNumber(Integer versionNumber) { this.versionNumber = versionNumber; }

    public String getUploadedBy() { return uploadedBy; }
    public void setUploadedBy(String uploadedBy) { this.uploadedBy = uploadedBy; }

    public Instant getUploadedAt() { return uploadedAt; }
    public void setUploadedAt(Instant uploadedAt) { this.uploadedAt = uploadedAt; }

    public String getFilePath() { return filePath; }
    public void setFilePath(String filePath) { this.filePath = filePath; }

    public List<ExtractedComment> getComments() { return comments; }
    public void setComments(List<ExtractedComment> comments) { this.comments = comments; }
}
