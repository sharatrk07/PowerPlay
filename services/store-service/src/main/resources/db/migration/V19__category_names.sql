-- The shop and the chat assistant show these names; the first store's "Anime tees" is gone
UPDATE categories SET name = 'Tees' WHERE code = 'tee';
UPDATE categories SET name = 'Hoodies and Jackets' WHERE code = 'hoodie';
