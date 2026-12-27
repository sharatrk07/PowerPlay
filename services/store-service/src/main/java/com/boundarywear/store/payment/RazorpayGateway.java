package com.boundarywear.store.payment;

import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.HexFormat;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

/* The only class that talks to Razorpay or touches the key secret. */
@Component
public class RazorpayGateway {
    private static final Logger log = LoggerFactory.getLogger(RazorpayGateway.class);

    private final String keyId;
    private final String secret;
    private final String webhookSecret;
    private final RestClient http;

    public RazorpayGateway(@Value("${app.payments.razorpay.key-id:}") String keyId,
                    @Value("${app.payments.razorpay.key-secret:}") String secret,
                    @Value("${app.payments.razorpay.webhook-secret:}") String webhookSecret,
                    @Value("${app.payments.razorpay.url:https://api.razorpay.com}") String url) {
        // This is a learning project: refuse to start with keys that move real money
        if (!keyId.isEmpty() && !keyId.startsWith("rzp_test_")) {
            throw new IllegalStateException("Only Razorpay test keys (rzp_test_) are allowed");
        }
        this.keyId = keyId;
        this.secret = secret;
        this.webhookSecret = webhookSecret;
        var factory = new JdkClientHttpRequestFactory(HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1).connectTimeout(Duration.ofSeconds(5)).build());
        factory.setReadTimeout(Duration.ofSeconds(10));
        this.http = RestClient.builder().baseUrl(url).requestFactory(factory).build();
    }

    public boolean configured() {
        return !keyId.isEmpty() && !secret.isEmpty();
    }

    public String keyId() {
        return keyId;
    }

    /* Returns the id of the new Razorpay order. */
    public String createOrder(int amountPaise, long orderId) {
        try {
            Map<?, ?> body = http.post().uri("/v1/orders")
                .headers(h -> h.setBasicAuth(keyId, secret))
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("amount", amountPaise, "currency", "INR", "receipt", "order-" + orderId))
                .retrieve()
                .body(Map.class);
            if (body != null && body.get("id") instanceof String id) {
                return id;
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Unexpected reply from Razorpay");
        } catch (RestClientException e) {
            log.warn("Razorpay order for order {} failed: {}", orderId, e.getMessage());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not reach Razorpay");
        }
    }

    public boolean webhookConfigured() {
        return !webhookSecret.isEmpty();
    }

    /* Checkout signs "razorpayOrderId|paymentId" with the key secret. */
    public boolean signed(String razorpayOrderId, String paymentId, String signature) {
        return matches(secret, (razorpayOrderId + "|" + paymentId).getBytes(StandardCharsets.UTF_8), signature);
    }

    /* A webhook is signed over the exact bytes of its body, with the separate webhook secret. */
    public boolean webhookSigned(byte[] body, String signature) {
        return matches(webhookSecret, body, signature);
    }

    private static boolean matches(String key, byte[] message, String signature) {
        try {
            var mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            var expected = HexFormat.of().formatHex(mac.doFinal(message));
            return MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8),
                signature.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}
