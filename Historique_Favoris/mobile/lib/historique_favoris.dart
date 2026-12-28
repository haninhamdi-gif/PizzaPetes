import 'dart:async';
import 'package:flutter/material.dart';
import 'api.dart';
import 'shared.dart';

class HistoryPage extends StatefulWidget {
  final Api api;
  final Run run;
  final ValueChanged<Map<String, dynamic>> add;

  const HistoryPage({
    super.key,
    required this.api,
    required this.run,
    required this.add,
  });

  @override
  State<HistoryPage> createState() => _HistoryPageState();
}

class _HistoryPageState extends State<HistoryPage> {
  List<dynamic> orders = [], favorites = [], reports = [], whole = [];

  String error = '';
  bool loading = true, fetching = false;
  Timer? timer;

  @override
  void initState() {
    super.initState();
    refresh();
    timer = Timer.periodic(const Duration(seconds: 10), (_) => refresh());
  }

  @override
  void dispose() {
    timer?.cancel();
    super.dispose();
  }

  // Charger les données
  Future<void> refresh() async {
    if (fetching) return;
    fetching = true;
    try {
      final result = await Future.wait([
        widget.api.call('/orders'),
        widget.api.call('/favorites'),
        widget.api.call('/reports'),
        widget.api.call('/order-favorites'),
      ]);
      if (mounted) setState(() {
        orders = List.from(result[0]);
        favorites = List.from(result[1]);
        reports = List.from(result[2]);
        whole = List.from(result[3]);
        loading = false;
        error = '';
      });
    } catch (e) {
      if (mounted) setState(() {
        error = errText(e);
        loading = false;
      });
    } finally {
      fetching = false;
    }
  }

  // Modifier les données et actualiser la page
  Future<void> change(String path, String method, {Object? body}) async {
    await widget.run(() async {
      await widget.api.call(path, method: method, body: body);
      await refresh();
    });
  }

  // Recommander avec les prix actuels
  Future<void> reorder(List items, {String? mode}) async {
    await widget.run(() async {
      final requests = <Future<dynamic>>[];
      for (final item in items) {
        requests.add(widget.api.call('/quote',
          method: 'POST', body: lineInput(item)));
      }
      final result = await Future.wait(requests);
      for (final l in result) {
        final line = Map<String, dynamic>.from(l);
        if (mode != null) line['mode'] = mode;
        widget.add(line);
      }
    });
  }

  // Signaler un problème
  Future<void> report(dynamic id) async {
    String message = '';
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Signaler un problème'),
        content: TextField(onChanged: (v) => message = v),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false),
            child: const Text('Annuler')),
          TextButton(onPressed: () => Navigator.pop(c, true),
            child: const Text('Envoyer')),
        ],
      ),
    );
    if (ok == true && mounted) {
      await change('/reports', 'POST',
        body: {'orderId': id, 'message': message});
    }
  }

  // Créer une carte
  Widget card(List<Widget> children) {
    return Card(child: Column(children: children));
  }

  // Afficher une commande
  Widget orderCard(dynamic o) {
    final id = o['id'];
    final status = o['status'];
    return card([
      ListTile(
        title: Text('Commande #$id — ${statusLabel(status)}'),
        subtitle: Text('${money(o['total'])} · ${dateText(o['createdAt'])}'),
      ),
      if (o['estimatedMinutes'] != null && status != 'LIVREE')
        Text('Arrivée estimée : ${localArrival(o['estimatedArrival'])} (${o['estimatedMinutes']} min)'),
      if ((o['motifRefus'] ?? '') != '')
        Text('Motif : ${o['motifRefus']}'),
      if ((o['consignes'] ?? '') != '')
        Text('Consignes : ${o['consignes']}'),
      if ((o['heureSouhaitee'] ?? '') != '')
        Text('Heure souhaitée : ${o['heureSouhaitee']}'),
      if (['EN_ATTENTE', 'ACCEPTEE'].contains(status))
        action('Annuler commande',
          () => change('/orders/$id/cancel', 'PUT', body: {})),
      action('Commande favorite',
        () => change('/order-favorites', 'POST', body: {'orderId': id})),
      action('Recommander',
        () => reorder(o['items'], mode: o['mode']?.toString())),
      action('Signaler', () => report(id)),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    return panel([
      action('Actualiser', refresh),
      if (loading) const LinearProgressIndicator(),
      if (error.isNotEmpty) Text(error),
      const Text('Commandes / suivi'),
      for (final o in orders) orderCard(o),
      const Text('Commandes favorites'),
      for (final f in whole) card([
        Text('Commande #${f['order']['id']}'),
        action('Re-order my fave', () => reorder(
          f['order']['items'],
          mode: f['order']['mode']?.toString(),
        )),
        action('Supprimer', () =>
          change('/order-favorites/${f['id']}', 'DELETE')),
      ]),
      const Text('Pizzas favorites'),
      for (final f in favorites) card([
        Text('Pizza #${f['pizzaId']} · ${f['taille']}'),
        action('Recommander', () => reorder([f])),
        action('Supprimer', () =>
          change('/favorites/${f['id']}', 'DELETE')),
      ]),
      const Text('Signalements'),
      for (final r in reports) ListTile(
        title: Text('${statusLabel(r['status'])} · ${r['message']}'),
        subtitle: Text(
          'Réponse : ${(r['reponse'] ?? '').toString().isEmpty
            ? 'En attente' : r['reponse']}',
        ),
      ),
    ]);
  }
}
