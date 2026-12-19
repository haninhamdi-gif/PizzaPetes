package com.example.pizza_backend.sprint;

import com.example.pizza_backend.model.Pizza;
import com.example.pizza_backend.repository.PizzaRepository;
import com.example.pizza_backend.sprint.model.LigneCommande;
import com.example.pizza_backend.sprint.model.OptionPizza;
import com.example.pizza_backend.sprint.repo.OptionPizzaRepository;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.stereotype.Service;
import static com.example.pizza_backend.sprint.Inputs.*;

@Service
public class PizzaPricingService {
    final PizzaRepository pizzas;
    final OptionPizzaRepository options;

    public PizzaPricingService(PizzaRepository p, OptionPizzaRepository o) {
        pizzas = p;
        options = o;
    }

    public LigneCommande line(Map<String, ?> m) {
        Pizza pizza = pizzas.findById(id(m, "pizzaId")).orElseThrow(Inputs::missing);
        if (!pizza.isAvailable() || pizza.getBasePrice() == null) {
            throw bad("Pizza indisponible");
        }

        // Construire une ligne à partir des informations envoyées par le client.
        LigneCommande line = new LigneCommande();
        line.pizzaId = pizza.getId();
        line.name = pizza.getName();
        line.taille = required(m, "taille");
        line.pate = required(m, "pate");
        line.sauce = required(m, "sauce");
        line.garnitures = text(m, "garnitures");
        try {
            line.quantite = Integer.parseInt(required(m, "quantite"));
        } catch (NumberFormatException e) {
            throw bad("Quantité invalide");
        }
        if (line.quantite < 1 || line.quantite > 20) {
            throw bad("Quantité de 1 à 20");
        }

        // Le prix vient des données de PostgreSQL, jamais du prix envoyé par le client.
        BigDecimal price = pizza.getBasePrice();
        price = price.add(option("TAILLE", line.taille));
        price = price.add(option("PATE", line.pate));
        price = price.add(option("SAUCE", line.sauce));
        if (!line.garnitures.isBlank()) {
            if (!pizza.isCustomizable()) {
                throw bad("Pizza non personnalisable");
            }

            // Le Set évite de compter deux fois une garniture identique.
            Set<String> garnitures = new LinkedHashSet<>(Arrays.asList(line.garnitures.split(",")));
            for (String garniture : garnitures) {
                price = price.add(option("GARNITURE", garniture.trim()));
            }
        }
        line.unitPrice = price.setScale(2, RoundingMode.HALF_UP);
        return line;
    }

    private BigDecimal option(String type, String name) {
        for (OptionPizza option : options.findByType(type)) {
            if (StockService.disponible(option) && option.name.equals(name)) {
                return option.price;
            }
        }
        throw bad("Option indisponible : " + name);
    }
}
