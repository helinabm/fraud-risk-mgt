package org.audit.app.service;

import java.util.List;
import java.util.Optional;
import org.audit.app.service.dto.FraudInvestigationReportDTO;
import org.audit.app.service.dto.WhistleBlowerReportDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Service Interface for managing {@link org.audit.app.domain.FraudInvestigationReport}.
 */
public interface FraudInvestigationReportService {
    /**
     * Save a fraudInvestigationReport.
     *
     * @param fraudInvestigationReportDTO the entity to save.
     * @return the persisted entity.
     */
    FraudInvestigationReportDTO save(FraudInvestigationReportDTO fraudInvestigationReportDTO);

    /**
     * Updates a fraudInvestigationReport.
     *
     * @param fraudInvestigationReportDTO the entity to update.
     * @return the persisted entity.
     */
    FraudInvestigationReportDTO update(FraudInvestigationReportDTO fraudInvestigationReportDTO);

    /**
     * Partially updates a fraudInvestigationReport.
     *
     * @param fraudInvestigationReportDTO the entity to update partially.
     * @return the persisted entity.
     */
    Optional<FraudInvestigationReportDTO> partialUpdate(FraudInvestigationReportDTO fraudInvestigationReportDTO);

    /**
     * Get all the fraudInvestigationReports.
     *
     * @param pageable the pagination information.
     * @return the list of entities.
     */
    Page<FraudInvestigationReportDTO> findAll(Pageable pageable);

    /**
     * Get all the fraudInvestigationReports with eager load of many-to-many relationships.
     *
     * @param pageable the pagination information.
     * @return the list of entities.
     */
    Page<FraudInvestigationReportDTO> findAllWithEagerRelationships(Pageable pageable);

    /**
     * Get the "id" fraudInvestigationReport.
     *
     * @param id the id of the entity.
     * @return the entity.
     */
    Optional<FraudInvestigationReportDTO> findOne(String id);

    /**
     * Delete the "id" fraudInvestigationReport.
     *
     * @param id the id of the entity.
     */
    void delete(String id);

    boolean submitReport(String id);

    boolean approvedReport(String id);

    List<FraudInvestigationReportDTO> findSubmittedReports();

    List<FraudInvestigationReportDTO> findApprovedReports();

    /**
     * Get reports currently assigned to the logged-in approver.
     */
    List<FraudInvestigationReportDTO> findSubmittedToCurrentUser();

    /**
     * Advance the report to the next approval stage.
     */
    boolean advanceStage(String id);

    /**
     * Reassign the report to another approver login, keeping the same stage.
     */
    boolean reassign(String id, String newApproverLogin, String newApproverRole);

    byte[] renderPdf(String id);
    byte[] renderDocx(String id);

    /**
     * Create a new docx version for the given report id from uploaded file.
     */
    org.audit.app.web.rest.FraudInvestigationReportResource.VersionResponse createVersion(
        String id,
        org.springframework.web.multipart.MultipartFile file
    );
}
