import 'dart:convert';
import 'dart:math';
import 'package:flutter/material.dart';
import 'api.dart';
import 'shared.dart';

class CartPage extends StatefulWidget {
  final Api api;
  final Run run;
  final List<Map<String, dynamic>> cart;
  final VoidCallback changed;
  final Map<String, dynamic>? user;

  const CartPage({
    super.key,
    required this.api,
    required this.run,
    required this.cart,
    required this.changed,
    required this.user,
  });

  @override
  State<CartPage> createState() => _CartPageState();
}

class _CartPageState extends State<CartPage> {
  late TextEditingController adresse, telephone;
  final consignes = TextEditingController();
  final heure = TextEditingController();
  String? signature, requestKey;
  String mode = 'LIVRAISON', payment = 'ESPECES';
  late Future<dynamic> restaurant;
  Future<dynamic>? quote;

  @override
  void initState() {
    super.initState();
    restaurant = widget.api.call('/restaurant');
    quote = loadTotal();
    if (widget.cart.isNotEmpty)
      mode = widget.cart.first['mode'] ?? 'LIVRAISON';
    adresse = TextEditingController(text: widget.user?['adresse'] ?? '');
    telephone = TextEditingController(text: widget.user?['telephone'] ?? '');
  }

  @override
  void dispose() {
    adresse.dispose();
    telephone.dispose();
    consignes.dispose();
    heure.dispose();
    super.dispose();
  }

  // Préparer les articles pour le devis et la commande
  List<Map<String, dynamic>> cartItems() {
    final items = <Map<String, dynamic>>[];
    for (final line in widget.cart) {
      items.add(lineInput(line));
    }
    return items;
  }

  // Récupérer le total depuis le backend
  Future<dynamic>? loadTotal() {
    if (widget.cart.isEmpty) return null;
    return widget.api.call('/cart/quote', method: 'POST', body: cartItems());
  }

  // Actualiser le panier et son prix
  void updateCart(VoidCallback change) {
    setState(() {
      change();
      quote = loadTotal();
    });
    widget.changed();
  }

  void quantity(Map line, int change) {
    final n = line['quantite'] + change;
    if (n >= 1 && n <= 20)
      updateCart(() => line['quantite'] = n);
  }

  // Modifier une pizza
  Future<void> edit(int index) async {
    final old = widget.cart[index];
    try {
      final opts = await widget.api.call('/options') as List;
      if (!mounted) return;
      final draft = lineInput(old);
      List<String> names(String type) {
        final result = <String>[];
        for (final option in opts) {
          if (option['type'] == type) {
            result.add(option['name'].toString());
          }
        }
        return result;
      }
      final selected = <String>{};
      for (final g in (draft['garnitures'] as String).split(',')) {
        if (g.isNotEmpty) {
          selected.add(g);
        }
      }
      final accepted = await showDialog<bool>(
        context: context,
        builder: (c) => StatefulBuilder(
          builder: (_, change) => AlertDialog(
            title: const Text('Modifier la pizza'),
            content: SingleChildScrollView(
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                choice('Taille', draft['taille'], names('TAILLE'),
                  (v) => change(() => draft['taille'] = v)),
                choice('Pâte', draft['pate'], names('PATE'),
                  (v) => change(() => draft['pate'] = v)),
                choice('Sauce', draft['sauce'], names('SAUCE'),
                  (v) => change(() => draft['sauce'] = v)),
                for (final g in names('GARNITURE'))
                  CheckboxListTile(
                    title: Text(g),
                    value: selected.contains(g),
                    onChanged: (v) => change(() {
                      if (v == true)
                        selected.add(g);
                      else
                        selected.remove(g);
                    }),
                  ),
              ]),
            ),
            actions: [
              TextButton(onPressed: () => Navigator.pop(c, false),
                child: const Text('Annuler')),
              FilledButton(onPressed: () => Navigator.pop(c, true),
                child: const Text('Enregistrer')),
            ],
          ),
        ),
      );
      if (accepted != true || !mounted) return;
      draft['garnitures'] = selected.join(',');
      await widget.run(() async {
        final line = await widget.api.call('/quote',
          method: 'POST', body: draft);
        if (!mounted) return;
        updateCart(() {
          widget.cart[index] = {
            ...Map<String, dynamic>.from(line),
            'mode': old['mode'],
          };
        });
      });
    } catch (e) {
      if (mounted)
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(errText(e))));
    }
  }

  // Valider la commande
  void checkout() {
    widget.run(() async {
      if (widget.user?['role'] != 'USER')
        throw Exception('Connectez-vous comme client.');
      final payload = {
        'items': cartItems(),
        'mode': mode,
        'adresse': adresse.text,
        'telephone': telephone.text,
        'paiement': payment,
        'consignes': consignes.text,
        'heureSouhaitee': heure.text,
      };

      // Éviter les commandes en double
      final current = jsonEncode(payload);
      if (signature != current) {
        signature = current;
        requestKey = '${DateTime.now().microsecondsSinceEpoch}-${Random().nextInt(1 << 30)}';
      }
      final order = await widget.api.call('/orders', method: 'POST',
        body: {...payload, 'requestKey': requestKey});
      signature = null;
      requestKey = null;
      widget.cart.clear();
      if (mounted) setState(() => quote = null);
      widget.changed();
      if (mounted)
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(
            'Commande #${order['id']} : ${money(order['total'])}'
          )));
    });
  }

  // Afficher le total calculé par Spring Boot
  Widget totalPrice() {
    return FutureBuilder<dynamic>(
      future: quote,
      builder: (c, s) {
        if (widget.cart.isEmpty)
          return Text('Total estimé : ${money(0)}',
            style: Theme.of(c).textTheme.titleLarge);
        if (s.connectionState == ConnectionState.waiting)
          return const Text('Calcul du prix...');
        if (s.hasError) return Text(errText(s.error!));
        final total = s.data?['total'];
        return Text('Total estimé : ${total == null ? '—' : money(total)}',
          style: Theme.of(c).textTheme.titleLarge);
      },
    );
  }

  // Afficher une pizza du panier
  Widget cartCard(int i) {
    final cart = widget.cart;
    final line = cart[i];
    return Card(child: Column(children: [
      ListTile(
        title: Text('${line['name']} · ${line['taille']}'),
        subtitle: Text('${line['pate']} · ${line['garnitures']} · ${money(line['unitPrice'])}'),
      ),
      Wrap(crossAxisAlignment: WrapCrossAlignment.center, children: [
        IconButton(onPressed: () => quantity(line, -1),
          icon: const Icon(Icons.remove)),
        Text('${line['quantite']}'),
        IconButton(onPressed: () => quantity(line, 1),
          icon: const Icon(Icons.add)),
        TextButton(onPressed: () => edit(i),
          child: const Text('Modifier')),
        IconButton(onPressed: () => updateCart(() => cart.removeAt(i)),
          icon: const Icon(Icons.delete)),
      ]),
    ]));
  }

  @override
  Widget build(BuildContext context) {
    final cart = widget.cart;
    return panel([
      Text('Panier (${cart.length})',
        style: Theme.of(context).textTheme.headlineSmall),
      if (cart.isEmpty)
        const Text('Votre panier est vide.'),
      for (int i = 0; i < cart.length; i++)
        cartCard(i),
      totalPrice(),
      action('Start Over', () => updateCart(() => cart.clear())),
      FutureBuilder<dynamic>(
        future: restaurant,
        builder: (c, s) {
          if (s.hasError) return Text(errText(s.error!));
          if (!s.hasData) return const Text('Vérification des horaires…');
          return Text(s.data['ouvert'] == true
            ? 'Restaurant ouvert' : 'Restaurant fermé');
        },
      ),
      action('Actualiser les horaires',
        () => setState(() => restaurant = widget.api.call('/restaurant'))),
      choice('Méthode', mode, ['LIVRAISON', 'EMPORTER'],
        (v) => setState(() => mode = v!),
        display: (n) => n == 'EMPORTER' ? 'Importer' : 'Livraison'),
      if (mode == 'LIVRAISON') ...[
        field('Adresse', adresse),
        field('Consignes (facultatif)', consignes),
        field('Heure souhaitée à Tunis (AAAA-MM-JJTHH:mm, facultatif)', heure),
      ],
      field('Téléphone', telephone, type: TextInputType.phone),
      choice('Paiement à réception', payment,
        ['ESPECES', 'CARTE_A_RECEPTION'],
        (v) => setState(() => payment = v!)),
      if (cart.isNotEmpty)
        action('Valider commande', checkout),
    ]);
  }
}
