package com.example.pizza_backend.sprint;

import java.nio.charset.StandardCharsets;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import com.example.pizza_backend.model.Pizza;
import com.example.pizza_backend.model.Utilisateur;
import com.example.pizza_backend.repository.PizzaRepository;
import static com.example.pizza_backend.sprint.Inputs.bad;
import static com.example.pizza_backend.sprint.Inputs.bool;
import static com.example.pizza_backend.sprint.Inputs.choice;
import static com.example.pizza_backend.sprint.Inputs.money;
import static com.example.pizza_backend.sprint.Inputs.required;
import static com.example.pizza_backend.sprint.Inputs.text;
import com.example.pizza_backend.sprint.model.OptionPizza;
import com.example.pizza_backend.sprint.model.Restaurant;
import com.example.pizza_backend.sprint.repo.OptionPizzaRepository;
import com.example.pizza_backend.sprint.repo.RestaurantRepository;

@RestController
@RequestMapping("/api/sprint2")
public class AuthMenuController {
    final SprintAuth auth;
    final PizzaRepository pizzas;
    final OptionPizzaRepository options;
    final RestaurantRepository restaurant;

    public AuthMenuController(
            SprintAuth auth,
            PizzaRepository pizzas,
            OptionPizzaRepository options,
            RestaurantRepository restaurant) {
        this.auth = auth;
        this.pizzas = pizzas;
        this.options = options;
        this.restaurant = restaurant;
    }

    // Inscription
    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Object register(@RequestBody Map<String, Object> m) {
        Registration data = Registration.from(m);
        if (auth.users.existsByEmail(data.email())) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT, "Email déjà utilisé.");
        }
        Utilisateur u = new Utilisateur();
        u.setPrenom(data.prenom());
        u.setNom(data.nom());
        u.setEmail(data.email());
        u.setAdresse(data.adresse());
        u.setVille(data.ville());
        u.setEtat(data.etat());
        u.setTelephone(data.telephone());
        u.setPassword(auth.passwords.encode(data.password()));
        u.setRole(data.role());
        u.setActive(data.role().equals("USER"));
        try {
            return auth.view(auth.users.saveAndFlush(u));
        } catch (DataIntegrityViolationException e) {
            if (auth.users.existsByEmail(data.email())) {
                throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Email déjà utilisé.");
            }
            throw e;
        }
    }

    // Connexion
    @PostMapping("/auth/login")
    public Object login(@RequestBody Map<String, Object> m) {
        String email = Registration
                .field(m, "email", "Email", 254)
                .toLowerCase(Locale.ROOT);
        Object raw = m.get("password");
        if (!(raw instanceof String pass)
                || pass.isBlank()
                || pass.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw invalidLogin();
        }
        Utilisateur u = auth.users.findByEmail(email)
                .orElseThrow(this::invalidLogin);
        if (u.getPassword() == null
                || !u.getPassword().startsWith("$2")
                || !auth.passwords.matches(pass, u.getPassword())) {
            throw invalidLogin();
        }
        if (!u.isActive()) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Compte en attente ou désactivé.");
        }
        return Map.of(
            "token", auth.issue(u),
            "user", auth.view(u));
    }

    private ResponseStatusException invalidLogin() {
        return new ResponseStatusException(
            HttpStatus.UNAUTHORIZED,
            "Identifiants invalides.");
    }

    // Déconnexion
    @PostMapping("/auth/logout")
    public void logout(
            @RequestHeader(value = "Authorization", required = false) String h) {
        auth.logout(h);
    }

    // Profil
    @GetMapping("/me")
    public Object me(
            @RequestHeader(value = "Authorization", required = false) String h) {
        return auth.view(auth.require(h));
    }

    // Informations du restaurant
    @GetMapping("/restaurant")
    public Object info() {
        List<Restaurant> restaurants = restaurant.findAll();
        Restaurant r = new Restaurant();
        if (!restaurants.isEmpty()) {
            r = restaurants.get(0);
        }
        if (r.id == null) {
            r.name = "Pizza Pete's";
            r.adresse = "À renseigner";
            r.telephone = "À renseigner";
            r.ouverture = "10:00";
            r.ferme = false;
        }
        if (r.ouverture == null) {
            r.ouverture = "10:00";
        }
        if (r.ferme == null) {
            r.ferme = false;
        }
        r.horaires = r.ouverture + " – "
                + LocalTime.parse(r.ouverture).plusHours(12);
        return r;
    }

    // Menu client
    @GetMapping("/pizzas")
    public Object menu() {
        List<Pizza> menu = new ArrayList<>();
        for (Pizza pizza : pizzas.findAll()) {
            if (pizza.isAvailable()) {
                menu.add(pizza);
            }
        }
        return menu;
    }

    // Options disponibles
    @GetMapping("/options")
    public Object options() {
        List<OptionPizza> available = new ArrayList<>();
        for (OptionPizza option : options.findAll()) {
            if (!"MATIERE".equals(option.type) && StockService.disponible(option)) {
                available.add(option);
            }
        }
        return available;
    }

    // Catalogue administrateur
    @GetMapping("/admin/pizzas")
    public Object all(
            @RequestHeader(value = "Authorization", required = false) String h) {
        auth.require(h, "ADMIN");
        return pizzas.findAll();
    }

    // Ajouter une pizza
    @PostMapping("/admin/pizzas")
    public Object add(
            @RequestHeader(value = "Authorization", required = false) String h,
            @RequestBody Map<String, Object> m) {
        auth.require(h, "ADMIN");
        return savePizza(new Pizza(), m);
    }

    // Modifier une pizza
    @PutMapping("/admin/pizzas/{id}")
    public Object edit(
            @RequestHeader(value = "Authorization", required = false) String h,
            @PathVariable Long id,
            @RequestBody Map<String, Object> m) {
        auth.require(h, "ADMIN");
        Pizza p = pizzas.findById(id)
                .orElseThrow(Inputs::missing);
        return savePizza(p, m);
    }

    // Désactiver une pizza
    @DeleteMapping("/admin/pizzas/{id}")
    public void remove(
            @RequestHeader(value = "Authorization", required = false) String h,
            @PathVariable Long id) {
        auth.require(h, "ADMIN");
        Pizza p = pizzas.findById(id)
                .orElseThrow(Inputs::missing);
        p.setAvailable(false);
        pizzas.save(p);
    }

    // Traitement commun : ajouter ou modifier une pizza
    private Pizza savePizza(Pizza p, Map<String, Object> m) {
        p.setName(required(m, "name"));
        p.setCategory(required(m, "category"));
        p.setDescription(text(m, "description"));
        p.setBasePrice(money(m, "basePrice"));
        p.setImageUrl(text(m, "imageUrl"));
        if (m.containsKey("ingredientsStock")) {
            String recipe = text(m, "ingredientsStock");
            if (recipe.length() > 255) {
                throw bad("Recette trop longue");
            }
            for (String name : recipe.split(",")) {
                if (name.isBlank()) {
                    continue;
                }
                boolean exists = false;
                for (OptionPizza option : options.findByType("MATIERE")) {
                    if (option.name.equals(name.trim())) {
                        exists = true;
                        break;
                    }
                }
                if (!exists) {
                    throw bad("Matière inconnue : " + name);
                }
            }
            p.setIngredientsStock(recipe);
        }
        p.setAvailable(
            !m.containsKey("available") || bool(m, "available"));
        p.setCustomizable(
            !m.containsKey("customizable")
            || bool(m, "customizable"));
        return pizzas.save(p);
    }

    // Consulter toutes les options
    @GetMapping("/admin/options")
    public Object allOptions(
            @RequestHeader(value = "Authorization", required = false) String h) {
        auth.require(h, "ADMIN");
        return options.findAll();
    }

    // Ajouter une option
    @PostMapping("/admin/options")
    public Object addOption(
            @RequestHeader(value = "Authorization", required = false) String h,
            @RequestBody Map<String, Object> m) {
        auth.require(h, "ADMIN");
        return saveOption(new OptionPizza(), m);
    }

    // Modifier une option
    @PutMapping("/admin/options/{id}")
    @Transactional
    public Object editOption(
            @RequestHeader(value = "Authorization", required = false) String h,
            @PathVariable Long id,
            @RequestBody Map<String, Object> m) {
        auth.require(h, "ADMIN");

        // Conserver le verrou pour protéger le stock pendant la modification.
        for (OptionPizza option : options.lockAll()) {
            if (option.id.equals(id)) {
                return saveOption(option, m);
            }
        }
        throw Inputs.missing();
    }

    // Traitement commun : ajouter ou modifier une option
    private Object saveOption(
            OptionPizza o, Map<String, Object> m) {
        o.type = choice(m, "type",
            "TAILLE", "PATE", "SAUCE", "GARNITURE", "MATIERE");
        o.name = required(m, "name");
        if (o.name.contains(",")) {
            throw bad("Le nom ne doit pas contenir de virgule");
        }
        o.price = money(m, "price");
        o.available = !m.containsKey("available")
                || bool(m, "available");
        if (m.containsKey("stockQuantity")) {
            try {
                if ("TAILLE".equals(o.type)) {
                    o.stockQuantity = null;
                } else {
                    o.stockQuantity = Integer.valueOf(
                        required(m, "stockQuantity"));
                    if (o.stockQuantity < 0
                            || o.stockQuantity > 1000000) {
                        throw bad("Stock invalide");
                    }
                }
            } catch (NumberFormatException e) {
                throw bad("Stock entier requis");
            }
        } else if (o.stockQuantity == null
                && !"TAILLE".equals(o.type)) {
            o.stockQuantity = 100;
        }
        return options.save(o);
    }
}
