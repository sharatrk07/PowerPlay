package com.boundarywear.store.payment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import com.boundarywear.store.auth.AuthController;
import com.boundarywear.store.cart.AddressController;
import com.boundarywear.store.cart.CartController;
import com.boundarywear.store.order.OrderService;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.web.server.ResponseStatusException;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@SpringBootTest
@Testcontainers
class RazorpayPaymentTest {
    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    static final String SECRET = "not-a-real-secret";
    static final String HOOK_SECRET = "not-a-real-hook-secret";
    static final AtomicInteger created = new AtomicInteger();
    static HttpServer fakeRazorpay;

    // A tiny stand-in for Razorpay, so tests need no network and no real keys
    @DynamicPropertySource
    static void razorpay(DynamicPropertyRegistry registry) throws IOException {
        fakeRazorpay = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        fakeRazorpay.createContext("/v1/orders", exchange -> {
            var body = ("{\"id\":\"order_test" + created.incrementAndGet() + "\"}").getBytes(StandardCharsets.UTF_8);
            exchange.getRequestBody().readAllBytes();
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        fakeRazorpay.start();
        registry.add("app.payments.razorpay.url", () -> "http://127.0.0.1:" + fakeRazorpay.getAddress().getPort());
        registry.add("app.payments.razorpay.key-id", () -> "rzp_test_fake");
        registry.add("app.payments.razorpay.key-secret", () -> SECRET);
        registry.add("app.payments.razorpay.webhook-secret", () -> HOOK_SECRET);
    }

    @Autowired AuthController auth;
    @Autowired CartController carts;
    @Autowired AddressController addresses;
    @Autowired OrderService orders;
    @Autowired RazorpayController payments;
    @Autowired RazorpayWebhookController webhook;
    @Autowired JwtDecoder decoder;
    @Autowired JdbcClient jdbc;

    private record Order(Jwt buyer, long id, UUID variant) {}

    private Order order(String email, int skip) {
        var variant = jdbc.sql("SELECT v.id FROM product_variants v JOIN products p ON p.id = v.product_id "
                + "WHERE NOT p.customisable AND p.active ORDER BY v.id LIMIT 1 OFFSET :skip")
            .param("skip", skip).query(UUID.class).single();
        jdbc.sql("UPDATE product_variants SET stock = 5 WHERE id = :id").param("id", variant).update();
        var jwt = decoder.decode(auth.register(new AuthController.Register(email, "password123", "Test")).token());
        carts.add(jwt, new CartController.Add(variant, 1, null, null));
        var address = addresses.add(jwt, new AddressController.NewAddress("1 Test Road", null, "Bengaluru", "Karnataka", "560001"));
        var placed = orders.checkout(UUID.fromString(jwt.getSubject()), (UUID) address.get("id"), email);
        return new Order(jwt, ((Number) placed.get("id")).longValue(), variant);
    }

    private static String sign(String razorpayOrder, String payment) throws Exception {
        var mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return HexFormat.of().formatHex(mac.doFinal((razorpayOrder + "|" + payment).getBytes(StandardCharsets.UTF_8)));
    }

    private int stock(UUID variant) {
        return jdbc.sql("SELECT stock FROM product_variants WHERE id = :id").param("id", variant).query(Integer.class).single();
    }

    @Test
    void aSignedPaymentCompletesTheOrderOnce() throws Exception {
        var order = order("rzp@example.com", 0);
        var start = payments.start(order.buyer(), order.id());
        assertThat(payments.start(order.buyer(), order.id()).razorpayOrderId()).isEqualTo(start.razorpayOrderId());

        var forged = new RazorpayController.Proof(start.razorpayOrderId(), "pay_1", "0000");
        assertThatThrownBy(() -> payments.verify(order.buyer(), order.id(), forged))
            .isInstanceOf(ResponseStatusException.class);
        assertThat(stock(order.variant())).isEqualTo(5);

        var proof = new RazorpayController.Proof(start.razorpayOrderId(), "pay_1", sign(start.razorpayOrderId(), "pay_1"));
        assertThat(payments.verify(order.buyer(), order.id(), proof).get("status")).isEqualTo("PAID");
        assertThat(payments.verify(order.buyer(), order.id(), proof).get("status")).isEqualTo("PAID");
        assertThat(stock(order.variant())).isEqualTo(4);
    }

    @Test
    void moneyArrivingAfterTheHoldEndsIsFlaggedForRefund() throws Exception {
        var order = order("rzp-late@example.com", 1);
        var start = payments.start(order.buyer(), order.id());
        jdbc.sql("UPDATE stock_reservations SET expires_at = now() - interval '1 minute' WHERE order_id = :id")
            .param("id", order.id()).update();

        var proof = new RazorpayController.Proof(start.razorpayOrderId(), "pay_2", sign(start.razorpayOrderId(), "pay_2"));
        assertThat(payments.verify(order.buyer(), order.id(), proof).get("status")).isEqualTo("REFUND_REQUIRED");
        assertThat(stock(order.variant())).isEqualTo(5);
    }

    @Test
    void theWebhookCompletesTheOrderWithoutTheBrowser() throws Exception {
        var order = order("rzp-hook@example.com", 2);
        var start = payments.start(order.buyer(), order.id());
        var body = ("{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":"
            + "{\"id\":\"pay_3\",\"order_id\":\"" + start.razorpayOrderId() + "\"}}}}").getBytes(StandardCharsets.UTF_8);
        var mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(HOOK_SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        var signature = HexFormat.of().formatHex(mac.doFinal(body));

        assertThatThrownBy(() -> webhook.receive(body, "0000", "evt_1")).isInstanceOf(ResponseStatusException.class);
        assertThat(stock(order.variant())).isEqualTo(5);

        webhook.receive(body, signature, "evt_1");
        webhook.receive(body, signature, "evt_1");
        webhook.receive(body, signature, "evt_2");
        assertThat(orders.get(UUID.fromString(order.buyer().getSubject()), order.id()).get("status")).isEqualTo("PAID");
        assertThat(stock(order.variant())).isEqualTo(4);
    }
}
