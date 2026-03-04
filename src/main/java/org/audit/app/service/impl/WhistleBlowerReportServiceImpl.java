 package org.audit.app.service.impl;

import java.util.List;
import java.util.Optional;

import org.audit.app.domain.FraudInvestigationReport;
import org.audit.app.domain.Task;
import org.audit.app.domain.enumeration.ReportStatus;
import org.audit.app.domain.WhistleBlowerReport;
import org.audit.app.repository.FraudInvestigationReportRepository;
import org.audit.app.repository.WhistleBlowerReportRepository;
import org.audit.app.service.WhistleBlowerReportService;
import org.audit.app.service.dto.WhistleBlowerReportDTO;
import org.audit.app.service.mapper.WhistleBlowerReportMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Service Implementation for managing {@link WhistleBlowerReport}.
 */
@Service
public class WhistleBlowerReportServiceImpl implements WhistleBlowerReportService {

    private final Logger log = LoggerFactory.getLogger(WhistleBlowerReportServiceImpl.class);

    private final WhistleBlowerReportRepository whistleBlowerReportRepository;

    private final WhistleBlowerReportMapper whistleBlowerReportMapper;

    private final FraudInvestigationReportRepository fraudInvestigationReportRepository;

    public WhistleBlowerReportServiceImpl(
        WhistleBlowerReportRepository whistleBlowerReportRepository,
        WhistleBlowerReportMapper whistleBlowerReportMapper,
        FraudInvestigationReportRepository fraudInvestigationReportRepository
    ) {
        this.whistleBlowerReportRepository = whistleBlowerReportRepository;
        this.whistleBlowerReportMapper = whistleBlowerReportMapper;
        this.fraudInvestigationReportRepository = fraudInvestigationReportRepository;
    }

/*
    @Override
    public WhistleBlowerReportDTO save(WhistleBlowerReportDTO whistleBlowerReportDTO) {
        log.debug("Request to save WhistleBlowerReport : {}", whistleBlowerReportDTO);

        // Convert DTO to entity
        WhistleBlowerReport whistleBlowerReport = whistleBlowerReportMapper.toEntity(whistleBlowerReportDTO);

        // Generate tracking number if it's not already set
        if (whistleBlowerReport.getTrackingNumber() == null || whistleBlowerReport.getTrackingNumber().isEmpty()) {
            whistleBlowerReport.setTrackingNumber(generateTrackingNumber());
        }

        // Set initial status to "Initiated" if not already set
        if (whistleBlowerReport.getReportStatus() == null) {
            whistleBlowerReport.setReportStatus(ReportStatus.INITIATED); // Assuming you have an enum for statuses
        }

        // Save the entity
        whistleBlowerReport = whistleBlowerReportRepository.save(whistleBlowerReport);

        // Convert entity back to DTO and return
        return whistleBlowerReportMapper.toDto(whistleBlowerReport);
    } */

@Override
public WhistleBlowerReportDTO save(WhistleBlowerReportDTO whistleBlowerReportDTO) {
    log.debug("Request to save WhistleBlowerReport : {}", whistleBlowerReportDTO);
    WhistleBlowerReport whistleBlowerReport = whistleBlowerReportMapper.toEntity(whistleBlowerReportDTO);
    if (whistleBlowerReport.getTrackingNumber() == null || whistleBlowerReport.getTrackingNumber().isEmpty()) {
        whistleBlowerReport.setTrackingNumber(generateTrackingNumber());
    }
    if (whistleBlowerReport.getReportStatus() == null) {
        whistleBlowerReport.setReportStatus(ReportStatus.INITIATED);
    }
    whistleBlowerReport = whistleBlowerReportRepository.save(whistleBlowerReport);
    return whistleBlowerReportMapper.toDto(whistleBlowerReport);
}


    /**
     * Helper method to generate a unique tracking number.
     * Format example: WB-20230918-UUID
     */
    private String generateTrackingNumber() {
        String datePart = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String uuidPart = UUID.randomUUID().toString().substring(0, 8); // First 8 characters of UUID
        return "WB-" + datePart + "-" + uuidPart;
    }

    @Override
    public WhistleBlowerReportDTO update(WhistleBlowerReportDTO whistleBlowerReportDTO) {
        log.debug("Request to update WhistleBlowerReport : {}", whistleBlowerReportDTO);
        WhistleBlowerReport whistleBlowerReport = whistleBlowerReportMapper.toEntity(whistleBlowerReportDTO);
        whistleBlowerReport = whistleBlowerReportRepository.save(whistleBlowerReport);
        return whistleBlowerReportMapper.toDto(whistleBlowerReport);
    }

/*
    public Optional<WhistleBlowerReportDTO> updateReport(String id, String additionalInfo) {
        return whistleBlowerReportRepository.findById(id)
            .map(report -> {
                report.setAdditionalInfo(additionalInfo);
                report.setAdditionalInfoRequired(false); // Mark as resolved
                // Ensure tracking number is NOT lost
                String existingTrackingNumber = report.getTrackingNumber();
                report.setTrackingNumber(existingTrackingNumber);
                WhistleBlowerReport updatedReport = whistleBlowerReportRepository.save(report);
                return whistleBlowerReportMapper.toDto(updatedReport); // Convert to DTO before returning
            });
    } */
    public Optional<WhistleBlowerReportDTO> updateReport(String id, String additionalInfo) {
        return whistleBlowerReportRepository.findById(id)
            .map(report -> {
                report.setAdditionalInfo(additionalInfo);
                report.setAdditionalInfoRequired(false); // Mark as completed

                // ✅ Ensure tracking number is retained
                if (report.getTrackingNumber() == null || report.getTrackingNumber().isEmpty()) {
                    report.setTrackingNumber(generateTrackingNumber()); // Only generate if missing
                } // No "else" needed because it already exists

                whistleBlowerReportRepository.save(report);
                return whistleBlowerReportMapper.toDto(report);
            });
    }



    @Override
    public Optional<WhistleBlowerReportDTO> partialUpdate(WhistleBlowerReportDTO whistleBlowerReportDTO) {
        log.debug("Request to partially update WhistleBlowerReport : {}", whistleBlowerReportDTO);

        return whistleBlowerReportRepository
            .findById(whistleBlowerReportDTO.getId())
            .map(existingWhistleBlowerReport -> {
                whistleBlowerReportMapper.partialUpdate(existingWhistleBlowerReport, whistleBlowerReportDTO);

                return existingWhistleBlowerReport;
            })
            .map(whistleBlowerReportRepository::save)
            .map(whistleBlowerReportMapper::toDto);
    }

    @Override
    public Page<WhistleBlowerReportDTO> findAll(Pageable pageable) {
        log.debug("Request to get all WhistleBlowerReports");
        return whistleBlowerReportRepository.findAll(pageable)
            .map(whistleBlowerReportMapper::toDto);
            // .map(status -> status.getReportStatus() != ReportStatus.REJECTED);
    }

    @Override
    public Page<WhistleBlowerReportDTO> findByReportStatus(Pageable pageable) {
        log.debug("Request to get all WhistleBlowerReports");
        return whistleBlowerReportRepository.findAll(pageable).map(whistleBlowerReportMapper::toDto);
    }

    @Override
    public Page<WhistleBlowerReportDTO> findAllWithEagerRelationships(Pageable pageable) {
        return whistleBlowerReportRepository.findAllWithEagerRelationships(pageable)
            .map(whistleBlowerReportMapper::toDto);
    }

    @Override
    public Optional<WhistleBlowerReportDTO> findOne(String id) {
        log.debug("Request to get WhistleBlowerReport : {}", id);
        return whistleBlowerReportRepository.findOneWithEagerRelationships(id).map(whistleBlowerReportMapper::toDto);
    }

    @Override
    public void delete(String id) {
        log.debug("Request to delete WhistleBlowerReport : {}", id);
        whistleBlowerReportRepository.deleteById(id);
    }

    @Override
    public boolean rejectReport(String id) {
        log.debug("Request to reject WhistleBlowerReport with id: {}", id);
        Optional<WhistleBlowerReport> optionalReport = whistleBlowerReportRepository.findById(id);
        if (optionalReport.isPresent()) {
            WhistleBlowerReport report = optionalReport.get();
            report.setReportStatus(ReportStatus.REJECTED);
            whistleBlowerReportRepository.save(report);
            return true;
        } else {
            throw new RuntimeException("WhistleBlowerReport not found with id: " + id);
        }
    }


    // @Override
    // public WhistleBlowerReportDTO updateStatus(String id, ReportStatus newStatus) {
    //     WhistleBlowerReport report = findById(id);
    //     report.setReportStatus(newStatus);
    //     return update(convertToDTO(report));
    // }

    @Override
public WhistleBlowerReportDTO updateStatus(String id, ReportStatus newStatus) {
    WhistleBlowerReport report = findById(id);
    report.setReportStatus(newStatus);
    WhistleBlowerReport saved = whistleBlowerReportRepository.save(report);
    return whistleBlowerReportMapper.toDto(saved);
}

    public WhistleBlowerReport findById(String id) {
        return whistleBlowerReportRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Report not found"));
    }

    private WhistleBlowerReportDTO convertToDTO(WhistleBlowerReport report) {
        WhistleBlowerReportDTO dto = new WhistleBlowerReportDTO();
        dto.setId(report.getId());
        dto.setReportStatus(report.getReportStatus());
        return dto;
    }

    @Override
    public List<WhistleBlowerReportDTO> findRejectedReports() {
        List<WhistleBlowerReport> rejectedReports = whistleBlowerReportRepository.findByReportStatus("REJECTED");
        return rejectedReports.stream()
            .map(whistleBlowerReportMapper::toDto)
            .collect(Collectors.toList());
    }

//    @Override
//    public List<WhistleBlowerReportDTO> findByReportType(String reportType) {
//        List<WhistleBlowerReport> reports = whistleBlowerReportRepository.findByReportType(reportType);
//        return reports.stream()
//            .map(whistleBlowerReportMapper::toDto)
//            .collect(Collectors.toList());
//    }

    @Override
    public List<WhistleBlowerReportDTO> findByReportType(String reportType) {
        log.debug("Request to get WhistleBlowerReports by type: {}", reportType);
        return whistleBlowerReportRepository.findByReportType(reportType)
            .stream()
            .map(whistleBlowerReportMapper::toDto)
            .collect(Collectors.toList());
    }


    /*     @Override
    public Optional<WhistleBlowerReportDTO> findByTrackingNumber(String trackingNumber) {
        log.debug("Request to get WhistleBlowerReport : {}", trackingNumber);
        return whistleBlowerReportRepository.findByTrackingNumber(trackingNumber)
        .map(whistleBlowerReportMapper::toDto);
    } */
    @Override
    public Optional<WhistleBlowerReportDTO> findByTrackingNumber(String trackingNumber) {
        return whistleBlowerReportRepository.findByTrackingNumber(trackingNumber)
            .map(whistleBlowerReportMapper::toDto);
    }
/*
    @Override
    public Optional<WhistleBlowerReportDTO> updateStatusByFraudReportId(String fraudReportId, ReportStatus newStatus) {
        WhistleBlowerReport report = whistleBlowerReportRepository.findByFraudInvestigationReportId(fraudReportId)
            .orElseThrow(() -> new RuntimeException("WhistleBlower report not found for fraud report id: " + fraudReportId));

        report.setReportStatus(newStatus); // Update the status
        WhistleBlowerReport updatedReport = whistleBlowerReportRepository.save(report); // Save the updated entity

        return Optional.of(whistleBlowerReportMapper.toDto(updatedReport)); // Convert to DTO and return
    }   */
/*     @Override
@Transactional
public void updateStatusByFraudReportId(String fraudInvestigationReportId, ReportStatus newStatus) {
    WhistleBlowerReport report = whistleBlowerReportRepository.findByFraudInvestigationReportId(fraudInvestigationReportId)
        .orElseThrow(() -> new RuntimeException("WhistleBlowerReport not found for fraud report id: " + fraudInvestigationReportId));

    report.setReportStatus(newStatus); // Update the status
    whistleBlowerReportRepository.save(report); // Save the updated entity
} */
@Override
@Transactional
public void updateStatusByFraudReportId(String fraudInvestigationReportId, ReportStatus newStatus) {
    Optional<FraudInvestigationReport> fraudReportOpt = fraudInvestigationReportRepository.findFraudInvestigationReportById(fraudInvestigationReportId);

    if (fraudReportOpt.isEmpty()) {
        log.error("No FraudInvestigationReport found for ID: {}", fraudInvestigationReportId);
        throw new RuntimeException("No FraudInvestigationReport found for ID: " + fraudInvestigationReportId);
    }

    FraudInvestigationReport fraudInvestigationReport = fraudReportOpt.get();
    WhistleBlowerReport whistleBlowerReport = fraudInvestigationReport.getWhistleBlowerReport();

    // 🔽 Fallback: get via Task if null
    if (whistleBlowerReport == null && fraudInvestigationReport.getTask() != null) {
        Task task = fraudInvestigationReport.getTask();
        whistleBlowerReport = task.getWhistleBlowerReport();

        // Optional: persist back the missing link for future consistency
        if (whistleBlowerReport != null) {
            fraudInvestigationReport.setWhistleBlowerReport(whistleBlowerReport);
            fraudInvestigationReportRepository.save(fraudInvestigationReport);
        }
    }

    if (whistleBlowerReport == null) {
        log.error("No WhistleBlowerReport linked to FraudInvestigationReport ID: {}", fraudInvestigationReportId);
        throw new RuntimeException("No WhistleBlowerReport linked to FraudInvestigationReport ID: " + fraudInvestigationReportId);
    }

    whistleBlowerReport.setReportStatus(newStatus);
    whistleBlowerReportRepository.save(whistleBlowerReport);
}

}
