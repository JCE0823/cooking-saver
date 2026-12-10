CREATE TABLE recipe_bookmarks (
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipe_id BIGINT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, recipe_id)
);

CREATE INDEX recipe_bookmarks_recipe_id_idx ON recipe_bookmarks (recipe_id);
