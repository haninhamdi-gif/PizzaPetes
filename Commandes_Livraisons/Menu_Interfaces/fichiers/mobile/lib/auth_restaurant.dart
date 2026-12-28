import 'dart:convert';
import 'package:flutter/material.dart';
import 'api.dart';
import 'shared.dart';

// ================= AUTHENTIFICATION =================
class AuthPage extends StatefulWidget {
  final Api api;
  final Run run;
  final ValueChanged<Map<String, dynamic>> login;

  const AuthPage({
    super.key,
    required this.api,
    required this.run,
    required this.login,
  });

  @override
  State<AuthPage> createState() => _AuthPageState();
}

class _AuthPageState extends State<AuthPage> {
  final prenom = TextEditingController();
  final nom = TextEditingController();
  final email = TextEditingController();
  final adresse = TextEditingController();
  final ville = TextEditingController();
  final etat = TextEditingController();
  final pass = TextEditingController();
  final confirm = TextEditingController();
  bool register = false;
  String role = 'USER', note = '';

  @override
  void dispose() {
    for (final c in [prenom, nom, email, adresse, ville, etat, pass, confirm]) {
      c.dispose();
    }
    super.dispose();
  }

  // Vérifier les informations
  String? validate() {
    if (register) {
      final fields = {
        'Prénom': prenom,
        'Nom': nom,
        'Adresse': adresse,
        'Ville': ville,
        'État / gouvernorat': etat,
      };
      for (final f in fields.entries) {
        if (f.value.text.trim().isEmpty)
          return '${f.key} obligatoire.';
      }
    }
    if (!RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(email.text.trim()))
      return 'Adresse email invalide.';
    if (pass.text.trim().isEmpty)
      return 'Mot de passe obligatoire.';
    if (register) {
      if (pass.text.runes.length < 8 || utf8.encode(pass.text).length > 72)
        return 'Mot de passe : 8 caractères minimum et 72 octets maximum.';
      if (pass.text != confirm.text)
        return 'Les mots de passe ne correspondent pas.';
    }
    return null;
  }

  // Inscription
  Future<void> registerUser() async {
    await widget.api.call('/auth/register', method: 'POST', body: {
      'prenom': prenom.text,
      'nom': nom.text,
      'email': email.text,
      'adresse': adresse.text,
      'ville': ville.text,
      'etat': etat.text,
      'password': pass.text,
      'confirmPassword': confirm.text,
      'role': role,
    });
    if (mounted) setState(() {
      register = false;
      pass.clear();
      confirm.clear();
      note = role == 'LIVREUR'
        ? 'Compte en attente de validation admin.'
        : 'Compte créé. Connectez-vous.';
    });
  }

  // Connexion
  Future<void> loginUser() async {
    final r = await widget.api.call('/auth/login', method: 'POST', body: {
      'email': email.text,
      'password': pass.text,
    });
    if (r['user']['role'] == 'ADMIN')
      throw Exception('Utilisez l’interface web administrateur.');
    widget.api.token = r['token'];
    widget.login(Map<String, dynamic>.from(r['user']));
  }

  // Valider le formulaire
  void submit() {
    final error = validate();
    if (error != null) {
      setState(() => note = error);
      return;
    }
    widget.run(() async {
      if (register)
        await registerUser();
      else
        await loginUser();
    });
  }

  void switchForm() {
    setState(() {
      register = !register;
      note = '';
      pass.clear();
      confirm.clear();
    });
  }

  @override
  Widget build(BuildContext context) {
    return panel([
      Text(
        register ? 'Créer un compte' : 'Connexion',
        style: Theme.of(context).textTheme.headlineSmall,
      ),
      if (register) ...[
        field('Prénom', prenom),
        field('Nom', nom),
        choice('Rôle', role, ['USER', 'LIVREUR'],
          (v) => setState(() => role = v!)),
      ],
      field('Email', email, type: TextInputType.emailAddress),
      if (register) ...[
        field('Adresse', adresse),
        field('Ville', ville),
        field('État / gouvernorat', etat),
      ],
      field('Mot de passe', pass, secret: true),
      if (register)
        field('Confirmer le mot de passe', confirm, secret: true),
      action('Valider', submit),
      Text(note),
      TextButton(
        onPressed: switchForm,
        child: Text(register ? 'Se connecter' : 'Créer un compte'),
      ),
    ]);
  }
}

// ================= RESTAURANT =================
class RestaurantPage extends StatelessWidget {
  final Api api;

  const RestaurantPage({super.key, required this.api});

  // Carte d'information
  Widget infoCard(IconData icon, String title, String value) {
    return Card(
      color: Colors.white,
      elevation: 2,
      margin: const EdgeInsets.symmetric(vertical: 7),
      child: ListTile(
        contentPadding: const EdgeInsets.all(16),
        leading: Icon(icon, color: const Color(0xFFB34322), size: 32),
        title: Text(title,
          style: const TextStyle(fontWeight: FontWeight.bold)),
        subtitle: Text(value,
          style: const TextStyle(fontSize: 16)),
      ),
    );
  }

  // Photo et nom du restaurant
  Widget header(String name) {
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: const Color(0xFF17283D),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Column(children: [
        Image.network(
          'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=900',
          height: 220,
          width: double.infinity,
          fit: BoxFit.cover,
          errorBuilder: (_, __, ___) => const SizedBox(
            height: 150,
            child: Center(
              child: Icon(Icons.local_pizza, size: 90, color: Colors.orange),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.all(24),
          child: Column(children: [
            const Text('NOTRE RESTAURANT',
              style: TextStyle(color: Colors.orange, letterSpacing: 3)),
            const SizedBox(height: 10),
            Text(name, style: const TextStyle(
              color: Colors.white,
              fontSize: 32,
              fontWeight: FontWeight.bold,
            )),
            const SizedBox(height: 8),
            const Text('Des pizzas à votre goût !',
              style: TextStyle(color: Colors.white70, fontSize: 16)),
          ]),
        ),
      ]),
    );
  }

  // Statut du restaurant
  Widget statusCard(bool ouvert) {
    final color = ouvert ? Colors.green : Colors.red;
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: color.shade50,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.circle, size: 14, color: color),
          const SizedBox(width: 10),
          Text(
            ouvert ? 'Restaurant ouvert' : 'Restaurant fermé',
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.bold,
              color: color.shade800,
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return dataList(api, '/restaurant', (r) {
      return Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 750),
          child: ListView(
            padding: const EdgeInsets.all(18),
            children: [
              header('${r['name']}'),
              const SizedBox(height: 20),
              infoCard(Icons.location_on,
                'Notre adresse', '${r['adresse']}'),
              infoCard(Icons.access_time,
                'Horaires d’ouverture',
                '${r['horaires']} — Heure de Tunis'),
              infoCard(Icons.phone,
                'Contact', '${r['telephone']}'),
              const SizedBox(height: 15),
              statusCard(r['ouvert'] == true),
              const SizedBox(height: 25),
              const Center(
                child: Text('CREATE · ORDER · ENJOY',
                  style: TextStyle(letterSpacing: 3, color: Colors.grey)),
              ),
            ],
          ),
        ),
      );
    });
  }
}
