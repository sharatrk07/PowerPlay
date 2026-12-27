package com.boundarywear.chat.store;

import com.boundarywear.chat.engine.Model;
import com.boundarywear.chat.engine.Store;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

/** Reads from store-service over REST. The bot has no database of its own. */
@Component
public class StoreClient implements Store {
    private static final ParameterizedTypeReference<Map<String, Object>> OBJECT = new ParameterizedTypeReference<>() {};
    private static final ParameterizedTypeReference<List<Map<String, Object>>> LIST = new ParameterizedTypeReference<>() {};

    private final RestClient http;

    public StoreClient(@Value("${app.store-url}") String url) {
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(4));
        http = RestClient.builder().baseUrl(url).requestFactory(factory).build();
    }

    @Override
    public Model.Page search(Map<String, String> query) {
        var body = http.get().uri(uri -> {
            uri.path("/api/v1/products");
            query.keySet().forEach(key -> uri.queryParam(key, "{" + key + "}"));
            return uri.build(query);
        }).retrieve().body(OBJECT);
        return new Model.Page(rows(body.get("items")).stream().map(StoreClient::toProduct).toList(), number(body.get("total")));
    }

    @Override
    public Model.Detail product(String id) {
        var body = http.get().uri("/api/v1/products/{id}", id).retrieve().body(OBJECT);
        var variants = rows(body.get("variants")).stream()
            .map(v -> new Model.Variant((String) v.get("size"), (int) number(v.get("stock")))).toList();
        return new Model.Detail(toProduct(body), (String) body.get("description"), variants);
    }

    @Override
    public List<Model.City> league() {
        return http.get().uri("/api/v1/league").retrieve().body(LIST).stream()
            .map(t -> new Model.City((String) t.get("code"), (String) t.get("name"), (String) t.get("country"))).toList();
    }

    @Override
    public List<Model.Category> categories() {
        return http.get().uri("/api/v1/categories").retrieve().body(LIST).stream()
            .map(c -> new Model.Category((String) c.get("code"), (String) c.get("name"))).toList();
    }

    @Override
    public List<Model.Kind> kinds() {
        return http.get().uri("/api/v1/product-kinds").retrieve().body(LIST).stream()
            .map(k -> new Model.Kind((String) k.get("category"), (String) k.get("name"))).toList();
    }

    @Override
    public List<Model.Order> orders(String token) {
        if (!token.matches("[A-Za-z0-9._-]+")) return null;
        try {
            // The shopper's own token: the store decides what it may see
            return http.get().uri("/api/v1/orders").headers(h -> h.setBearerAuth(token)).retrieve().body(LIST).stream()
                .map(o -> new Model.Order(number(o.get("id")), (String) o.get("status"), (int) number(o.get("total_paise"))))
                .toList();
        } catch (HttpClientErrorException.Unauthorized | HttpClientErrorException.Forbidden e) {
            return null;
        }
    }

    @SuppressWarnings("unchecked")
    private static List<Map<String, Object>> rows(Object value) {
        return (List<Map<String, Object>>) value;
    }

    private static long number(Object value) {
        return ((Number) value).longValue();
    }

    private static Model.Product toProduct(Map<String, Object> p) {
        return new Model.Product(p.get("id").toString(), (String) p.get("name"), (int) number(p.get("price_paise")),
            (String) p.get("image_url"));
    }
}
