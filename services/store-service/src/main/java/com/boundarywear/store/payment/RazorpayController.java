package com.boundarywear.store.payment;

import com.boundarywear.store.order.OrderService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/payments/razorpay")
public class RazorpayController {
    public record Start(String keyId, String razorpayOrderId, int amount, int secondsLeft) {}
    public record Proof(@NotBlank String razorpayOrderId, @NotBlank String razorpayPaymentId,
                 @NotBlank String razorpaySignature) {}
    private record Due(int amount, int secondsLeft) {}

    private final RazorpayGateway razorpay;
    private final OrderService orders;
    private final JdbcClient jdbc;

    public RazorpayController(RazorpayGateway razorpay, OrderService orders, JdbcClient jdbc) {
        this.razorpay = razorpay;
        this.orders = orders;
        this.jdbc = jdbc;
    }

    // Not transactional on purpose: no database locks are held while we wait for Razorpay
    @PostMapping("/{orderId}")
    public Start start(@AuthenticationPrincipal Jwt jwt, @PathVariable long orderId) {
        if (!razorpay.configured()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Razorpay is not set up");
        }
        orders.get(user(jwt), orderId); // 404 unless the order is theirs

        // The amount always comes from our database, never from the browser
        var due = jdbc.sql("""
                SELECT o.total_paise,
                       (SELECT floor(extract(epoch FROM min(r.expires_at) - clock_timestamp()))
                        FROM stock_reservations r WHERE r.order_id = o.id) AS seconds_left
                FROM orders o WHERE o.id = :id AND o.status = 'PENDING_PAYMENT'""")
            .param("id", orderId)
            .query((rs, n) -> new Due(rs.getInt("total_paise"), rs.getInt("seconds_left")))
            .optional()
            .filter(d -> d.secondsLeft() > 0)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT, "This order can no longer be paid"));

        // A second click reuses the same Razorpay order, which can only be paid once
        var providerOrder = jdbc.sql("SELECT provider_order_id FROM payments WHERE order_id = :id AND status = 'CREATED' LIMIT 1")
            .param("id", orderId).query(String.class).optional()
            .orElseGet(() -> {
                var created = razorpay.createOrder(due.amount(), orderId);
                jdbc.sql("INSERT INTO payments (order_id, provider_order_id, status) VALUES (:id, :provider, 'CREATED')")
                    .param("id", orderId).param("provider", created).update();
                return created;
            });
        return new Start(razorpay.keyId(), providerOrder, due.amount(), due.secondsLeft());
    }

    @PostMapping("/{orderId}/verify")
    public Map<String, Object> verify(@AuthenticationPrincipal Jwt jwt, @PathVariable long orderId,
                               @Valid @RequestBody Proof proof) {
        orders.get(user(jwt), orderId);
        if (!razorpay.configured()
                || !razorpay.signed(proof.razorpayOrderId(), proof.razorpayPaymentId(), proof.razorpaySignature())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The payment could not be verified");
        }
        // Recorded first, so money received is never forgotten even if the next step fails.
        // The Razorpay order must be one we created for this order.
        int known = jdbc.sql("""
                UPDATE payments SET status = 'CAPTURED', provider_payment_id = :payment
                WHERE order_id = :id AND provider_order_id = :provider""")
            .param("payment", proof.razorpayPaymentId()).param("id", orderId)
            .param("provider", proof.razorpayOrderId()).update();
        if (known == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The payment could not be verified");
        }
        return orders.settle(user(jwt), orderId);
    }

    private static UUID user(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
