
package com.example.pizza_backend.repository;

import com.example.pizza_backend.model.Pizza;
import org.springframework.data.jpa.repository.JpaRepository;

// JpaRepository provides the standard create, read, update, and delete methods.
public interface PizzaRepository extends JpaRepository<Pizza, Long> {
}
