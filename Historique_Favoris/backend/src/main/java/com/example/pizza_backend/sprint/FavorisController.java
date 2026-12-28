package com.example.pizza_backend.sprint;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.example.pizza_backend.model.Utilisateur;
import static com.example.pizza_backend.sprint.Inputs.id;
import static com.example.pizza_backend.sprint.Inputs.own;
import static com.example.pizza_backend.sprint.Inputs.required;
import com.example.pizza_backend.sprint.model.CommandeClient;
import com.example.pizza_backend.sprint.model.CommandeFavorite;
import com.example.pizza_backend.sprint.model.Favori;
import com.example.pizza_backend.sprint.model.LigneCommande;
import com.example.pizza_backend.sprint.model.Livraison;
import com.example.pizza_backend.sprint.model.Signalement;
import com.example.pizza_backend.sprint.repo.CommandeClientRepository;
import com.example.pizza_backend.sprint.repo.CommandeFavoriteRepository;
import com.example.pizza_backend.sprint.repo.FavoriRepository;
import com.example.pizza_backend.sprint.repo.LivraisonRepository;
import com.example.pizza_backend.sprint.repo.SignalementRepository;

@RestController
@RequestMapping("/api/sprint2")
public class FavorisController {
    final AuthService auth;
    final PrixService pricing;
    final FavoriRepository favorites;
    final SignalementRepository reports;
    final CommandeClientRepository orders;
    final LivraisonRepository deliveries;
    final CommandeFavoriteRepository orderFavorites;
    final CustomerOrderController orderViews;

    public FavorisController(
            AuthService auth,
            PrixService pricing,
            FavoriRepository favorites,
            SignalementRepository reports,
            CommandeClientRepository orders,
            LivraisonRepository deliveries,
            CommandeFavoriteRepository orderFavorites,
            CustomerOrderController orderViews) {
        this.auth = auth;
        this.pricing = pricing;
        this.favorites = favorites;
        this.reports = reports;
        this.orders = orders;
        this.deliveries = deliveries;
        this.orderFavorites = orderFavorites;
        this.orderViews = orderViews;
    }

    // Consulter les commandes favorites
    @GetMapping("/order-favorites")
    public Object orderFavorites(
            @RequestHeader(value = "Authorization", required = false) String h) {
        Utilisateur u = auth.require(h, "USER");
        List<CommandeFavorite> liste =
                orderFavorites.findByClientId(u.getId());
        List<Map<String, Object>> resultat = new ArrayList<>();
        for (CommandeFavorite f : liste) {
            CommandeClient o = orders.findById(f.orderId)
                    .orElseThrow(Inputs::missing);
            resultat.add(Map.of(
                "id", f.id,
                "order", orderViews.view(o)
            ));
        }
        return resultat;
    }

    // Ajouter une commande aux favoris
    @PostMapping("/order-favorites")
    @Transactional
    public Object saveOrderFavorite(
            @RequestHeader(value = "Authorization", required = false) String h,
            @RequestBody Map<String, Object> m) {
        Utilisateur u = auth.require(h, "USER");
        auth.users.lockById(u.getId())
                .orElseThrow(Inputs::missing);
        CommandeClient o = orders.findById(id(m, "orderId"))
                .orElseThrow(Inputs::missing);

        // Vérifier que la commande appartient au client
        own(Objects.equals(o.clientId, u.getId()));

        // Vérifier si la commande est déjà favorite
        Optional<CommandeFavorite> existing =
                orderFavorites.findByClientIdAndOrderId(
                    u.getId(), o.id);
        if (existing.isPresent()) {
            return existing.get();
        }
        CommandeFavorite f = new CommandeFavorite();
        f.clientId = u.getId();
        f.orderId = o.id;
        return orderFavorites.save(f);
    }

    // Supprimer une commande favorite
    @DeleteMapping("/order-favorites/{id}")
    public void removeOrderFavorite(
            @RequestHeader(value = "Authorization", required = false) String h,
            @PathVariable Long id) {
        Utilisateur u = auth.require(h, "USER");
        CommandeFavorite f = orderFavorites.findById(id)
                .orElseThrow(Inputs::missing);
        own(Objects.equals(f.clientId, u.getId()));
        orderFavorites.delete(f);
    }

    // Consulter les pizzas favorites
    @GetMapping("/favorites")
    public Object favorites(
            @RequestHeader(value = "Authorization", required = false) String h) {
        Utilisateur u = auth.require(h, "USER");
        return favorites.findByClientId(u.getId());
    }

    // Ajouter une pizza aux favoris
    @PostMapping("/favorites")
    public Object add(
            @RequestHeader(value = "Authorization", required = false) String h,
            @RequestBody Map<String, Object> m) {
        Utilisateur u = auth.require(h, "USER");

        // Vérifier la composition de la pizza
        LigneCommande l = pricing.line(m);
        Favori f = new Favori();
        f.clientId = u.getId();
        f.pizzaId = l.pizzaId;
        f.taille = l.taille;
        f.pate = l.pate;
        f.sauce = l.sauce;
        f.garnitures = l.garnitures;
        f.quantite = l.quantite;
        return favorites.save(f);
    }

    // Supprimer une pizza favorite
    @DeleteMapping("/favorites/{id}")
    public void delete(
            @RequestHeader(value = "Authorization", required = false) String h,
            @PathVariable Long id) {
        Utilisateur u = auth.require(h, "USER");
        Favori f = favorites.findById(id)
                .orElseThrow(Inputs::missing);
        own(Objects.equals(f.clientId, u.getId()));
        favorites.delete(f);
    }

    // Consulter ses signalements
    @GetMapping("/reports")
    public Object reports(
            @RequestHeader(value = "Authorization", required = false) String h) {
        Utilisateur u = auth.require(h, "USER", "LIVREUR");
        return reports.findByAuthorId(u.getId());
    }

    // Créer un signalement
    @PostMapping("/reports")
    public Object report(
            @RequestHeader(value = "Authorization", required = false) String h,
            @RequestBody Map<String, Object> m) {
        Utilisateur u = auth.require(h, "USER", "LIVREUR");
        Long orderId = id(m, "orderId");
        CommandeClient o = orders.findById(orderId)
                .orElseThrow(Inputs::missing);

        // Vérifier le droit de signaler un problème
        boolean autorise;
        if (u.getRole().equals("USER")) {
            autorise = Objects.equals(o.clientId, u.getId());
        } else {
            Optional<Livraison> livraison =
                    deliveries.findByOrderId(orderId);
            autorise = livraison.isPresent()
                    && Objects.equals(livraison.get().livreurId, u.getId());
        }
        own(autorise);

        // Créer le signalement
        Signalement r = new Signalement();
        r.authorId = u.getId();
        r.orderId = orderId;
        r.message = required(m, "message");
        r.status = "OUVERT";
        r.reponse = "";
        return reports.save(r);
    }
}
