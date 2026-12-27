package com.boundarywear.store.payment;

import com.boundarywear.store.order.OrderService;
import java.util.Map;
import java.util.UUID;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/* Pretend payment. It exists only when app.payments.stub=true and no Razorpay key is set. */
@RestController
@ConditionalOnExpression("${app.payments.stub:false} and '${app.payments.razorpay.key-id:}' == ''")
public class StubPaymentController {
    private final OrderService orders;

    public StubPaymentController(OrderService orders) {
        this.orders = orders;
    }

    @PostMapping("/api/v1/payments/stub/{orderId}")
    public Map<String, Object> pay(@AuthenticationPrincipal Jwt jwt, @PathVariable long orderId) {
        return orders.pay(UUID.fromString(jwt.getSubject()), orderId);
    }
}
