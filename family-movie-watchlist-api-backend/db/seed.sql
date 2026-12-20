INSERT INTO users (user_id, name, username, role, password_hash) VALUES
  (1, 'David Miller', 'dad_miller', 'parent', '$2a$10$V4nCDj9z1mpYmhilx43xy.Wl9whaKMmSMSpL4qXmrS.Z73JSq7vRe'),
  (2, 'Sarah Miller', 'mom_miller', 'parent', '$2a$10$Dct9yQRohwdBoW1MEiWfnOnnVWIOQoWAeJllJwPv34r.xqIUFKKNG'),
  (3, 'Jake Miller', 'jake_miller', 'child', '$2a$10$SWOT8Vt10NXOkmVsz/kYWeDT1qa0a.6VajRe.Gf9RcPZjV3oZLaou'),
  (4, 'Sophie Miller', 'sophie_miller', 'child', '$2a$10$hqW9lPmajKUKJwBJ2ByMEeB4QewQ4VPYnxMPtwXZ2FFCZUdmaShOq')
ON CONFLICT (user_id) DO NOTHING;

-- Sync the serial sequence after explicit ID inserts
SELECT setval(pg_get_serial_sequence('users', 'user_id'), COALESCE((SELECT MAX(user_id) FROM users), 1));

INSERT INTO movies (user_id, title, genre, watched) VALUES
  (1, 'The Dark Knight', 'Action', TRUE),
  (1, 'Inception', 'Sci-Fi', FALSE),
  (2, 'Mamma Mia!', 'Musical', TRUE),
  (2, 'The Notebook', 'Romance', FALSE),
  (3, 'Avengers: Endgame', 'Action', FALSE),
  (3, 'Matrix World', 'Action', FALSE),
  (4, 'Frozen', 'Animation', TRUE),
  (4, 'Moana', 'Animation', FALSE);