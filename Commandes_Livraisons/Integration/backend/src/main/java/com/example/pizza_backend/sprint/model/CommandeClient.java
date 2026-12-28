package com.example.pizza_backend.sprint.model;
import jakarta.persistence.*;
@Entity
@Table(name="commandes_client")
public class CommandeClient {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 public Long clientId;
 public String clientName;
 public String telephone;
 public String adresse;
 public String mode;
 public String paiement;
 public String status;
 public java.math.BigDecimal total;
 public java.time.Instant createdAt;
 @Column(length=1000) public String consignes;
 public String heureSouhaitee;
 @Column(length=1000) public String motifRefus;
 public String requestKey;
 @Column(length=64) public String requestHash;
 @ElementCollection(fetch=FetchType.EAGER)
 @CollectionTable(name="commande_stock",joinColumns=@JoinColumn(name="commande_id"))
 @MapKeyColumn(name="option_id") @Column(name="quantite")
 public java.util.Map<Long,Integer> stockReserve = new java.util.HashMap<>();
}
