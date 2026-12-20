package com.example.pizza_backend.sprint.model;
import jakarta.persistence.*;
@Entity
@Table(name="signalements")
public class Signalement {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 public Long authorId;
 public Long orderId;
  @Column(length=2000) public String message;
 public String status;
  @Column(length=2000) public String reponse;
}
