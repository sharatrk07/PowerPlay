package com.boundarywear.store.catalog;

import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class CatalogController {
    private final JdbcClient jdbc;

    public CatalogController(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/teams")
    public List<Map<String, Object>> teams() {
        return jdbc.sql("SELECT * FROM teams ORDER BY name").query().listOfRows();
    }

    @GetMapping("/categories")
    public List<Map<String, Object>> categories() {
        return jdbc.sql("SELECT * FROM categories ORDER BY name").query().listOfRows();
    }
}
