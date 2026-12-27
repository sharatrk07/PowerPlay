-- Cricket only. The first store's teams and products are removed for good.
-- A product that somebody has already ordered stays, switched off, so that order still reads correctly.
ALTER TABLE active_deals DROP CONSTRAINT active_deals_team_code_fkey;
ALTER TABLE active_deals ADD FOREIGN KEY (team_code) REFERENCES league_teams(code);

CREATE TEMP TABLE retired ON COMMIT DROP AS
SELECT p.id FROM products p
WHERE p.league_team_code IS NULL
  AND NOT EXISTS (SELECT 1 FROM product_variants v JOIN order_items o ON o.variant_id = v.id WHERE v.product_id = p.id)
  AND NOT EXISTS (SELECT 1 FROM product_variants v JOIN stock_reservations r ON r.variant_id = v.id WHERE v.product_id = p.id)
  AND NOT EXISTS (SELECT 1 FROM designs d JOIN order_items o ON o.design_id = d.id WHERE d.product_id = p.id);

DELETE FROM cart_items WHERE variant_id IN (SELECT id FROM product_variants WHERE product_id IN (SELECT id FROM retired))
   OR design_id IN (SELECT id FROM designs WHERE product_id IN (SELECT id FROM retired));
DELETE FROM designs WHERE product_id IN (SELECT id FROM retired);
DELETE FROM product_images WHERE product_id IN (SELECT id FROM retired);
DELETE FROM product_variants WHERE product_id IN (SELECT id FROM retired);
DELETE FROM products WHERE id IN (SELECT id FROM retired);
UPDATE products SET active = false WHERE league_team_code IS NULL;

-- dropping the column also drops the old filter index, so it is built again on the league team
ALTER TABLE products DROP COLUMN team_code;
ALTER TABLE products DROP COLUMN anime_theme;
CREATE INDEX products_filter_idx ON products (category_code, league_team_code, price_paise) WHERE active;
DROP TABLE teams;
