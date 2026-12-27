package com.boundarywear.store.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@SpringBootTest
@Testcontainers
class ProductCatalogTest {
    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    @Autowired
    ProductController products;

    @Test
    void filtersByTeamCategoryColourAndPrice() {
        var result = products.list(new ProductController.Filter(
            "hoodie", "thunder", "yellow", null, null, null, 1900, null, "cheapest", null, null));

        assertThat(result.total()).isEqualTo(2);
        assertThat(result.items().getFirst().get("name")).isEqualTo("Chennai Thunder Sweatshirt");
        assertThat(result.items().getFirst().get("team_name")).isEqualTo("Chennai Thunder");
    }

    @Test
    void sellsGearForEveryTeamButNotThePrintedJersey() {
        var result = products.list(new ProductController.Filter(
            null, null, null, null, null, null, null, null, "dearest", 0, 3));

        assertThat(result.items()).hasSize(3);
        assertThat(result.total()).isEqualTo(540);
        assertThat(result.items().getFirst().get("price_paise")).isEqualTo(499900);
    }

    @Test
    void aCityWithTwoTeamsCanBeSearchedAsOne() {
        var result = products.list(new ProductController.Filter(
            null, "embers,orbit", null, null, null, null, null, null, null, null, null));

        assertThat(result.total()).isEqualTo(60);
    }

    @Test
    void everyProductHasAnImageAndTheSizeFilterWorks() {
        var all = products.list(new ProductController.Filter(
            null, null, null, null, null, null, null, null, null, 0, 100));
        assertThat(all.items()).allSatisfy(p -> assertThat(p.get("image_url")).isNotNull());

        var bats = products.list(new ProductController.Filter(
            null, null, null, "LH", null, null, null, null, null, null, null));
        assertThat(bats.total()).isEqualTo(54);
    }
}
