package com.example.pizza_backend.sprint;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

final class Inputs {

    // Erreur 400 : données invalides
    static ResponseStatusException bad(String message) {
        return new ResponseStatusException(
            HttpStatus.BAD_REQUEST, message);
    }

    // Erreur 404 : élément introuvable
    static ResponseStatusException missing() {
        return new ResponseStatusException(
            HttpStatus.NOT_FOUND, "Introuvable");
    }

    // Récupérer une chaîne de caractères
    static String text(Map<String, ?> m, String k) {
        Object value = m.get(k);
        if (value == null) {
            return "";
        }
        return value.toString().trim();
    }

    // Vérifier un champ obligatoire
    static String required(Map<String, ?> m, String k) {
        String value = text(m, k);
        if (value.isBlank() || value.length() > 1000) {
            throw bad(k + " requis (max 1000 caractères)");
        }
        return value;
    }

    // Convertir un identifiant en Long
    static Long id(Map<String, ?> m, String k) {
        try {
            return Long.valueOf(required(m, k));
        } catch (NumberFormatException e) {
            throw bad(k + " invalide");
        }
    }

    // Vérifier et convertir un prix
    static BigDecimal money(Map<String, ?> m, String k) {
        try {
            BigDecimal price = new BigDecimal(required(m, k));
            if (price.signum() < 0
                    || price.compareTo(new BigDecimal("10000")) > 0) {
                throw bad(k + " invalide");
            }
            return price.setScale(2, RoundingMode.HALF_UP);
        } catch (NumberFormatException e) {
            throw bad(k + " invalide");
        }
    }

    // Vérifier un choix autorisé
    static String choice(
            Map<String, ?> m, String k, String... choices) {
        String value = required(m, k);
        for (String choice : choices) {
            if (value.equals(choice)) {
                return value;
            }
        }
        throw bad(k + " invalide");
    }

    // Convertir une valeur en boolean
    static boolean bool(Map<String, ?> m, String k) {
        return Boolean.parseBoolean(required(m, k));
    }

    // Vérifier une autorisation
    static void own(boolean ok) {
        if (!ok) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN, "Accès refusé");
        }
    }
}
