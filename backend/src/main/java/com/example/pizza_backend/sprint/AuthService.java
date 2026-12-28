package com.example.pizza_backend.sprint;

import java.security.SecureRandom;
import java.text.ParseException;
import java.time.Instant;
import java.util.Arrays;
import java.util.Base64;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import com.example.pizza_backend.model.Utilisateur;
import com.example.pizza_backend.repository.UtilisateurRepository;
import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;

@Service
public class AuthService {
    public final UtilisateurRepository users;
    public final BCryptPasswordEncoder passwords;

    private final byte[] key;
    private final long ttl;

    private static final String ISSUER = "pizza-petes";
    private static final String AUDIENCE = "pizza-petes-api";

    private final Map<String, Instant> activeTokens =
            new ConcurrentHashMap<>();

    // Initialisation du service de sécurité
    public AuthService(
            UtilisateurRepository users,
            BCryptPasswordEncoder passwords,
            @Value("${app.jwt.secret:}") String secret,
            @Value("${app.jwt.ttl-seconds:28800}") long ttl) {
        this.users = users;
        this.passwords = passwords;
        this.ttl = ttl;
        if (ttl < 1 || ttl > 86400) {
            throw new IllegalArgumentException(
                "JWT_TTL_SECONDS doit être entre 1 et 86400");
        }

        // Initialiser la clé de signature
        if (secret.isBlank()) {
            key = new byte[32];
            SecureRandom random = new SecureRandom();
            random.nextBytes(key);
        } else {
            key = Base64.getDecoder().decode(secret);
        }
        if (key.length < 32) {
            throw new IllegalArgumentException(
                "JWT_SECRET_BASE64 doit contenir au moins "
                + "32 octets aléatoires encodés en Base64");
        }
    }

    // Générer un token après connexion
    public String issue(Utilisateur u) {
        Instant now = Instant.now();
        Instant expiry = now.plusSeconds(ttl);

        // Supprimer les anciennes sessions expirées
        activeTokens.entrySet().removeIf(
            e -> !e.getValue().isAfter(now));
        String jti = UUID.randomUUID().toString();

        // Informations contenues dans le token
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .issuer(ISSUER)
                .audience(AUDIENCE)
                .subject(u.getId().toString())
                .jwtID(jti)
                .issueTime(Date.from(now))
                .expirationTime(Date.from(expiry))
                .claim("role", u.getRole())
                .build();

        // En-tête du JWT
        JWSHeader header = new JWSHeader.Builder(
                    JWSAlgorithm.HS256
                )
                .type(JOSEObjectType.JWT)
                .build();
        SignedJWT jwt = new SignedJWT(header, claims);

        // Signer le token
        try {
            jwt.sign(new MACSigner(key));
        } catch (JOSEException e) {
            throw new IllegalStateException(
                "Impossible de signer le JWT", e);
        }
        activeTokens.put(jti, expiry);
        return jwt.serialize();
    }

    // Erreur d'authentification
    private ResponseStatusException unauthorized() {
        return new ResponseStatusException(
            HttpStatus.UNAUTHORIZED,
            "Connexion requise ou session expirée");
    }

    // Vérifier la validité du token
    private JWTClaimsSet verify(String header) {
        if (header == null
                || !header.startsWith("Bearer ")
                || header.length() > 8192) {
            throw unauthorized();
        }
        try {
            String token = header.substring(7);
            SignedJWT jwt = SignedJWT.parse(token);

            // Vérifier l'algorithme
            if (!JWSAlgorithm.HS256.equals(
                    jwt.getHeader().getAlgorithm())) {
                throw unauthorized();
            }

            // Vérifier la signature
            if (!jwt.verify(new MACVerifier(key))) {
                throw unauthorized();
            }
            JWTClaimsSet claims = jwt.getJWTClaimsSet();
            Instant now = Instant.now();

            // Vérifier l'origine et le destinataire
            if (!ISSUER.equals(claims.getIssuer())
                    || !claims.getAudience().contains(AUDIENCE)) {
                throw unauthorized();
            }

            // Vérifier la date d'expiration
            if (claims.getExpirationTime() == null
                    || !claims.getExpirationTime()
                              .toInstant().isAfter(now)) {
                throw unauthorized();
            }

            // Vérifier les identifiants
            if (claims.getJWTID() == null
                    || claims.getSubject() == null) {
                throw unauthorized();
            }

            // Vérifier que la session est encore active
            Instant active = activeTokens.get(claims.getJWTID());
            if (active == null || !active.isAfter(now)) {
                throw unauthorized();
            }
            return claims;
        } catch (ParseException
                 | JOSEException
                 | IllegalArgumentException e) {
            throw unauthorized();
        }
    }

    // Déconnecter un utilisateur
    public void logout(String h) {
        try {
            JWTClaimsSet claims = verify(h);
            activeTokens.remove(claims.getJWTID());
        } catch (ResponseStatusException ignored) {
            // Le token est déjà invalide
        }
    }

    // Vérifier l'utilisateur et ses autorisations
    public Utilisateur require(String h, String... roles) {
        JWTClaimsSet claims = verify(h);
        Long id;
        try {
            id = Long.valueOf(claims.getSubject());
        } catch (NumberFormatException e) {
            throw unauthorized();
        }
        Utilisateur u = users.findById(id)
                .orElseThrow(this::unauthorized);

        // Vérifier que le compte est actif
        if (!u.isActive()) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Accès refusé");
        }

        // Vérifier le rôle actuel dans la base
        if (roles.length > 0
                && !Arrays.asList(roles).contains(u.getRole())) {
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Accès refusé");
        }
        return u;
    }

    // Préparer les informations publiques du profil
    public Map<String, Object> view(Utilisateur u) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", u.getId());
        m.put("nom", u.getNom());
        m.put("prenom", Objects.toString(u.getPrenom(), ""));
        m.put("email", u.getEmail());
        m.put("role", u.getRole());
        m.put("telephone", Objects.toString(u.getTelephone(), ""));
        m.put("adresse", Objects.toString(u.getAdresse(), ""));
        m.put("ville", Objects.toString(u.getVille(), ""));
        m.put("etat", Objects.toString(u.getEtat(), ""));
        m.put("active", u.isActive());
        m.put("disponible", u.isDisponible());
        return m;
    }
}
