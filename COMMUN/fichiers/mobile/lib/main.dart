import 'package:flutter/material.dart';
import 'api.dart';
import 'auth_restaurant.dart';
import 'pizza_menu.dart';
import 'cart_checkout.dart';
import 'history_favorites.dart';
import 'profile.dart';
import 'driver_deliveries.dart';
import 'shared.dart';

void main() {
  runApp(MaterialApp(
    debugShowCheckedModeBanner: false,
    theme: ThemeData(
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: const Color(0xFFB34322),
      ),
      scaffoldBackgroundColor: const Color(0xFFFFF8EE),
    ),
    home: const PizzaApp(),
  ));
}

class PizzaApp extends StatefulWidget {
  const PizzaApp({super.key});

  @override
  State<PizzaApp> createState() => _PizzaAppState();
}

class _PizzaAppState extends State<PizzaApp> {
  final api = Api();
  final cart = <Map<String, dynamic>>[];

  Map<String, dynamic>? user;
  String page = 'menu';
  bool busy = false;

  // Afficher un message
  void notify(String message) {
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(message)),
      );
    }
  }

  // Gestion des opérations
  Future<void> run(Future<void> Function() fn) async {
    if (busy) return;
    setState(() => busy = true);
    try {
      await fn();
      notify('Opération réussie');
    } catch (e) {
      notify(errText(e));
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  // Ajouter au panier
  void add(Map<String, dynamic> line) {
    setState(() => cart.add(line));
  }

  // Actualiser le profil
  void update(Map<String, dynamic> u) {
    setState(() => user = u);
  }

  // Connexion
  void login(Map<String, dynamic> u) {
    setState(() {
      user = u;
      page = u['role'] == 'LIVREUR' ? 'driver' : 'menu';
    });
  }

  // Déconnexion
  void logout() {
    run(() async {
      try {
        await api.call('/auth/logout', method: 'POST');
      } catch (_) {}
      api.token = null;
      if (mounted) setState(() {
        user = null;
        cart.clear();
        page = 'menu';
      });
    });
  }

  // Choisir la page à afficher
  Widget currentPage() {
    switch (page) {
      case 'login':
        return AuthPage(api: api, run: run, login: login);
      case 'restaurant':
        return RestaurantPage(api: api);
      case 'cart':
        return CartPage(
          api: api,
          run: run,
          cart: cart,
          user: user,
          changed: () => setState(() {}),
        );
      case 'history':
        return HistoryPage(api: api, run: run, add: add);
      case 'profile':
        return ProfilePage(api: api, run: run, user: user!, update: update);
      case 'driver':
        return DriverPage(api: api, run: run, user: user!, update: update);
      default:
        return MenuPage(
          api: api,
          run: run,
          add: add,
          logged: user?['role'] == 'USER',
        );
    }
  }

  @override
  Widget build(BuildContext context) {
    final driver = user?['role'] == 'LIVREUR';
    final client = user?['role'] == 'USER';
    final pages = driver
      ? ['driver', 'profile']
      : [
          'menu',
          'restaurant',
          'cart',
          if (client) 'history',
          if (client) 'profile',
          if (user == null) 'login',
        ];
    final labels = {
      'menu': 'Menu',
      'restaurant': 'Restaurant',
      'cart': 'Panier (${cart.length})',
      'history': 'Historique / favoris',
      'profile': 'Profil',
      'driver': 'Livraisons',
      'login': 'Connexion',
    };
    return Scaffold(
      appBar: AppBar(
        title: const Text('Pizza Pete’s'),
        backgroundColor: const Color(0xFF17283D),
        foregroundColor: Colors.white,
        actions: [
          if (user != null)
            IconButton(
              icon: const Icon(Icons.logout),
              onPressed: logout,
            ),
        ],
      ),
      drawer: Drawer(
        child: ListView(children: [
          const DrawerHeader(
            child: Text('Pizza Pete’s', style: TextStyle(fontSize: 24)),
          ),
          for (final p in pages) ListTile(
            title: Text(labels[p]!),
            onTap: () {
              setState(() => page = p);
              Navigator.pop(context);
            },
          ),
        ]),
      ),
      body: Column(children: [
        if (busy) const LinearProgressIndicator(),
        Expanded(child: currentPage()),
      ]),
    );
  }
}
