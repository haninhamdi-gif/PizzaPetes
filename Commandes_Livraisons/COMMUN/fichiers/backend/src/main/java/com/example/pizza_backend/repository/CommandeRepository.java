package com.example.pizza_backend.repository;

import com.example.pizza_backend.model.Commande;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommandeRepository extends JpaRepository<Commande, Long> {
}
