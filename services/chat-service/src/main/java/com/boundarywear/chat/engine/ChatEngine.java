package com.boundarywear.chat.engine;

import static java.util.Map.entry;

import com.boundarywear.chat.engine.Model.Detail;
import com.boundarywear.chat.engine.Model.Link;
import com.boundarywear.chat.engine.Model.Product;
import com.boundarywear.chat.engine.Model.Reply;
import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Consumer;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Rule-based shopping help: reads a message, decides what was asked, and answers from store data only. */
public final class ChatEngine {
    public static final int PER_PAGE = 4;
    private static final List<String> START = List.of("Jerseys", "Gifts under ₹500", "Custom jersey", "My orders");

    private static final Map<String, String> CATEGORIES = Map.ofEntries(
        entry("jersey", "jersey"), entry("jerseys", "jersey"), entry("shirt", "jersey"), entry("shirts", "jersey"),
        entry("tee", "tee"), entry("tees", "tee"), entry("tshirt", "tee"), entry("tshirts", "tee"),
        entry("hoodie", "hoodie"), entry("hoodies", "hoodie"),
        entry("shorts", "shorts"), entry("bat", "bat"), entry("bats", "bat"),
        entry("accessory", "accessory"), entry("accessories", "accessory"));

    /** A particular item: its category and the word to search for. */
    private static final Map<String, String[]> ITEMS = Map.ofEntries(
        item("jacket", "hoodie", "jacket"), item("jackets", "hoodie", "jacket"),
        item("sweatshirt", "hoodie", "sweatshirt"), item("sweatshirts", "hoodie", "sweatshirt"),
        item("cap", "accessory", "cap"), item("caps", "accessory", "cap"),
        item("bottle", "accessory", "bottle"), item("bottles", "accessory", "bottle"), item("sipper", "accessory", "sipper"),
        item("bag", "accessory", "bag"), item("bags", "accessory", "bag"),
        item("keychain", "accessory", "keychain"), item("keychains", "accessory", "keychain"),
        item("scarf", "accessory", "scarf"), item("scarves", "accessory", "scarf"),
        item("sticker", "accessory", "sticker"), item("stickers", "accessory", "sticker"),
        item("badge", "accessory", "badge"), item("badges", "accessory", "badge"),
        item("headband", "accessory", "headband"), item("headbands", "accessory", "headband"),
        item("wristband", "accessory", "sweatbands"), item("wristbands", "accessory", "sweatbands"),
        item("sweatband", "accessory", "sweatbands"), item("sweatbands", "accessory", "sweatbands"),
        item("tennis", "bat", "tennis"), item("duffel", "accessory", "duffel"),
        item("kashmir", "bat", "kashmir"), item("willow", "bat", "willow"),
        item("polo", "tee", "polo"), item("polos", "tee", "polo"),
        item("pants", "shorts", "pants"), item("trousers", "shorts", "pants"),
        item("socks", "accessory", "socks"), item("mug", "accessory", "mug"), item("mugs", "accessory", "mug"),
        item("flag", "accessory", "flag"), item("flags", "accessory", "flag"),
        item("ball", "accessory", "ball"), item("balls", "accessory", "ball"),
        item("backpack", "accessory", "backpack"), item("backpacks", "accessory", "backpack"),
        item("snapback", "accessory", "snapback"));

    /** Words that pick out one range within a category, such as "training tee" or "match shorts". */
    private static final List<String> RANGES = List.of("fan", "logo", "practice", "training", "match", "track", "pro");

    /** Everyday words that are one letter away from a shop word and must not be "corrected". */
    private static final Set<String> NOT_TYPOS = Set.of("while", "where", "there", "these", "those", "share", "shift",
        "skirt", "start", "other", "about", "order", "block", "brown", "green", "wants", "board", "short", "store", "members", "calls", "paint");

    /** Cities as shoppers write them. A city with two teams searches both. */
    private static final Map<String, String> CITIES = Map.ofEntries(
        entry("bengaluru", "blaze"), entry("bangalore", "blaze"), entry("mumbai", "tide"), entry("chennai", "thunder"),
        entry("kolkata", "cobras"), entry("delhi", "falcons"), entry("hyderabad", "comets"), entry("jaipur", "storm"),
        entry("ahmedabad", "arrows"), entry("lucknow", "lancers"), entry("mohali", "mustangs"), entry("punjab", "mustangs"),
        entry("adelaide", "anchors"), entry("brisbane", "blitz"), entry("hobart", "gale"), entry("melbourne", "embers,orbit"),
        entry("perth", "flare"), entry("sydney", "sabres,volt"));

    private static final Map<String, String> NICKNAMES = Map.ofEntries(
        entry("blaze", "blaze"), entry("tide", "tide"), entry("thunder", "thunder"), entry("cobras", "cobras"),
        entry("falcons", "falcons"), entry("comets", "comets"), entry("sandstorm", "storm"), entry("storm", "storm"),
        entry("arrows", "arrows"), entry("lancers", "lancers"), entry("mustangs", "mustangs"), entry("anchors", "anchors"),
        entry("blitz", "blitz"), entry("gale", "gale"), entry("embers", "embers"), entry("orbit", "orbit"),
        entry("flare", "flare"), entry("sabres", "sabres"), entry("volt", "volt"));

    private static final Set<String> TEAM_WORDS = union(CITIES.keySet(), NICKNAMES.keySet());

    /** How a team filter is named back to the shopper. */
    private static final Map<String, String> TEAM_NAMES = Map.ofEntries(
        entry("blaze", "Bengaluru Blaze"), entry("tide", "Mumbai Tide"), entry("thunder", "Chennai Thunder"),
        entry("cobras", "Kolkata Cobras"), entry("falcons", "Delhi Falcons"), entry("comets", "Hyderabad Comets"),
        entry("storm", "Jaipur Sandstorm"), entry("arrows", "Ahmedabad Arrows"), entry("lancers", "Lucknow Lancers"),
        entry("mustangs", "Mohali Mustangs"), entry("anchors", "Adelaide Anchors"), entry("blitz", "Brisbane Blitz"),
        entry("gale", "Hobart Gale"), entry("embers", "Melbourne Embers"), entry("orbit", "Melbourne Orbit"),
        entry("flare", "Perth Flare"), entry("sabres", "Sydney Sabres"), entry("volt", "Sydney Volt"),
        entry("embers,orbit", "Melbourne"), entry("sabres,volt", "Sydney"));

    private static final Map<String, String> COLOURS = Map.ofEntries(entry("navy", "navy"), entry("blue", "blue"),
        entry("yellow", "yellow"), entry("purple", "purple"), entry("orange", "orange"), entry("teal", "teal"),
        entry("red", "red"), entry("green", "green"), entry("pink", "pink"), entry("black", "black"), entry("white", "white"));

    private static final Map<String, String> CATEGORY_NAMES = Map.of("jersey", "jerseys", "tee", "tees",
        "hoodie", "hoodies and jackets", "shorts", "shorts", "bat", "bats", "accessory", "accessories");

    private static final Map<String, String> STATUS = Map.of("PENDING_PAYMENT", "waiting for payment", "PAID", "paid",
        "SHIPPED", "shipped", "DELIVERED", "delivered", "EXPIRED", "expired", "REFUND_REQUIRED", "refund due");

    private static Set<String> union(Set<String> first, Set<String> second) {
        var all = new java.util.HashSet<>(first);
        all.addAll(second);
        return Set.copyOf(all);
    }

    private static Map.Entry<String, String[]> item(String word, String category, String search) {
        return entry(word, new String[] {category, search});
    }

    private final Store store;

    public ChatEngine(Store store) {
        this.store = store;
    }

    public Reply welcome() {
        return say("Hi! I can find products, check sizes and stock, help with a name-printed jersey and look up your orders. "
            + "Try \"Mumbai hoodie under ₹2000\".", START);
    }

    public Reply reply(Conversation c, String message, String token) {
        String text = fixTypos(clean(message));
        if (text.isEmpty()) return welcome();

        if (has(text, "\\b(start over|start again|reset|clear( all| filters)?)\\b")) {
            c.clear();
            return say("Filters cleared. What are you looking for?", START);
        }
        if (has(text, "\\b(how (do|can) (i|you) (order|buy)|how to (order|buy))\\b")) {
            return say("Open a product, pick a size, add it to your cart, then go to checkout and add your address.", START);
        }
        if (has(text, "\\b(my (last |latest |recent )?orders?|track(ing)?(?! (pants?|jackets?|trousers|tops?)\\b)|order status|my (parcel|package))\\b|\\border (number |no )?\\d+"
                + "|\\b(where|status|shipped|delivered|arrived?)\\b.*\\border\\b|\\border\\b.*\\b(status|shipped|delivered|arrived?)\\b")) {
            return orders(text, token);
        }
        if (has(text, "\\b(returns?|refunds?|exchange|cancel)\\b")) {
            return say("This is a learning project, so there is no returns or cancellation service, and no real money is taken.", START);
        }
        if (has(text, "\\b(delivery|deliver|shipping|ship)\\b")) {
            return say("Nothing is really shipped, as this is a learning project. An order's status moves from paid to shipped to delivered.",
                List.of("My orders", "Jerseys"));
        }
        if (has(text, "\\b(pay|payment|payments|upi|cod|cash|card|netbanking)\\b")) {
            return say("Payments run in Razorpay test mode, so no real money moves. Pay from your order page; I never ask for card or bank details.",
                List.of("My orders"));
        }
        if (has(text, "\\bsize (chart|guide)\\b|\\b(what|which) size\\b|\\bmeasurements?\\b|\\bwill .* fit\\b")) {
            return say("I don't have body measurements for these sizes. Clothing comes in S, M, L, XL and XXL, and bats in SH (short handle) "
                + "or LH (long handle). Ask about a product to see which sizes are in stock.", List.of("Jerseys", "Bats"));
        }
        if (has(text, "\\b(custom|customise|customize|customised|customized|personalise|personalize|printed|printing|print)\\b|\\bmy (own )?(name|number)\\b")) {
            var city = city(text);
            return new Reply("Name and number printing is on the T20 League jerseys" + (city == null ? "" : ", including " + city.name())
                + ". Pick a team, type your name and number, choose a size and add it to your cart.", START, List.of(),
                city == null ? new Link("Choose a T20 team", "/t20") : new Link("Design your " + city.name() + " jersey", "/t20/" + city.code()));
        }
        if (has(text, "^(hi|hii+|hello|hey|namaste|good (morning|afternoon|evening))( there| bot)?$")) return welcome();
        if (has(text, "^(thanks|thank you|thank u|thx|ok thanks|bye|goodbye)\\b|^(ok|okay|cool|nice|great|fine)$")) return say("Happy to help. Enjoy the match!", START);
        if (has(text, "^(help|menu|what can you do)$")) return welcome();

        var answer = about(c, text);
        if (answer != null) return answer;

        var city = city(text);
        if (city != null ? !wantsProducts(text) : has(text, "\\b(t20|league)\\b") && !wantsProducts(text)) {
            return new Reply(city == null ? "The T20 League has 18 teams, ten in India and eight in Australia, each with a home jersey you can put your name on."
                : "The " + city.name() + " home jersey can carry your name and number.", START, List.of(),
                city == null ? new Link("See the T20 League", "/t20") : new Link("Open " + city.name(), "/t20/" + city.code()));
        }
        if (has(text, "\\b(shoes?|sneakers?|helmets?|gloves|pads)\\b")) {
            return say("We don't sell that. We have jerseys, tees, hoodies and jackets, shorts, bats and accessories.",
                List.of("Jerseys", "Bats", "Accessories"));
        }
        if (has(text, "^((show|see) )?(more|next)( please| results| options)?$")) {
            if (c.shown.isEmpty()) return say("Tell me what you're looking for first.", START);
            c.page++;
            return search(c, "");
        }
        var reference = reference(c, text);
        if (reference != null && has(text, "\\b(available|in stock|do you have|is there|come in|sizes?|colou?rs?)\\b|^(is|does) ")) {
            return stock(c, reference, text);
        }
        if (has(text, "\\b(tell me (more )?about|details?|more (about|info)|info (on|about)|price of|how much|in stock|sizes? (of|for|in))\\b")
                || has(text, "\\b(first|second|third|fourth|last) (one|item|product)\\b")) {
            return details(c, text);
        }

        if (has(text, "\\b(compare|difference between|which is (better|cheaper))\\b")) return compare(c, text);
        if (!c.shown.isEmpty() && has(text, "\\b(cheaper|less expensive|lower price)\\b")) return priced(c, true);
        if (!c.shown.isEmpty() && has(text, "\\b(costlier|pricier|more expensive|premium|higher (price|end))\\b")) return priced(c, false);

        // "not red" or "without hoodies": the store cannot exclude, so say so and lift that filter instead
        String note = "";
        var excluded = find(text, "\\b(?:not|no|without|except|dont want|don t want|other than|apart from) (?:any |the )?([a-z0-9]+)\\b");
        if (excluded != null) {
            String word = excluded.group(1);
            if (COLOURS.containsKey(word)) c.colour = null;
            else if (TEAM_WORDS.contains(word)) c.team = null;
            else if (CATEGORIES.containsKey(word) || ITEMS.containsKey(word)) c.category = c.item = c.size = null;
            else word = null;
            if (word != null) {
                text = text.replace(excluded.group(), " ").trim();
                note = "I can't leave things out of a search, so I've just taken off that filter. ";
            }
        }

        var before = c.copy();
        if (apply(c, text) || !note.isEmpty()) return search(c, note);
        c.take(before);
        return say("Sorry, I didn't get that. I can search by item, team, colour, size and price, or help with orders and custom jerseys.", START);
    }

    /** Folds whatever filters the message mentions into the conversation. False if it mentions none. */
    private boolean apply(Conversation c, String text) {
        boolean found = false;
        String earlierCategory = c.category;
        boolean givesPrice = false, givesColour = false;
        for (var clear : Map.<String, Consumer<Conversation>>of(
                "price", x -> x.min = x.max = null, "colou?r", x -> x.colour = null,
                "size", x -> x.size = null, "team", x -> x.team = null).entrySet()) {
            if (has(text, "\\b(any|all) " + clear.getKey() + "s?\\b")) {
                clear.getValue().accept(c);
                text = text.replaceAll("\\b(any|all) " + clear.getKey() + "s?\\b", " ");
                found = true;
            }
        }

        Matcher m;
        if ((m = find(text, "^(\\d{2,5})$")) != null) { // a bare number is a budget
            c.max = number(m.group(1));
            c.min = null;
            found = givesPrice = true;
        } else if ((m = find(text, "\\b(?:between )?(\\d{2,6}) (?:and|to|-) ?(\\d{2,6})\\b")) != null) {
            c.min = Math.min(number(m.group(1)), number(m.group(2)));
            c.max = Math.max(number(m.group(1)), number(m.group(2)));
            found = givesPrice = true;
        } else if ((m = find(text, "\\b(?:under|below|less than|within|up ?to|max|at most) (\\d{2,6})\\b")) != null) {
            c.max = number(m.group(1));
            c.min = null;
            found = givesPrice = true;
        } else if ((m = find(text, "\\b(?:above|over|more than|at least|min) (\\d{2,6})\\b")) != null) {
            c.min = number(m.group(1));
            c.max = null;
            found = givesPrice = true;
        }

        String category = null, item = null;
        String size = size(text);
        for (String word : text.split(" ")) {
            if (ITEMS.containsKey(word)) { category = ITEMS.get(word)[0]; item = ITEMS.get(word)[1]; }
            else if (CATEGORIES.containsKey(word)) category = CATEGORIES.get(word);
        }
        // "something for practice" names a range without naming its category
        if (category == null) {
            if (has(text, "\\b(practice|training)\\b")) category = "shorts";
            else if (has(text, "\\btrack\\b")) category = "hoodie";
        }
        if (category != null) {
            if (!category.equals(c.category)) c.size = null; // bats and accessories use their own sizes
            c.category = category;
            c.item = item;
            found = true;
        }
        for (String word : text.split(" ")) {
            if (RANGES.contains(word) && c.category != null && !c.category.equals("accessory")) { c.item = word; found = true; }
        }
        for (var names : List.of(CITIES, NICKNAMES)) { // a nickname is more exact than its city
            for (String word : text.split(" ")) {
                if (names.containsKey(word)) { c.team = names.get(word); c.colour = null; found = true; }
            }
        }
        for (String word : text.split(" ")) {
            if (COLOURS.containsKey(word)) {
                c.colour = COLOURS.get(word);
                givesColour = true;
                if (!has(text, "\\b(" + String.join("|", TEAM_WORDS) + ")\\b")) c.team = null;
                found = true;
            }
        }
        if (size != null) { c.size = size; found = true; }
        if (has(text, "\\b(cheap|cheaper|cheapest|budget|affordable|low price|lowest)\\b")) { c.cheapest = true; found = true; }
        // A new kind of thing starts afresh: the old colour and price were about something else
        boolean newKind = category != null && earlierCategory != null && !category.equals(earlierCategory);
        if (has(text, "\\b(gifts?|presents?|suggest|recommend|something|anything|everything|stuff|things|gear|merch|merchandise|products|all products|popular|best|new|latest)\\b")) {
            if (category == null) {
                c.category = c.item = c.size = null;
                newKind = true;
                if (!has(text, "\\b(" + String.join("|", TEAM_WORDS) + ")\\b")) c.team = null;
            }
            found = true;
        }
        if (newKind) {
            if (!givesPrice) { c.min = c.max = null; c.cheapest = false; }
            if (!givesColour) c.colour = null;
        }
        if (found) c.page = 0;
        return found;
    }

    private static String size(String text) {
        Matcher m;
        if (has(text, "\\b(short handle)\\b")) return "SH";
        if (has(text, "\\b(long handle)\\b")) return "LH";
        if (has(text, "\\b(xxl|2xl|double xl)\\b")) return "XXL";
        if (has(text, "\\b(xl|extra large)\\b")) return "XL";
        if ((m = find(text, "\\bsize (s|m|l|sh|lh)\\b")) != null || (m = find(text, "^(s|m|l|sh|lh)$")) != null) {
            return m.group(1).toUpperCase(Locale.ROOT);
        }
        if (has(text, "\\bsmall\\b")) return "S";
        if (has(text, "\\bmedium\\b")) return "M";
        if (has(text, "\\blarge\\b")) return "L";
        return null;
    }

    private Reply search(Conversation c, String note) {
        var page = store.search(query(c));
        if (page.total() == 0) return relax(c);
        if (page.items().isEmpty()) {
            c.page = 0;
            return say("That's all of them.", List.of("Start over", "Jerseys"));
        }
        c.shown = page.items();
        var chips = new ArrayList<String>();
        if ((long) (c.page + 1) * PER_PAGE < page.total()) chips.add("Show more");
        chips.add("Tell me about the first one");
        if (page.total() > 1) chips.add("Compare the first and second");
        boolean clothing = c.category != null && !c.category.equals("bat") && !c.category.equals("accessory");
        if (c.category == null) chips.add("Jerseys");
        else if (c.team == null) chips.add("Mumbai");
        else if (clothing && c.size == null) chips.add("Size M");
        if (c.max == null) chips.add("Under ₹500");
        if (c.size != null) chips.add("Any size");
        chips.add("Start over");
        String found = c.page > 0 ? "Here are more " + describe(c) + "."
            : page.total() + " found: " + describe(c) + (c.cheapest || c.max != null ? ", cheapest first." : ".");
        return new Reply(note + found, chips, page.items(), "jersey".equals(c.category) ? printing(c.team) : null);
    }

    /** The shop lists supporter jerseys; the printed home jersey is designed on the team's page. */
    private static Link printing(String team) {
        return team == null || team.contains(",") ? new Link("Print your name on a home jersey", "/t20")
            : new Link("Print your name on the home jersey", "/t20/" + team);
    }

    /** Whether a message about a team asks for things to buy, not only for the team. */
    private static boolean wantsProducts(String text) {
        for (String word : text.split(" ")) {
            if (CATEGORIES.containsKey(word) || ITEMS.containsKey(word) || COLOURS.containsKey(word)) return true;
        }
        return has(text, "\\b(\\d{2,6}|cheap|cheaper|cheapest|budget|gifts?|stuff|things|gear|merch|merchandise|products|size)\\b");
    }

    /** Nothing matched, so drop one filter at a time and say which one was dropped. */
    private Reply relax(Conversation c) {
        String wanted = describe(c);
        var drops = new LinkedHashMap<String, Consumer<Conversation>>();
        if (c.size != null) drops.put("the size", x -> x.size = null);
        if (c.colour != null) drops.put("the colour", x -> x.colour = null);
        if (c.min != null || c.max != null) drops.put("the price limit", x -> x.min = x.max = null);
        if (c.team != null) drops.put("the team", x -> x.team = null);
        var trial = c.copy();
        var dropped = new ArrayList<String>();
        for (var drop : drops.entrySet()) {
            drop.getValue().accept(trial);
            dropped.add(drop.getKey());
            trial.page = 0;
            if (store.search(query(trial)).total() > 0) {
                c.take(trial);
                return search(c, "Nothing matched " + wanted + ". Without " + String.join(" and ", dropped) + ": ");
            }
        }
        c.clear();
        return say("Nothing matched " + wanted + ". I've cleared the filters.", START);
    }

    private static Map<String, String> query(Conversation c) {
        var q = new LinkedHashMap<String, String>();
        if (c.category != null) q.put("category", c.category);
        if (c.team != null) q.put("team", c.team);
        if (c.colour != null) q.put("colour", c.colour);
        if (c.size != null) q.put("size", c.size);
        if (c.min != null) q.put("minPrice", c.min.toString());
        if (c.max != null) q.put("maxPrice", c.max.toString());
        if (c.item != null) q.put("q", c.item);
        if (c.cheapest || c.max != null) q.put("sort", "cheapest");
        q.put("page", Integer.toString(c.page));
        q.put("pageSize", Integer.toString(PER_PAGE));
        return q;
    }

    private static String describe(Conversation c) {
        var words = new ArrayList<String>();
        if (c.colour != null) words.add(c.colour);
        if (c.team != null) words.add(TEAM_NAMES.get(c.team));
        if (c.item != null && RANGES.contains(c.item)) words.add(c.item + " " + CATEGORY_NAMES.get(c.category));
        else words.add(c.item != null ? (c.item.endsWith("s") ? c.item : c.item + "s")
            : c.category != null ? CATEGORY_NAMES.get(c.category) : "products");
        if (c.size != null) words.add("in size " + c.size);
        if (c.min != null && c.max != null) words.add("from " + rupees(c.min * 100) + " to " + rupees(c.max * 100));
        else if (c.max != null) words.add("up to " + rupees(c.max * 100));
        else if (c.min != null) words.add("from " + rupees(c.min * 100));
        return String.join(" ", words);
    }

    private Reply details(Conversation c, String text) {
        Product product = reference(c, text);

        if (product == null) {
            String name = text.replaceAll("\\b(tell|me|more|about|details?|info|on|price|of|how|much|is|are|in|stock|sizes?|for|the|a|an|it|this|that|one|do|you|have|what|does|cost)\\b", " ")
                .replaceAll("\\s+", " ").trim();
            if (name.isEmpty()) {
                if (c.shown.size() == 1) product = c.shown.getFirst();
                else return say(c.shown.isEmpty() ? "Which product? Tell me its name, or search first."
                    : "Which one? Say \"first one\", \"second one\", or its name.",
                    c.shown.isEmpty() ? START : List.of("Tell me about the first one", "Tell me about the second one"));
            } else {
                var page = store.search(Map.of("q", name, "pageSize", Integer.toString(PER_PAGE)));
                if (page.total() == 0) {
                    return say("I couldn't find a product called \"" + name + "\". Try the item or team name.", START);
                }
                if (page.total() > 1) {
                    c.clear();
                    c.shown = page.items();
                    return new Reply("I found " + page.total() + " matches. Which one do you mean?",
                        List.of("Tell me about the first one", "Start over"), page.items(), null);
                }
                product = page.items().getFirst();
            }
        }
        c.focus = product;
        return describe(store.product(product.id()));
    }

    /** The product a message points at: "the second one", "it", "this". Null if it names none. */
    private static Product reference(Conversation c, String text) {
        var ordinals = List.of("first", "second", "third", "fourth");
        for (int i = 0; i < ordinals.size(); i++) {
            if (has(text, "\\b" + ordinals.get(i) + "\\b") && i < c.shown.size()) return c.shown.get(i);
        }
        if (!c.shown.isEmpty() && has(text, "\\blast (one|item|product)\\b")) return c.shown.getLast();
        if (has(text, "\\b(it|this|that)\\b")) {
            if (c.focus != null) return c.focus;
            if (c.shown.size() == 1) return c.shown.getFirst();
        }
        return null;
    }

    /** Questions about the shop and the bot itself. Null if the message is not one of them. */
    private Reply about(Conversation c, String text) {
        if (has(text, "\\b(are you (a )?(human|bot|robot|real|person)|who are you|what are you|your name)\\b")) {
            return say("I'm an automated shop assistant that follows fixed rules, not a person.", START);
        }
        if (has(text, "\\bhow are you\\b")) return say("Ready to help. What are you shopping for?", START);
        if (has(text, "\\b(contact|support|complaint|complain|customer care|(talk|speak) to (a )?(human|person|someone))\\b")) {
            return say("There's no support team, as this is a learning project. I can help with products, stock and your order status.", START);
        }
        if (has(text, "\\b(discounts?|offers?|sale|coupons?|promo( code)?|deals?)\\b")) {
            return say("There are no discounts or coupons running. Our lowest prices start at ₹99.",
                List.of("Gifts under ₹500", "Cheapest tees"));
        }
        if (has(text, "\\bgift ?cards?\\b")) return say("We don't sell gift cards.", List.of("Gifts under ₹500"));
        if (has(text, "\\b(password|log ?in|sign ?in|sign ?up|register|my account)\\b")) {
            return new Reply("Use the log in page to sign in or create an account. Please don't type passwords here.",
                List.of("My orders"), List.of(), new Link("Log in", "/login"));
        }
        if (has(text, "\\b(add|put)\\b.*\\b(cart|bag)\\b|\\bbuy (it|this|that)\\b")) {
            var product = reference(c, text) != null ? reference(c, text) : c.focus;
            if (product == null) return say("Open a product and use Add to cart. Which one are you after?", START);
            return new Reply("I can't change your cart, but you can add it from its page.", List.of("Show more"),
                List.of(product), new Link("Open product page", "/products/" + product.id()));
        }
        if (has(text, "\\b(what|which) teams\\b|\\b(list|show)( me)?( all)?( the)? teams\\b|^teams$")) {
            return say("The T20 League has 18 teams. India: Bengaluru, Mumbai, Chennai, Kolkata, Delhi, Hyderabad, Jaipur, Ahmedabad, Lucknow and Mohali. "
                + "Australia: Adelaide, Brisbane, Hobart, Melbourne (two teams), Perth and Sydney (two teams).",
                List.of("Mumbai gear", "Chennai gear", "Sydney gear", "Perth gear", "T20 League"));
        }
        if (has(text, "\\bwhat (do|can) (you|i) (sell|buy|have|get)( here)?$|\\bwhat (products|items|categories)\\b|^(categories|products list)$")) {
            return say("We have jerseys, tees, hoodies and jackets, shorts, bats and accessories.",
                List.of("Jerseys", "Tees", "Hoodies", "Shorts", "Bats", "Accessories"));
        }
        if (has(text, "\\b(what|which) colou?rs\\b") && reference(c, text) == null) {
            return say("Products come in their team's colour: navy, blue, yellow, purple, orange, teal, red, green or pink. Name a colour to filter by it.",
                List.of("Blue", "Red", "Yellow", "Purple"));
        }
        return null;
    }

    /** Answers "is it available in XL?" from the product's stock. */
    private Reply stock(Conversation c, Product product, String text) {
        c.focus = product;
        var detail = store.product(product.id());
        String size = size(text);
        if (size == null) return describe(detail);
        var match = detail.variants().stream().filter(v -> v.size().equals(size)).toList();
        int left = match.stream().mapToInt(v -> v.stock()).sum();
        var others = detail.variants().stream().filter(v -> v.stock() > 0).map(v -> v.size()).distinct().toList();
        String name = detail.product().name();
        String answer = match.isEmpty() ? name + " isn't made in size " + size + "."
            : left > 0 ? "Yes, " + name + " is in stock in size " + size + (left < 5 ? " (only " + left + " left)" : "") + "."
            : "No, " + name + " is sold out in size " + size + ".";
        if (left == 0 && !others.isEmpty()) answer += " In stock: " + String.join(", ", others) + ".";
        return new Reply(answer, List.of("Show more", "Start over"), List.of(detail.product()),
            new Link("Open product page", "/products/" + detail.product().id()));
    }

    /** "Cheaper" or "more premium" than what is on screen. */
    private Reply priced(Conversation c, boolean cheaper) {
        var prices = c.shown.stream().mapToInt(p -> p.pricePaise() / 100);
        var trial = c.copy();
        trial.page = 0;
        if (cheaper) {
            trial.max = prices.min().getAsInt() - 1;
            trial.min = null;
            trial.cheapest = true;
        } else {
            trial.min = prices.max().getAsInt() + 1;
            trial.max = null;
            trial.cheapest = true;
        }
        if (store.search(query(trial)).total() == 0) {
            return say("Those are already the " + (cheaper ? "cheapest" : "highest priced") + " I have for this search.",
                List.of("Any team", "Any price", "Start over"));
        }
        c.take(trial);
        return search(c, "");
    }

    private Reply compare(Conversation c, String text) {
        if (c.shown.size() < 2) return say("Search for something first, then I can compare two of the results.", START);
        var picks = new ArrayList<Product>();
        var ordinals = List.of("first", "second", "third", "fourth");
        for (int i = 0; i < ordinals.size() && i < c.shown.size(); i++) {
            if (has(text, "\\b" + ordinals.get(i) + "\\b")) picks.add(c.shown.get(i));
        }
        if (picks.size() < 2) picks = new ArrayList<>(c.shown.subList(0, 2));
        var lines = new ArrayList<String>();
        for (Product p : picks.subList(0, 2)) {
            var in = store.product(p.id()).variants().stream().filter(v -> v.stock() > 0).map(v -> v.size()).distinct().toList();
            lines.add(p.name() + ": " + rupees(p.pricePaise()) + ", " + (in.isEmpty() ? "sold out" : "in stock in " + String.join(", ", in)));
        }
        int gap = picks.get(0).pricePaise() - picks.get(1).pricePaise();
        String verdict = gap == 0 ? "They cost the same." : picks.get(gap < 0 ? 0 : 1).name() + " is " + rupees(Math.abs(gap)) + " cheaper.";
        return new Reply(String.join("\n", lines) + "\n" + verdict, List.of("Show more", "Start over"),
            List.copyOf(picks.subList(0, 2)), null);
    }

    /** "hoddie" becomes "hoodie": fixes one wrong, missing, extra or swapped letter in longer shop words. */
    public static String fixTypos(String text) {
        var known = new ArrayList<String>();
        for (var words : List.of(CATEGORIES.keySet(), ITEMS.keySet(), TEAM_WORDS, COLOURS.keySet())) known.addAll(words);
        known.sort(null);
        var out = new ArrayList<String>();
        for (String word : text.split(" ")) {
            boolean unknown = word.length() >= 5 && !known.contains(word) && !NOT_TYPOS.contains(word);
            out.add(!unknown ? word
                : known.stream().filter(k -> k.length() >= 5 && oneEditApart(word, k)).findFirst().orElse(word));
        }
        return String.join(" ", out);
    }

    private static Reply describe(Detail d) {
        var in = d.variants().stream().filter(v -> v.stock() > 0)
            .map(v -> v.size() + (v.stock() < 5 ? " (only " + v.stock() + " left)" : "")).distinct().toList();
        var out = d.variants().stream().filter(v -> v.stock() <= 0).map(v -> v.size()).distinct().toList();
        String text = d.product().name() + ", " + rupees(d.product().pricePaise()) + ". " + d.description() + ". "
            + (in.isEmpty() ? "It is sold out." : "In stock: " + String.join(", ", in) + ".")
            + (in.isEmpty() || out.isEmpty() ? "" : " Sold out: " + String.join(", ", out) + ".");
        return new Reply(text, List.of("Show more", "Start over"), List.of(d.product()),
            new Link("Open product page", "/products/" + d.product().id()));
    }

    private Reply orders(String text, String token) {
        var orders = token == null || token.isBlank() ? null : store.orders(token);
        if (orders == null) {
            return new Reply("Log in first and I can show your orders.", List.of("Jerseys"), List.of(), new Link("Log in", "/login"));
        }
        if (orders.isEmpty()) return say("You haven't placed an order yet.", START);
        var asked = find(text, "\\b(\\d{3,9})\\b");
        if (asked != null) {
            long id = Long.parseLong(asked.group(1));
            var order = orders.stream().filter(o -> o.id() == id).findFirst();
            if (order.isEmpty()) return say("I can't find order " + id + " on your account.", List.of("My orders"));
            return new Reply(line(order.get()) + ".", List.of("My orders"), List.of(), new Link("Open order " + id, "/orders/" + id));
        }
        var latest = orders.stream().limit(3).map(ChatEngine::line).toList();
        return new Reply("Your latest orders:\n" + String.join("\n", latest), List.of("Jerseys"), List.of(),
            new Link("All orders", "/orders"));
    }

    private static String line(Model.Order o) {
        return "Order " + o.id() + ": " + STATUS.getOrDefault(o.status(), o.status()) + ", " + rupees(o.totalPaise());
    }

    /** The team a message means: by nickname, or by city when only one team plays there. */
    private Model.City city(String text) {
        if (!has(text, "\\b(bengaluru|bangalore|mumbai|chennai|kolkata|delhi|hyderabad|jaipur|ahmedabad|lucknow|mohali|punjab"
                + "|adelaide|brisbane|hobart|melbourne|perth|sydney"
                + "|anchors|blitz|gale|embers|orbit|flare|sabres|volt)\\b")) return null;
        String wanted = text.replace("bangalore", "bengaluru").replace("punjab", "mohali");
        var teams = store.league();
        var named = teams.stream().filter(t -> mentions(wanted, t.name().split(" ")[1])).findFirst();
        if (named.isPresent()) return named.get();
        var inCity = teams.stream().filter(t -> mentions(wanted, t.name().split(" ")[0])).toList();
        return inCity.size() == 1 ? inCity.getFirst() : null;
    }

    private static boolean mentions(String text, String word) {
        return has(text, "\\b" + Pattern.quote(word.toLowerCase(Locale.ROOT)) + "\\b");
    }

    /** Lower case, without punctuation or currency signs: "Under ₹1,000?" becomes "under 1000". */
    public static String clean(String message) {
        if (message == null) return "";
        String text = message.toLowerCase(Locale.ROOT).replaceAll("(?<=\\d),(?=\\d)", "")
            .replace("t-shirt", "tshirt").replace("t shirt", "tshirt")
            .replace("sweat shirt", "sweatshirt").replace("key chain", "keychain").replace("head band", "headband")
            .replace("wrist band", "wristband").replace("back pack", "backpack").replace("tennis ball bat", "tennis bat")
            .replaceAll("(\\d)k\\b", "$1000").replaceAll("\\brs\\.?(?=\\s*\\d)|\\binr\\b|₹|\\brupees\\b", " ")
            .replaceAll("[^a-z0-9 -]", " ").replaceAll("\\s+", " ").trim();
        return text.length() > 300 ? text.substring(0, 300) : text;
    }

    private static boolean oneEditApart(String a, String b) {
        if (Math.abs(a.length() - b.length()) > 1) return false;
        int i = 0;
        while (i < Math.min(a.length(), b.length()) && a.charAt(i) == b.charAt(i)) i++;
        String x = a.substring(i), y = b.substring(i);
        if (x.length() > y.length()) return x.substring(1).equals(y);   // an extra letter
        if (x.length() < y.length()) return y.substring(1).equals(x);   // a missing letter
        if (x.isEmpty()) return true;
        if (x.substring(1).equals(y.substring(1))) return true;         // a wrong letter
        return x.length() > 1 && x.charAt(0) == y.charAt(1) && x.charAt(1) == y.charAt(0) && x.substring(2).equals(y.substring(2));
    }

    private static int number(String digits) {
        return Integer.parseInt(digits);
    }

    private static boolean has(String text, String regex) {
        return Pattern.compile(regex).matcher(text).find();
    }

    private static Matcher find(String text, String regex) {
        var m = Pattern.compile(regex).matcher(text);
        return m.find() ? m : null;
    }

    private static String rupees(int paise) {
        var format = NumberFormat.getIntegerInstance(Locale.of("en", "IN"));
        return "₹" + format.format(paise / 100);
    }

    private static Reply say(String text, List<String> chips) {
        return new Reply(text, chips, List.of(), null);
    }
}
