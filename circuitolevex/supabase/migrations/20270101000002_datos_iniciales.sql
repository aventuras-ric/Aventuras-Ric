-- Datos iniciales. Todo se puede cambiar después desde el panel.
insert into public.site_settings (id) values (1);
insert into public.ranking_config (category) select unnest(enum_range(null::public.category));
insert into public.sponsors (position, name) select g, 'Patrocinador ' || g from generate_series(1, 13) g;

insert into public.tournaments (sort_order, club, address, province, status) values
  (1, 'Nick Club Pádel Barcelona', 'Carrer de Campoamor, 66, Barcelona', 'Barcelona', 'abierta'),
  (2, 'Aurial Pàdel', 'Carrer de la Metal·lúrgia, 38, Barcelona', 'Barcelona', 'abierta'),
  (3, 'Club Natació Barcelona', 'Pg. de Joan de Borbó, 93, Barcelona', 'Barcelona', 'abierta'),
  (4, 'Club Tennis Barcino', 'Plaça de Narcisa Freixas, 2, Barcelona', 'Barcelona', 'proximamente'),
  (5, 'Pàdel Barcelona El Prat', 'Ronda de Llevant s/n, El Prat de Llobregat', 'Barcelona', 'proximamente'),
  (6, 'Club Tennis Sabadell', 'Carretera de Bellaterra, 40, Sabadell', 'Barcelona', 'proximamente'),
  (7, 'Club Tennis Vallparadís', 'Passeig del Camp del Roure, Terrassa', 'Barcelona', 'proximamente'),
  (8, 'Club Tennis Tarragona', 'Carrer de la Riera de Gaià, Tarragona', 'Tarragona', 'proximamente');

insert into public.tournament_categories (tournament_id, category, capacity, start_time)
  select t.id, h.category::public.category, 16, h.start_time::time
  from public.tournaments t cross join (values
    ('masculino_plata', '08:00'), ('femenino_plata', '08:00'), ('masculino_bronce', '10:30'),
    ('masculino_oro', '16:00'), ('femenino_oro', '16:00'),
    ('femenino_diamante', '18:30'), ('masculino_diamante', '19:00')) as h (category, start_time);
