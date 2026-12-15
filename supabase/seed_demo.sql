-- BestoPay: Datos iniciales con restaurante, mesas y montos reales accesibles ($1.00 a $3.00 MXN)

insert into restaurants (id, name, slug)
values ('11111111-1111-1111-1111-111111111111', 'La Esquina del Taco', 'la-esquina-del-taco')
on conflict (slug) do nothing;

insert into tables (id, restaurant_id, table_number, qr_slug, status)
values
  ('22222222-2222-2222-2222-222222222221', '11111111-1111-1111-1111-111111111111', 'Mesa 4', 'mesa-4', 'open'),
  ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Mesa 7', 'mesa-7', 'open')
on conflict (qr_slug) do nothing;

insert into order_items (id, table_id, name, price, status)
values
  ('33333333-3333-3333-3333-333333333301', '22222222-2222-2222-2222-222222222221', 'Orden de Tacos al Pastor', 2.00, 'available'),
  ('33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222221', 'Agua de Horchata 1L', 1.00, 'available'),
  ('33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222221', 'Guacamole al Centro', 3.00, 'available'),
  ('33333333-3333-3333-3333-333333333304', '22222222-2222-2222-2222-222222222221', 'Gringa de Sirloin', 2.00, 'available')
on conflict (id) do nothing;
