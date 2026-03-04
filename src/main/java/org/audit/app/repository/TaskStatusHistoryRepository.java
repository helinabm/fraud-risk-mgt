package org.audit.app.repository;

import java.util.List;

import org.audit.app.domain.TaskStatusHistory;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

/**
 * Spring Data MongoDB repository for {@link TaskStatusHistory}.
 */
@Repository
public interface TaskStatusHistoryRepository extends MongoRepository<TaskStatusHistory, String> {

    List<TaskStatusHistory> findByTaskIdOrderByPerformedAtAsc(String taskId);
}
