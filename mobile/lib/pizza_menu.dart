import 'dart:math';
import 'package:flutter/material.dart';
import 'api.dart';
import 'shared.dart';

class MenuPage extends StatefulWidget {
  final Api api;
  final Run run;
  final ValueChanged<Map<String, dynamic>> add;
  final bool logged;
  final VoidCallback onCart;

  const MenuPage({
    super.key,
    required this.api,
    required this.run,
    required this.add,
    required this.logged,
    required this.onCart,
  });

  @override
  State<MenuPage> createState() => _MenuPageState();
}

class _MenuPageState extends State<MenuPage> {
  late Future<List<dynamic>> load;
  Future<dynamic>? quote;
  Map? pizza;
  String? taille, pate, sauce;
  String mode = 'EMPORTER', search = '';
  List<String> toppings = [];
  int quantity = 1;

  @override
  void initState() {
    super.initState();
    load = catalog();
  }

  // Récupérer le catalogue
  Future<List<dynamic>> catalog() {
    return Future.wait([
      widget.api.call('/pizzas'),
      widget.api.call('/options'),
    ]);
  }

  List<String> options(List data, String type) {
    final names = <String>[];
    for (final option in data) {
      if (option['type'] == type) {
        names.add(option['name'].toString());
      }
    }
    return names;
  }

  // Composition de la pizza
  Map<String, dynamic> get draft => {
    'pizzaId': pizza!['id'],
    'taille': taille,
    'pate': pate,
    'sauce': sauce,
    'garnitures': toppings.join(','),
    'quantite': quantity,
  };

  // Modifier la composition et demander le nouveau prix
  void update(VoidCallback change) {
    setState(() {
      change();
      quote = widget.api.call('/quote', method: 'POST', body: draft);
    });
  }

  // Choisir une pizza
  void select(Map p, List data, {bool surprise = false}) {
    String? pick(String type) {
      final names = options(data, type);
      if (names.isEmpty) return null;
      if (surprise) {
        return names[Random().nextInt(names.length)];
      }
      return names.first;
    }
    update(() {
      pizza = p;
      taille = pick('TAILLE');
      pate = pick('PATE');
      sauce = pick('SAUCE');
      quantity = 1;
      toppings = [];
      // Surprise me : 2 à 4 garnitures différentes au hasard (RG-06)
      if (surprise && p['customizable'] == true) {
        final names = options(data, 'GARNITURE').toList()..shuffle();
        final count = 2 + Random().nextInt(3);
        toppings.addAll(names.take(count));
      }
    });
  }

  // Recommander un favori
  void reorder() {
    widget.run(() async {
      final whole = await widget.api.call('/order-favorites') as List;
      if (whole.isNotEmpty) {
        final order = whole.last['order'];
        final requests = <Future<dynamic>>[];
        for (final item in order['items'] as List) {
          requests.add(widget.api.call('/quote',
            method: 'POST', body: lineInput(item)));
        }
        final lines = await Future.wait(requests);
        for (final l in lines) {
          widget.add({
            ...Map<String, dynamic>.from(l),
            'mode': order['mode']
          });
        }
        if (mounted) widget.onCart();
        return;
      }
      final favorites = await widget.api.call('/favorites') as List;
      if (favorites.isEmpty)
        throw Exception('Vous n’avez pas encore de favori.');
      final line = await widget.api.call('/quote',
        method: 'POST', body: lineInput(favorites.last));
      widget.add(Map<String, dynamic>.from(line));
      if (mounted) widget.onCart();
    });
  }

  // Ajouter au panier
  void addPizza() {
    widget.run(() async {
      final line = await widget.api.call('/quote',
        method: 'POST', body: draft);
      widget.add({...Map<String, dynamic>.from(line), 'mode': mode});
    });
  }

  // Enregistrer un favori
  void addFavorite() {
    widget.run(() async {
      await widget.api.call('/favorites', method: 'POST', body: draft);
    });
  }

  Widget photo(Map p) {
    final url = (p['imageUrl'] ?? '').toString();
    if (!url.startsWith('http'))
      return const Icon(Icons.local_pizza, size: 60);
    return Image.network(url,
      height: 100, width: 100, fit: BoxFit.cover,
      errorBuilder: (_, __, ___) =>
        const Icon(Icons.local_pizza, size: 60));
  }

  // Afficher le total calculé par le backend
  Widget totalPrice() {
    return FutureBuilder<dynamic>(
      future: quote,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting)
          return const Text('Calcul du prix...');
        if (snapshot.hasError)
          return Text(errText(snapshot.error!));
        final total = snapshot.data?['total'];
        return Text(
          'Total estimé : ${total == null ? '—' : money(total)}',
          style: Theme.of(context).textTheme.titleLarge,
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<dynamic>>(
      future: load,
      builder: (context, snapshot) {
        if (snapshot.hasError) return panel([
          Text(errText(snapshot.error!)),
          action('Réessayer', () => setState(() => load = catalog())),
        ]);
        if (!snapshot.hasData)
          return const Center(child: CircularProgressIndicator());
        final pizzas = snapshot.data![0] as List;
        final opts = snapshot.data![1] as List;
        final custom = [];
        final visible = [];
        for (final pizza in pizzas) {
          if (pizza['customizable'] == true) {
            custom.add(pizza);
          }
          final name = '${pizza['name']} ${pizza['category']}';
          if (name.toLowerCase().contains(search.toLowerCase())) {
            visible.add(pizza);
          }
        }

        // Récupérer le tarif affiché d'une option
        String price(String type, String? name) {
          for (final o in opts) {
            if (o['type'] == type && o['name'] == name)
              return money(o['price']);
          }
          return money(0);
        }
        return panel([
          Text('Composez votre pizza',
            style: Theme.of(context).textTheme.headlineSmall),
          if (custom.isNotEmpty) ...[
            action('New Order', () => select(custom.first, opts)),
            action('Surprise me', () => select(
              custom[Random().nextInt(custom.length)],
              opts, surprise: true)),
          ],
          if (widget.logged)
            action('Re-order my fave', reorder),
          ExpansionTile(
            title: const Text('Consulter les options et tarifs'),
            children: [
              for (final o in opts)
                ListTile(
                  title: Text("${o['type']} : ${o['name']}"),
                  trailing: Text('+${money(o['price'])}'),
                ),
            ],
          ),
          TextField(
            onChanged: (v) => setState(() => search = v),
            decoration: const InputDecoration(labelText: 'Rechercher une pizza'),
          ),
          if (pizza != null) ...[
            const Divider(),
            photo(pizza!),
            Text('Personnaliser ${pizza!['name']}',
              style: Theme.of(context).textTheme.titleLarge),
            choice('Réception', mode, ['EMPORTER', 'LIVRAISON'],
              (v) => setState(() => mode = v!),
              display: (n) => n == 'EMPORTER' ? 'Importer' : 'Livraison'),
            choice('Taille', taille, options(opts, 'TAILLE'),
              (v) => update(() => taille = v),
              display: (n) => '$n (+${price('TAILLE', n)})'),
            choice('Pâte', pate, options(opts, 'PATE'),
              (v) => update(() => pate = v),
              display: (n) => '$n (+${price('PATE', n)})'),
            choice('Sauce', sauce, options(opts, 'SAUCE'),
              (v) => update(() => sauce = v),
              display: (n) => '$n (+${price('SAUCE', n)})'),
            if (pizza!['customizable'] == true)
              for (final g in options(opts, 'GARNITURE'))
                CheckboxListTile(
                  title: Text('$g (+${price('GARNITURE', g)})'),
                  value: toppings.contains(g),
                  onChanged: (v) => update(() {
                    if (v == true)
                      toppings.add(g);
                    else
                      toppings.remove(g);
                  }),
                ),
            Row(children: [
              IconButton(
                onPressed: quantity > 1 ? () => update(() => quantity--) : null,
                icon: const Icon(Icons.remove),
              ),
              Text('$quantity'),
              IconButton(
                onPressed: quantity < 20 ? () => update(() => quantity++) : null,
                icon: const Icon(Icons.add),
              ),
            ]),
            totalPrice(),
            action('Ajouter au panier', addPizza),
            if (widget.logged)
              action('Ajouter aux favoris', addFavorite),
            const Divider(),
          ],
          for (final p in visible)
            Card(
              child: ListTile(
                leading: photo(p),
                title: Text('${p['name']}'),
                subtitle: Text('${p['description']} · ${money(p['basePrice'])}'),
                trailing: const Icon(Icons.add_circle_outline),
                onTap: () => select(p, opts),
              ),
            ),
        ]);
      },
    );
  }
}
