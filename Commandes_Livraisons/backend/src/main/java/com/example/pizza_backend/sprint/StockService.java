package com.example.pizza_backend.sprint;

import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;
import com.example.pizza_backend.repository.PizzaRepository;
import static com.example.pizza_backend.sprint.Inputs.bad;
import com.example.pizza_backend.sprint.model.CommandeClient;
import com.example.pizza_backend.sprint.model.LigneCommande;
import com.example.pizza_backend.sprint.model.OptionPizza;
import com.example.pizza_backend.sprint.repo.OptionPizzaRepository;

@Service
public class StockService {
    private final OptionPizzaRepository options;
    private final PizzaRepository pizzas;

    public StockService(
            OptionPizzaRepository options,
            PizzaRepository pizzas) {
        this.options = options;
        this.pizzas = pizzas;
    }

    // Vérifier la disponibilité d'une option
    public static boolean disponible(OptionPizza o) {
        return o.available
                && (o.stockQuantity == null
                    || o.stockQuantity > 0);
    }

    // Verrouiller le stock
    public List<OptionPizza> lockOptions() {
        return options.lockAll();
    }

    // Réserver les ingrédients d'une commande
    public void reserve(
            CommandeClient order,
            List<LigneCommande> lines,
            List<OptionPizza> all) {

        // Identifiant de l'ingrédient et quantité nécessaire
        Map<Long, Integer> needs = new HashMap<>();

        // Calculer les besoins de chaque pizza
        for (LigneCommande l : lines) {
            add(all, needs, "TAILLE", l.taille, l.quantite);
            add(all, needs, "PATE", l.pate, l.quantite);
            add(all, needs, "SAUCE", l.sauce, l.quantite);

            // Récupérer les garnitures sans doublons
            Set<String> garnitures = new LinkedHashSet<>(
                Arrays.asList(l.garnitures.split(",")));
            for (String g : garnitures) {
                if (!g.isBlank()) {
                    add(
                        all, needs, "GARNITURE",
                        g.trim(), l.quantite);
                }
            }

            // Récupérer la recette de base
            String recipe = pizzas.findById(l.pizzaId)
                    .orElseThrow(Inputs::missing)
                    .getIngredientsStock();
            if (recipe == null || recipe.isBlank()) {
                recipe = "Farine";
            }

            // Ajouter les matières premières nécessaires
            for (String ingredient : recipe.split(",")) {
                if (!ingredient.isBlank()) {
                    add(
                        all, needs, "MATIERE",
                        ingredient.trim(), l.quantite);
                }
            }
        }

        // Vérifier et diminuer le stock
        for (OptionPizza o : all) {
            int quantity = needs.getOrDefault(o.id, 0);
            if (quantity == 0 || o.stockQuantity == null) {
                continue;
            }
            if (o.stockQuantity < quantity) {
                throw bad("Stock insuffisant : " + o.name);
            }

            // Déduire la quantité du stock
            o.stockQuantity = o.stockQuantity - quantity;

            // Mémoriser la quantité réservée
            order.stockReserve.put(o.id, quantity);

            // Enregistrer le nouveau stock
            options.save(o);
        }
    }

    // Ajouter un ingrédient aux besoins
    private void add(
            List<OptionPizza> all,
            Map<Long, Integer> needs,
            String type,
            String name,
            int quantity) {
        for (OptionPizza option : all) {
            if (option.type.equals(type) && option.name.equals(name)
                    && disponible(option)) {
                if (option.stockQuantity != null) {
                    int previous = needs.getOrDefault(option.id, 0);
                    needs.put(option.id, previous + quantity);
                }
                return;
            }
        }
        throw bad("Stock ou option indisponible : " + name);
    }

    // Restituer le stock après annulation ou refus
    public void restore(CommandeClient order) {
        if (order.stockReserve.isEmpty()) {
            return;
        }
        List<OptionPizza> all = options.lockAll();
        for (OptionPizza o : all) {
            if (order.stockReserve.containsKey(o.id)
                    && o.stockQuantity != null) {
                int quantity = order.stockReserve.get(o.id);
                o.stockQuantity = o.stockQuantity + quantity;
                options.save(o);
            }
        }

        // Supprimer les anciennes réservations
        order.stockReserve.clear();
    }
}
