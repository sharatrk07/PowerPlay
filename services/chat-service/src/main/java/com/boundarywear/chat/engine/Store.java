package com.boundarywear.chat.engine;

import java.util.List;
import java.util.Map;

/** What the bot needs from the store service. Tests use an in-memory version. */
public interface Store {
    Model.Page search(Map<String, String> query);

    Model.Detail product(String id);

    List<Model.City> league();

    List<Model.Category> categories();

    List<Model.Kind> kinds();

    /** The signed-in shopper's orders, newest first; null when the token is missing or refused. */
    List<Model.Order> orders(String token);
}
