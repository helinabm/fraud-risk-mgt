package org.audit.app.service.mapper;

import org.audit.app.domain.Task;
import org.audit.app.service.dto.TaskDTO;
import org.mapstruct.*;

/**
 * Mapper for the entity {@link Task} and its DTO {@link TaskDTO}.
 *
 * NOTE: Lifecycle audit fields (initiatedAt, startedAt, onProgressAt,
 * submittedAt, approvedAt, implementedAt, closedAt) are intentionally
 * excluded from DTO -> entity mappings so that they can only be
 * managed via the controlled status transition logic in
 * {@link org.audit.app.service.impl.TaskServiceImpl#applyStatusTransition}.
 */
@Mapper(componentModel = "spring")
public interface TaskMapper extends EntityMapper<TaskDTO, Task> {

    // ---- Entity -> DTO mapping ----

    @Mapping(target = "whistleBlowerReport", source = "whistleBlowerReport")
    @Mapping(target = "policeCaseNumber",    source = "policeCaseNumber")
    @Mapping(target = "branch",              source = "branch")
    @Mapping(target = "district",            source = "district")
    // currentOwnerId/currentOwnerRole are mapped implicitly by name
    TaskDTO toDto(Task task);

    // ---- DTO -> Entity mapping safeguards ----

    @Override
    @Mapping(target = "initiatedAt", ignore = true)
    @Mapping(target = "startedAt", ignore = true)
    @Mapping(target = "onProgressAt", ignore = true)
    @Mapping(target = "submittedAt", ignore = true)
    @Mapping(target = "approvedAt", ignore = true)
    @Mapping(target = "implementedAt", ignore = true)
    @Mapping(target = "closedAt", ignore = true)
    Task toEntity(TaskDTO dto);

    @Override
    @BeanMapping(ignoreByDefault = false)
    @Mapping(target = "initiatedAt", ignore = true)
    @Mapping(target = "startedAt", ignore = true)
    @Mapping(target = "onProgressAt", ignore = true)
    @Mapping(target = "submittedAt", ignore = true)
    @Mapping(target = "approvedAt", ignore = true)
    @Mapping(target = "implementedAt", ignore = true)
    @Mapping(target = "closedAt", ignore = true)
    void partialUpdate(@MappingTarget Task entity, TaskDTO dto);
}
