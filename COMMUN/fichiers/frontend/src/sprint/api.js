const base = import.meta.env.VITE_API_URL
    || "http://localhost:8080/api/sprint2";

export async function api(path, method = "GET", data, token) {
    const headers = {};

    // Format JSON
    if (data !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    // Ajouter le token JWT
    if (token) {
        headers.Authorization = "Bearer " + token;
    }

    // Préparer la requête
    const options = {
        method: method,
        headers: headers
    };

    // Ajouter les données à envoyer
    if (data !== undefined) {
        options.body = JSON.stringify(data);
    }
    let response;

    // Envoyer la requête au backend
    try {
        options.signal = AbortSignal.timeout(20000);
        response = await fetch(base + path, options);
    } catch (e) {
        throw Error(
            "Connexion au serveur impossible ou délai dépassé. "
            + "Réessayez sans modifier le panier."
        );
    }

    // Récupérer la réponse
    const txt = await response.text();
    let result;
    try {
        result = txt ? JSON.parse(txt) : null;
    } catch {
        result = txt;
    }

    // Vérifier les erreurs HTTP
    if (!response.ok) {
        throw Error(
            result?.message
            || result?.detail
            || `HTTP ${response.status}`
        );
    }
    return result;
}
