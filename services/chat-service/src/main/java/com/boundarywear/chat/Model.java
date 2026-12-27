package com.boundarywear.chat;

import java.util.List;

/** The data the bot reads from the store and the reply it sends to the browser. */
final class Model {
    private Model() {}

    record Product(String id, String name, int pricePaise, String image) {}
    record Variant(String size, int stock) {}
    record Detail(Product product, String description, List<Variant> variants) {}
    record Page(List<Product> items, long total) {}
    record Order(long id, String status, int totalPaise) {}
    record City(String code, String name) {}
    record Link(String label, String path) {}
    record Reply(String text, List<String> chips, List<Product> products, Link link) {}
}
