package com.example.pizza_backend.sprint.repo;
import com.example.pizza_backend.sprint.model.Signalement;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface SignalementRepository extends JpaRepository<Signalement,Long> { List<Signalement> findByAuthorId(Long id); }
