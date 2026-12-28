package com.example.pizza_backend.sprint.repo;
import com.example.pizza_backend.sprint.model.LigneCommande;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface LigneCommandeRepository extends JpaRepository<LigneCommande,Long> { List<LigneCommande> findByOrderId(Long id); }
