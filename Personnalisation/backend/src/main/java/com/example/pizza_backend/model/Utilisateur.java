package com.example.pizza_backend.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

@Entity
public class Utilisateur {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nom;
    private String prenom = "";
    private String ville = "";
    private String etat = "";
    public String getPrenom(){return prenom;}
    public void setPrenom(String v){prenom=v;}
    public String getVille(){return ville;}
    public void setVille(String v){ville=v;}
    public String getEtat(){return etat;}
    public void setEtat(String v){etat=v;}

    @jakarta.persistence.Column(unique=true)
    private String email;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String password;

    private String role;
    private String telephone = "";
    private String adresse = "";
    @jakarta.persistence.Column(nullable=false, columnDefinition="boolean default true")
    private boolean active = true;
    @jakarta.persistence.Column(nullable=false, columnDefinition="boolean default false")
    private boolean disponible = false;
    public String getTelephone(){return telephone;}
    public void setTelephone(String v){telephone=v;}
    public String getAdresse(){return adresse;}
    public void setAdresse(String v){adresse=v;}
    public boolean isActive(){return active;}
    public void setActive(boolean v){active=v;}
    public boolean isDisponible(){return disponible;}
    public void setDisponible(boolean v){disponible=v;}

    public Utilisateur() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }
}