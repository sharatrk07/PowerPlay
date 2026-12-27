package com.boundarywear.chat.web;

import com.boundarywear.chat.engine.ChatEngine;
import com.boundarywear.chat.engine.Conversation;
import com.boundarywear.chat.engine.Model;
import com.boundarywear.chat.engine.Store;
import java.io.IOException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

/** One WebSocket connection is one conversation; its filters are dropped when it closes. */
@Component
public class ChatHandler extends TextWebSocketHandler {
    private static final Logger log = LoggerFactory.getLogger(ChatHandler.class);

    public record Incoming(String text, String token) {}

    private final ChatEngine engine;
    private final JsonMapper json;
    private final String version;

    public ChatHandler(Store store, JsonMapper json, @Value("${app.version}") String version) {
        this.engine = new ChatEngine(store);
        this.json = json;
        this.version = version;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws IOException {
        session.getAttributes().put("chat", new Conversation());
        log.info("chat-service {} opened a chat", version);
        send(session, engine.welcome());
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws IOException {
        var chat = (Conversation) session.getAttributes().get("chat");
        Model.Reply reply;
        try {
            var in = json.readValue(message.getPayload(), Incoming.class);
            reply = engine.reply(chat, in.text(), in.token());
        } catch (JacksonException e) {
            reply = plain("I couldn't read that message.");
        } catch (RestClientException e) {
            log.warn("store-service call failed: {}", e.getMessage());
            reply = plain("I can't reach the store right now. Please try again in a moment.");
        }
        send(session, reply);
    }

    private static Model.Reply plain(String text) {
        return new Model.Reply(text, List.of("Start over"), List.of(), null);
    }

    private void send(WebSocketSession session, Model.Reply reply) throws IOException {
        session.sendMessage(new TextMessage(json.writeValueAsString(reply)));
    }
}
