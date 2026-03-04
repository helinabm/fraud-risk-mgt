package org.audit.app.service.impl;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import com.openhtmltopdf.outputdevice.helper.BaseRendererBuilder;
import com.openhtmltopdf.pdfboxout.PdfRendererBuilder;

import org.apache.poi.xwpf.usermodel.ParagraphAlignment;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFRun;
import org.audit.app.domain.FraudInvestigationReport;
import org.audit.app.domain.Task;
import org.audit.app.domain.WhistleBlowerReport;
import org.audit.app.domain.enumeration.ReportStatus;
import org.audit.app.repository.FraudInvestigationReportRepository;
import org.audit.app.repository.TaskRepository;
import org.audit.app.repository.WhistleBlowerReportRepository;
import org.audit.app.service.FraudInvestigationReportService;
import org.audit.app.service.UserService;
import org.audit.app.service.dto.FraudInvestigationReportDTO;
import org.audit.app.service.mapper.FraudInvestigationReportMapper;
import org.audit.app.security.AuthoritiesConstants;
import org.audit.app.security.SecurityUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.audit.app.repository.ReportVersionRepository;
import org.audit.app.domain.ReportVersion;
import org.audit.app.domain.ExtractedComment;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;
import java.time.Instant;
import java.util.ArrayList;
import org.apache.poi.xwpf.usermodel.XWPFComment;

import com.openhtmltopdf.extend.FSSupplier;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;

/**
 * Service Implementation for managing {@link FraudInvestigationReport}.
 */
@Service
public class FraudInvestigationReportServiceImpl implements FraudInvestigationReportService {

    private final Logger log = LoggerFactory.getLogger(FraudInvestigationReportServiceImpl.class);

    private final FraudInvestigationReportRepository fraudInvestigationReportRepository;

    private final FraudInvestigationReportMapper fraudInvestigationReportMapper;

    private final WhistleBlowerReportRepository whistleBlowerReportRepository;

    private final TaskRepository taskRepository;

    private final UserService userService;

    public FraudInvestigationReportServiceImpl(
        FraudInvestigationReportRepository fraudInvestigationReportRepository,
        FraudInvestigationReportMapper fraudInvestigationReportMapper,
        WhistleBlowerReportRepository WhistleBlowerReportRepository,
        UserService userService,
        ReportVersionRepository reportVersionRepository,
        TaskRepository taskRepository
    ) {
        this.fraudInvestigationReportRepository = fraudInvestigationReportRepository;
        this.fraudInvestigationReportMapper = fraudInvestigationReportMapper;
        this.whistleBlowerReportRepository = WhistleBlowerReportRepository;
        this.userService = userService;
        this.reportVersionRepository = reportVersionRepository;
        this.taskRepository = taskRepository;
    }

    private final ReportVersionRepository reportVersionRepository;

    @Override
    public FraudInvestigationReportDTO save(FraudInvestigationReportDTO fraudInvestigationReportDTO) {
        log.debug("Request to save FraudInvestigationReport : {}", fraudInvestigationReportDTO);
        FraudInvestigationReport fraudInvestigationReport = fraudInvestigationReportMapper.toEntity(fraudInvestigationReportDTO);
        fraudInvestigationReport = fraudInvestigationReportRepository.save(fraudInvestigationReport);
        return fraudInvestigationReportMapper.toDto(fraudInvestigationReport);
    }

    @Override
    @Transactional
    public org.audit.app.web.rest.FraudInvestigationReportResource.VersionResponse createVersion(String id, MultipartFile file) {
        // Basic checks
        if (file == null || file.isEmpty()) {
            throw new RuntimeException("No file uploaded");
        }
        String original = file.getOriginalFilename();
        if (original == null || !original.toLowerCase().endsWith(".docx")) {
            throw new RuntimeException("Only .docx files are allowed");
        }

        try {
            // ensure report exists and load it with links
            Optional<FraudInvestigationReport> optionalReport = fraudInvestigationReportRepository.findById(id);
            if (optionalReport.isEmpty()) {
                throw new RuntimeException("Report not found: " + id);
            }
            FraudInvestigationReport report = optionalReport.get();

            // determine version number
            long count = reportVersionRepository.countByReportId(id);
            int versionNumber = (int) count + 1;

            Path uploadDir = Paths.get("uploads", "report-" + id);
            Files.createDirectories(uploadDir);
            String filename = UUID.randomUUID().toString() + ".docx";
            Path dest = uploadDir.resolve(filename);
            try (java.io.InputStream is = file.getInputStream()) {
                Files.copy(is, dest, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
            }

            // parse comments from docx
            java.util.List<ExtractedComment> extracted = new ArrayList<>();
            try (org.apache.poi.xwpf.usermodel.XWPFDocument doc = new org.apache.poi.xwpf.usermodel.XWPFDocument(Files.newInputStream(dest))) {
                XWPFComment[] comments = doc.getComments();
                if (comments != null) {
                    for (XWPFComment c : comments) {
                        ExtractedComment ec = new ExtractedComment();
                        ec.setAuthor(c.getAuthor());
                        ec.setText(c.getText());
                        try {
                            java.util.Date d = null;
                            try {
                                // XWPFComment#getDate may return java.util.Date or Calendar depending on POI version
                                Object rawDate = c.getDate();
                                if (rawDate instanceof java.util.Calendar) {
                                    d = ((java.util.Calendar) rawDate).getTime();
                                } else if (rawDate instanceof java.util.Date) {
                                    d = (java.util.Date) rawDate;
                                }
                            } catch (Throwable ignore) {
                            }
                            if (d != null) {
                                ec.setDate(Instant.ofEpochMilli(d.getTime()));
                            }
                        } catch (Exception ex) {
                            // ignore date parsing
                        }
                        ec.setQuote(null);
                        extracted.add(ec);
                    }
                }
            }

            ReportVersion rv = new ReportVersion();
            rv.setReportId(id);
            rv.setVersionNumber(versionNumber);
            rv.setUploadedBy(SecurityUtils.getCurrentUserLogin().orElse("system"));
            rv.setUploadedAt(Instant.now());
            rv.setFilePath(dest.toString());
            rv.setComments(extracted);
            reportVersionRepository.save(rv);

            // Also update the main FraudInvestigationReport's comment summaries so they are visible via DTO/UI
            java.util.List<String> commentTexts = new java.util.ArrayList<>();
            for (ExtractedComment ec : extracted) {
                if (ec.getText() != null && !ec.getText().isEmpty()) {
                    commentTexts.add(ec.getText());
                }
            }
            report.setComments(commentTexts);
            fraudInvestigationReportRepository.save(report);

            // After reviewer uploads a commented version, reassign the Task back to the investigator
            Task task = report.getTask();
            if (task != null) {
                String investigatorLogin = null;
                if (report.getEmployee() != null && !report.getEmployee().isEmpty() && report.getEmployee().get(0).getUser() != null) {
                    investigatorLogin = report.getEmployee().get(0).getUser().getLogin();
                }

                if (investigatorLogin != null) {
                    // Reload Task from repository to ensure we have a managed instance
                    Optional<Task> optionalTask = taskRepository.findById(task.getId());
                    if (optionalTask.isPresent()) {
                        Task managedTask = optionalTask.get();
                        managedTask.setCurrentOwnerId(investigatorLogin);
                        managedTask.setCurrentOwnerRole(AuthoritiesConstants.AUDITOR);
                        taskRepository.save(managedTask);
                    }
                }
            }

            // Prepare response payload (without HTTP details)
            org.audit.app.web.rest.FraudInvestigationReportResource.VersionResponse resp = new org.audit.app.web.rest.FraudInvestigationReportResource.VersionResponse();
            resp.versionNumber = versionNumber;
            resp.uploadedBy = rv.getUploadedBy();
            resp.comments = new ArrayList<>();
            for (ExtractedComment ec : extracted) {
                java.util.Map<String, Object> m = new java.util.HashMap<>();
                m.put("author", ec.getAuthor());
                m.put("text", ec.getText());
                m.put("date", ec.getDate());
                m.put("quote", ec.getQuote());
                resp.comments.add(m);
            }

            return resp;
        } catch (Exception e) {
            throw new RuntimeException("Failed to create version: " + e.getMessage(), e);
        }
    }

    @Override
    public FraudInvestigationReportDTO update(FraudInvestigationReportDTO fraudInvestigationReportDTO) {
        log.debug("Request to update FraudInvestigationReport : {}", fraudInvestigationReportDTO);
        FraudInvestigationReport fraudInvestigationReport = fraudInvestigationReportMapper.toEntity(fraudInvestigationReportDTO);
        fraudInvestigationReport = fraudInvestigationReportRepository.save(fraudInvestigationReport);
        return fraudInvestigationReportMapper.toDto(fraudInvestigationReport);
    }

    @Override
    public Optional<FraudInvestigationReportDTO> partialUpdate(FraudInvestigationReportDTO fraudInvestigationReportDTO) {
        log.debug("Request to partially update FraudInvestigationReport : {}", fraudInvestigationReportDTO);

        return fraudInvestigationReportRepository
            .findById(fraudInvestigationReportDTO.getId())
            .map(existingFraudInvestigationReport -> {
                fraudInvestigationReportMapper.partialUpdate(existingFraudInvestigationReport, fraudInvestigationReportDTO);

                return existingFraudInvestigationReport;
            })
            .map(fraudInvestigationReportRepository::save)
            .map(fraudInvestigationReportMapper::toDto);
    }

    @Override
    public Page<FraudInvestigationReportDTO> findAll(Pageable pageable) {
        log.debug("Request to get all FraudInvestigationReports");
        return fraudInvestigationReportRepository.findAll(pageable).map(fraudInvestigationReportMapper::toDto);
    }

    public Page<FraudInvestigationReportDTO> findAllWithEagerRelationships(Pageable pageable) {
        return fraudInvestigationReportRepository.findAllWithEagerRelationships(pageable).map(fraudInvestigationReportMapper::toDto);
    }

    @Override
    public Optional<FraudInvestigationReportDTO> findOne(String id) {
        log.debug("Request to get FraudInvestigationReport : {}", id);
        return fraudInvestigationReportRepository.findOneWithEagerRelationships(id).map(fraudInvestigationReportMapper::toDto);
    }

    @Override
    public void delete(String id) {
        log.debug("Request to delete FraudInvestigationReport : {}", id);
        fraudInvestigationReportRepository.deleteById(id);
    }
@Override
public byte[] renderPdf(String id) {
    Optional<FraudInvestigationReport> opt = fraudInvestigationReportRepository.findById(id);
    if (opt.isEmpty()) {
        throw new RuntimeException("Report not found with id: " + id);
    }
    FraudInvestigationReportDTO dto = fraudInvestigationReportMapper.toDto(opt.get());
    String html = buildHtml(dto);
    try {
        ByteArrayOutputStream os = new ByteArrayOutputStream();
        PdfRendererBuilder builder = new PdfRendererBuilder();
        builder.useFastMode();
        builder.withHtmlContent(html, null);

        // Create FSSupplier instances for the fonts
        FSSupplier<InputStream> regularSupplier = () ->
        {
            try {
                return new ClassPathResource("fonts/NotoSansEthiopic-Regular.ttf").getInputStream();
            } catch (IOException e) {
                throw new RuntimeException(e);
            }
        };
        FSSupplier<InputStream> boldSupplier = () ->
        {
            try {
                return new ClassPathResource("fonts/NotoSansEthiopic-Bold.ttf").getInputStream();
            } catch (IOException e) {
                throw new RuntimeException(e);
            }
        };

        // Use the suppliers to load fonts (register with multiple family names for robust matching)
        builder.useFont(regularSupplier, "NotoEthiopic", 400, BaseRendererBuilder.FontStyle.NORMAL, true);
        builder.useFont(boldSupplier, "NotoEthiopic", 700, BaseRendererBuilder.FontStyle.NORMAL, true);
        builder.useFont(regularSupplier, "Noto Sans Ethiopic", 400, BaseRendererBuilder.FontStyle.NORMAL, true);
        builder.useFont(boldSupplier, "Noto Sans Ethiopic", 700, BaseRendererBuilder.FontStyle.NORMAL, true);

        builder.toStream(os);
        builder.run();
        return os.toByteArray();
    } catch (Exception e) {
        throw new RuntimeException("Failed to render PDF", e);
    }
}
    private String esc(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    private void addRow(StringBuilder sb, String label, String value) {
        if (value == null || value.isEmpty()) return;
        sb.append("<dt>").append(esc(label)).append("</dt>");
        sb.append("<dd>").append(value).append("</dd>");
    }

    private String safeHtml(String htmlOrText) {
        if (htmlOrText == null) return "";
        if (htmlOrText.contains("<") && htmlOrText.contains(">")) {
            return htmlOrText;
        }
        // Preserve line breaks from plain text while keeping it escaped
        return esc(htmlOrText)
            .replace("\r", "")
            .replace("\n", "<br/>")           // actual newline
            .replace("\\n", "<br/>")         // literal backslash-n in data
            .replace("\u2028", "<br/>")      // Unicode line separator
            .replace("\u2029", "<br/>");     // Unicode paragraph separator
    }

    private String buildHtml(FraudInvestigationReportDTO dto) {
        StringBuilder sb = new StringBuilder();
        sb.append("<html><head>");
        sb.append("<meta charset='UTF-8' />");
        sb.append("<style>");
        sb.append("html, body, dl { width: 100%; box-sizing: border-box; }");
        sb.append("body, dl, dt, dd, span, li { font-family: 'NotoEthiopic','Noto Sans Ethiopic', sans-serif; font-size: 12pt; }");
        sb.append("h1 { font-weight: 700; font-size: 18pt; margin: 0 0 12px 0; }");
        sb.append("dt { font-weight: 700; margin-top: 6px; }");
        sb.append("dd { display:block; margin: 0 0 6px 0; max-width:100%; white-space: pre-wrap; overflow-wrap: anywhere; word-wrap: break-word; -fs-word-wrap: break-word; word-break: break-word; word-break: break-all; hyphens: auto; line-break: anywhere; }");
        sb.append("span { max-width:100%; white-space: pre-wrap; overflow-wrap: anywhere; word-wrap: break-word; -fs-word-wrap: break-word; word-break: break-word; word-break: break-all; hyphens: auto; line-break: anywhere; }");
        sb.append("div { max-width:100%; white-space: pre-wrap; overflow-wrap: anywhere; word-wrap: break-word; -fs-word-wrap: break-word; word-break: break-word; word-break: break-all; hyphens: auto; line-break: anywhere; }");
        sb.append("p { max-width:100%; white-space: pre-wrap; overflow-wrap: anywhere; word-wrap: break-word; -fs-word-wrap: break-word; word-break: break-word; word-break: break-all; hyphens: auto; line-break: anywhere; }");
        sb.append("ul { margin: 6px 0 6px 18px; padding: 0; }");
        sb.append("li { margin: 2px 0; }");
        sb.append("</style>");
        sb.append("</head><body>");
        sb.append("<h1>Fraud Investigation Report</h1>");
        sb.append("<dl>");
        addRow(sb, "ID", esc(dto.getId()));
        addRow(sb, "Title", safeHtml(dto.getTitle()));
        addRow(sb, "Executive Summary", safeHtml(dto.getExecutiveSummary()));
        addRow(sb, "Introduction", safeHtml(dto.getIntroduction()));
        addRow(sb, "Objective", safeHtml(dto.getObjective()));
        addRow(sb, "Scope", safeHtml(dto.getScope()));
        addRow(sb, "Limitation", safeHtml(dto.getLimitation()));
        addRow(sb, "Methodology", safeHtml(dto.getMethodology()));
        addRow(sb, "Finding and Analysis", safeHtml(dto.getFindingAndAnalysis()));
        if (dto.getAdditionalFindings() != null && !dto.getAdditionalFindings().isEmpty()) {
            sb.append("<dt>").append(esc("Additional Findings")).append("</dt>");
            sb.append("<dd><ul>");
            for (String f : dto.getAdditionalFindings()) {
                sb.append("<li>").append(safeHtml(f)).append("</li>");
            }
            sb.append("</ul></dd>");
        }
        addRow(sb, "Conclusion", safeHtml(dto.getConclusion()));
        addRow(sb, "Recommendation", safeHtml(dto.getRecommendation()));
        sb.append("</dl>");
        sb.append("</body></html>");
        return sb.toString();
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] renderDocx(String id) {
        Optional<FraudInvestigationReport> opt = fraudInvestigationReportRepository.findById(id);
        if (opt.isEmpty()) {
            throw new RuntimeException("Report not found with id: " + id);
        }
        FraudInvestigationReportDTO dto = fraudInvestigationReportMapper.toDto(opt.get());
        try (XWPFDocument doc = new XWPFDocument(); ByteArrayOutputStream os = new ByteArrayOutputStream()) {
            // Title
            XWPFParagraph title = doc.createParagraph();
            title.setAlignment(ParagraphAlignment.LEFT);
            XWPFRun tRun = title.createRun();
            tRun.setText("Fraud Investigation Report");
            tRun.setBold(true);
            tRun.setFontSize(18);

            // Body sections
            addDocxRow(doc, "ID", dto.getId());
            addDocxRow(doc, "Title", textFromHtml(dto.getTitle()));
            addDocxRow(doc, "Executive Summary", textFromHtml(dto.getExecutiveSummary()));
            addDocxRow(doc, "Introduction", textFromHtml(dto.getIntroduction()));
            addDocxRow(doc, "Objective", textFromHtml(dto.getObjective()));
            addDocxRow(doc, "Scope", textFromHtml(dto.getScope()));
            addDocxRow(doc, "Limitation", textFromHtml(dto.getLimitation()));
            addDocxRow(doc, "Methodology", textFromHtml(dto.getMethodology()));
            addDocxRow(doc, "Finding and Analysis", textFromHtml(dto.getFindingAndAnalysis()));
            if (dto.getAdditionalFindings() != null && !dto.getAdditionalFindings().isEmpty()) {
                addDocxRow(doc, "Additional Findings", String.join("\n", dto.getAdditionalFindings()));
            }
            addDocxRow(doc, "Conclusion", textFromHtml(dto.getConclusion()));
            addDocxRow(doc, "Recommendation", textFromHtml(dto.getRecommendation()));

            doc.write(os);
            return os.toByteArray();
        } catch (IOException e) {
            throw new RuntimeException("Failed to render DOCX", e);
        }
    }

    private void addDocxRow(XWPFDocument doc, String label, String value) {
        if (value == null || value.isEmpty()) return;
        // Label
        XWPFParagraph pLabel = doc.createParagraph();
        XWPFRun rLabel = pLabel.createRun();
        rLabel.setBold(true);
        rLabel.setText(label);

        // Value, preserving line breaks
        for (String line : value.split("\r?\n")) {
            XWPFParagraph pVal = doc.createParagraph();
            XWPFRun rVal = pVal.createRun();
            rVal.setText(line);
        }
    }

    private String textFromHtml(String htmlOrText) {
        if (htmlOrText == null) return "";
        if (htmlOrText.contains("<") && htmlOrText.contains(">")) {
            // Very defensive: replace common block separators with newlines, then strip tags
            String s = htmlOrText
                .replace("\r", "")
                .replaceAll("(?i)<br\\s*/?>", "\n")
                .replaceAll("(?i)</p>", "\n")
                .replaceAll("(?i)<li>", "- ")
                .replaceAll("(?i)</li>", "\n")
                .replaceAll("(?is)<script[^>]*>.*?</script>", "")
                .replaceAll("(?is)<style[^>]*>.*?</style>", "");
            return s.replaceAll("<[^>]+>", "").trim();
        }
        return htmlOrText;
    }

    @Override
    @Transactional
    public boolean submitReport(String id) {
        log.debug("Request to submit fraudInvestigationReport with id: {}", id);

        Optional<FraudInvestigationReport> optionalReport = fraudInvestigationReportRepository.findById(id);
        if (optionalReport.isEmpty()) {
            throw new RuntimeException("Report not found with id: " + id);
        }

        FraudInvestigationReport report = optionalReport.get();

        // Initialize workflow fields only on first submit
        if (report.getApprovalStage() == null) {
            report.setApprovalStage("MANAGER_REVIEW");
            report.setApprovalStatus("IN_REVIEW");

            // Determine initial approver: the team manager's user login if available
            String initialApproverLogin = null;
            String initialApproverRole = AuthoritiesConstants.MANAGER;

            if (report.getTeam() != null && report.getTeam().getManagers() != null && report.getTeam().getManagers().getUser() != null) {
                initialApproverLogin = report.getTeam().getManagers().getUser().getLogin();
            }

            if (initialApproverLogin == null) {
                // Fallback to first manager authority user in the system
                initialApproverLogin = userService
                    .getUsersByAuthority(AuthoritiesConstants.MANAGER)
                    .stream()
                    .findFirst()
                    .map(u -> u.getLogin())
                    .orElse(null);
            }

            report.setCurrentApproverLogin(initialApproverLogin);
            report.setCurrentApproverRole(initialApproverRole);
        }

        report.setReportStatus(ReportStatus.SUBMITTED);
        fraudInvestigationReportRepository.save(report);

        // Find the related WhistleBlowerReport
        Task task = report.getTask(); // Assuming the task is linked to the report
        if (task == null) {
            throw new RuntimeException("No task associated with FraudInvestigationReport id: " + id);
        }

        WhistleBlowerReport whistleBlowerReport = task.getWhistleBlowerReport(); // Direct reference
        if (whistleBlowerReport == null) {
            throw new RuntimeException("No whistleblower report associated with Task id: " + task.getId());
        }

        whistleBlowerReport.setReportStatus(ReportStatus.SUBMITTED); // Update WhistleBlowerReport status
        whistleBlowerReportRepository.save(whistleBlowerReport); // Save the WhistleBlowerReport

        log.info("FraudInvestigationReport and WhistleBlowerReport successfully submitted.");
        return true;
    }

    @Override
    public List<FraudInvestigationReportDTO> findSubmittedReports() {
        List<FraudInvestigationReport> reports = fraudInvestigationReportRepository.findByReportStatus("SUBMITTED");
        return fraudInvestigationReportMapper.toDto(reports);
    }

    @Override
    @Transactional
    public boolean approvedReport(String id) {
        log.debug("Request to approve fraudInvestigationReport with id: {}", id);

        // Find the FraudInvestigationReport by ID
        Optional<FraudInvestigationReport> optionalReport = fraudInvestigationReportRepository.findById(id);
        if (optionalReport.isEmpty()) {
            throw new RuntimeException("Report not found with id: " + id);
        }

        FraudInvestigationReport report = optionalReport.get();
        report.setReportStatus(ReportStatus.APPROVED); // Update FraudInvestigationReport status
        fraudInvestigationReportRepository.save(report); // Save the FraudInvestigationReport

        // Find the related WhistleBlowerReport
        Task task = report.getTask(); // Assuming the task is linked to the report
        if (task == null) {
            throw new RuntimeException("No task associated with FraudInvestigationReport id: " + id);
        }

        WhistleBlowerReport whistleBlowerReport = task.getWhistleBlowerReport(); // Direct reference
        if (whistleBlowerReport == null) {
            throw new RuntimeException("No whistleblower report associated with Task id: " + task.getId());
        }

        whistleBlowerReport.setReportStatus(ReportStatus.APPROVED); // Update WhistleBlowerReport status
        whistleBlowerReportRepository.save(whistleBlowerReport); // Save the WhistleBlowerReport

        log.info("FraudInvestigationReport and WhistleBlowerReport successfully submitted.");
        return true;
    }

    @Override
    public List<FraudInvestigationReportDTO> findApprovedReports() {
        List<FraudInvestigationReport> reports = fraudInvestigationReportRepository
        .findByReportStatus("APPROVED");
        // return fraudInvestigationReportMapper.toDto(reports);
          return reports.stream()
            .map(fraudInvestigationReportMapper::toDto)
            .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<FraudInvestigationReportDTO> findSubmittedToCurrentUser() {
        String currentLogin = SecurityUtils.getCurrentUserLogin().orElse(null);
        if (currentLogin == null) {
            return List.of();
        }
        List<FraudInvestigationReport> reports = fraudInvestigationReportRepository.findByCurrentApproverLogin(currentLogin);
        return fraudInvestigationReportMapper.toDto(reports);
    }

    @Override
    @Transactional
    public boolean advanceStage(String id) {
        Optional<FraudInvestigationReport> optionalReport = fraudInvestigationReportRepository.findById(id);
        if (optionalReport.isEmpty()) {
            throw new RuntimeException("Report not found with id: " + id);
        }

        FraudInvestigationReport report = optionalReport.get();
        String stage = report.getApprovalStage();

        if (stage == null) {
            return false;
        }

        switch (stage) {
            case "MANAGER_REVIEW":
                // Next: Director
                String directorLogin = null;
                log.debug("Advancing report id {} from MANAGER_REVIEW - team={}, managers={}", report.getId(), report.getTeam(), report.getTeam() != null ? report.getTeam().getManagers() : null);
                if (report.getTeam() != null && report.getTeam().getManagers() != null) {
                    try {
                        log.debug("Managerial.directors reference: {}", report.getTeam().getManagers().getDirectors());
                        if (report.getTeam().getManagers().getDirectors() != null) {
                            log.debug("Director.user reference: {}", report.getTeam().getManagers().getDirectors().getUser());
                        }
                        if (report.getTeam().getManagers().getDirectors() != null && report.getTeam().getManagers().getDirectors().getUser() != null) {
                            directorLogin = report.getTeam().getManagers().getDirectors().getUser().getLogin();
                            log.debug("Found directorLogin via team relationship: {}", directorLogin);
                        }
                    } catch (Exception ex) {
                        // defensive: ignore and continue to lookup by role
                        directorLogin = null;
                    }
                }

                // If we couldn't find a director via team relationships, try any user with DIRECTOR authority
                if (directorLogin == null) {
                    log.debug("No director found via team; querying users with DIRECTOR authority");
                    var directors = userService.getUsersByAuthority(AuthoritiesConstants.DIRECTOR);
                    log.debug("Found {} users with DIRECTOR authority", directors == null ? 0 : directors.size());
                    directorLogin = directors.stream().findFirst().map(u -> u.getLogin()).orElse(null);
                    log.debug("Selected directorLogin from authority lookup: {}", directorLogin);
                }

                if (directorLogin != null) {
                    report.setApprovalStage("DIRECTOR_REVIEW");
                    report.setApprovalStatus("IN_REVIEW");
                    report.setCurrentApproverRole(AuthoritiesConstants.DIRECTOR);
                    report.setCurrentApproverLogin(directorLogin);
                } else {
                    // Fallback: no director found, escalate to VP
                    String login = userService
                        .getUsersByAuthority(AuthoritiesConstants.VICE_PRESIDENT)
                        .stream()
                        .findFirst()
                        .map(u -> u.getLogin())
                        .orElse(null);
                    report.setApprovalStage("VP_REVIEW");
                    report.setApprovalStatus("IN_REVIEW");
                    report.setCurrentApproverRole(AuthoritiesConstants.VICE_PRESIDENT);
                    report.setCurrentApproverLogin(login);
                }
                break;
            case "DIRECTOR_REVIEW":
                // Next: VP
                String vpLogin = userService
                    .getUsersByAuthority(AuthoritiesConstants.VICE_PRESIDENT)
                    .stream()
                    .findFirst()
                    .map(u -> u.getLogin())
                    .orElse(null);
                report.setApprovalStage("VP_REVIEW");
                report.setApprovalStatus("IN_REVIEW");
                report.setCurrentApproverRole(AuthoritiesConstants.VICE_PRESIDENT);
                report.setCurrentApproverLogin(vpLogin);
                break;
            case "VP_REVIEW":
                // Next: President
                String presidentLogin = userService
                    .getUsersByAuthority(AuthoritiesConstants.PRESIDENT)
                    .stream()
                    .findFirst()
                    .map(u -> u.getLogin())
                    .orElse(null);
                report.setApprovalStage("PRESIDENT_REVIEW");
                report.setApprovalStatus("IN_REVIEW");
                report.setCurrentApproverRole(AuthoritiesConstants.PRESIDENT);
                report.setCurrentApproverLogin(presidentLogin);
                break;
            case "PRESIDENT_REVIEW":
                // Final approval
                approvedReport(id);
                report.setApprovalStage("COMPLETED");
                report.setApprovalStatus("APPROVED");
                report.setCurrentApproverRole(null);
                report.setCurrentApproverLogin(null);
                break;
            default:
                return false;
        }

        fraudInvestigationReportRepository.save(report);
        return true;
    }

    @Override
    @Transactional
    public boolean reassign(String id, String newApproverLogin, String newApproverRole) {
        Optional<FraudInvestigationReport> optionalReport = fraudInvestigationReportRepository.findById(id);
        if (optionalReport.isEmpty()) {
            throw new RuntimeException("Report not found with id: " + id);
        }

        FraudInvestigationReport report = optionalReport.get();
        report.setCurrentApproverLogin(newApproverLogin);
        if (newApproverRole != null) {
            report.setCurrentApproverRole(newApproverRole);
        }
        report.setApprovalStatus("REASSIGNED");
        fraudInvestigationReportRepository.save(report);
        return true;
    }











}
