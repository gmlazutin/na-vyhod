DO $$
DECLARE
  jazz_venue integer;
  art_venue integer;
  film_venue integer;
  jazz_organizer integer;
  art_organizer integer;
  film_organizer integer;
BEGIN
  INSERT INTO demo_seed VALUES (1) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  INSERT INTO venues (name, address, description) VALUES
    ('Клуб «Смена»', 'ул. Рождественская, 24', 'Камерная сцена на Рождественской улице.')
    RETURNING id INTO jazz_venue;
  INSERT INTO venues (name, address, description) VALUES
    ('Галерея «Цех»', 'ул. Ильинская, 68', 'Выставочное пространство для локальных художников и открытых лекций.')
    RETURNING id INTO art_venue;
  INSERT INTO venues (name, address, description) VALUES
    ('Кинозал «Луч»', 'ул. Большая Покровская, 33', 'Небольшой зал для авторского кино и встреч после сеансов.')
    RETURNING id INTO film_venue;

  INSERT INTO organizers (name, description) VALUES
    ('Нижний Джаз', 'Музыкальное объединение, которое устраивает камерные концерты и джемы.')
    RETURNING id INTO jazz_organizer;
  INSERT INTO organizers (name, description) VALUES
    ('Открытая мастерская', 'Команда художников и кураторов из Нижнего Новгорода.')
    RETURNING id INTO art_organizer;
  INSERT INTO organizers (name, description) VALUES
    ('Киноклуб «Кадр»', 'Сообщество любителей кино с регулярными показами и обсуждениями.')
    RETURNING id INTO film_organizer;

  INSERT INTO events (title, description, category, starts_at, venue_id, organizer_id)
  VALUES
    ('Джаз после восьми', 'Контрабас, саксофон и импровизация. Трио сыграет джазовые стандарты и пару собственных композиций.', 'music',
      (((now() AT TIME ZONE 'Europe/Moscow')::date + 2) + time '20:00') AT TIME ZONE 'Europe/Moscow', jazz_venue, jazz_organizer),
    ('Город крупным планом', 'Выставка о том, как меняется Нижний Новгород, если смотреть на него с уровня улицы. В экспозиции — снимки трёх местных фотографов.', 'art',
      (((now() AT TIME ZONE 'Europe/Moscow')::date + 3) + time '17:00') AT TIME ZONE 'Europe/Moscow', art_venue, art_organizer),
    ('Кино в темноте', 'Вечер короткого метра. После показа поговорим о фильмах с куратором программы.', 'cinema',
      (((now() AT TIME ZONE 'Europe/Moscow')::date + 4) + time '19:30') AT TIME ZONE 'Europe/Moscow', film_venue, film_organizer);
END $$;
