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

    @GetMapping("/categories")
    public List<Map<String, Object>> categories() {
        return jdbc.sql("SELECT * FROM categories ORDER BY name").query().listOfRows();
    }

    /** Each sort of product on sale, without the team in its name. The chat assistant learns its words from this. */
    @GetMapping("/product-kinds")
    public List<Map<String, Object>> kinds() {
        return jdbc.sql("""
                SELECT DISTINCT p.category_code AS category,
                    CASE WHEN starts_with(p.name, t.name || ' ') THEN substr(p.name, length(t.name) + 2) ELSE p.name END AS name
                FROM products p LEFT JOIN league_teams t ON t.code = p.league_team_code
                WHERE p.active AND NOT (p.league_team_code IS NOT NULL AND p.customisable)
                ORDER BY 1, 2""")
            .query().listOfRows();
    }
}
