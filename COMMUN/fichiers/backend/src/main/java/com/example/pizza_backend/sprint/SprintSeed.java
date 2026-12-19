package com.example.pizza_backend.sprint;

import com.example.pizza_backend.sprint.model.OptionPizza;
import com.example.pizza_backend.sprint.repo.OptionPizzaRepository;
import java.math.BigDecimal;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SprintSeed {

    // Initialise les tailles, pâtes, sauces, garnitures et matières premières.
    @Bean
    CommandLineRunner seedOptions(OptionPizzaRepository r) {
        return args -> {
            String[][] rows = {
                {"TAILLE", "Small", "0"},
                {"TAILLE", "Medium", "3"},
                {"TAILLE", "Large", "6"},
                {"PATE", "Classique", "0"},
                {"PATE", "Fine", "0"},
                {"PATE", "Epaisse", "2"},
                {"SAUCE", "Tomate", "0"},
                {"SAUCE", "Creme", "1"},
                {"GARNITURE", "Mozzarella", "2"},
                {"GARNITURE", "Champignons", "1.5"},
                {"GARNITURE", "Thon", "3"},
                {"GARNITURE", "Olives", "1"},
                {"GARNITURE", "Harissa", "0.5"},
                {"MATIERE", "Farine", "0"},
                {"MATIERE", "Mozzarella de base", "0"},
                {"MATIERE", "Tomate de base", "0"}
            };
            for (String[] row : rows) {
                OptionPizza option = null;

                // Rechercher l'option existante pour conserver les données de l'administrateur.
                for (OptionPizza existing : r.findByType(row[0])) {
                    if (existing.name.equals(row[1])) {
                        option = existing;
                        break;
                    }
                }
                if (option == null) {
                    option = new OptionPizza();
                    option.type = row[0];
                    option.name = row[1];
                    option.price = new BigDecimal(row[2]);
                    option.available = true;
                }
                if (!row[0].equals("TAILLE") && option.stockQuantity == null) {
                    option.stockQuantity = 100;
                }
                r.save(option);
            }

            // Initialiser le stock des autres options existantes.
            for (OptionPizza option : r.findAll()) {
                if (!"TAILLE".equals(option.type) && option.stockQuantity == null) {
                    option.stockQuantity = 100;
                    r.save(option);
                }
            }
            System.out.println("Catalogue options : " + r.count()
                + " options et matieres disponibles en base (total).");
        };
    }
}
