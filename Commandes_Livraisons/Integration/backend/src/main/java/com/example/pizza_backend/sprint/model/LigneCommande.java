package com.example.pizza_backend.sprint.model;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
@Entity
@Table(name="lignes_commande")
public class LigneCommande {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 public Long orderId;
 public Long pizzaId;
 public String name;
 public String taille;
 public String pate;
 public String sauce;
  @Column(length=2000) public String garnitures;
 public int quantite;
 public java.math.BigDecimal unitPrice;
 @Transient
public java.math.BigDecimal getTotal() {
    if (unitPrice == null) return java.math.BigDecimal.ZERO;

    return unitPrice.multiply(
        java.math.BigDecimal.valueOf(quantite)
    );
}
}
