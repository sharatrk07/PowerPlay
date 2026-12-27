package com.boundarywear.chat.engine;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.boundarywear.chat.engine.Model.City;
import com.boundarywear.chat.engine.Model.Detail;
import com.boundarywear.chat.engine.Model.Order;
import com.boundarywear.chat.engine.Model.Page;
import com.boundarywear.chat.engine.Model.Product;
import com.boundarywear.chat.engine.Model.Reply;
import com.boundarywear.chat.engine.Model.Variant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;
import org.junit.jupiter.api.Test;

class ChatEngineTest {
    /** Records what was searched and returns whatever the test sets up. */
    static class FakeStore implements Store {
        final List<Map<String, String>> searches = new ArrayList<>();
        Predicate<Map<String, String>> matches = q -> true;
        long total = 6;

        public Page search(Map<String, String> query) {
            searches.add(query);
            if (!matches.test(query)) return new Page(List.of(), 0);
            var items = List.of(new Product("a", "Oni Logo Tee", 34900, "/a.svg"), new Product("b", "Oni Crest Tee", 64900, "/b.svg"));
            return new Page(items, total);
        }

        public Detail product(String id) {
            return new Detail(new Product(id, "Oni Crest Tee", 64900, "/b.svg"), "Soft cotton tee",
                List.of(new Variant("S", 0), new Variant("M", 2), new Variant("L", 20)));
        }

        public List<City> league() {
            return List.of(new City("blaze", "Bengaluru Blaze"), new City("tide", "Mumbai Tide"),
                new City("embers", "Melbourne Embers"), new City("orbit", "Melbourne Orbit"));
        }

        public List<Order> orders(String token) {
            return token.equals("good") ? List.of(new Order(1002, "SHIPPED", 129900), new Order(1001, "PENDING_PAYMENT", 49900)) : null;
        }

        Map<String, String> last() {
            return searches.getLast();
        }
    }

    final FakeStore store = new FakeStore();
    final ChatEngine engine = new ChatEngine(store);
    final Conversation chat = new Conversation();

    Reply ask(String text) {
        return engine.reply(chat, text, null);
    }

    void searches(String message, String... expected) {
        chat.clear();
        store.searches.clear();
        ask(message);
        assertTrue(!store.searches.isEmpty(), () -> "no search for: " + message);
        var query = store.last();
        for (String pair : expected) {
            String[] kv = pair.split("=");
            assertEquals(kv[1], query.get(kv[0]), () -> message + " -> " + query);
        }
    }

    @Test
    void understandsManyWaysOfAsking() {
        searches("black hoodie under ₹1,000", "category=hoodie", "colour=black", "maxPrice=1000", "sort=cheapest");
        searches("Show me Kitsune jerseys", "category=jersey", "team=kitsune");
        searches("any ninja t-shirts?", "category=tee", "team=shinobi");
        searches("I want a samurai bat, long handle", "category=bat", "team=ronin", "size=LH");
        searches("shorts in size M", "category=shorts", "size=M");
        searches("extra large oni tee", "category=tee", "size=XL", "team=oni");
        searches("hoodies between 500 and 1500", "minPrice=500", "maxPrice=1500");
        searches("caps below Rs 500", "category=accessory", "q=cap", "maxPrice=500");
        searches("do you have water bottles", "category=accessory", "q=bottle");
        searches("cheapest sticker", "category=accessory", "q=sticker", "sort=cheapest");
        searches("gifts under 500", "maxPrice=500", "sort=cheapest");
        searches("something above 2k", "minPrice=2000");
        searches("I want to order a jersey", "category=jersey");
        searches("pink things", "colour=pink");
    }

    @Test
    void remembersFiltersAndForgetsOnRequest() {
        ask("oni tees");
        ask("under 500");
        assertEquals("oni", store.last().get("team"));
        assertEquals("tee", store.last().get("category"));
        ask("show more");
        assertEquals("1", store.last().get("page"));
        ask("any price");
        assertNull(store.last().get("maxPrice"));
        ask("start over");
        ask("bats");
        assertNull(store.last().get("team"));
    }

    @Test
    void relaxesFiltersWhenNothingMatches() {
        store.matches = q -> !q.containsKey("size");
        var reply = ask("oni tees size S");
        assertTrue(reply.text().startsWith("Nothing matched"), reply.text());
        assertTrue(reply.text().contains("Without the size"), reply.text());
    }

    @Test
    void givesDetailsOfAShownProduct() {
        ask("oni tees");
        var reply = ask("tell me about the second one");
        assertTrue(reply.text().contains("₹649"), reply.text());
        assertTrue(reply.text().contains("M (only 2 left), L"), reply.text());
        assertTrue(reply.text().contains("Sold out: S"), reply.text());
        assertEquals("/products/b", reply.link().path());
    }

    @Test
    void searchesByNameForDetails() {
        store.total = 1;
        var reply = ask("how much is the oni crest tee?");
        assertEquals("oni crest tee", store.last().get("q"));
        assertTrue(reply.text().startsWith("Oni Crest Tee"), reply.text());
    }

    @Test
    void showsOrdersOnlyWithAValidLogin() {
        assertEquals("/login", ask("where is my order").link().path());
        assertEquals("/login", engine.reply(chat, "my orders", "bad").link().path());
        assertTrue(engine.reply(chat, "my orders", "good").text().contains("Order 1002: shipped, ₹1,299"));
        assertTrue(engine.reply(chat, "track order 1001", "good").text().contains("waiting for payment"));
        assertTrue(engine.reply(chat, "status of order 9999", "good").text().contains("can't find order 9999"));
    }

    @Test
    void guidesJerseyPrintingToTheLeague() {
        assertEquals("/t20", ask("can I put my name on a jersey?").link().path());
        assertEquals("/t20/blaze", ask("custom Bangalore jersey").link().path());
        assertEquals("/t20/tide", ask("mumbai").link().path());
    }

    @Test
    void answersCommonQuestionsAndAdmitsWhatItCannotDo() {
        assertTrue(ask("hello").text().startsWith("Hi!"));
        assertTrue(ask("what is your return policy").text().contains("no returns"));
        assertTrue(ask("can I pay by UPI").text().contains("test mode"));
        assertTrue(ask("which size should I buy").text().contains("don't have body measurements"));
        assertTrue(ask("do you sell shoes").text().startsWith("We don't sell that"));
        assertTrue(ask("who will win the match tomorrow").text().startsWith("Sorry"));
        assertTrue(ask("").text().startsWith("Hi!"));
    }

    @Test
    void everySuggestedReplyIsUnderstood() {
        ask("oni tees size M");
        for (String chip : List.of("Jerseys", "Gifts under ₹500", "Custom jersey", "My orders", "Show more",
                "Tell me about the first one", "Under ₹500", "Any size", "Start over", "Bats", "Accessories")) {
            assertTrue(!ask(chip).text().startsWith("Sorry"), chip);
        }
    }

    @Test
    void forgivesSpellingAndSpacing() {
        searches("black hoddie", "category=hoodie", "colour=black");
        searches("kitsnue jersy", "category=jersey", "team=kitsune");
        searches("accesories for shinobi", "category=accessory", "team=shinobi");
        searches("oni sweat shirt", "category=hoodie", "q=sweatshirt");
        searches("sakura key chain", "q=keychain", "team=sakura");
    }

    @Test
    void understandsRanges() {
        searches("night jersey", "category=jersey", "q=night");
        searches("comic jerseys for ronin", "q=comic", "team=ronin");
        searches("practice shorts", "category=shorts", "q=practice");
        searches("tennis bat", "category=bat", "q=tennis");
    }

    @Test
    void doesNotMistakeASearchForAnOrderQuestion() {
        searches("where is the sakura stuff", "team=sakura");
        assertEquals("/login", ask("did my order ship").link().path());
        assertEquals("/login", ask("has order 1001 arrived").link().path());
    }

    @Test
    void answersFollowUpsAboutAProduct() {
        ask("oni tees");
        assertTrue(ask("is the second one available in size M?").text().startsWith("Yes, Oni Crest Tee is in stock in size M (only 2 left)"));
        assertTrue(ask("is it in size S").text().startsWith("No, Oni Crest Tee is sold out in size S"));
        assertTrue(ask("do you have it in xxl").text().contains("isn't made in size XXL"));
        assertEquals("/products/b", ask("add it to my cart").link().path());
    }

    @Test
    void comparesTwoResults() {
        ask("oni tees");
        var reply = ask("compare the first and second");
        assertTrue(reply.text().contains("Oni Logo Tee is ₹300 cheaper"), reply.text());
        assertEquals(2, reply.products().size());
    }

    @Test
    void looksForCheaperOrDearerThanWhatIsShown() {
        ask("oni tees");
        ask("something cheaper");
        assertEquals("348", store.last().get("maxPrice"));
        chat.clear();
        ask("oni tees");
        ask("show me premium ones");
        assertEquals("650", store.last().get("minPrice"));
        store.matches = q -> !q.containsKey("maxPrice");
        ask("start over");
        ask("oni tees");
        assertTrue(ask("cheaper").text().startsWith("Those are already the cheapest"));
    }

    @Test
    void liftsAFilterItCannotExclude() {
        ask("red oni tees");
        var reply = ask("not red");
        assertNull(store.last().get("colour"));
        assertTrue(reply.text().startsWith("I can't leave things out"), reply.text());
    }

    @Test
    void answersQuestionsAboutTheShop() {
        assertTrue(ask("are you a human?").text().contains("not a person"));
        assertTrue(ask("any discount or coupon?").text().contains("no discounts"));
        assertTrue(ask("what teams do you have").text().contains("six teams"));
        assertTrue(ask("what do you sell").text().startsWith("We have jerseys"));
        assertTrue(ask("which colours are there").text().contains("orange"));
        assertTrue(ask("i want to talk to a person").text().contains("no support team"));
        assertEquals("/login", ask("i forgot my password").link().path());
    }

    @Test
    void startsAfreshForADifferentKindOfThing() {
        ask("black hoodies under 1000");
        ask("fan jersey");
        assertNull(store.last().get("colour"));
        assertNull(store.last().get("maxPrice"));
        ask("size L");
        ask("ronin stuff");
        assertNull(store.last().get("category"));
        assertNull(store.last().get("size"));
        chat.clear();
        ask("under 500");
        ask("tees");
        assertEquals("500", store.last().get("maxPrice"));
        ask("700");
        assertEquals("700", store.last().get("maxPrice"));
        searches("something for practice", "category=shorts");
    }
}
