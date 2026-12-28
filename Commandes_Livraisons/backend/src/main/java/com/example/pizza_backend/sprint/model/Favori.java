package com.example.pizza_backend.sprint.model;
import jakarta.persistence.*;
@Entity
@Table(name="favoris")
public class Favori {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 public Long clientId;
 public Long pizzaId;
 public String taille;
 public String pate;
 public String sauce;
  @Column(length=2000) public String garnitures;
 public int quantite;
}
