package com.boundarywear.store.payment;

import com.boundarywear.store.order.OrderService;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.UUID;
import org.springframework.boot.json.JsonParserFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/*
 * Razorpay calls this itself, so a payment is recorded even if the shopper closes the tab.
 * There is no login here: the signature over the body is what proves who sent it.
 */
@RestController
public class RazorpayWebhookController {
    private record Ours(long orderId, UUID user) {}

    private final RazorpayGateway razorpay;
    private final OrderService orders;
    private final JdbcClient jdbc;

    public RazorpayWebhookController(RazorpayGateway razorpay, OrderService orders, JdbcClient jdbc) {
        this.razorpay = razorpay;
        this.orders = orders;
        this.jdbc = jdbc;
    }

    // One transaction: if anything fails, the event is not marked as seen and Razorpay sends it again
    @PostMapping("/api/v1/payments/razorpay/webhook")
    @Transactional
    public void receive(@RequestBody byte[] body,
                 @RequestHeader(value = "X-Razorpay-Signature", defaultValue = "") String signature,
                 @RequestHeader(value = "X-Razorpay-Event-Id", defaultValue = "") String eventId) {
        if (!razorpay.webhookConfigured()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "The webhook is not set up");
        }
        if (!razorpay.webhookSigned(body, signature)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Bad signature");
        }
        var event = JsonParserFactory.getJsonParser().parseMap(new String(body, StandardCharsets.UTF_8));
        var name = event.get("event");
        if (!"payment.captured".equals(name) && !"order.paid".equals(name)) {
            return;
        }
        // The same event can be delivered more than once
        if (!eventId.isEmpty() && jdbc.sql("INSERT INTO payment_events (event_id) VALUES (:id) ON CONFLICT DO NOTHING")
                .param("id", eventId).update() == 0) {
            return;
        }
        var payment = child(child(child(event, "payload"), "payment"), "entity");
        if (!(payment.get("order_id") instanceof String providerOrder) || !(payment.get("id") instanceof String paymentId)) {
            return;
        }
        // Payments for orders we did not create are acknowledged and ignored
        var ours = jdbc.sql("""
                SELECT o.id, o.user_id FROM payments p JOIN orders o ON o.id = p.order_id
                WHERE p.provider_order_id = :provider""")
            .param("provider", providerOrder)
            .query((rs, n) -> new Ours(rs.getLong("id"), rs.getObject("user_id", UUID.class)))
            .optional();
        if (ours.isEmpty()) {
            return;
        }
        jdbc.sql("UPDATE payments SET status = 'CAPTURED', provider_payment_id = :payment WHERE provider_order_id = :provider")
            .param("payment", paymentId).param("provider", providerOrder).update();
        orders.settle(ours.get().user(), ours.get().orderId());
    }

    private static Map<?, ?> child(Map<?, ?> parent, String key) {
        return parent.get(key) instanceof Map<?, ?> map ? map : Map.of();
    }
}
