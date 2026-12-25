package com.example.pizza_backend.sprint.repo;
import com.example.pizza_backend.sprint.model.CommandeClient;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
public interface CommandeClientRepository extends JpaRepository<CommandeClient,Long> { List<CommandeClient> findByClientIdOrderByIdDesc(Long id); Optional<CommandeClient> findFirstByClientIdAndRequestKey(Long id,String key);
 @Lock(LockModeType.PESSIMISTIC_WRITE) @Query("select o from CommandeClient o where o.id = :id") Optional<CommandeClient> lockById(@Param("id") Long id); }
