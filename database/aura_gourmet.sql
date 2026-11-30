CREATE DATABASE IF NOT EXISTS aura_gourmet
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE aura_gourmet;

CREATE TABLE IF NOT EXISTS platos (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  category ENUM('entradas', 'principales', 'bebidas', 'postres') NOT NULL,
  description TEXT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  image VARCHAR(500) NOT NULL,
  status ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
  badge VARCHAR(100) NULL,
  is_chef_special TINYINT(1) NOT NULL DEFAULT 0,
  prep_time VARCHAR(40) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS mesas (
  id VARCHAR(32) PRIMARY KEY,
  number INT NOT NULL UNIQUE,
  capacity INT NOT NULL,
  zone VARCHAR(40) NOT NULL,
  zone_name VARCHAR(100) NOT NULL,
  shape ENUM('round', 'rect', 'booth') NOT NULL DEFAULT 'rect',
  description VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS reservas (
  id VARCHAR(64) PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  customer_name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  notes TEXT NULL,
  date DATE NOT NULL,
  time VARCHAR(16) NOT NULL,
  shift ENUM('almuerzo', 'cena') NOT NULL,
  guests INT NOT NULL,
  table_id VARCHAR(32) NOT NULL,
  table_number INT NOT NULL,
  table_zone VARCHAR(100) NOT NULL,
  table_capacity INT NOT NULL,
  status ENUM('confirmada', 'en_mesa', 'completada', 'cancelada') NOT NULL DEFAULT 'confirmada',
  selected_dishes JSON NULL,
  payment JSON NULL,
  created_at VARCHAR(64) NOT NULL
);

INSERT INTO platos (id, name, category, description, price, image, status, badge, is_chef_special, prep_time) VALUES
('m-1', 'Lubina Salteada al Azafrán & Espárragos', 'principales', 'Filete de lubina silvestre con piel crujiente sobre risotto cremoso infusionado al azafrán, espárragos trigueros y reducción balsámica.', 68.00, 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80', 'activo', 'Recomendación del Chef', 1, '22 min'),
('m-2', 'Solomillo Wagyu Glaseado a la Trufa Negra', 'principales', 'Corte magro de wagyu a la parrilla de carbón vegetal, puré sedoso de patata ratte, zanahorias baby glaseadas y demi-glace de trufas.', 85.00, 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80', 'activo', 'Plato Estrella', 1, '25 min'),
('m-3', 'Carpaccio de Remolacha Asada & Queso de Cabra', 'entradas', 'Finas láminas de remolacha marinada con vinagreta de pistacho tostado, perlas de queso de cabra artesanal y hojas tiernas orgánicas.', 36.00, 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80', 'activo', NULL, 0, '12 min'),
('m-4', 'Tartar de Atún Rojo Bluefin con Palta Criolla', 'entradas', 'Dados de atún rojo marinado en aceite de sésamo prensado en frío, emulsión de wasabi ligero y chips crujientes de tubérculos andinos.', 44.00, 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80', 'activo', NULL, 0, '15 min'),
('m-5', 'Esfera Fondant de Chocolate 70% & Frutos Rojos', 'postres', 'Cúpula crujiente de chocolate fino de origen Cusco que se funde con salsa caliente de moras silvestres y helado de vainilla Bourbon.', 32.00, 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80', 'activo', 'Especial Repostería', 1, '10 min'),
('m-6', 'Milhojas Crocante de Lúcuma & Praliné', 'postres', 'Hojaldre caramelizado en finas capas con crema muselina de lúcuma de seda y praliné de pecanas garrapiñadas.', 29.00, 'https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=800&q=80', 'activo', NULL, 0, '10 min'),
('m-7', 'Cóctel Aura Botánico de Autor', 'bebidas', 'Destilado botánico artesanal infusionado con flor de saúco, tónica premium rosa, licor de higo y ramita de romero ahumado en mesa.', 38.00, 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=800&q=80', 'activo', NULL, 0, '5 min'),
('m-8', 'Gran Reserva Tinto Malbec Bodega Privada', 'bebidas', 'Copa seleccionada por el sumiller con 18 meses en barrica de roble francés, notas a frutas negras maduras, cuero y vainilla suave.', 42.00, 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=800&q=80', 'activo', NULL, 0, '3 min')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO mesas (id, number, capacity, zone, zone_name, shape, description) VALUES
('tbl-1', 1, 2, 'ventanales', 'Ventanales Panorámicos', 'round', 'Mesa íntima junto al ventanal panorámico'),
('tbl-2', 2, 2, 'ventanales', 'Ventanales Panorámicos', 'round', 'Mesa junto a la cristalera principal'),
('tbl-3', 3, 4, 'ventanales', 'Ventanales Panorámicos', 'rect', 'Mesa panorámica para cuatro comensales'),
('tbl-4', 4, 4, 'ventanales', 'Ventanales Panorámicos', 'rect', 'Mesa esquinera con vista al malecón'),
('tbl-5', 5, 4, 'salon_principal', 'Salón Central', 'rect', 'Mesa central cerca de la cocina vista'),
('tbl-6', 6, 4, 'salon_principal', 'Salón Central', 'rect', 'Mesa en salón principal de ambiente cálido'),
('tbl-7', 7, 6, 'salon_principal', 'Salón Central', 'rect', 'Mesa familiar amplia en el salón central'),
('tbl-8', 8, 2, 'salon_principal', 'Salón Central', 'round', 'Mesa para parejas en salón principal'),
('tbl-9', 9, 4, 'terraza', 'Terraza Jardín', 'rect', 'Mesa en terraza al aire libre bajo pérgola'),
('tbl-10', 10, 4, 'terraza', 'Terraza Jardín', 'round', 'Mesa rodeada de vegetación en terraza'),
('tbl-11', 11, 2, 'terraza', 'Terraza Jardín', 'round', 'Mesa íntima en jardín exterior'),
('tbl-12', 12, 6, 'vip', 'Zona VIP & Cava', 'booth', 'Mesa privada junto a la cava de vinos'),
('tbl-13', 13, 8, 'vip', 'Zona VIP & Cava', 'booth', 'Mesa ejecutiva para eventos y grupos')
ON DUPLICATE KEY UPDATE capacity = VALUES(capacity);