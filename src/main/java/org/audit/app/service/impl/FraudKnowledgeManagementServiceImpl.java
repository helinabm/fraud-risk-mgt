package org.audit.app.service.impl;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import org.audit.app.domain.FraudInvestigationReport;
import org.audit.app.domain.FraudKnowledgeManagement;
import org.audit.app.domain.Task;
import org.audit.app.domain.WhistleBlowerReport;
import org.audit.app.domain.enumeration.ReportStatus;
import org.audit.app.repository.FraudKnowledgeManagementRepository;
import org.audit.app.repository.WhistleBlowerReportRepository;
import org.audit.app.service.FraudKnowledgeManagementService;
import org.audit.app.service.dto.FraudInvestigationReportDTO;
import org.audit.app.service.dto.FraudKnowledgeManagementDTO;
import org.audit.app.service.mapper.FraudKnowledgeManagementMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service Implementation for managing {@link FraudKnowledgeManagement}.
 */
@Service
public class FraudKnowledgeManagementServiceImpl implements FraudKnowledgeManagementService {

    private final Logger log = LoggerFactory.getLogger(FraudKnowledgeManagementServiceImpl.class);

    private final FraudKnowledgeManagementRepository fraudKnowledgeManagementRepository;

    private final FraudKnowledgeManagementMapper fraudKnowledgeManagementMapper;

    private final WhistleBlowerReportRepository whistleBlowerReportRepository;

    public FraudKnowledgeManagementServiceImpl(
        FraudKnowledgeManagementRepository fraudKnowledgeManagementRepository,
        FraudKnowledgeManagementMapper fraudKnowledgeManagementMapper,
        WhistleBlowerReportRepository whistleBlowerReportRepository
    ) {
        this.fraudKnowledgeManagementRepository = fraudKnowledgeManagementRepository;
        this.fraudKnowledgeManagementMapper = fraudKnowledgeManagementMapper;
        this.whistleBlowerReportRepository = whistleBlowerReportRepository;
    }

    @Override
    public FraudKnowledgeManagementDTO save(FraudKnowledgeManagementDTO fraudKnowledgeManagementDTO) {
        log.debug("Request to save FraudKnowledgeManagement : {}", fraudKnowledgeManagementDTO);
        FraudKnowledgeManagement fraudKnowledgeManagement = fraudKnowledgeManagementMapper.toEntity(fraudKnowledgeManagementDTO);
        fraudKnowledgeManagement = fraudKnowledgeManagementRepository.save(fraudKnowledgeManagement);
        return fraudKnowledgeManagementMapper.toDto(fraudKnowledgeManagement);
    }

    @Override
    public FraudKnowledgeManagementDTO update(FraudKnowledgeManagementDTO fraudKnowledgeManagementDTO) {
        log.debug("Request to update FraudKnowledgeManagement : {}", fraudKnowledgeManagementDTO);
        FraudKnowledgeManagement fraudKnowledgeManagement = fraudKnowledgeManagementMapper.toEntity(fraudKnowledgeManagementDTO);
        fraudKnowledgeManagement = fraudKnowledgeManagementRepository.save(fraudKnowledgeManagement);
        return fraudKnowledgeManagementMapper.toDto(fraudKnowledgeManagement);
    }

    @Override
    public Optional<FraudKnowledgeManagementDTO> partialUpdate(FraudKnowledgeManagementDTO fraudKnowledgeManagementDTO) {
        log.debug("Request to partially update FraudKnowledgeManagement : {}", fraudKnowledgeManagementDTO);

        return fraudKnowledgeManagementRepository
            .findById(fraudKnowledgeManagementDTO.getId())
            .map(existingFraudKnowledgeManagement -> {
                fraudKnowledgeManagementMapper.partialUpdate(existingFraudKnowledgeManagement, fraudKnowledgeManagementDTO);

                return existingFraudKnowledgeManagement;
            })
            .map(fraudKnowledgeManagementRepository::save)
            .map(fraudKnowledgeManagementMapper::toDto);
    }

    @Override
    public Page<FraudKnowledgeManagementDTO> findAll(Pageable pageable) {
        log.debug("Request to get all FraudKnowledgeManagements");
        return fraudKnowledgeManagementRepository.findAll(pageable).map(fraudKnowledgeManagementMapper::toDto);
    }

    public Page<FraudKnowledgeManagementDTO> findAllWithEagerRelationships(Pageable pageable) {
        return fraudKnowledgeManagementRepository.findAllWithEagerRelationships(pageable).map(fraudKnowledgeManagementMapper::toDto);
    }

    @Override
    public Optional<FraudKnowledgeManagementDTO> findOne(String id) {
        log.debug("Request to get FraudKnowledgeManagement : {}", id);
        return fraudKnowledgeManagementRepository.findOneWithEagerRelationships(id).map(fraudKnowledgeManagementMapper::toDto);
    }

    @Override
    public void delete(String id) {
        log.debug("Request to delete FraudKnowledgeManagement : {}", id);
        fraudKnowledgeManagementRepository.deleteById(id);
    }

    @Override
    public FraudKnowledgeManagementDTO submitAndChangeStatus(FraudKnowledgeManagementDTO fraudKnowledgeManagementDTO) {
        // Save or update the FraudKnowledgeManagement entity
        FraudKnowledgeManagementDTO updatedEntity = save(fraudKnowledgeManagementDTO);

        // Fetch the associated WhistleBlowerReport using a repository or service method
        Optional<WhistleBlowerReport> reportOptional = whistleBlowerReportRepository.findById(fraudKnowledgeManagementDTO.getWhistleBlowerReport().getId());
        if (reportOptional.isPresent()) {
            WhistleBlowerReport report = reportOptional.get();
            report.setReportStatus(ReportStatus.IMPLEMENTED);
            whistleBlowerReportRepository.save(report);
        }

        return updatedEntity;
    }
    
 @Override
    @Transactional
    public boolean submitReport(String id) {
        //log.debug("Request to submit fraudInvestigationReport with id: {}", id);

        // Find the FraudInvestigationReport by ID
        Optional<FraudKnowledgeManagement> optionalReport = fraudKnowledgeManagementRepository.findById(id);
        if (optionalReport.isEmpty()) {
            throw new RuntimeException("Report not found with id: " + id);
        }

        FraudKnowledgeManagement report = optionalReport.get();
        report.setReportStatus(ReportStatus.SUBMITTED); // Update FraudInvestigationReport status
        fraudKnowledgeManagementRepository.save(report); // Save the FraudInvestigationReport

        // Find the related WhistleBlowerReport
        Task task = report.getTask(); // Assuming the task is linked to the report
        if (task == null) {
            throw new RuntimeException("No task associated with FraudInvestigationReport id: " + id);
        }

        // WhistleBlowerReport whistleBlowerReport = task.getWhistleBlowerReport(); // Direct reference
        // if (whistleBlowerReport == null) {
        //     throw new RuntimeException("No whistleblower report associated with Task id: " + task.getId());
        // }

        // whistleBlowerReport.setReportStatus(ReportStatus.SUBMITTED); // Update WhistleBlowerReport status
        // whistleBlowerReportRepository.save(whistleBlowerReport); // Save the WhistleBlowerReport

        log.info("FraudInvestigationReport and WhistleBlowerReport successfully submitted.");
        return true;
    }

    @Override
    public List<FraudKnowledgeManagementDTO> findSubmittedReports() {
        List<FraudKnowledgeManagement> reports = fraudKnowledgeManagementRepository
        .findByReportStatus("SUBMITTED");
        return fraudKnowledgeManagementMapper.toDto(reports);
    }








     @Override
    @Transactional
    public boolean approvedReport(String id) {
        //log.debug("Request to approve fraudInvestigationReport with id: {}", id);

        // Find the FraudInvestigationReport by ID
        Optional<FraudKnowledgeManagement> optionalReport = fraudKnowledgeManagementRepository.findById(id);
        if (optionalReport.isEmpty()) {
            throw new RuntimeException("Report not found with id: " + id);
        }

        FraudKnowledgeManagement report = optionalReport.get();
        //report.setReportStatus(ReportStatus.APPROVED); // Update FraudInvestigationReport status
        fraudKnowledgeManagementRepository.save(report); // Save the FraudInvestigationReport

        // Find the related WhistleBlowerReport
        Task task = report.getTask(); // Assuming the task is linked to the report
        if (task == null) {
            throw new RuntimeException("No task associated with FraudKnowledgeManagement id: " + id);
        }

        // WhistleBlowerReport whistleBlowerReport = task.getWhistleBlowerReport(); // Direct reference
        // if (whistleBlowerReport == null) {
        //     throw new RuntimeException("No whistleblower report associated with Task id: " + task.getId());
        // }

        // whistleBlowerReport.setReportStatus(ReportStatus.APPROVED); // Update WhistleBlowerReport status
        // whistleBlowerReportRepository.save(whistleBlowerReport); // Save the WhistleBlowerReport

        log.info("FraudKnowledgeManagement and WhistleBlowerReport successfully submitted.");
        return true;
    }
 @Override
    public List<FraudKnowledgeManagementDTO> findApprovedReports() {
        List<FraudKnowledgeManagement> reports = fraudKnowledgeManagementRepository
        .findByReportStatus("APPROVED");
        // return fraudInvestigationReportMapper.toDto(reports);
          return reports.stream()
            .map(fraudKnowledgeManagementMapper::toDto)
            .collect(Collectors.toList());
    }
}
