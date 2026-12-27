-- The eight Australian teams, with original names and crests. Each borrows one of the ten 3D bodies.
ALTER TABLE league_teams ADD COLUMN country TEXT NOT NULL DEFAULT 'IN' CHECK (country IN ('IN', 'AU'));
ALTER TABLE league_teams ADD COLUMN body TEXT;
UPDATE league_teams SET body = code;

INSERT INTO league_teams (code, name, short_name, position, country, body, primary_colour, second_colour, dark_colour,
                          trim_colour, sleeve_colour, collar_colour, ink_colour, accent_colour, crest_path) VALUES
  ('anchors', 'Adelaide Anchors', 'ANCHORS', 10, 'AU', 'tide', '#1f5fbf', '#17499a', '#0e2c5e', '#ffffff', '#1f5fbf', '#ffffff', '#ffffff', '#9cc3ff', 'M0 -44A10 10 0 1 1 -1 -44ZM-5 -26H5V-12H20V-3H5V30Q22 27 27 10L18 12L34 -6L42 18L34 14Q26 42 0 44Q-26 42 -34 14L-42 18L-34 -6L-18 12L-27 10Q-22 27 -5 30V-3H-20V-12H-5Z'),
  ('blitz', 'Brisbane Blitz', 'BLITZ', 11, 'AU', 'cobras', '#00857c', '#006a68', '#043c3c', '#ff7a1a', '#00857c', '#ffffff', '#ffffff', '#ffb057', 'M16 -44L-30 8H-6L-22 44L32 -14H6L30 -44Z'),
  ('gale', 'Hobart Gale', 'GALE', 12, 'AU', 'falcons', '#5b2a86', '#45206a', '#241038', '#d4af37', '#141414', '#d4af37', '#ffffff', '#f0c75e', 'M-40 -22H14C28 -22 28 -40 14 -38C8 -37 6 -32 8 -28L0 -28C-4 -38 4 -46 16 -46C40 -46 40 -12 14 -12H-40ZM-40 -2H28C46 -2 46 24 28 24C18 24 12 18 14 10L22 12C21 17 24 16 28 16C35 16 35 8 28 8H-40ZM-40 28H0C16 28 16 46 2 46C-6 46 -10 40 -9 35L-1 36C-2 39 8 38 0 37H-40Z'),
  ('embers', 'Melbourne Embers', 'EMBERS', 13, 'AU', 'blaze', '#d11f2f', '#a81522', '#141414', '#141414', '#141414', '#141414', '#ffffff', '#ff8a80', 'M2 -44C10 -22 34 -12 30 14C27 36 12 44 0 44C-18 44 -32 30 -30 10C-29 -4 -18 -10 -16 -22C-6 -14 -6 -6 -4 0C8 -10 10 -26 2 -44Z'),
  ('orbit', 'Melbourne Orbit', 'ORBIT', 14, 'AU', 'arrows', '#0a9b4a', '#07793a', '#06301a', '#141414', '#141414', '#ffffff', '#ffffff', '#9dffc4', 'M0 -20A20 20 0 1 1 -1 -20ZM-34 14C-52 34 -18 30 10 14C38 -2 52 -24 32 -24L28 -16C40 -16 28 -2 6 10C-18 24 -34 24 -28 16Z'),
  ('flare', 'Perth Flare', 'FLARE', 15, 'AU', 'mustangs', '#ff7a00', '#f26200', '#141414', '#141414', '#141414', '#141414', '#ffffff', '#ffb066', 'M0 -44L8 -22L31 -31L22 -8L44 0L22 8L31 31L8 22L0 44L-8 22L-31 31L-22 8L-44 0L-22 -8L-31 -31L-8 -22Z'),
  ('sabres', 'Sydney Sabres', 'SABRES', 16, 'AU', 'comets', '#e3178f', '#bd0f77', '#2a0a1e', '#141414', '#141414', '#141414', '#ffffff', '#ff8ed0', 'M-38 30C-8 14 18 -12 36 -44C36 -10 8 24 -28 40L-22 46L-30 48L-36 40L-44 36L-40 28Z'),
  ('volt', 'Sydney Volt', 'VOLT', 17, 'AU', 'lancers', '#9bdc1c', '#7fc20f', '#141414', '#141414', '#141414', '#141414', '#141414', '#c8ff3d', 'M-40 -36H40L6 2H28L-18 46L-4 12H-28L2 -22H-40Z');
ALTER TABLE league_teams ALTER COLUMN body SET NOT NULL;

INSERT INTO league_players (team_code, position, first_name, last_name, role, shirt_number, expression, hair_style, skin_colour, hair_colour, eye_colour) VALUES
  ('anchors', 0, 'Jack', 'Harlow', 'Captain · Batter', 23, 'confident', 0, '#dea77c', '#1d1410', '#4a2a14'),
  ('blitz', 0, 'Liam', 'Carter', 'Captain · Batter', 7, 'confident', 0, '#d9a076', '#1d1410', '#4a2a14'),
  ('gale', 0, 'Noah', 'Ellis', 'Captain · Batter', 31, 'confident', 0, '#e0ab82', '#1d1410', '#4a2a14'),
  ('embers', 0, 'Ethan', 'Brooks', 'Captain · Batter', 18, 'confident', 0, '#cd8f62', '#1d1410', '#4a2a14'),
  ('orbit', 0, 'Oliver', 'Hayes', 'Captain · Batter', 54, 'confident', 0, '#d59c70', '#1d1410', '#4a2a14'),
  ('flare', 0, 'Mason', 'Reid', 'Captain · Batter', 9, 'confident', 0, '#c88b60', '#1d1410', '#4a2a14'),
  ('sabres', 0, 'Lucas', 'Grant', 'Captain · Batter', 66, 'confident', 0, '#d2966a', '#1d1410', '#4a2a14'),
  ('volt', 0, 'Cooper', 'Lane', 'Captain · Batter', 45, 'confident', 0, '#bd8056', '#1d1410', '#4a2a14');

INSERT INTO products (name, description, category_code, price_paise, customisable, league_team_code)
SELECT name || ' Jersey', 'Home jersey of ' || name || ' with your name and number', 'jersey', 149900, true, code
FROM league_teams WHERE country = 'AU';

INSERT INTO product_variants (product_id, size, colour, stock)
SELECT p.id, s.size, 'home', 25
FROM products p JOIN league_teams t ON t.code = p.league_team_code
CROSS JOIN (VALUES ('S'), ('M'), ('L'), ('XL'), ('XXL')) AS s(size)
WHERE t.country = 'AU';
