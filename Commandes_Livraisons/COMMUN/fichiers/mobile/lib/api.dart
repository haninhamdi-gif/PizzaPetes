import 'dart:async';
import 'dart:convert';
import 'package:http/http.dart' as http;

class ApiException implements Exception {
  final String message;
  ApiException(this.message);

  @override
  String toString() => message;
}

class Api {
  static const base = String.fromEnvironment(
    'API_URL',
    defaultValue: 'http://10.0.2.2:8080/api/sprint2',
  );
  String? token;

  Future<http.Response> _send(http.Request req) async {
    final result = await req.send();
    return http.Response.fromStream(result);
  }

  Future<dynamic> call(
    String path, {
    String method = 'GET',
    Object? body,
  }) async {
    final url = Uri.parse(base + path);
    final req = http.Request(method, url);

    // Ajouter le JWT
    if (token != null) {
      req.headers['Authorization'] = 'Bearer $token';
    }

    // Convertir les données en JSON
    if (body != null) {
      req.headers['Content-Type'] = 'application/json';
      req.body = jsonEncode(body);
    }
    http.Response response;
    try {
      response = await _send(req)
          .timeout(const Duration(seconds: 20));
    } on TimeoutException {
      throw ApiException('Le serveur ne répond pas. Vérifiez que le backend est lancé.');
    } catch (e) {
      throw ApiException('Connexion au serveur impossible ($base). Vérifiez le backend et l\'adresse API_URL.');
    }

    // Lire la réponse
    dynamic value;
    if (response.body.isNotEmpty) {
      try {
        value = jsonDecode(utf8.decode(response.bodyBytes));
      } catch (e) {
        value = response.body;
      }
    }

    // Vérifier le résultat HTTP
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final detail = value is Map
          ? value['message'] ?? value['detail']
          : null;
      throw ApiException('${detail ?? 'Erreur HTTP ${response.statusCode}'}');
    }
    return value;
  }
}

// Préparer la composition d'une pizza
Map<String, dynamic> lineInput(Map l) {
  return {
    'pizzaId': l['pizzaId'],
    'taille': l['taille'],
    'pate': l['pate'],
    'sauce': l['sauce'],
    'garnitures': l['garnitures'] ?? '',
    'quantite': int.tryParse('${l['quantite']}') ?? 0,
  };
}

// Formater le prix
String money(dynamic x) {
  final prix = num.tryParse('$x') ?? 0;
  return '${prix.toStringAsFixed(2)} DT';
}
