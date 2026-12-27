package com.boundarywear.chat.engine;

import java.util.List;

/** The data the bot reads from the store and the reply it sends to the browser. */
public final class Model {
    private Model() {}

    public record Product(String id, String name, int pricePaise, String image) {}
    public record Variant(String size, int stock) {}
    public record Detail(Product product, String description, List<Variant> variants) {}
    public record Page(List<Product> items, long total) {}
    public record Order(long id, String status, int totalPaise) {}
    public record City(String code, String name, String country) {}
    public record Category(String code, String name) {}
    /** One sort of product, without its team: "Track Pants" in shorts. */
    public record Kind(String category, String name) {}
    public record Link(String label, String path) {}
    public record Reply(String text, List<String> chips, List<Product> products, Link link) {}
}
