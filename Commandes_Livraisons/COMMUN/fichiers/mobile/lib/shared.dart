import 'package:flutter/material.dart';
import 'api.dart';

typedef Run = Future<void> Function(Future<void> Function());

// Champ de saisie
Widget field(String label, TextEditingController c, {
  bool secret = false,
  TextInputType? type,
}) {
  return Padding(
    padding: const EdgeInsets.symmetric(vertical: 6),
    child: TextField(
      controller: c,
      obscureText: secret,
      keyboardType: type,
      decoration: InputDecoration(
        labelText: label,
        border: const OutlineInputBorder(),
      ),
    ),
  );
}

// Liste déroulante
Widget choice(
  String label,
  String? value,
  List<String> items,
  ValueChanged<String?> onChange, {
  String Function(String)? display,
}) {
  return Padding(
    padding: const EdgeInsets.symmetric(vertical: 6),
    child: InputDecorator(
      decoration: InputDecoration(
        labelText: label,
        border: const OutlineInputBorder(),
      ),
      child: DropdownButtonHideUnderline(
        child: DropdownButton<String>(
          isExpanded: true,
          isDense: true,
          value: items.contains(value) ? value : null,
          items: [
            for (final item in items)
              DropdownMenuItem(
                value: item,
                child: Text(display?.call(item) ?? item),
              ),
          ],
          onChanged: onChange,
        ),
      ),
    ),
  );
}

// Bouton
Widget action(String label, VoidCallback onPressed) {
  return Padding(
    padding: const EdgeInsets.all(4),
    child: FilledButton(
      onPressed: onPressed,
      child: Text(label),
    ),
  );
}

// Charger les données du backend
Widget dataList(Api api, String path, Widget Function(dynamic) render, {
  Key? key,
}) {
  return FutureBuilder<dynamic>(
    key: key,
    future: api.call(path),
    builder: (context, s) {
      if (s.hasError) return Text(errText(s.error!));
      if (!s.hasData) return const Center(child: CircularProgressIndicator());
      return render(s.data);
    },
  );
}

// Afficher une liste de composants
Widget panel(List<Widget> children) {
  return ListView(
    padding: const EdgeInsets.all(16),
    children: children,
  );
}

// Message d'erreur
String errText(Object e) {
  return '$e'.replaceFirst('Exception: ', '');
}

// Traduire les statuts
String statusLabel(dynamic s) {
  const labels = {
    'EN_ATTENTE': 'En attente',
    'ACCEPTEE': 'Acceptée',
    'REFUSEE': 'Refusée',
    'ANNULEE': 'Annulée',
    'PROPOSEE': 'Offre proposée',
    'EN_PREPARATION': 'En préparation',
    'PRETE': 'Prête',
    'EN_LIVRAISON': 'En livraison',
    'LIVREE': 'Terminée',
    'AFFECTEE': 'Affectée',
    'EN_ROUTE': 'En route',
    'OUVERT': 'Ouvert',
    'EN_COURS': 'En cours',
    'CLOTURE': 'Clôturé',
  };
  return labels['$s'] ?? '$s';
}

// Formater une date
String dateText(dynamic d) {
  final date = '$d'.replaceFirst('T', ' ');
  final i = date.indexOf('.');
  return (i > 0 ? date.substring(0, i) : date).replaceAll('Z', '');
}

// Afficher l'heure d'arrivée locale
String localArrival(dynamic d) {
  final date = DateTime.tryParse('$d')?.toLocal();
  if (date == null) return '';
  final heure = date.hour.toString().padLeft(2, '0');
  final minute = date.minute.toString().padLeft(2, '0');
  return '$heure:$minute';
}
