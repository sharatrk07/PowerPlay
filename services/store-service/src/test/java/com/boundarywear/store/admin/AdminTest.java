package com.boundarywear.store.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import com.boundarywear.store.auth.AuthController;
import com.boundarywear.store.cart.AddressController;
import com.boundarywear.store.cart.CartController;
import com.boundarywear.store.order.OrderService;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.web.server.ResponseStatusException;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@SpringBootTest
@Testcontainers
class AdminTest {
    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    @Autowired AuthController auth;
    @Autowired CartController carts;
    @Autowired AddressController addresses;
    @Autowired OrderService orders;
    @Autowired AdminController admin;
    @Autowired JwtDecoder decoder;
    @Autowired JdbcClient jdbc;

    @Test
    void ordersMoveForwardAndHeldStockIsProtected() {
        var variant = jdbc.sql("SELECT v.id FROM product_variants v JOIN products p ON p.id = v.product_id "
                + "WHERE NOT p.customisable AND p.active ORDER BY v.id LIMIT 1").query(UUID.class).single();
        jdbc.sql("UPDATE product_variants SET stock = 5 WHERE id = :id").param("id", variant).update();
        var jwt = decoder.decode(auth.register(new AuthController.Register("admin-test@example.com", "password123", "Test")).token());
        var user = UUID.fromString(jwt.getSubject());
        carts.add(jwt, new CartController.Add(variant, 2, null, null));
        var address = addresses.add(jwt, new AddressController.NewAddress("1 Test Road", null, "Bengaluru", "Karnataka", "560001"));
        long id = ((Number) orders.checkout(user, (UUID) address.get("id"), "admin-test").get("id")).longValue();

        assertThatThrownBy(() -> admin.stock(variant, new AdminController.Stock(1)))
            .isInstanceOf(ResponseStatusException.class);
        admin.stock(variant, new AdminController.Stock(2));

        var shipped = new AdminController.Status("SHIPPED");
        assertThatThrownBy(() -> admin.status(id, shipped)).isInstanceOf(ResponseStatusException.class);
        orders.pay(user, id);
        admin.status(id, shipped);
        admin.status(id, new AdminController.Status("DELIVERED"));

        var row = admin.orders("DELIVERED").getFirst();
        assertThat(row.get("email")).isEqualTo("admin-test@example.com");
        assertThat((List<?>) row.get("items")).hasSize(1);
        assertThat((String) row.get("address")).contains("Bengaluru");
    }

    @Test
    void aProductCanBeRepricedAndHidden() {
        Map<String, Object> product = admin.products("").getFirst();
        var id = (UUID) product.get("id");
        admin.product(id, new AdminController.ProductChange(999, false));
        var saved = jdbc.sql("SELECT price_paise, active FROM products WHERE id = :id").param("id", id).query().singleRow();
        assertThat(saved.get("price_paise")).isEqualTo(99900);
        assertThat(saved.get("active")).isEqualTo(false);
        assertThat(admin.variants(id)).isNotEmpty();
        admin.product(id, new AdminController.ProductChange(999, true));  // the other test shops too
    }
}
