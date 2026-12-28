package com.example.pizza_backend.sprint.repo;
import com.example.pizza_backend.sprint.model.OptionPizza;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface OptionPizzaRepository extends JpaRepository<OptionPizza,Long> { List<OptionPizza> findByType(String type);
 @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
 @org.springframework.data.jpa.repository.Query("select o from OptionPizza o order by o.id") List<OptionPizza> lockAll(); }
