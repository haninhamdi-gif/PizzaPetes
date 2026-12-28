package com.example.pizza_backend.sprint.repo;
import com.example.pizza_backend.sprint.model.Favori;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface FavoriRepository extends JpaRepository<Favori,Long> { List<Favori> findByClientId(Long id); }
