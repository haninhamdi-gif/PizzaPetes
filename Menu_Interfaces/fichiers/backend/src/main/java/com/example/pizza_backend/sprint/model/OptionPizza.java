package com.example.pizza_backend.sprint.model;
import jakarta.persistence.*;
@Entity
@Table(name="options_pizza")
public class OptionPizza {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 public String type;
 public String name;
 public java.math.BigDecimal price;
 public boolean available;
 // Stock en portions; null signifie non suivi (ex. taille).
 public Integer stockQuantity;
}
