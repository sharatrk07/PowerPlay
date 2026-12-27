package com.boundarywear.store.admin;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/* SecurityConfig lets only the ADMIN role reach /api/v1/admin/**. */
@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {
    public record Status(@NotBlank String status) {}
    public record ProductChange(@Min(1) @Max(100000) int priceRupees, boolean active) {}
    public record Stock(@Min(0) @Max(100000) int stock) {}

    private final JdbcClient jdbc;

    public AdminController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/orders")
    public List<Map<String, Object>> orders(@RequestParam(defaultValue = "") String status) {
        var orders = jdbc.sql("""
                SELECT o.id, o.status, o.total_paise, o.created_at, u.email,
                       concat_ws(', ', o.shipping_address->>'line1', o.shipping_address->>'line2',
                                 o.shipping_address->>'city', o.shipping_address->>'state',
                                 o.shipping_address->>'pincode') AS address
                FROM orders o JOIN users u ON u.id = o.user_id
                WHERE :status = '' OR o.status = :status
                ORDER BY o.id DESC LIMIT 100""")
            .param("status", status).query().listOfRows();
        if (orders.isEmpty()) {
            return orders;
        }
        var items = jdbc.sql("""
                SELECT oi.order_id, oi.id, p.name, v.size, oi.quantity,
                       d.design->>'name' AS custom_name, d.design->>'number' AS custom_number
                FROM order_items oi
                JOIN product_variants v ON v.id = oi.variant_id
                JOIN products p ON p.id = v.product_id
                LEFT JOIN designs d ON d.id = oi.design_id
                WHERE oi.order_id IN (:ids) ORDER BY p.name""")
            .param("ids", orders.stream().map(o -> o.get("id")).toList())
            .query().listOfRows().stream()
            .collect(Collectors.groupingBy(i -> i.get("order_id")));
        orders.forEach(o -> o.put("items", items.getOrDefault(o.get("id"), List.of())));
        return orders;
    }

    // An order only moves forward: PAID, then SHIPPED, then DELIVERED. Payment sets PAID, never this.
    @PutMapping("/orders/{id}/status")
    @Transactional
    public void status(@PathVariable long id, @Valid @RequestBody Status body) {
        String from = switch (body.status()) {
            case "SHIPPED" -> "PAID";
            case "DELIVERED" -> "SHIPPED";
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use SHIPPED or DELIVERED");
        };
        int changed = jdbc.sql("UPDATE orders SET status = :to WHERE id = :id AND status = :from")
            .param("to", body.status()).param("id", id).param("from", from).update();
        if (changed == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The order is not " + from);
        }
        jdbc.sql("INSERT INTO order_status_history (order_id, status) VALUES (:id, :status)")
            .param("id", id).param("status", body.status()).update();
    }

    @GetMapping("/products")
    public List<Map<String, Object>> products(@RequestParam(defaultValue = "") String q) {
        return jdbc.sql("""
                SELECT p.id, p.name, p.category_code, p.price_paise, p.active,
                       (SELECT coalesce(sum(v.stock), 0) FROM product_variants v WHERE v.product_id = p.id) AS stock
                FROM products p WHERE p.name ILIKE :q ORDER BY p.active DESC, p.name, p.id LIMIT 1000""")
            .param("q", "%" + q.trim() + "%").query().listOfRows();
    }

    @PutMapping("/products/{id}")
    public void product(@PathVariable UUID id, @Valid @RequestBody ProductChange body) {
        int changed = jdbc.sql("UPDATE products SET price_paise = :price, active = :active WHERE id = :id")
            .param("price", body.priceRupees() * 100).param("active", body.active()).param("id", id).update();
        if (changed == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found");
        }
    }

    @GetMapping("/products/{id}/variants")
    public List<Map<String, Object>> variants(@PathVariable UUID id) {
        return jdbc.sql("""
                SELECT id, size, colour, fit, stock,
                       (SELECT coalesce(sum(r.quantity), 0) FROM stock_reservations r
                        WHERE r.variant_id = v.id AND r.expires_at > now()) AS held
                FROM product_variants v WHERE product_id = :id
                ORDER BY colour, array_position(ARRAY['S','M','L','XL','XXL','SH','LH'], size)""")
            .param("id", id).query().listOfRows();
    }

    // Stock can't drop below what shoppers are paying for right now
    @PutMapping("/variants/{id}")
    @Transactional
    public void stock(@PathVariable UUID id, @Valid @RequestBody Stock body) {
        jdbc.sql("SELECT stock FROM product_variants WHERE id = :id FOR UPDATE")
            .param("id", id).query(Integer.class).optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Size not found"));
        int held = jdbc.sql("""
                SELECT coalesce(sum(quantity), 0) FROM stock_reservations
                WHERE variant_id = :id AND expires_at > now()""")
            .param("id", id).query(Integer.class).single();
        if (body.stock() < held) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, held + " are held in unpaid orders");
        }
        jdbc.sql("UPDATE product_variants SET stock = :stock WHERE id = :id")
            .param("stock", body.stock()).param("id", id).update();
    }
}
