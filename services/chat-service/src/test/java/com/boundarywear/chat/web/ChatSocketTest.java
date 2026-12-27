package com.boundarywear.chat.web;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.handler.TextWebSocketHandler;

/** Starts the real service with no store behind it, and talks to it over a WebSocket. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = "app.store-url=http://localhost:1")
class ChatSocketTest {
    @Value("${local.server.port}")
    int port;

    @Test
    void greetsAndSurvivesAStoreOutage() throws Exception {
        var replies = new LinkedBlockingQueue<String>();
        var client = new TextWebSocketHandler() {
            @Override
            protected void handleTextMessage(WebSocketSession session, TextMessage message) {
                replies.add(message.getPayload());
            }
        };
        try (var session = new StandardWebSocketClient().execute(client, "ws://localhost:" + port + "/ws/chat")
                .get(5, TimeUnit.SECONDS)) {
            assertTrue(replies.poll(5, TimeUnit.SECONDS).contains("Hi!"));
            session.sendMessage(new TextMessage("{\"text\":\"jerseys\"}"));
            assertTrue(replies.poll(10, TimeUnit.SECONDS).contains("reach the store"));
        }
    }
}
