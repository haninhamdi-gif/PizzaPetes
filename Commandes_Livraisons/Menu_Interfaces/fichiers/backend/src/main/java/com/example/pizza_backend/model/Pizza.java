package com.example.pizza_backend.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;

// Each Pizza instance is stored as one row in the PostgreSQL pizzas table.
@Entity
@Table(name = "pizzas")
public class Pizza {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String category;

    private String description;
    private BigDecimal basePrice;
    private String imageUrl;
    private boolean customizable;
    private String ingredientsStock;
    public String getIngredientsStock(){return ingredientsStock;}
    public void setIngredientsStock(String value){ingredientsStock=value;}

    @Column(nullable = false, columnDefinition = "boolean default true")
    private boolean available = true;

    public Pizza() {
    }

    public Pizza(
            String name,
            String category,
            String description,
            BigDecimal basePrice,
            String imageUrl,
            boolean customizable) {
        this.name = name;
        this.category = category;
        this.description = description;
        this.basePrice = basePrice;
        this.imageUrl = imageUrl;
        this.customizable = customizable;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getBasePrice() {
        return basePrice;
    }

    public void setBasePrice(BigDecimal basePrice) {
        this.basePrice = basePrice;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public boolean isCustomizable() {
        return customizable;
    }

    public void setCustomizable(boolean customizable) {
        this.customizable = customizable;
    }

    public boolean isAvailable() {
        return available;
    }

    public void setAvailable(boolean available) {
        this.available = available;
    }
}
