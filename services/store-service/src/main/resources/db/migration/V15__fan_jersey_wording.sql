-- Only the T20 League jerseys can be printed with a name and number; correct the anime jerseys.
UPDATE products SET description = replace(description, ' with your name and number', '')
WHERE league_team_code IS NULL AND name LIKE '% Fan Jersey';
UPDATE products SET customisable = false WHERE league_team_code IS NULL AND customisable;
