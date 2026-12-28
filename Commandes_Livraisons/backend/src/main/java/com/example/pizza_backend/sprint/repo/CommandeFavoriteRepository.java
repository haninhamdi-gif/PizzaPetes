package com.example.pizza_backend.sprint.repo;
import com.example.pizza_backend.sprint.model.CommandeFavorite;
import java.util.*;import org.springframework.data.jpa.repository.JpaRepository;
public interface CommandeFavoriteRepository extends JpaRepository<CommandeFavorite,Long>{List<CommandeFavorite> findByClientId(Long id);Optional<CommandeFavorite> findByClientIdAndOrderId(Long clientId,Long orderId);}
