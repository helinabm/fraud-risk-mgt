package org.audit.app.service.impl;

import java.time.Instant;
import java.util.EnumSet;
import java.util.NoSuchElementException;
import java.util.Optional;
import org.audit.app.domain.Task;
import org.audit.app.domain.TaskStatusHistory;
import org.audit.app.domain.WhistleBlowerReport;
import org.audit.app.domain.enumeration.ReportStatus;
import org.audit.app.repository.TaskRepository;
import org.audit.app.repository.TaskStatusHistoryRepository;
import org.audit.app.repository.WhistleBlowerReportRepository;
import org.audit.app.service.TaskService;
import org.audit.app.service.dto.TaskDTO;
import org.audit.app.service.mapper.TaskMapper;
import org.audit.app.security.AuthoritiesConstants;
import org.audit.app.security.SecurityUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
     * Service Implementation for managing {@link Task}.
     */
    @Service
    @Transactional
    public class TaskServiceImpl implements TaskService {

    private final Logger log = LoggerFactory.getLogger(TaskServiceImpl.class);

    private final TaskRepository taskRepository;

    private final TaskMapper taskMapper;

    private final WhistleBlowerReportRepository whistleBlowerReportRepository;

    private final TaskStatusHistoryRepository taskStatusHistoryRepository;

    public TaskServiceImpl(
        TaskRepository taskRepository,
        TaskMapper taskMapper,
        WhistleBlowerReportRepository whistleBlowerReportRepository,
        TaskStatusHistoryRepository taskStatusHistoryRepository
    ) {
        this.taskRepository = taskRepository;
        this.taskMapper = taskMapper;
        this.whistleBlowerReportRepository = whistleBlowerReportRepository;
        this.taskStatusHistoryRepository = taskStatusHistoryRepository;
    }

    @Override
    public TaskDTO save(TaskDTO taskDTO) {
        log.debug("Request to save Task : {}", taskDTO);
        if (taskDTO.getWhistleBlowerReport() != null) {
            Optional<WhistleBlowerReport> report = whistleBlowerReportRepository.findById(taskDTO.getWhistleBlowerReport().getId());
            if (report.isPresent()) {
                if (report.get().getTask() != null) {
                    throw new IllegalStateException("This WhistleBlowerReport is already associated with another task.");
                }
            }
        }
        Task task = taskMapper.toEntity(taskDTO);

        // Initialize lifecycle state and timestamp if not provided
        if (task.getStatus() == null) {
            task.setStatus(ReportStatus.INITIATED);
        }
        if (task.getStatus() == ReportStatus.INITIATED && task.getInitiatedAt() == null) {
            task.setInitiatedAt(Instant.now());
            task.setInitiatedBy(resolveCurrentUser());
        }

        // On creation, default the current owner to the creator and their primary role
        if (task.getCurrentOwnerId() == null) {
            task.setCurrentOwnerId(resolveCurrentUser());
        }
        if (task.getCurrentOwnerRole() == null) {
            task.setCurrentOwnerRole(determineCurrentUserPrimaryRole());
        }

        task = taskRepository.save(task);
        return taskMapper.toDto(task);
    }

    @Override
    public TaskDTO update(TaskDTO taskDTO) {
        log.debug("Request to update Task : {}", taskDTO);
        Task task = taskMapper.toEntity(taskDTO);
        task = taskRepository.save(task);
        return taskMapper.toDto(task);
    }

    @Override
    public Optional<TaskDTO> partialUpdate(TaskDTO taskDTO) {
        log.debug("Request to partially update Task : {}", taskDTO);

        return taskRepository
            .findById(taskDTO.getId())
            .map(existingTask -> {
                taskMapper.partialUpdate(existingTask, taskDTO);

                return existingTask;
            })
            .map(taskRepository::save)
            .map(taskMapper::toDto);
    }

    @Override
    public Page<TaskDTO> findAll(Pageable pageable) {
        log.debug("Request to get all Tasks");
        return taskRepository.findAll(pageable).map(taskMapper::toDto);
    }

    @Override
    public Optional<TaskDTO> findOne(String id) {
        log.debug("Request to get Task : {}", id);
        return taskRepository.findById(id).map(taskMapper::toDto);
    }

    @Override
    public void delete(String id) {
        log.debug("Request to delete Task : {}", id);
        taskRepository.deleteById(id);
    }

    @Override
    public java.util.List<TaskStatusHistory> getStatusHistory(String taskId) {
        log.debug("Request to get Task status history for : {}", taskId);
        return taskStatusHistoryRepository.findByTaskIdOrderByPerformedAtAsc(taskId);
    }

    @Override
    public TaskDTO updateTaskStatus(String taskId, ReportStatus newStatus) {
        Task task = taskRepository
            .findById(taskId)
            .orElseThrow(() -> new NoSuchElementException("Task not found"));

        ReportStatus previousStatus = task.getStatus();

        // Prevent further changes from terminal states
        if (previousStatus == ReportStatus.CLOSED || previousStatus == ReportStatus.REJECTED) {
            throw new IllegalStateException("Cannot change status of a CLOSED or REJECTED task");
        }

        // Enforce ownership and role-based permissions before applying transition
        validateOwnershipAndRole(task, newStatus);

        applyStatusTransition(task, newStatus);
        task = taskRepository.save(task);

        recordStatusHistory(task, previousStatus, newStatus);

        // Update the related whistleBlowerReport report status
/*         WhistleBlowerReport report = (WhistleBlowerReport) task.getWhistleBlowerReport();
        if (report != null) {
            report.setReportStatus(mapTaskStatusToReportStatus(newStatus));
            whistleBlowerReportRepository.save(report);
        } */
        return taskMapper.toDto(task);
    }

    /**
     * Apply a controlled lifecycle transition and set audit timestamps.
     */
    private void applyStatusTransition(Task task, ReportStatus newStatus) {
        ReportStatus current = task.getStatus();

        if (current == newStatus) {
            return; // idempotent
        }

        // Define allowed simple forward-only transitions
        EnumSet<ReportStatus> validStatuses = EnumSet.of(
            ReportStatus.INITIATED,
            ReportStatus.STARTED,
            ReportStatus.ON_PROGRESS,
            ReportStatus.SUBMITTED,
            ReportStatus.APPROVED,
            ReportStatus.IMPLEMENTED,
            ReportStatus.CLOSED,
            ReportStatus.REJECTED
        );

        if (!validStatuses.contains(newStatus)) {
            throw new IllegalArgumentException("Unsupported task status: " + newStatus);
        }

        // Basic forward-only rule: cannot move from a later state back to an earlier one
        if (current != null && current.ordinal() > newStatus.ordinal()) {
            throw new IllegalStateException("Cannot transition task status backwards from " + current + " to " + newStatus);
        }

        Instant now = Instant.now();
        String user = resolveCurrentUser();

        switch (newStatus) {
            case INITIATED:
                if (task.getInitiatedAt() == null) {
                    task.setInitiatedAt(now);
                    task.setInitiatedBy(user);
                }
                break;
            case STARTED:
                if (task.getStartedAt() == null) {
                    task.setStartedAt(now);
                    task.setStartedBy(user);
                }
                break;
            case ON_PROGRESS:
                if (task.getOnProgressAt() == null) {
                    task.setOnProgressAt(now);
                    task.setOnProgressBy(user);
                }
                break;
            case SUBMITTED:
                if (task.getSubmittedAt() == null) {
                    task.setSubmittedAt(now);
                    task.setSubmittedBy(user);
                }
                break;
            case APPROVED:
                if (task.getApprovedAt() == null) {
                    task.setApprovedAt(now);
                    task.setApprovedBy(user);
                }
                break;
            case IMPLEMENTED:
                if (task.getImplementedAt() == null) {
                    task.setImplementedAt(now);
                    task.setImplementedBy(user);
                }
                break;
            case CLOSED:
                if (task.getClosedAt() == null) {
                    task.setClosedAt(now);
                    task.setClosedBy(user);
                }
                break;
            case REJECTED:
                // no dedicated timestamp, can be derived from lastModifiedDate
                break;
            default:
                // already guarded by validStatuses
                break;
        }

        task.setStatus(newStatus);

        // Update the current lifecycle owner based on who is performing this transition
        updateCurrentOwner(task, newStatus, user);
    }

    private void recordStatusHistory(Task task, ReportStatus fromStatus, ReportStatus toStatus) {
        if (fromStatus == null || fromStatus == toStatus) {
            return;
        }

        TaskStatusHistory history = new TaskStatusHistory();
        history.setTaskId(task.getId());
        history.setFromStatus(fromStatus);
        history.setToStatus(toStatus);
        history.setPerformedBy(resolveCurrentUser());
        history.setPerformedAt(Instant.now());

        taskStatusHistoryRepository.save(history);
    }

    private String resolveCurrentUser() {
        return SecurityUtils.getCurrentUserLogin().orElse("system");
    }

    /**
     * Determine the primary business role of the current user for routing purposes.
     * This uses a simple priority order from most to least senior.
     */
    private String determineCurrentUserPrimaryRole() {
        if (SecurityUtils.hasCurrentUserAnyOfAuthorities(AuthoritiesConstants.ADMIN)) {
            return AuthoritiesConstants.ADMIN;
        }
        if (SecurityUtils.hasCurrentUserAnyOfAuthorities(AuthoritiesConstants.PRESIDENT)) {
            return AuthoritiesConstants.PRESIDENT;
        }
        if (SecurityUtils.hasCurrentUserAnyOfAuthorities(AuthoritiesConstants.VICE_PRESIDENT)) {
            return AuthoritiesConstants.VICE_PRESIDENT;
        }
        if (SecurityUtils.hasCurrentUserAnyOfAuthorities(AuthoritiesConstants.DIRECTOR)) {
            return AuthoritiesConstants.DIRECTOR;
        }
        if (SecurityUtils.hasCurrentUserAnyOfAuthorities(AuthoritiesConstants.MANAGER)) {
            return AuthoritiesConstants.MANAGER;
        }
        if (SecurityUtils.hasCurrentUserAnyOfAuthorities(AuthoritiesConstants.TEAM_LEADER)) {
            return AuthoritiesConstants.TEAM_LEADER;
        }
        if (SecurityUtils.hasCurrentUserAnyOfAuthorities(AuthoritiesConstants.AUDITOR)) {
            return AuthoritiesConstants.AUDITOR;
        }
        if (SecurityUtils.hasCurrentUserAnyOfAuthorities(AuthoritiesConstants.USER)) {
            return AuthoritiesConstants.USER;
        }
        return AuthoritiesConstants.OTHER;
    }

    /**
     * Enforce that only the current lifecycle owner (or ADMIN) with an appropriate
     * role can change the status.
     */
    private void validateOwnershipAndRole(Task task, ReportStatus newStatus) {
        // Admin can bypass ownership checks but is still subject to forward-only rules above
        if (SecurityUtils.hasCurrentUserAnyOfAuthorities(AuthoritiesConstants.ADMIN)) {
            return;
        }

        String currentUser = resolveCurrentUser();

        // If an explicit owner is set, enforce it
        if (task.getCurrentOwnerId() != null && !task.getCurrentOwnerId().equals(currentUser)) {
            throw new IllegalStateException("Only the current lifecycle owner can change the task status");
        }

        // If an expected owner role is set, require that the caller has it
        if (task.getCurrentOwnerRole() != null &&
            !SecurityUtils.hasCurrentUserAnyOfAuthorities(task.getCurrentOwnerRole())) {
            throw new IllegalStateException("Current user does not have the required role to change this task status");
        }
    }

    /**
     * Update the current owner fields after a successful transition. We follow
     * the business chain by letting the actor who performs the transition
     * become the new owner, and we stamp their primary role. Terminal states
     * clear ownership.
     */
    private void updateCurrentOwner(Task task, ReportStatus newStatus, String userLogin) {
        switch (newStatus) {
            case CLOSED:
            case REJECTED:
                task.setCurrentOwnerId(null);
                task.setCurrentOwnerRole(null);
                break;
            default:
                task.setCurrentOwnerId(userLogin);
                task.setCurrentOwnerRole(determineCurrentUserPrimaryRole());
                break;
        }
    }

}
