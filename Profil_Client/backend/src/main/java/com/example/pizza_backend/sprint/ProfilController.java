package com.example.pizza_backend.sprint;

import java.util.Map;
import java.util.Set;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.example.pizza_backend.model.Utilisateur;
import static com.example.pizza_backend.sprint.Inputs.bad;
import static com.example.pizza_backend.sprint.Inputs.choice;
import static com.example.pizza_backend.sprint.Inputs.id;
import static com.example.pizza_backend.sprint.Inputs.required;
import static com.example.pizza_backend.sprint.Inputs.text;
import com.example.pizza_backend.sprint.model.CommandeClient;
import com.example.pizza_backend.sprint.model.Livraison;
import com.example.pizza_backend.sprint.model.Signalement;
import com.example.pizza_backend.sprint.repo.CommandeClientRepository;
import com.example.pizza_backend.sprint.repo.LivraisonRepository;
import com.example.pizza_backend.sprint.repo.SignalementRepository;

@RestController
@RequestMapping("/api/sprint2")
public class ProfilController {
    final AuthService auth;
    final LivraisonRepository deliveries;
    final CommandeClientRepository orders;
    final SignalementRepository reports;

    public ProfilController(
            AuthService auth,
            LivraisonRepository deliveries,
            CommandeClientRepository orders,
            SignalementRepository reports) {
        this.auth = auth;
        this.deliveries = deliveries;
        this.orders = orders;
        this.reports = reports;
    }

    // Vérifier la longueur maximale d'un champ du profil
    private static String limit(String value, String label, int max) {
        if (value != null && value.length() > max) {
            throw bad(label + " : maximum " + max + " caractères.");
        }
        return value;
    }

    // Consulter le profil
    @GetMapping("/me")
    public Object me(
            @RequestHeader(value = "Authorization", required = false) String h) {
        return auth.view(auth.require(h));
    }

    // Modifier le profil
    @PutMapping("/me")
    public Object profile(
            @RequestHeader(value = "Authorization", required = false) String h,
            @RequestBody Map<String, Object> m) {
        Utilisateur u = auth.require(h);
        u.setNom(limit(required(m, "nom"), "Nom", 100));
        u.setTelephone(limit(text(m, "telephone"), "Téléphone", 100));
        u.setAdresse(limit(text(m, "adresse"), "Adresse", 255));
        if (m.containsKey("prenom")) {
            u.setPrenom(
                Registration.field(m, "prenom", "Prénom", 100));
        }
        if (m.containsKey("ville")) {
            u.setVille(
                Registration.field(m, "ville", "Ville", 100));
        }
        if (m.containsKey("etat")) {
            u.setEtat(
                Registration.field(
                    m, "etat", "État / gouvernorat", 100
                ));
        }
        return auth.view(auth.users.save(u));
    }

    // Consulter toutes les livraisons
    @GetMapping("/admin/deliveries")
    public Object list(
            @RequestHeader(value = "Authorization", required = false) String h) {
        auth.require(h, "ADMIN");
        return deliveries.findAll();
    }

    // Proposer ou affecter une livraison
    @PostMapping("/admin/deliveries")
    @Transactional
    public Object assign(
            @RequestHeader(value = "Authorization", required = false) String h,
            @RequestBody Map<String, Object> m) {

        // Vérifier les droits de l'administrateur
        auth.require(h, "ADMIN");

        // Récupérer et verrouiller la commande
        CommandeClient o = orders.lockById(id(m, "orderId"))
                .orElseThrow(Inputs::missing);

        // Vérifier le mode et le statut
        if (!"LIVRAISON".equals(o.mode)
                || !"PRETE".equals(o.status)) {
            throw bad(
                "La commande doit être prête et à livrer.");
        }

        // Déterminer le type d'affectation
        boolean broadcast = Boolean.TRUE.equals(
            m.get("broadcast"));
        Utilisateur livreur = null;

        // Vérifier le livreur en cas d'affectation directe
        if (!broadcast) {
            livreur = auth.users.findById(id(m, "livreurId"))
                    .orElseThrow(Inputs::missing);
            if (!livreur.isActive()
                    || !livreur.isDisponible()
                    || !"LIVREUR".equals(livreur.getRole())) {
                throw bad("Livreur indisponible.");
            }
        }

        // Récupérer ou créer la livraison
        Livraison d = deliveries.findByOrderId(o.id)
                .orElseGet(Livraison::new);

        // Éviter une double affectation
        if (d.id != null
                && !Set.of("REFUSEE", "PROPOSEE")
                       .contains(d.status)) {
            throw bad(
                "Livraison déjà affectée ou acceptée.");
        }
        d.orderId = o.id;

        // Proposition à tous les livreurs disponibles
        if (broadcast) {
            d.livreurId = null;
            d.status = "PROPOSEE";
        } else {

            // Affectation à un livreur précis
            d.livreurId = livreur.getId();
            d.status = "AFFECTEE";
        }

        // Réinitialiser les anciennes informations
        d.refusedBy.clear();
        d.estimatedMinutes = null;
        d.estimatedArrival = null;
        return deliveries.save(d);
    }

    // Consulter les signalements
    @GetMapping("/admin/reports")
    public Object reports(
            @RequestHeader(value = "Authorization", required = false) String h) {
        auth.require(h, "ADMIN");
        return reports.findAll();
    }

    // Répondre et modifier le statut d'un signalement
    @PutMapping("/admin/reports/{id}")
    public Object resolve(
            @RequestHeader(value = "Authorization", required = false) String h,
            @PathVariable Long id,
            @RequestBody Map<String, Object> m) {
        auth.require(h, "ADMIN");
        Signalement r = reports.findById(id)
                .orElseThrow(Inputs::missing);
        r.reponse = required(m, "reponse");
        r.status = choice(
            m, "status", "OUVERT", "EN_COURS", "CLOTURE");
        return reports.save(r);
    }
}
