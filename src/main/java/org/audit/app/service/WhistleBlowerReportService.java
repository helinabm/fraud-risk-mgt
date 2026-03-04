package org.audit.app.service;

import java.util.List;
import java.util.Optional;

import io.micrometer.core.instrument.binder.db.MetricsDSLContext;
import org.audit.app.domain.enumeration.ReportStatus;
import org.audit.app.service.dto.WhistleBlowerReportDTO;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.annotation.Transactional;


/**
 * Service Interface for managing {@link org.audit.app.domain.WhistleBlowerReport}.
 */
public interface WhistleBlowerReportService {
    /**
     * Save a whistleBlowerReport.
     *
     * @param whistleBlowerReportDTO the entity to save.
     * @return the persisted entity.
     */
    WhistleBlowerReportDTO save(WhistleBlowerReportDTO whistleBlowerReportDTO);

    /**
     * Updates a whistleBlowerReport.
     *
     * @param whistleBlowerReportDTO the entity to update.
     * @return the persisted entity.
     */
    WhistleBlowerReportDTO update(WhistleBlowerReportDTO whistleBlowerReportDTO);

    /**
     * Partially updates a whistleBlowerReport.
     *
     * @param whistleBlowerReportDTO the entity to update partially.
     * @return the persisted entity.
     */
    Optional<WhistleBlowerReportDTO> partialUpdate(WhistleBlowerReportDTO whistleBlowerReportDTO);

    /**
     * Get all the whistleBlowerReports.
     *
     * @param pageable the pagination information.
     * @return the list of entities.
     */
    Page<WhistleBlowerReportDTO> findAll(Pageable pageable);
    // Optional<WhistleBlowerReportDTO> findByReportStatus(String status);


    /**
     * Get all the whistleBlowerReports with eager load of many-to-many relationships.
     *
     * @param pageable the pagination information.
     * @return the list of entities.
     */
    Page<WhistleBlowerReportDTO> findAllWithEagerRelationships(Pageable pageable);

    Page<WhistleBlowerReportDTO> findByReportStatus(Pageable pageable);

    /**
     * Get the "id" whistleBlowerReport.
     *
     * @param id the id of the entity.
     * @return the entity.
     */
    Optional<WhistleBlowerReportDTO> findOne(String id);

    /**
     * Delete the "id" whistleBlowerReport.
     *
     * @param id the id of the entity.
     */
    void delete(String id);

    boolean rejectReport(String id);

    WhistleBlowerReportDTO updateStatus(String id, ReportStatus newStatus);

    List<WhistleBlowerReportDTO> findRejectedReports();

    Optional<WhistleBlowerReportDTO> findByTrackingNumber(String trackingNumber);
    void updateStatusByFraudReportId(String fraudInvestigationReportId, ReportStatus newStatus);
    Optional<WhistleBlowerReportDTO> updateReport(String id, String additionalInfo);

    List<WhistleBlowerReportDTO> findByReportType(String reportType); // Pass type as a parameter

}
