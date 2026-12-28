// Vérifier une quantité
export function validQuantity(value) {
    const n = Number(value);
    return Number.isInteger(n) && n >= 1 && n <= 20;
}

// Calculer le nombre de pizzas
export function countItems(cart) {
    let total = 0;
    for (const line of cart) {
        total = total + Number(line.quantite);
    }
    return total;
}

// Calculer le montant affiché du panier
export function cartTotal(cart) {
    let total = 0;
    for (const line of cart) {
        const prix = Math.round(Number(line.unitPrice) * 100);
        const quantite = Number(line.quantite);
        total = total + prix * quantite;
    }
    return total / 100;
}

// Vérifier si deux pizzas sont identiques
function samePizza(a, b) {
    const garnituresA = (a.garnitures || "")
        .split(",").sort().join(",");
    const garnituresB = (b.garnitures || "")
        .split(",").sort().join(",");
    return String(a.pizzaId) === String(b.pizzaId)
        && a.taille === b.taille
        && a.pate === b.pate
        && a.sauce === b.sauce
        && garnituresA === garnituresB
        && Number(a.unitPrice) === Number(b.unitPrice)
        && a.mode === b.mode;
}

// Ajouter une pizza au panier
export function addToCart(cart, line) {
    if (!validQuantity(line.quantite)) {
        throw Error("Quantité de 1 à 20 requise.");
    }
    const quantity = Number(line.quantite);

    // Chercher une pizza ayant la même composition
    for (let i = 0; i < cart.length; i++) {
        const item = cart[i];
        const nouvelleQuantite =
            Number(item.quantite) + quantity;
        if (samePizza(item, line) && nouvelleQuantite <= 20) {
            const nouveauPanier = [...cart];
            nouveauPanier[i] = {
                ...item,
                quantite: nouvelleQuantite
            };
            return nouveauPanier;
        }
    }

    // Générer un identifiant pour le nouvel article
    let maxId = 0;
    for (const item of cart) {
        maxId = Math.max(maxId, item.cartId || 0);
    }
    const cartId = maxId + 1;

    // Ajouter une nouvelle ligne
    return [
        ...cart,
        {
            ...line,
            quantite: quantity,
            cartId: cartId
        }
    ];
}

// Modifier la quantité d'un article
export function changeQuantity(cart, id, quantity) {
    if (!validQuantity(quantity)) {
        return cart;
    }
    const nouveauPanier = [];
    for (const line of cart) {
        if (line.cartId === id) {
            nouveauPanier.push({
                ...line,
                quantite: Number(quantity)
            });
        } else {
            nouveauPanier.push(line);
        }
    }
    return nouveauPanier;
}

// Récupérer le prix actuel d'une pizza favorite
export async function quoteFavorite(
        favorite, quote, mode = "EMPORTER") {
    const input = {
        pizzaId: favorite.pizzaId,
        taille: favorite.taille,
        pate: favorite.pate,
        sauce: favorite.sauce,
        garnitures: favorite.garnitures || "",
        quantite: Number(favorite.quantite)
    };
    if (!validQuantity(input.quantite)) {
        throw Error("Quantité du favori invalide.");
    }
    const line = await quote(input);
    return {
        ...line,
        mode: mode
    };
}

// Vérifier toutes les quantités avant d'envoyer la commande.
export function validCart(cart) {
    if (cart.length === 0) return false;
    for (const line of cart) {
        if (!validQuantity(line.quantite)) return false;
    }
    return true;
}

// Supprimer une ligne sans modifier le tableau original.
export function removeItem(cart, id) {
    const result = [];
    for (const line of cart) {
        if (line.cartId !== id) {
            result.push(line);
        }
    }
    return result;
}

// Transformer la chaîne de garnitures en liste.
export function splitGarnitures(value) {
    const result = [];
    for (const name of (value || '').split(',')) {
        if (name !== '') {
            result.push(name);
        }
    }
    return result;
}

// Ajouter ou retirer une garniture.
export function changeGarnitures(value, name, checked) {
    const garnitures = splitGarnitures(value);
    const result = [];
    for (const g of garnitures) {
        if (checked || g !== name) {
            result.push(g);
        }
    }
    if (checked) {
        result.push(name);
    }
    return result.join(',');
}
