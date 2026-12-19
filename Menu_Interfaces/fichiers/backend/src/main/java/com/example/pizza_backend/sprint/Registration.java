package com.example.pizza_backend.sprint;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

record Registration(
        String prenom,
        String nom,
        String email,
        String adresse,
        String ville,
        String etat,
        String telephone,
        String password,
        String role) {

    // Vérifier un champ obligatoire
    static String field(
            Map<String, Object> data,
            String key,
            String label,
            int max) {
        Object raw = data.get(key);
        if (!(raw instanceof String)) {
            throw Inputs.bad(label + " obligatoire.");
        }
        String value = ((String) raw).trim();
        if (value.isBlank()) {
            throw Inputs.bad(label + " obligatoire.");
        }
        if (value.length() > max) {
            throw Inputs.bad(
                label + " : maximum " + max + " caractères.");
        }
        return value;
    }

    // Vérifier le mot de passe
    static String password(
            Map<String, Object> data,
            String key) {
        Object raw = data.get(key);
        if (!(raw instanceof String)) {
            throw Inputs.bad("Mot de passe obligatoire.");
        }
        String pass = (String) raw;
        if (pass.isBlank()) {
            throw Inputs.bad("Mot de passe obligatoire.");
        }
        int length = pass.codePointCount(0, pass.length());
        int bytes = pass.getBytes(
            StandardCharsets.UTF_8
        ).length;
        if (length < 8 || bytes > 72) {
            throw Inputs.bad(
                "Le mot de passe doit contenir au moins "
                + "8 caractères et au maximum 72 octets UTF-8.");
        }
        return pass;
    }

    // Valider les informations d'inscription
    static Registration from(Map<String, Object> data) {
        String prenom = field(data, "prenom", "Prénom", 100);
        String nom = field(data, "nom", "Nom", 100);

        // Vérifier et normaliser l'email
        String email = field(data, "email", "Email", 254)
                .toLowerCase(Locale.ROOT);
        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw Inputs.bad("Adresse email invalide.");
        }
        String adresse = field(data, "adresse", "Adresse", 255);
        String ville = field(data, "ville", "Ville", 100);
        String etat = field(
            data, "etat", "État / gouvernorat", 100);

        // Vérifier le mot de passe et sa confirmation
        String pass = password(data, "password");
        if (!pass.equals(data.get("confirmPassword"))) {
            throw Inputs.bad(
                "Les mots de passe ne correspondent pas.");
        }

        // Vérifier le rôle
        String role = Objects.toString(
            data.get("role"), "USER");
        if (!Set.of("USER", "LIVREUR").contains(role)) {
            throw Inputs.bad("Rôle d'inscription invalide.");
        }

        // Vérifier le téléphone
        String phone = Inputs.text(data, "telephone");
        if (phone.length() > 30) {
            throw Inputs.bad("Téléphone trop long.");
        }

        // Retourner les informations validées
        return new Registration(
            prenom,
            nom,
            email,
            adresse,
            ville,
            etat,
            phone,
            pass,
            role);
    }
}
