package com.example.pizza_backend.sprint.model;
import jakarta.persistence.*;
@Entity @Table(name="commandes_favorites",uniqueConstraints=@UniqueConstraint(columnNames={"client_id","order_id"}))
public class CommandeFavorite {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @Column(name="client_id") public Long clientId;
 @Column(name="order_id") public Long orderId;
}
