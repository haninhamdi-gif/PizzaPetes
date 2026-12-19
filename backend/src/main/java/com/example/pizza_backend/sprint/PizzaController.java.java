package com.example.pizza_backend.sprint;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.example.pizza_backend.sprint.model.LigneCommande;

@RestController
@RequestMapping("/api/sprint2")
public class PizzaQuoteController {
    final PizzaPricingService service;

    public PizzaQuoteController(PizzaPricingService service) {
        this.service = service;
    }

    @PostMapping("/quote")
    public Object quote(@RequestBody Map<String, Object> m) {
        return service.line(m);
    }

    @PostMapping("/cart/quote")
    public Object cartQuote(@RequestBody List<Map<String, Object>> items) {
        List<LigneCommande> lines = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        for (Map<String, Object> item : items) {
            LigneCommande line = service.line(item);
            lines.add(line);
            total = total.add(line.getTotal());
        }
        return Map.of("items", lines, "total", total);
    }
}
