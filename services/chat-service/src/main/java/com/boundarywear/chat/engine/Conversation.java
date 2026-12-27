package com.boundarywear.chat.engine;

import java.util.List;

/** What has been said so far in one chat: the filters in force and the products last shown. */
public final class Conversation {
    String category, team, colour, size, item;
    Integer min, max;
    boolean cheapest;
    int page;
    public List<Model.Product> shown = List.of();
    Model.Product focus; // the product last talked about, so "it" means something

    public void clear() {
        category = team = colour = size = item = null;
        min = max = null;
        cheapest = false;
        page = 0;
        shown = List.of();
        focus = null;
    }

    public Conversation copy() {
        var c = new Conversation();
        c.category = category; c.team = team; c.colour = colour; c.size = size; c.item = item;
        c.min = min; c.max = max; c.cheapest = cheapest; c.page = page; c.shown = shown; c.focus = focus;
        return c;
    }

    public void take(Conversation other) {
        category = other.category; team = other.team; colour = other.colour; size = other.size; item = other.item;
        min = other.min; max = other.max; cheapest = other.cheapest; page = other.page; shown = other.shown; focus = other.focus;
    }
}
