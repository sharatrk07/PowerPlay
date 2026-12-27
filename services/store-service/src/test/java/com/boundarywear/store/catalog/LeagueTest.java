package com.boundarywear.store.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@SpringBootTest
@Testcontainers
class LeagueTest {
    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

    @Autowired
    LeagueController league;

    @Test
    void returnsEveryTeamWithOnePlayerAndAJersey() {
        var teams = league.league();

        assertThat(teams).hasSize(18);
        assertThat(teams.stream().filter(t -> "AU".equals(t.get("country")))).hasSize(8);
        assertThat(teams).allSatisfy(t -> assertThat((List<?>) t.get("sizes")).hasSize(5));
        assertThat(teams.getFirst().get("name")).isEqualTo("Bengaluru Blaze");
        assertThat(teams).allSatisfy(t -> assertThat((List<?>) t.get("players")).hasSize(1));
    }
}
