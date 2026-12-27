package com.boundarywear.chat.engine;

import com.boundarywear.chat.engine.Model.Category;
import com.boundarywear.chat.engine.Model.City;
import com.boundarywear.chat.engine.Model.Kind;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * The shop's words, worked out from what the store holds: team names, category names and product names.
 * A team, category or product added to the database is understood without a change here.
 */
final class Vocabulary {
    /** An item named by its last word, such as "cap", and the words that come before it in product names. */
    record Item(String category, String head, Set<String> modifiers) {}

    /** Last words that name a bundle rather than the thing: a "Sticker Pack" is asked for as stickers. */
    private static final Set<String> BUNDLES = Set.of("pack", "set", "pair");

    final List<City> teams;
    final Map<String, String> categoryWords = new LinkedHashMap<>();
    final Map<String, String> categoryNames = new LinkedHashMap<>();
    final Map<String, Item> items = new LinkedHashMap<>();
    /** Words such as "training" or "kashmir", with the categories whose products use them. */
    final Map<String, Set<String>> modifiers = new LinkedHashMap<>();
    /** City and nickname to team codes; a city with two teams has both. */
    final Map<String, String> cities = new LinkedHashMap<>();
    final Map<String, String> nicknames = new LinkedHashMap<>();
    final Map<String, String> teamNames = new LinkedHashMap<>();

    Vocabulary(List<City> teams, List<Category> categories, List<Kind> kinds) {
        this.teams = teams;
        for (City team : teams) {
            var words = words(team.name());
            String nickname = words.getLast();
            teamNames.put(team.code(), team.name());
            nicknames.put(nickname, team.code());
            if (team.code().length() >= 4) nicknames.putIfAbsent(team.code(), team.code());
            if (words.size() > 1) {
                String city = String.join(" ", words.subList(0, words.size() - 1));
                cities.merge(city, team.code(), (first, second) -> first + "," + second);
                if (cities.get(city).contains(",")) {
                    teamNames.put(cities.get(city), team.name().substring(0, team.name().lastIndexOf(' ')));
                }
            }
        }
        for (Category category : categories) {
            String code = category.code();
            categoryNames.put(code, category.name().toLowerCase(Locale.ROOT));
            categoryWords.put(code, code);
            categoryWords.put(plural(code), code);
        }
        var own = Set.copyOf(categoryWords.keySet());
        // everyday words for the same things
        if (categoryNames.containsKey("tee")) {
            categoryWords.put("tshirt", "tee");
            categoryWords.put("tshirts", "tee");
        }
        for (Category category : categories) {
            for (String word : words(category.name())) {
                if (!word.equals("and")) categoryWords.putIfAbsent(word, category.code());
            }
        }
        for (Kind kind : kinds) {
            var words = new ArrayList<>(words(kind.name()));
            while (words.size() > 1 && BUNDLES.contains(words.getLast())) words.removeLast();
            if (words.isEmpty()) continue;
            String head = words.removeLast();
            words.forEach(word -> modifiers.computeIfAbsent(word, w -> new LinkedHashSet<>()).add(kind.category()));
            if (own.contains(head)) continue; // "Logo Tee": the last word is the category itself
            var item = items.computeIfAbsent(head, h -> new Item(kind.category(), h, new LinkedHashSet<>()));
            item.modifiers().addAll(words);
            for (String form : forms(head)) items.putIfAbsent(form, item);
        }
    }

    Set<String> teamWords() {
        var all = new LinkedHashSet<>(cities.keySet());
        all.addAll(nicknames.keySet());
        return all;
    }

    private static List<String> words(String name) {
        String clean = name.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9 -]", " ").trim();
        return clean.isEmpty() ? List.of() : List.of(clean.split("\\s+"));
    }

    /** A word with its plural or singular: cap and caps, scarf and scarves, socks and sock. */
    private static List<String> forms(String word) {
        if (word.endsWith("s")) return List.of(word, word.substring(0, word.length() - 1));
        if (word.endsWith("f")) return List.of(word, plural(word), word.substring(0, word.length() - 1) + "ves");
        return List.of(word, plural(word));
    }

    private static String plural(String word) {
        if (word.endsWith("s")) return word;
        if (word.endsWith("y")) return word.substring(0, word.length() - 1) + "ies";
        return word + "s";
    }
}
