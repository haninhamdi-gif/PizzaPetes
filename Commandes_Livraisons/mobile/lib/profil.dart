import 'package:flutter/material.dart';
import 'api.dart';
import 'shared.dart';

class ProfilePage extends StatefulWidget {
  final Api api;
  final Run run;
  final Map<String, dynamic> user;
  final ValueChanged<Map<String, dynamic>> update;

  const ProfilePage({
    super.key,
    required this.api,
    required this.run,
    required this.user,
    required this.update,
  });

  @override
  State<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends State<ProfilePage> {
  final labels = {
    'prenom': 'Prénom',
    'nom': 'Nom',
    'telephone': 'Téléphone',
    'adresse': 'Adresse',
    'ville': 'Ville',
    'etat': 'État / gouvernorat',
  };
  final form = <String, TextEditingController>{};

  @override
  void initState() {
    super.initState();
    for (final key in labels.keys) {
      // Une valeur absente (null) devient un champ vide
      form[key] = TextEditingController(
        text: (widget.user[key] ?? '').toString(),
      );
    }
  }

  @override
  void dispose() {
    for (final c in form.values) {
      c.dispose();
    }
    super.dispose();
  }

  // Vérification côté client : renvoie un message d'erreur ou null
  String? validate() {
    for (final key in form.keys) {
      if (form[key]!.text.trim().length > 100) {
        return '${labels[key]} : maximum 100 caractères.';
      }
    }
    if (form['nom']!.text.trim().isEmpty) {
      return 'Le nom est obligatoire.';
    }
    final tel = form['telephone']!.text.trim();
    if (tel.isNotEmpty && !RegExp(r'^\+?[0-9 ]{8,15}$').hasMatch(tel)) {
      return 'Numéro de téléphone invalide (8 à 15 chiffres).';
    }
    return null;
  }

  // Enregistrer le profil
  void save() {
    final error = validate();
    if (error != null) {
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(error)));
      return;
    }
    widget.run(() async {
      final data = <String, String>{};
      for (final key in form.keys) {
        data[key] = form[key]!.text.trim();
      }
      final u = await widget.api.call('/me',
        method: 'PUT',
        body: data,
      );
      widget.update(Map<String, dynamic>.from(u));
    });
  }

  @override
  Widget build(BuildContext context) {
    return panel([
      Text('${widget.user['email']} · ${widget.user['role']}'),
      for (final key in labels.keys)
        field(labels[key]!, form[key]!),
      action('Enregistrer', save),
    ]);
  }
}
