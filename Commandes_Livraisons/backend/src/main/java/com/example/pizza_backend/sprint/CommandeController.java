package com.example.pizza_backend.sprint;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import com.example.pizza_backend.model.Utilisateur;
import static com.example.pizza_backend.sprint.Inputs.bad;
import static com.example.pizza_backend.sprint.Inputs.choice;
import static com.example.pizza_backend.sprint.Inputs.own;
import static com.example.pizza_backend.sprint.Inputs.required;
import static com.example.pizza_backend.sprint.Inputs.text;
import com.example.pizza_backend.sprint.model.CommandeClient;
import com.example.pizza_backend.sprint.model.LigneCommande;
import com.example.pizza_backend.sprint.model.Livraison;
import com.example.pizza_backend.sprint.model.OptionPizza;
import com.example.pizza_backend.sprint.model.Restaurant;
import com.example.pizza_backend.sprint.repo.CommandeClientRepository;
import com.example.pizza_backend.sprint.repo.LigneCommandeRepository;
import com.example.pizza_backend.sprint.repo.LivraisonRepository;
import com.example.pizza_backend.sprint.repo.RestaurantRepository;

@RestController
@RequestMapping("/api/sprint2")
public class CommandeController {
    final AuthService auth;
    final PrixService pricing;
    final CommandeClientRepository orders;
    final LigneCommandeRepository lines;
    final LivraisonRepository deliveries;
    final StockService stock;
    final RestaurantRepository restaurants;

    public CommandeController(
            AuthService auth,
            PrixService pricing,
            CommandeClientRepository orders,
            LigneCommandeRepository lines,
            LivraisonRepository deliveries,
            StockService stock,
            RestaurantRepository restaurants) {
        this.auth = auth;
        this.pricing = pricing;
        this.orders = orders;
        this.lines = lines;
        this.deliveries = deliveries;
        this.stock = stock;
        this.restaurants = restaurants;
    }

    // Préparer les informations d'une commande
    public Map<String, Object> view(CommandeClient o) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", o.id);
        m.put("clientId", o.clientId);
        m.put("clientName", o.clientName);
        m.put("telephone", o.telephone);
        m.put("adresse", o.adresse);
        m.put("mode", o.mode);
        m.put("paiement", o.paiement);
        m.put("status", o.status);
        m.put("total", o.total);
        m.put("createdAt", o.createdAt);
        m.put("consignes", o.consignes);
        m.put("heureSouhaitee", o.heureSouhaitee);
        m.put("motifRefus", o.motifRefus);
        m.put("items", lines.findByOrderId(o.id));
        Optional<Livraison> livraison =
                deliveries.findByOrderId(o.id);
        if (livraison.isPresent()) {
            Livraison d = livraison.get();
            m.put("estimatedMinutes", d.estimatedMinutes);
            m.put("estimatedArrival", d.estimatedArrival);
        }
        return m;
    }

    // Passer une commande
    @PostMapping("/orders")
    @Transactional
    @ResponseStatus(HttpStatus.CREATED)
    public Object order(
            @RequestHeader(value = "Authorization", required = false) String h,
            @RequestBody Map<String, Object> m) {

        // 1. Vérifier le client
        Utilisateur u = auth.require(h, "USER");
        auth.users.lockById(u.getId())
                .orElseThrow(Inputs::missing);

        // 2. Éviter les commandes en double
        String key = required(m, "requestKey");
        if (key.length() > 100) {
            throw bad("Clé de commande invalide");
        }
        String hash = calculateHash(m);
        Optional<CommandeClient> previous =
                orders.findFirstByClientIdAndRequestKey(
                    u.getId(), key);
        if (previous.isPresent()) {
            CommandeClient existing = previous.get();
            if (!hash.equals(existing.requestHash)) {
                throw bad(
                    "Clé déjà utilisée pour une autre commande");
            }
            return view(existing);
        }

        // 3. Vérifier l'ouverture du restaurant
        List<Restaurant> restaurantList = restaurants.findAll();
        Restaurant r = new Restaurant();
        if (!restaurantList.isEmpty()) {
            r = restaurantList.get(0);
        }
        if (!r.isOuvert()) {
            throw bad(
                "Restaurant fermé : commandes pendant les 12 heures d'ouverture uniquement.");
        }

        // 4. Verrouiller le stock
        List<OptionPizza> lockedStock = stock.lockOptions();

        // 5. Vérifier les articles du panier
        List<LigneCommande> checked = checkItems(m);

        // 6. Créer la commande
        CommandeClient o = new CommandeClient();
        o.clientId = u.getId();
        o.clientName = u.getNom();
        o.telephone = required(m, "telephone");
        o.mode = choice(m, "mode", "LIVRAISON", "EMPORTER");
        o.paiement = choice(
            m, "paiement", "ESPECES", "CARTE_A_RECEPTION");
        if (o.mode.equals("LIVRAISON")) {
            o.adresse = required(m, "adresse");
            o.consignes = text(m, "consignes");
            o.heureSouhaitee = text(m, "heureSouhaitee");
        } else {
            o.adresse = "";
            o.consignes = "";
            o.heureSouhaitee = "";
        }
        if (o.consignes.length() > 1000) {
            throw bad("Consignes trop longues");
        }
        checkDeliveryTime(o.heureSouhaitee, r);

        // 7. Réserver les ingrédients
        o.requestKey = key;
        o.requestHash = hash;
        stock.reserve(o, checked, lockedStock);

        // 8. Calculer le montant total
        o.total = calculateTotal(checked);
        o.status = "EN_ATTENTE";
        o.createdAt = Instant.now();

        // 9. Enregistrer la commande
        orders.save(o);

        // 10. Enregistrer ses articles
        for (LigneCommande l : checked) {
            l.orderId = o.id;
            lines.save(l);
        }
        return view(o);
    }

    // Annuler une commande
    @PutMapping("/orders/{id}/cancel")
    @Transactional
    public Object cancel(
            @RequestHeader(value = "Authorization", required = false) String h,
            @PathVariable Long id) {
        Utilisateur u = auth.require(h, "USER");
        CommandeClient o = orders.lockById(id)
                .orElseThrow(Inputs::missing);
        own(Objects.equals(o.clientId, u.getId()));
        if (!Set.of("EN_ATTENTE", "ACCEPTEE")
                .contains(o.status)) {
            throw bad(
                "Annulation possible avant la préparation seulement");
        }
        stock.restore(o);
        o.status = "ANNULEE";
        orders.save(o);
        return view(o);
    }

    // Consulter les commandes du client
    @GetMapping("/orders")
    public Object mine(
            @RequestHeader(value = "Authorization", required = false) String h) {
        Utilisateur u = auth.require(h, "USER");
        List<Map<String, Object>> result = new ArrayList<>();
        for (CommandeClient order : orders.findByClientIdOrderByIdDesc(u.getId())) {
            result.add(view(order));
        }
        return result;
    }

    // Consulter une commande précise
    @GetMapping("/orders/{id}")
    public Object one(
            @RequestHeader(value = "Authorization", required = false) String h,
            @PathVariable Long id) {
        Utilisateur u = auth.require(h, "USER");
        CommandeClient o = orders.findById(id)
                .orElseThrow(Inputs::missing);
        own(Objects.equals(o.clientId, u.getId()));
        return view(o);
    }

    // Consulter les commandes côté administrateur
    @GetMapping("/admin/orders")
    public Object all(
            @RequestHeader(value = "Authorization", required = false) String h,
            @RequestParam(required = false) String status) {
        auth.require(h, "ADMIN");
        List<Map<String, Object>> result = new ArrayList<>();
        for (CommandeClient order : orders.findAll()) {
            if (status == null || status.isBlank() || status.equals(order.status)) {
                result.add(view(order));
            }
        }
        return result;
    }

    // Vérifier les articles du panier
    private List<LigneCommande> checkItems(Map<String, Object> m) {
        Object raw = m.get("items");
        if (!(raw instanceof List<?> list)
                || list.isEmpty()
                || list.size() > 50) {
            throw bad("Panier vide ou trop grand");
        }
        List<LigneCommande> checked = new ArrayList<>();
        for (Object x : list) {
            if (!(x instanceof Map<?, ?>)) {
                throw bad("Article invalide");
            }

            @SuppressWarnings("unchecked")
            Map<String, Object> item = (Map<String, Object>) x;
            checked.add(pricing.line(item));
        }
        return checked;
    }

    // Calculer le montant total
    private BigDecimal calculateTotal(
            List<LigneCommande> items) {
        BigDecimal total = BigDecimal.ZERO;
        for (LigneCommande l : items) {
            total = total.add(l.getTotal());
        }
        return total;
    }

    // Vérifier l'heure souhaitée
    private void checkDeliveryTime(
            String heure, Restaurant r) {
        if (heure.isBlank()) {
            return;
        }
        try {
            LocalDateTime wanted = LocalDateTime.parse(heure);
            LocalDateTime now =
                    LocalDateTime.now(ZoneId.of("Africa/Tunis"));
            if (wanted.isBefore(now)
                    || wanted.isAfter(now.plusHours(24))
                    || !r.ouvertA(wanted.toLocalTime())) {
                throw bad(
                    "Heure souhaitée : dans les prochaines 24 h et pendant l'ouverture");
            }
        } catch (DateTimeParseException e) {
            throw bad("Date souhaitée invalide (AAAA-MM-JJTHH:mm)");
        }
    }

    // Calculer une empreinte de la demande
    private String calculateHash(Map<String, Object> m) {
        try {
            String data = new TreeMap<>(m).toString();
            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(
                data.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
