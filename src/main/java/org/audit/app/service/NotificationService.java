package org.audit.app.service;

import java.util.List;

import org.audit.app.service.dto.AssignTaskDTO;
import org.audit.app.service.dto.EmployeeDTO;
import org.audit.app.service.dto.TaskDTO;
import org.audit.app.service.dto.TeamDTO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {

    private final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final MailService mailService;

    public NotificationService(MailService mailService) {
        this.mailService = mailService;
    }

    /**
     * Send email notifications when a task is assigned.
     *
     * The logic is kept simple and relies on the existing DTO graph:
     * - If an individual employee is set on the assignment, send a single email
     *   to that employee's email address.
     * - Otherwise, if a team is set, send an email to each employee in the team
     *   that has a non-empty email.
     */
    public void sendTaskAssignmentEmail(AssignTaskDTO assignTaskDTO) {
        if (assignTaskDTO == null) {
            return;
        }

        TaskDTO task = assignTaskDTO.getTask();
        if (task == null) {
            log.debug("Skipping task assignment email: task is null");
            return;
        }

        String taskTitle = task.getTitle();
        String subject = "New task assigned: " + (taskTitle != null ? taskTitle : "Task");

        // Prefer explicitly assigned employee
        EmployeeDTO employee = assignTaskDTO.getEmployee();
        if (employee != null && employee.getEmail() != null && !employee.getEmail().isEmpty()) {
            String content = buildTaskAssignmentEmailContent(taskTitle, assignTaskDTO.getDescription());
            log.debug("Sending task assignment email to employee '{}' for task '{}'", employee.getEmail(), taskTitle);
            mailService.sendEmail(employee.getEmail(), subject, content, false, false);
            return;
        }

        // Fallback: notify all employees in the team
        TeamDTO team = assignTaskDTO.getTeam();
        if (team != null) {
            List<EmployeeDTO> employees = team.getEmployee();
            if (employees != null) {
                for (EmployeeDTO e : employees) {
                    if (e != null && e.getEmail() != null && !e.getEmail().isEmpty()) {
                        String content = buildTaskAssignmentEmailContent(taskTitle, assignTaskDTO.getDescription());
                        log.debug("Sending task assignment email to team member '{}' for task '{}'", e.getEmail(), taskTitle);
                        mailService.sendEmail(e.getEmail(), subject, content, false, false);
                    }
                }
            }
        }
    }

    private String buildTaskAssignmentEmailContent(String taskTitle, String description) {
        StringBuilder sb = new StringBuilder();
        sb.append("You have been assigned a new task");
        if (taskTitle != null && !taskTitle.isEmpty()) {
            sb.append(": ").append(taskTitle);
        }
        sb.append(".\n\n");
        if (description != null && !description.isEmpty()) {
            sb.append("Task description: ").append(description).append("\n\n");
        }
        sb.append("Please log in to the Fraud Management system to view the full task details.");
        return sb.toString();
    }
}
