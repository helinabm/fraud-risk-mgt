package org.audit.app.repository;

import java.util.List;

import org.audit.app.domain.ReportVersion;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ReportVersionRepository extends MongoRepository<ReportVersion, String> {
    long countByReportId(String reportId);
    List<ReportVersion> findByReportIdOrderByVersionNumberDesc(String reportId);
}
