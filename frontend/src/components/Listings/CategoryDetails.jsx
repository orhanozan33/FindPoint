import React, { useState, useRef, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { getSubcategoriesByCategory } from '../../services/subcategoriesApi.js';
import { useLanguage } from '../../contexts/LanguageContext';
import { translateSubcategoryName } from '../../utils/translateContent';
import { t } from '../../utils/translations';

// Alt kategori bazlı Marka-Model ilişkileri
const SUBCATEGORY_BRAND_MODELS = {
  // Binek (Otomobil)
  'Binek': {
    'toyota': ['Corolla', 'Camry', 'RAV4', 'Highlander', 'Prius', 'Tacoma', 'Tundra', '4Runner', 'Sienna', 'Sequoia', 'Land Cruiser', 'Yaris', 'C-HR', 'Venza', 'Avalon'],
    'honda': ['Civic', 'Accord', 'CR-V', 'Pilot', 'Odyssey', 'Ridgeline', 'Passport', 'HR-V', 'Insight', 'Fit', 'Clarity'],
    'ford': ['F-150', 'F-250', 'F-350', 'Mustang', 'Explorer', 'Escape', 'Edge', 'Expedition', 'Ranger', 'Bronco', 'Maverick', 'Focus', 'Fusion', 'EcoSport'],
    'chevrolet': ['Silverado', 'Equinox', 'Tahoe', 'Suburban', 'Traverse', 'Malibu', 'Cruze', 'Trax', 'Blazer', 'Colorado', 'Camaro', 'Corvette', 'Bolt', 'Impala'],
    'bmw': ['3 Series', '5 Series', 'X3', 'X5', 'X1', 'X7', '7 Series', '4 Series', 'X4', 'X6', '2 Series', 'iX', 'i4'],
    'mercedes': ['C-Class', 'E-Class', 'S-Class', 'GLC', 'GLE', 'GLS', 'A-Class', 'CLA', 'GLA', 'GLB', 'G-Class', 'EQC', 'EQS'],
    'audi': ['A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'Q3', 'Q5', 'Q7', 'Q8', 'e-tron', 'TT', 'R8'],
    'volkswagen': ['Jetta', 'Passat', 'Tiguan', 'Atlas', 'Golf', 'Arteon', 'ID.4', 'Taos', 'Atlas Cross Sport'],
    'nissan': ['Altima', 'Sentra', 'Rogue', 'Pathfinder', 'Armada', 'Frontier', 'Titan', 'Murano', 'Kicks', 'Versa', 'Leaf', 'Maxima'],
    'hyundai': ['Elantra', 'Sonata', 'Tucson', 'Santa Fe', 'Palisade', 'Kona', 'Venue', 'Ioniq', 'Ioniq 5', 'Ioniq 6', 'Genesis'],
    'mazda': ['Mazda3', 'Mazda6', 'CX-5', 'CX-9', 'CX-30', 'CX-50', 'MX-5 Miata', 'CX-90'],
    'subaru': ['Outback', 'Forester', 'Crosstrek', 'Ascent', 'Legacy', 'Impreza', 'WRX', 'BRZ'],
    'lexus': ['ES', 'IS', 'LS', 'RX', 'NX', 'GX', 'LX', 'UX', 'RC'],
    'acura': ['TLX', 'MDX', 'RDX', 'ILX', 'NSX', 'Integra'],
    'infiniti': ['Q50', 'Q60', 'QX50', 'QX60', 'QX80', 'QX55'],
    'tesla': ['Model 3', 'Model Y', 'Model S', 'Model X', 'Cybertruck']
  },
  // Motosiklet - Kanada modelleri
  'Motosiklet': {
    'honda': ['CBR', 'CB', 'CRF', 'Gold Wing', 'Africa Twin', 'Rebel', 'Shadow', 'Valkyrie', 'Grom', 'Monkey', 'NC750X', 'CB650R'],
    'yamaha': ['YZF-R', 'MT', 'FZ', 'Ténéré', 'Super Ténéré', 'VMAX', 'Bolt', 'Star', 'V Star', 'FJR', 'YZ', 'WR'],
    'kawasaki': ['Ninja', 'Z', 'Versys', 'Vulcan', 'Concours', 'KLR', 'KLX', 'W800', 'Z900', 'Z650'],
    'suzuki': ['GSX-R', 'Hayabusa', 'V-Strom', 'Boulevard', 'DR-Z', 'RM-Z', 'SV', 'DR650', 'Burgman'],
    'ducati': ['Panigale', 'Monster', 'Multistrada', 'Diavel', 'Scrambler', 'Hypermotard', 'Streetfighter'],
    'harley-davidson': ['Sportster', 'Softail', 'Touring', 'CVO', 'Street', 'LiveWire', 'Road King', 'Electra Glide'],
    'triumph': ['Speed Triple', 'Tiger', 'Bonneville', 'Rocket', 'Street Triple', 'Scrambler', 'Thruxton', 'Tiger 1200'],
    'bmw': ['R 1250', 'S 1000', 'K 1600', 'F 850', 'G 310', 'HP4'],
    'ktm': ['Duke', 'RC', 'Adventure', 'Super Duke', 'EXC', 'SX', '390'],
    'aprilia': ['RSV4', 'Tuono', 'Shiver', 'Dorsoduro', 'Caponord'],
    'indian': ['Scout', 'Chief', 'Challenger', 'Roadmaster', 'FTR', 'Springfield']
  },
  // Ticari
  'Ticari': {
    'ford': ['Transit', 'E-Series', 'F-650', 'F-750', 'F-550'],
    'mercedes': ['Sprinter', 'Vito', 'Actros', 'Atego', 'Unimog'],
    'iveco': ['Daily', 'Eurocargo', 'Stralis', 'Tector'],
    'volvo': ['FH', 'FM', 'FMX', 'VNL', 'VNR'],
    'scania': ['R Series', 'P Series', 'G Series', 'S Series'],
    'man': ['TGX', 'TGS', 'TGL', 'TGM'],
    'isuzu': ['NPR', 'NQR', 'FTR', 'FVR'],
    'mitsubishi': ['Fuso', 'Canter'],
    'hino': ['300 Series', '500 Series', '700 Series'],
    'freightliner': ['Cascadia', 'M2', 'Business Class'],
    'peterbilt': ['579', '389', '567'],
    'kenworth': ['T680', 'T880', 'W900']
  },
  // Pickup - Kanada modelleri
  'Pickup': {
    'ford': ['F-150', 'F-250', 'F-350', 'F-450', 'F-550', 'Ranger', 'F-150 Lightning'],
    'chevrolet': ['Silverado', 'Silverado EV', 'Colorado'],
    'ram': ['1500', '2500', '3500', '4500', '5500', '1500 TRX'],
    'toyota': ['Tacoma', 'Tundra'],
    'nissan': ['Frontier', 'Titan'],
    'gmc': ['Sierra', 'Sierra EV', 'Canyon'],
    'jeep': ['Gladiator'],
    'honda': ['Ridgeline']
  },
  // Minibüs
  'Minibüs': {
    'mercedes': ['Sprinter', 'Vito', 'Metris'],
    'ford': ['Transit', 'E-Series'],
    'ram': ['ProMaster'],
    'chevrolet': ['Express'],
    'gmc': ['Savana'],
    'nissan': ['NV200', 'NV1500', 'NV2500', 'NV3500'],
    'toyota': ['Sienna'],
    'honda': ['Odyssey'],
    'chrysler': ['Pacifica'],
    'kia': ['Sedona', 'Carnival']
  },
  // Otobüs - Kanada modelleri
  'Otobüs': {
    'mercedes': ['Citaro', 'Tourismo', 'Intouro'],
    'volvo': ['7900', '9700', '9900'],
    'nova-bus': ['LFS', 'LFX', 'LF Series'],
    'new-flyer': ['Xcelsior', 'MiDi', 'XDE'],
    'blue-bird': ['Vision', 'All American'],
    'thomas-built': ['Saf-T-Liner', 'Minuet']
  },
  // Tır
  'Tır': {
    'volvo': ['VNL', 'VNR', 'VNX', 'VHD'],
    'freightliner': ['Cascadia', 'Coronado', 'Century Class', 'Columbia'],
    'peterbilt': ['579', '389', '567', '379', '365'],
    'kenworth': ['T680', 'T880', 'W900', 'T800', 'T660'],
    'mack': ['Anthem', 'Pinnacle', 'Granite', 'TerraPro'],
    'international': ['LT Series', 'ProStar', 'HX Series', 'WorkStar'],
    'western-star': ['4700', '4900', '5700'],
    'isuzu': ['FTR', 'FVR', 'FVZ']
  },
  // Kamyon
  'Kamyon': {
    'ford': ['F-650', 'F-750', 'F-550', 'F-450'],
    'chevrolet': ['Silverado 4500HD', 'Silverado 5500HD', 'Silverado 6500HD'],
    'ram': ['4500', '5500', '6500'],
    'gmc': ['Sierra 4500HD', 'Sierra 5500HD', 'Sierra 6500HD'],
    'isuzu': ['NPR', 'NQR', 'FTR', 'FVR'],
    'mitsubishi': ['Fuso', 'Canter'],
    'hino': ['300 Series', '500 Series', '700 Series'],
    'ud-trucks': ['Condor', 'Quon', 'Kazet'],
    'volvo': ['VNR', 'VHD', 'VNX']
  },
  // Karavan
  'Karavan': {
    'winnebago': ['Travato', 'Solis', 'Ekko', 'Revel'],
    'airstream': ['Flying Cloud', 'Bambi', 'Basecamp', 'Caravel'],
    'forest-river': ['Rockwood', 'Salem', 'Wildwood'],
    'grand-design': ['Reflection', 'Imagine', 'Momentum'],
    'jayco': ['Jay Flight', 'Eagle', 'North Point'],
    'keystone': ['Montana', 'Outback', 'Passport'],
    'fleetwood': ['Bounder', 'Discovery', 'Southwind']
  },
  // ATV - Kanada modelleri
  'ATV': {
    'honda': ['TRX', 'Foreman', 'Rancher', 'Rubicon', 'Recon', 'FourTrax'],
    'yamaha': ['Grizzly', 'Kodiak', 'Raptor', 'Wolverine', 'YFZ'],
    'polaris': ['Sportsman', 'Scrambler', 'Outlaw', 'Ranger'],
    'can-am': ['Outlander', 'Renegade', 'Defender', 'Maverick'],
    'kawasaki': ['Brute Force', 'Prairie', 'Bayou', 'Mule'],
    'suzuki': ['KingQuad', 'Eiger', 'Ozark'],
    'arctic-cat': ['Prowler', 'Wildcat', 'Mud Pro', 'Alterra']
  }
};

// Elektronik alt kategori bazlı Marka-Model ilişkileri
const ELECTRONICS_BRAND_MODELS = {
  'Telefon': {
    'apple': ['iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15', 'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14', 'iPhone 13', 'iPhone 12', 'iPhone SE'],
    'samsung': ['Galaxy S24 Ultra', 'Galaxy S24+', 'Galaxy S24', 'Galaxy S23 Ultra', 'Galaxy S23+', 'Galaxy S23', 'Galaxy Z Fold 5', 'Galaxy Z Flip 5', 'Galaxy A54', 'Galaxy A34'],
    'google': ['Pixel 8 Pro', 'Pixel 8', 'Pixel 7 Pro', 'Pixel 7', 'Pixel 6a'],
    'oneplus': ['OnePlus 12', 'OnePlus 11', 'OnePlus 10 Pro', 'OnePlus Nord'],
    'xiaomi': ['Mi 14', 'Mi 13', 'Redmi Note 13', 'Redmi 13'],
    'huawei': ['P60 Pro', 'P60', 'Mate 60 Pro', 'Nova 12'],
    'motorola': ['Edge 40', 'Moto G84', 'Razr 40'],
    'nothing': ['Phone 2', 'Phone 1']
  },
  'Bilgisayar': {
    'apple': ['MacBook Pro 16"', 'MacBook Pro 14"', 'MacBook Air 15"', 'MacBook Air 13"', 'iMac 24"', 'Mac Studio', 'Mac mini'],
    'dell': ['XPS 15', 'XPS 13', 'Inspiron 15', 'Inspiron 14', 'Alienware m18', 'Alienware m16', 'Latitude'],
    'hp': ['Spectre x360', 'Envy', 'Pavilion', 'Omen', 'EliteBook', 'ProBook'],
    'lenovo': ['ThinkPad X1', 'ThinkPad T14', 'ThinkPad E14', 'IdeaPad', 'Legion', 'Yoga'],
    'asus': ['ROG Strix', 'ROG Zephyrus', 'VivoBook', 'ZenBook', 'TUF Gaming'],
    'acer': ['Predator', 'Nitro', 'Aspire', 'Swift', 'Spin'],
    'msi': ['Stealth', 'Raider', 'Katana', 'Crosshair', 'Prestige'],
    'razer': ['Blade 18', 'Blade 16', 'Blade 15', 'Blade 14']
  },
  'Laptop': {
    'apple': ['MacBook Pro 16"', 'MacBook Pro 14"', 'MacBook Air 15"', 'MacBook Air 13"'],
    'dell': ['XPS 15', 'XPS 13', 'Inspiron 15', 'Inspiron 14', 'Alienware m18', 'Alienware m16'],
    'hp': ['Spectre x360', 'Envy', 'Pavilion', 'Omen'],
    'lenovo': ['ThinkPad X1', 'ThinkPad T14', 'IdeaPad', 'Legion', 'Yoga'],
    'asus': ['ROG Zephyrus', 'VivoBook', 'ZenBook', 'TUF Gaming'],
    'acer': ['Predator', 'Nitro', 'Aspire', 'Swift'],
    'msi': ['Stealth', 'Raider', 'Katana'],
    'razer': ['Blade 18', 'Blade 16', 'Blade 15']
  },
  'Tablet': {
    'apple': ['iPad Pro 12.9"', 'iPad Pro 11"', 'iPad Air', 'iPad', 'iPad mini'],
    'samsung': ['Galaxy Tab S9 Ultra', 'Galaxy Tab S9+', 'Galaxy Tab S9', 'Galaxy Tab A9+', 'Galaxy Tab A9'],
    'microsoft': ['Surface Pro 9', 'Surface Pro 8', 'Surface Go 4'],
    'lenovo': ['Tab P12', 'Tab P11', 'Tab M10'],
    'amazon': ['Fire Max 11', 'Fire HD 10', 'Fire HD 8']
  },
  'TV': {
    'samsung': ['QLED 8K', 'QLED 4K', 'Crystal UHD', 'The Frame', 'The Serif'],
    'lg': ['OLED C3', 'OLED G3', 'NanoCell', 'UHD 4K'],
    'sony': ['Bravia XR A95L', 'Bravia XR A80L', 'Bravia X90L', 'Bravia X85L'],
    'tcl': ['QLED', '4K UHD', 'Roku TV'],
    'hisense': ['U8K', 'U7K', 'U6K'],
    'vizio': ['M-Series', 'V-Series', 'P-Series'],
    'philips': ['OLED', 'The One', '4K UHD']
  },
  'Kamera': {
    'canon': ['EOS R5', 'EOS R6', 'EOS R8', 'EOS R50', 'PowerShot'],
    'nikon': ['Z9', 'Z8', 'Z7 II', 'Z6 II', 'Z50', 'D850'],
    'sony': ['Alpha 1', 'Alpha 7R V', 'Alpha 7 IV', 'Alpha 7C', 'Alpha 6700'],
    'fujifilm': ['X-T5', 'X-H2', 'X-S20', 'X-T30 II'],
    'panasonic': ['Lumix GH6', 'Lumix S5 II', 'Lumix G9'],
    'olympus': ['OM-1', 'OM-5', 'PEN E-P7']
  },
  'Kulaklık': {
    'apple': ['AirPods Pro 2', 'AirPods 3', 'AirPods Max', 'AirPods 2'],
    'sony': ['WH-1000XM5', 'WH-1000XM4', 'WF-1000XM5', 'WF-1000XM4'],
    'bose': ['QuietComfort Ultra', 'QuietComfort 45', 'QuietComfort Earbuds II'],
    'sennheiser': ['Momentum 4', 'Momentum True Wireless 3', 'HD 660S2'],
    'jbl': ['Tour Pro 2', 'Live Pro 2', 'Tune 770NC'],
    'beats': ['Studio Pro', 'Fit Pro', 'Powerbeats Pro']
  },
  'Oyun Konsolu': {
    'sony': ['PlayStation 5 (PS5)', 'PlayStation 4 (PS4)', 'PlayStation 4 Pro', 'PlayStation 3 (PS3)', 'PlayStation Portable (PSP)', 'PlayStation Vita'],
    'microsoft': ['Xbox Series X', 'Xbox Series S', 'Xbox One X', 'Xbox One S', 'Xbox 360', 'Xbox'],
    'nintendo': ['Nintendo Switch', 'Nintendo Switch Lite', 'Nintendo Wii', 'Nintendo Wii U', 'Nintendo DS', 'Nintendo 3DS', 'Game Boy'],
    'valve': ['Steam Deck'],
    'alienware': ['Alienware Steam Machine'],
    'razer': ['Razer Edge'],
    'asus': ['ROG Ally'],
    'lenovo': ['Legion Go'],
    'ouya': ['Ouya'],
    'google': ['Google Stadia'],
    'playdate': ['Playdate']
  },
  'Monitör': {
    'samsung': ['Odyssey G9', 'Odyssey G7', 'Odyssey Ark', 'Smart Monitor M8', 'ViewFinity S9', 'ViewFinity S8'],
    'lg': ['UltraGear OLED', 'UltraFine Display Ergo', 'DualUp Monitor', 'UltraWide', '4K UHD'],
    'dell': ['UltraSharp U2723DE', 'Alienware AW3423DW', 'P Series', 'S Series', 'E Series'],
    'asus': ['ROG Swift OLED', 'TUF Gaming Monitor', 'ProArt Display', 'VivoBook Monitor', 'ZenScreen'],
    'acer': ['Predator X34', 'Nitro Gaming Monitor', 'ConceptD Monitor', 'B Series'],
    'hp': ['Omen Gaming Monitor', 'E-Series Monitor', 'Z Display', 'EliteDisplay'],
    'benq': ['Mobiuz Gaming Monitor', 'PhotoVue Photographer Monitor', 'DesignVue Designer Monitor', 'ZOWIE'],
    'msi': ['MAG Series', 'Optix Series', 'Prestige Series'],
    'viewsonic': ['XG Series', 'VG Series', 'VP Series'],
    'philips': ['Brilliance', 'Evnia Gaming Monitor', 'Professional Display']
  },
  'Yazıcı': {
    'hp': ['OfficeJet Pro', 'DeskJet', 'LaserJet', 'Smart Tank', 'Envy', 'LaserJet Pro'],
    'canon': ['PIXMA', 'imageCLASS', 'MAXIFY', 'PIXMA G', 'imageRUNNER'],
    'epson': ['EcoTank', 'WorkForce', 'SureColor', 'Expression', 'Artisan'],
    'brother': ['MFC Series', 'DCP Series', 'HL Series', 'MFC-L Series', 'DCP-L Series'],
    'xerox': ['VersaLink', 'Phaser', 'WorkCentre', 'AltaLink'],
    'samsung': ['Xpress', 'ProXpress', 'Smart MultiXpress'],
    'lexmark': ['MS Series', 'MX Series', 'CS Series'],
    'ricoh': ['SP Series', 'MP Series', 'IM Series']
  },
  'Ses Sistemi': {
    'sonos': ['Era 300', 'Era 100', 'Beam Gen 2', 'Arc', 'Sub Mini', 'Sub', 'One', 'Five', 'Move', 'Roam'],
    'bose': ['Soundbar 900', 'Soundbar 700', 'SoundLink Revolve+', 'Home Speaker 500', 'QuietComfort Earbuds II'],
    'jbl': ['Bar 1300', 'Bar 1000', 'PartyBox 710', 'PartyBox 310', 'Flip 6', 'Charge 5', 'Xtreme 3'],
    'samsung': ['HW-Q990C Soundbar', 'HW-Q930C Soundbar', 'MX-ST50B Sound Tower', 'HW-S800B Soundbar'],
    'lg': ['SC9 Soundbar', 'S95QR Soundbar', 'S80QY Soundbar'],
    'sony': ['HT-A7000 Soundbar', 'HT-A5000 Soundbar', 'SRS-XG500 Speaker', 'SRS-XB43 Speaker'],
    'yamaha': ['YAS-209 Soundbar', 'MusicCast BAR 400', 'SR-C20A Soundbar'],
    'denon': ['DHT-S517 Soundbar', 'Home 550 Soundbar'],
    'klipsch': ['Cinema 1200', 'Cinema 800', 'Reference R-41M'],
    'harman-kardon': ['Citation MultiBeam 1100', 'Citation 500', 'Onyx Studio 7']
  },
  'Projeksiyon': {
    'epson': ['EpiqVision Ultra', 'Home Cinema', 'PowerLite', 'EF-12', 'EF-11', 'LS800'],
    'benq': ['CinePrime', 'Gaming Projector', 'Smart Home Projector', 'HT3560', 'TK700STi'],
    'optoma': ['CinemaX P2', 'UHD55', 'HD146X', 'GT1080HDR', 'ZH406'],
    'lg': ['CineBeam HU810PW', 'CineBeam PF610P', 'CineBeam PF50QS', 'PH550G'],
    'sony': ['VPL-XW7000ES', 'VPL-VW325ES', 'VPL-FHZ75'],
    'xiaomi': ['Mi Smart Projector 2 Pro', 'Xiaomi Projector 2', 'Mi Smart Compact Projector'],
    'viewsonic': ['X1-4K', 'M1+', 'PG701WU'],
    'acer': ['Predator GD711', 'V6820i', 'H6810BD'],
    'casio': ['XJ-F210WN', 'XJ-F100WN'],
    'nec': ['NP-PX1005QL', 'NP-M402H']
  },
  'Klavye': {
    'logitech': ['MX Keys', 'G915', 'K380', 'MX Mechanical', 'G Pro X', 'K750'],
    'razer': ['BlackWidow V4 Pro', 'DeathStalker V2 Pro', 'Huntsman V2', 'BlackWidow V3'],
    'corsair': ['K100 RGB', 'K70 RGB TKL', 'K55 RGB Pro', 'K65 RGB Mini'],
    'steelseries': ['Apex Pro TKL', 'Apex 7', 'Apex 3', 'Apex Pro'],
    'hyperx': ['Alloy Origins', 'Alloy Elite 2', 'Alloy FPS Pro'],
    'keychron': ['Q1 Pro', 'K2 Pro', 'V1', 'K8 Pro'],
    'ducky': ['One 3', 'Shine 7', 'Mechanical Keyboard'],
    'das-keyboard': ['Prime 13', 'X50Q', '4 Professional'],
    'apple': ['Magic Keyboard', 'Magic Keyboard with Numeric Keypad'],
    'microsoft': ['Surface Keyboard', 'Ergonomic Keyboard']
  },
  'Mouse': {
    'logitech': ['MX Master 3S', 'G502 X PLUS', 'M720 Triathlon', 'MX Anywhere 3', 'G Pro X Superlight'],
    'razer': ['DeathAdder V3 Pro', 'Basilisk V3 Pro', 'Naga V2 Pro', 'Viper V2 Pro'],
    'corsair': ['Darkstar Wireless', 'M65 RGB Ultra', 'Scimitar RGB Elite', 'Sabre RGB Pro'],
    'steelseries': ['Aerox 9 Wireless', 'Rival 600', 'Prime Mini Wireless', 'Aerox 5'],
    'hyperx': ['Pulsefire Haste 2', 'Pulsefire Dart', 'Pulsefire Surge'],
    'glorious': ['Model O 2', 'Model D 2', 'Model I 2'],
    'apple': ['Magic Mouse', 'Magic Trackpad'],
    'microsoft': ['Surface Precision Mouse', 'Surface Arc Mouse'],
    'zowie': ['EC2-C', 'FK2-C', 'S2-C'],
    'finalmouse': ['Starlight-12', 'TenZ Pro']
  },
  'Webcam': {
    'logitech': ['C920s', 'StreamCam', 'Brio 4K', 'C930e', 'C922', 'C270', 'C310'],
    'razer': ['Kiyo Pro Ultra', 'Kiyo X', 'Kiyo'],
    'elgato': ['Facecam Pro', 'Facecam'],
    'obsbot': ['Tiny 2', 'Tail Air', 'Tiny'],
    'microsoft': ['Modern Webcam', 'LifeCam Studio', 'LifeCam HD-3000'],
    'corsair': ['Elgato Facecam'],
    'creative': ['Live! Cam Sync 1080p', 'Live! Cam HD 1080'],
    'a4tech': ['PK-910H', 'PK-720P'],
    'lenovo': ['500 FHD Webcam', '300 FHD Webcam']
  },
  'Powerbank': {
    'anker': ['PowerCore III Elite', 'PowerCore Slim', '537 Power Bank', 'PowerCore 26800', 'PowerCore 10000'],
    'samsung': ['25W Wireless Portable Battery', '10000mAh Battery Pack', 'Wireless Charger Battery Pack'],
    'xiaomi': ['Mi Power Bank 3 Pro', 'Redmi Power Bank', 'Mi Power Bank 20000mAh'],
    'baseus': ['Blade HD Edition', 'Adaman2 Power Bank', '100W Power Bank'],
    'belkin': ['BoostCharge Power Bank', '10K Wireless Power Bank'],
    'ravpower': ['RP-PB187', '20000mAh Power Bank'],
    'mophie': ['Powerstation Plus XL', 'Powerstation Wireless XL'],
    'aukey': ['20000mAh Power Bank', '10000mAh Power Bank'],
    'romoss': ['20000mAh Power Bank', '10000mAh Power Bank']
  },
  'Şarj Aleti': {
    'anker': ['Nano II 65W', '511 Charger (Nano 3)', '737 Charger (GaNPrime 120W)', 'PowerPort III'],
    'samsung': ['45W USB-C Power Adapter', '25W USB-C Power Adapter', '15W Wireless Charger'],
    'apple': ['20W USB-C Power Adapter', '35W Dual USB-C Port Power Adapter', 'MagSafe Charger'],
    'ugreen': ['Nexode 100W GaN Charger', 'Nexode 65W GaN Charger', 'Nexode 45W GaN Charger'],
    'belkin': ['BoostCharge Pro 65W GaN Wall Charger', 'BoostCharge 3-in-1 Wireless Charger'],
    'ravpower': ['90W GaN Charger', '61W GaN Charger'],
    'mophie': ['3-in-1 Wireless Charging Stand', 'Wireless Charging Pad'],
    'spigen': ['ArcField MagSafe', 'ArcStation Pro'],
    'nomad': ['Base Station', 'Base Station Stand']
  },
  'Akıllı Saat': {
    'apple': ['Apple Watch Ultra 2', 'Apple Watch Series 9', 'Apple Watch SE', 'Apple Watch Series 8'],
    'samsung': ['Galaxy Watch 6 Classic', 'Galaxy Watch 6', 'Galaxy Watch 5 Pro', 'Galaxy Watch 4'],
    'google': ['Pixel Watch 2', 'Pixel Watch'],
    'garmin': ['Fenix 7 Pro', 'Forerunner 265', 'Venu 3', 'Vivoactive 5', 'Instinct 2'],
    'huawei': ['Watch GT 4', 'Watch Ultimate', 'Watch GT 3 Pro'],
    'fitbit': ['Sense 2', 'Versa 4', 'Charge 6', 'Inspire 3'],
    'fossil': ['Gen 6', 'Gen 6 Wellness Edition'],
    'amazfit': ['GTR 4', 'GTS 4', 'T-Rex 2'],
    'oneplus': ['OnePlus Watch 2', 'OnePlus Watch'],
    'xiaomi': ['Mi Band 8', 'Mi Watch S3']
  },
  'Drone': {
    'dji': ['Mavic 3 Pro', 'Air 3', 'Mini 4 Pro', 'Avata', 'Phantom 4 Pro', 'Inspire 2'],
    'autel-robotics': ['EVO Nano+', 'EVO Lite+', 'EVO II Pro', 'X-Star Premium'],
    'skydio': ['Skydio 2+', 'X2'],
    'parrot': ['Anafi Ai', 'Anafi USA', 'Bebop 2'],
    'ryze': ['Tello', 'Tello EDU'],
    'holy-stone': ['HS720G', 'HS700D'],
    'potensic': ['ATOM SE', 'A20'],
    'eachine': ['EX5', 'EX4']
  },
  'VR Gözlük': {
    'meta': ['Quest 3', 'Quest 2', 'Quest Pro', 'Quest 3 Lite'],
    'sony': ['PlayStation VR2', 'PlayStation VR'],
    'htc': ['Vive Pro 2', 'Vive Cosmos Elite', 'Vive Flow'],
    'valve': ['Index'],
    'pico': ['Pico 4', 'Pico Neo 3'],
    'varjo': ['Aero', 'VR-3'],
    'hp': ['Reverb G2'],
    'oculus': ['Rift S', 'Go'],
    'pimax': ['8K X', '5K Super'],
    'xreal': ['Air 2', 'Air']
  },
  'Akıllı Ev Cihazı': {
    'google': ['Nest Hub Max', 'Nest Hub', 'Nest Mini', 'Nest Audio', 'Nest Thermostat'],
    'amazon': ['Echo Show 10', 'Echo Show 8', 'Echo Dot', 'Echo', 'Echo Studio'],
    'apple': ['HomePod mini', 'HomePod', 'HomePod 2'],
    'philips-hue': ['Hue Bridge', 'Hue Lightstrip', 'Hue Bulbs', 'Hue Play'],
    'ring': ['Video Doorbell Pro', 'Video Doorbell', 'Alarm Security Kit'],
    'nest': ['Nest Cam', 'Nest Doorbell', 'Nest Thermostat'],
    'wyze': ['Wyze Cam', 'Wyze Lock', 'Wyze Scale'],
    'eufy': ['Security Camera', 'Video Doorbell', 'Smart Lock'],
    'tp-link': ['Kasa Smart Camera', 'Tapo Smart Plug', 'Kasa Smart Switch'],
    'samsung': ['SmartThings Hub', 'SmartThings Sensor', 'SmartThings Outlet']
  }
};

// Beyaz Eşya alt kategori bazlı Marka-Model ilişkileri
const BEYAZ_ESYA_BRAND_MODELS = {
  'Buzdolabı': {
    'samsung': ['Family Hub', 'Bespoke', 'RF28R7351SG', 'RF23A9675AP', 'RF18A5101SR'],
    'lg': ['InstaView', 'Smart Wi-Fi', 'LFXS26973S', 'LRMVS3006S', 'LTCS24223S'],
    'whirlpool': ['WRF540CWHZ', 'WRB322DMBM', 'WRT518SZFM'],
    'ge': ['Profile PFE28KYNFS', 'GNE27JYMFS', 'GSS25IYNFS'],
    'frigidaire': ['FRSS2323AS', 'FFHT1425VV', 'FFTR2021TS'],
    'bosch': ['B36CL80SNS', 'B36CT80SNS'],
    'kitchenaid': ['KRFC300ESS', 'KRFC704FPS'],
    'maytag': ['MFF2558FRZ', 'MFF2258FEZ']
  },
  'Çamaşır Makinesi': {
    'samsung': ['FlexWash', 'AddWash', 'WF45T6000AW', 'WF45B6300AP', 'WF50A8800AV'],
    'lg': ['TurboWash', 'WM3900HWA', 'WM4000HWA', 'WM9000HVA'],
    'whirlpool': ['WTW5000DW', 'WED4815EW', 'WED4810EW'],
    'ge': ['GTW465ASNWS', 'GTW685BSLWS', 'GTW720BSNWS'],
    'maytag': ['MVWC465HW', 'MVWC565FW', 'MVWC766FW'],
    'bosch': ['WAT28400UC', 'WAT28401UC'],
    'speed-queen': ['TR7000WN', 'TR5000WN'],
    'electrolux': ['EFLS627UTT', 'EFLS617UTT']
  },
  'Bulaşık Makinesi': {
    'bosch': ['800 Series', '500 Series', '300 Series', 'SHPM88Z75N', 'SHP878ZD5N'],
    'kitchenaid': ['KDTE334GPS', 'KDFE104HPS', 'KDTM354ESS'],
    'whirlpool': ['WDT750SAHZ', 'WDF540PADM', 'WDF520PADM'],
    'ge': ['GDT580SMFSS', 'GDT655SSNSS', 'GDT695SMNSS'],
    'maytag': ['MDB4949SKZ', 'MDB4949SDM'],
    'samsung': ['DW80R9950UT', 'DW80R5061US'],
    'lg': ['LDF5545ST', 'LDF5545SS'],
    'miele': ['G7316SCUSS', 'G7106SCUSS']
  },
  'Fırın': {
    'ge': ['JGBS30EKHSS', 'JGBS66REKSS', 'JGB900SEKSS'],
    'whirlpool': ['WFE515S0ES', 'WFE515S0JS'],
    'kitchenaid': ['KEMS308HPS', 'KESF900ESS'],
    'samsung': ['NX60T8511SS', 'NX58K9500WS'],
    'lg': ['LDE4413ST', 'LDE4415ST'],
    'bosch': ['HBLP451UC', 'HBLP651UC'],
    'frigidaire': ['FGEW3046RF', 'FGEW3065UF'],
    'maytag': ['MGR6600FZ', 'MGR6600FZ']
  },
  'Mikrodalga': {
    'panasonic': ['NN-SN966S', 'NN-SN651B', 'NN-ST65KW'],
    'samsung': ['ME19R7041FS', 'ME21A7055DG'],
    'lg': ['LMC2075ST', 'LMC1575ST'],
    'whirlpool': ['WMC30516HZ', 'WMC30517HZ'],
    'ge': ['JES1141SNSS', 'JES2251SNSS'],
    'sharp': ['R-1874T', 'R-21LCFS'],
    'toshiba': ['EM131A5C-BS', 'EM925A5A-BS'],
    'breville': ['BMO850BSS', 'BMO734XL']
  },
  'Klima': {
    'lg': ['LW1517IVSM', 'LW1216HR', 'LP1419IVSM'],
    'frigidaire': ['FFRE0833S1', 'FFRE1033S1', 'FFRE1233S1'],
    'midea': ['MAW08V1QWT', 'MAW12V1QWT'],
    'honeywell': ['HL09CESWK', 'HL12CESWK'],
    'ge': ['AHE08AXL1', 'AHE12AXL1'],
    'pioneer': ['WYS012GMFI17RL', 'WYS018GMFI19RL'],
    'daikin': ['FXVXS25LVJU', 'FXVXS35LVJU'],
    'mitsubishi': ['MSZ-FH06NA', 'MSZ-FH09NA']
  },
  'Dondurucu': {
    'whirlpool': ['WZF34X20DW', 'WZF34X20LM'],
    'frigidaire': ['FFTR2021TS', 'FFTR1835TS'],
    'ge': ['FUF14DLRWW', 'FUF21DLRWW'],
    'samsung': ['RF18A5101SR', 'RF23A9675AP'],
    'lg': ['LFC20760ST', 'LFC21760ST'],
    'maytag': ['MFF2258FEZ', 'MFF2558FRZ'],
    'arctic-king': ['AKFZ083', 'AKFZ103'],
    'magic-chef': ['HMCF7W3', 'HMCF7W3']
  },
  'Kurutma Makinesi': {
    'whirlpool': ['WED4815EW', 'WED4810EW', 'WED5000DW'],
    'ge': ['GTD42EASJWW', 'GTD65EBSJWS', 'GTD72EBSJWS'],
    'lg': ['DLGX8001V', 'DLGX8001W', 'DLGX9001V'],
    'samsung': ['DV42H5000EW', 'DV50F9A6EVW'],
    'maytag': ['MEDC465HW', 'MEDC565FW'],
    'speed-queen': ['DR7', 'DR5'],
    'electrolux': ['EFLG4173TT', 'EFLG5273TT'],
    'bosch': ['WTG86400UC', 'WTG86401UC']
  },
  'Davlumbaz': {
    'broan': ['PM250', 'PM300', 'PM400'],
    'kitchenaid': ['KHCU507XSS', 'KHCU507XWH'],
    'whirlpool': ['W10275557A', 'W10275558A'],
    'ge': ['JVM3160RFSS', 'JVM3160DFSS'],
    'lg': ['LHC3060ST', 'LHC3060SS'],
    'samsung': ['NK30M5070DG', 'NK30M5070DS'],
    'frigidaire': ['FGEW3046RF'],
    'cosmo': ['COS-668AS750', 'COS-668AS900']
  },
  'Ankastre Set': {
    'bosch': ['800 Series', '500 Series', '300 Series'],
    'kitchenaid': ['KDTE334GPS', 'KDFE104HPS', 'KEMS308HPS'],
    'whirlpool': ['WDT750SAHZ', 'WFE515S0ES'],
    'ge': ['GDT580SMFSS', 'JGBS30EKHSS'],
    'samsung': ['DW80R9950UT', 'NX60T8511SS'],
    'lg': ['LDF5545ST', 'LDE4413ST'],
    'frigidaire': ['FGEW3046RF'],
    'maytag': ['MDB4949SKZ', 'MGR6600FZ']
  },
  'Su Isıtıcısı': {
    'cuisinart': ['CPK-17', 'CPK-17P1', 'CPK-17P1'],
    'hamilton-beach': ['40880', '40882', '40890'],
    'breville': ['BKE820XL', 'BKE820BSS'],
    'krups': ['BW1000', 'BW1001'],
    'oxo': ['Brew', 'Good Grips'],
    'kitchenaid': ['KEK1222OB', 'KEK1222CA'],
    'black-decker': ['KE1517B', 'KE1517B'],
    'proctor-silex': ['44001', '44002']
  },
  'Elektrikli Süpürge': {
    'dyson': ['V15 Detect', 'V12 Detect Slim', 'V11 Outsize', 'V10', 'Ball Animal 3'],
    'shark': ['NV752', 'NV752', 'AZ2002', 'AZ2002'],
    'bissell': ['Pet Hair Eraser', 'CleanView', 'PowerForce'],
    'hoover': ['WindTunnel 3', 'PowerDrive', 'ONEPWR'],
    'miele': ['Complete C3', 'Blizzard CX1'],
    'samsung': ['Jet 90', 'Jet 75', 'Jet 70'],
    'lg': ['CordZero A9', 'CordZero Kompressor'],
    'irobot': ['Roomba j7+', 'Roomba i7+', 'Roomba 980']
  },
  'Ütü': {
    'rowenta': ['DW9280', 'DW9280', 'DW5080', 'DW5080'],
    'philips': ['PerfectCare', 'Azur', 'GC3920'],
    'black-decker': ['Advance Steam', 'Advance Steam', 'Advance Steam'],
    'sunbeam': ['Steam Master', 'Steam Master', 'Steam Master'],
    't-fal': ['Ultimate', 'Ultimate', 'Ultimate'],
    'panasonic': ['NI-WL600', 'NI-WL600', 'NI-WL600'],
    'hamilton-beach': ['40732', '40732', '40732'],
    'conair': ['Extreme Steam', 'Extreme Steam', 'Extreme Steam']
  },
  'Kahve Makinesi': {
    'keurig': ['K-Elite', 'K-Select', 'K-Duo', 'K-Cafe'],
    'nespresso': ['Vertuo', 'Original', 'Creatista Plus'],
    'breville': ['Barista Express', 'Bambino Plus', 'Infuser'],
    'cuisinart': ['DCC-3200', 'DCC-3200', 'DCC-3200'],
    'mr-coffee': ['BVMC-SJX33GT', 'BVMC-SJX33GT', 'BVMC-SJX33GT'],
    'hamilton-beach': ['49980', '49980', '49980'],
    'black-decker': ['CM1166B', 'CM1166B', 'CM1166B'],
    'ninja': ['CM401', 'CM401', 'CM401']
  },
  'Tost Makinesi': {
    'cuisinart': ['CPT-122', 'CPT-180', 'CPT-160'],
    'breville': ['BTA830XL', 'BTA830XL', 'BTA830XL'],
    'hamilton-beach': ['22609', '22609', '22609'],
    'black-decker': ['TR2500SD', 'TR2500SD', 'TR2500SD'],
    'oster': ['TSSTTRJ26', 'TSSTTRJ26', 'TSSTTRJ26'],
    'kitchenaid': ['KMT2115CA', 'KMT2115CA', 'KMT2115CA'],
    'sunbeam': ['5891', '5891', '5891'],
    'proctor-silex': ['22605', '22605', '22605']
  },
  'Blender': {
    'vitamix': ['5200', '7500', 'A3500', 'E310'],
    'ninja': ['BL770', 'BL660', 'BL610', 'Foodi'],
    'nutribullet': ['Pro 900', 'Pro 1000', 'Rx'],
    'kitchenaid': ['K150', 'K400', 'K400'],
    'hamilton-beach': ['58148A', '58148A', '58148A'],
    'oster': ['BLSTPB-WBL', 'BLSTPB-WBL', 'BLSTPB-WBL'],
    'cuisinart': ['SPB-7CH', 'SPB-7CH', 'SPB-7CH'],
    'breville': ['Boss', 'Boss', 'Boss']
  },
  'Mikser': {
    'kitchenaid': ['Artisan', 'Professional 600', 'Classic'],
    'hamilton-beach': ['63220', '63220', '63220'],
    'cuisinart': ['SM-50', 'SM-50', 'SM-50'],
    'oster': ['SMK-1', 'SMK-1', 'SMK-1'],
    'black-decker': ['MX2200B', 'MX2200B', 'MX2200B'],
    'sunbeam': ['HM4000', 'HM4000', 'HM4000'],
    'breville': ['Handy Mix', 'Handy Mix', 'Handy Mix'],
    'kenwood': ['Chef', 'Chef', 'Chef']
  },
  'Mutfak Robotu': {
    'cuisinart': ['FP-12DCN', 'FP-12DCN', 'FP-12DCN'],
    'kitchenaid': ['KFC3516ER', 'KFC3516ER', 'KFC3516ER'],
    'hamilton-beach': ['70730', '70730', '70730'],
    'black-decker': ['CR1000', 'CR1000', 'CR1000'],
    'oster': ['FPSTFP1353', 'FPSTFP1353', 'FPSTFP1353'],
    'ninja': ['BN801', 'BN801', 'BN801'],
    'magimix': ['5200XL', '5200XL', '5200XL'],
    'breville': ['BFP800XL', 'BFP800XL', 'BFP800XL']
  }
};

// Marka bazlı yakıt türleri (sadece elektrikli olanlar için otomatik ayarlama)
const BRAND_FUEL_TYPES = {
  'tesla': 'elektrik', // Tesla sadece elektrikli
  'rivian': 'elektrik', // Rivian sadece elektrikli
  'lucid': 'elektrik', // Lucid sadece elektrikli
  'other': null // Diğer markalar için tüm seçenekler
};

const SUBCATEGORIES = {
  'konut': [
    'Daire', 'Ev', 'Villa', 'Stüdyo', 'Ofis', 'Dükkan', 
    'Depo', 'Arsa', 'Çiftlik', 'Bahçeli Ev', 'Penthouse', 'Loft',
    'Kiralık Oda', 'Oda Arkadaşı', 'Airbnb'
  ],
  'araba': [
    'Binek', 'Ticari', 'Motosiklet', 'Karavan', 'ATV', 
    'Pickup', 'Minibüs', 'Otobüs', 'Tır', 'Kamyon'
  ],
  'beyaz-esya': [
    'Buzdolabı', 'Çamaşır Makinesi', 'Bulaşık Makinesi', 'Fırın', 
    'Mikrodalga', 'Klima', 'Dondurucu', 'Kurutma Makinesi', 
    'Davlumbaz', 'Ankastre Set',
    'Su Isıtıcısı', 'Elektrikli Süpürge', 'Ütü', 'Kahve Makinesi',
    'Tost Makinesi', 'Blender', 'Mikser', 'Mutfak Robotu'
  ],
  'elektronik': [
    'Telefon', 'Bilgisayar', 'Tablet', 'TV', 'Kamera', 'Kulaklık',
    'Laptop', 'Monitör', 'Yazıcı',
    'Oyun Konsolu', 'Ses Sistemi',
    'Projeksiyon', 'Klavye', 'Mouse', 'Webcam',
    'Powerbank', 'Şarj Aleti', 'Akıllı Saat',
    'Drone', 'VR Gözlük', 'Akıllı Ev Cihazı'
  ],
  'giyim': [
    'Erkek', 'Kadın', 'Çocuk', 'Ayakkabı', 'Çanta', 'Aksesuar',
    'Gömlek', 'Pantolon', 'Etek', 'Elbise', 'Ceket', 'Mont',
    'Kazak', 'Hırka', 'Tişört', 'Şort', 'Mayo', 'İç Çamaşırı',
    'Çorap', 'Eldiven', 'Şapka', 'Atkı', 'Kemer', 'Gözlük',
    'Saat', 'Takı', 'Çanta', 'Sırt Çantası', 'Bebek Giyim',
    'Spor Giyim', 'Formal Giyim', 'Günlük Giyim'
  ],
  'mobilya': [
    'Koltuk', 'Masa', 'Yatak', 'Dolap', 'Sandalye', 'Sehpa',
    'Kanepe', 'Koltuk Takımı', 'Yemek Masası', 'Çalışma Masası',
    'Yatak Odası Takımı', 'Gardırop', 'Kitaplık', 'Raf',
    'TV Ünitesi', 'Vestiyer', 'Ayna', 'Komodin', 'Başlık',
    'Yatak Örtüsü', 'Yastık', 'Battaniye', 'Perde', 'Halı',
    'Kilim', 'Bahçe Mobilyası', 'Ofis Mobilyası', 'Çocuk Odası',
    'Bebek Beşiği', 'Mama Sandalyesi', 'Bar Stool', 'Oturma Grubu'
  ],
  'eleman-arayanlar': [
    // Restoran ve Otelcilik
    'Garson', 'Servis Elemanı', 'Barmen', 'Barista', 'Aşçı', 'Sous Chef', 'Şef', 'Pastacı', 'Bulaşıkçı', 'Host/Hostes', 'Kasiyer (Restoran)',
    // Otomotiv ve Tamir
    'Oto Tamir', 'Oto Elektrik', 'Kaporta', 'Oto Boya', 'Oto Cam', 'Lastikçi', 'Oto Yıkama', 'Oto Detay', 'Motor Tamiri', 'Şanzıman Tamiri', 'Fren Tamiri', 'Klima Tamiri', 'Elektrikçi (Oto)', 'Mekanik', 'Oto Servis Danışmanı', 'Oto Parça Satış', 'Oto Galeri Satış', 'Oto Sigorta Uzmanı',
    // Perakende ve Satış
    'Satış Temsilcisi', 'Kasiyer', 'Mağaza Yöneticisi', 'Stok Görevlisi', 'Görsel Düzenleme', 'Müşteri Temsilcisi', 'Danışman',
    // Ofis ve İdari
    'Sekreter', 'Resepsiyonist', 'Ofis Asistanı', 'Veri Girişi', 'Muhasebeci', 'Finans Uzmanı', 'İnsan Kaynakları Uzmanı',
    // Teknoloji
    'Yazılım Geliştirici', 'Web Tasarımcı', 'IT Destek', 'Sistem Yöneticisi', 'Veri Analisti', 'Proje Yöneticisi',
    // Sağlık
    'Hemşire', 'Doktor', 'Eczacı', 'Fizyoterapist', 'Diş Hekimi', 'Tıbbi Sekreter', 'Sağlık Teknisyeni',
    // Eğitim
    'Öğretmen', 'Eğitmen', 'Özel Ders Öğretmeni', 'Okul Müdürü', 'Eğitim Koordinatörü',
    // İnşaat ve Mühendislik
    'İnşaat İşçisi', 'Usta', 'Elektrikçi', 'Tesisatçı', 'Boyacı', 'Marangoz', 'Mühendis', 'Mimar', 'Proje Müdürü', 'Çatı Ustası', 'Duvar Ustası', 'Fayans Ustası', 'Sıva Ustası', 'Alçı Ustası', 'Isıtma Soğutma Teknisyeni', 'HVAC Teknisyeni',
    // Lojistik ve Taşımacılık
    'Şoför', 'Kurye', 'Depo Görevlisi', 'Forklift Operatörü', 'Lojistik Uzmanı', 'Nakliye Koordinatörü', 'Kargo Görevlisi', 'Teslimat Şoförü',
    // Üretim
    'Üretim İşçisi', 'Kalite Kontrol', 'Makine Operatörü', 'Montaj İşçisi', 'Paketleme İşçisi', 'Kaynakçı', 'CNC Operatörü',
    // Temizlik ve Bakım
    'Temizlik Görevlisi', 'Güvenlik Görevlisi', 'Bakım Onarım', 'Bahçıvan', 'Kapıcı', 'Kar Temizleme', 'Çim Bakımı', 'Peyzaj İşçisi',
    // Hukuk ve Finans
    'Avukat', 'Hukuk Müşaviri', 'Mali Müşavir', 'Denetçi', 'Sigorta Uzmanı',
    // Pazarlama ve Medya
    'Pazarlama Uzmanı', 'Sosyal Medya Uzmanı', 'İçerik Editörü', 'Grafik Tasarımcı', 'Fotoğrafçı', 'Video Editörü',
    // Kanada Özel - Kış İşleri
    'Kar Temizleme Operatörü', 'Buz Temizleme', 'Kış Bakımı', 'Tuzlama Operatörü',
    // Kanada Özel - Tarım ve Hayvancılık
    'Çiftçi', 'Tarım İşçisi', 'Hayvan Bakıcısı', 'Sütçü', 'Ahır İşçisi', 'Tarla İşçisi', 'Hasat İşçisi',
    // Kanada Özel - Ormancılık
    'Ormancı', 'Ağaç Kesim İşçisi', 'Odun İşçisi', 'Orman Teknisyeni',
    // Kanada Özel - Madencilik
    'Maden İşçisi', 'Maden Teknisyeni', 'Petrol ve Gaz İşçisi', 'Sondaj Operatörü',
    // Kanada Özel - Balıkçılık
    'Balıkçı', 'Balık İşleme İşçisi', 'Denizci', 'Gemi Mürettebatı',
    // Kanada Özel - Turizm ve Doğa
    'Rehber', 'Doğa Rehberi', 'Kamp Danışmanı', 'Kayak Eğitmeni', 'Snowboard Eğitmeni', 'Balık Avı Rehberi',
    // Kanada Özel - İmmigrasyon ve Çeviri
    'Çevirmen', 'Tercüman', 'İmmigrasyon Danışmanı', 'Settlement Worker',
    // Kanada Özel - Sosyal Hizmetler
    'Sosyal Hizmet Uzmanı', 'Çocuk Bakıcısı', 'Yaşlı Bakıcısı', 'Ev İşçisi', 'Nanny', 'Aile Bakıcısı',
    // Kanada Özel - Perakende Zincirleri
    'Tim Hortons Çalışanı', 'Canadian Tire Çalışanı', 'Loblaws Çalışanı', 'Shoppers Drug Mart Çalışanı', 'Walmart Çalışanı',
    // Diğer
    'Çağrı Merkezi', 'Telefon Operatörü', 'Müşteri Hizmetleri', 'Danışman', 'Freelance', 'Stajyer', 'Part-Time', 'Full-Time'
  ],
  'is-arayanlar': [
    // Genel İş Arama
    'Genel', 'Entry Level', 'Yeni Mezun', 'Kariyer Değişikliği', 'Part-Time', 'Full-Time',
    // Restoran ve Otelcilik
    'Restoran', 'Garson', 'Aşçı', 'Barista', 'Host/Hostes', 'Otel',
    // Otomotiv
    'Oto Tamir', 'Mekanik', 'Oto Satış', 'Oto Servis',
    // Perakende ve Satış
    'Satış', 'Kasiyer', 'Mağaza', 'Müşteri Hizmetleri',
    // Ofis ve İdari
    'Ofis', 'Sekreter', 'Resepsiyonist', 'Veri Girişi', 'Muhasebe',
    // Teknoloji
    'Yazılım', 'IT', 'Web Tasarım', 'Veri Analizi',
    // Sağlık
    'Sağlık', 'Hemşire', 'Tıbbi Sekreter', 'Sağlık Teknisyeni',
    // Eğitim
    'Eğitim', 'Öğretmen', 'Eğitmen', 'Tutor',
    // İnşaat ve Mühendislik
    'İnşaat', 'Usta', 'Elektrikçi', 'Tesisatçı', 'Mühendis',
    // Lojistik ve Taşımacılık
    'Şoför', 'Kurye', 'Depo', 'Lojistik',
    // Üretim
    'Üretim', 'Fabrika', 'Montaj', 'Kalite Kontrol',
    // Temizlik ve Bakım
    'Temizlik', 'Güvenlik', 'Bakım', 'Bahçıvan',
    // Kanada Özel - Kış İşleri
    'Kar Temizleme', 'Kış Bakımı', 'Tuzlama',
    // Kanada Özel - Tarım
    'Tarım', 'Çiftlik', 'Hasat',
    // Kanada Özel - Ormancılık
    'Orman', 'Ağaç Kesim',
    // Kanada Özel - Madencilik
    'Maden', 'Petrol ve Gaz',
    // Kanada Özel - Balıkçılık
    'Balıkçı', 'Balık İşleme',
    // Kanada Özel - Turizm
    'Turizm', 'Rehber', 'Kayak Eğitmeni',
    // Kanada Özel - İmmigrasyon
    'Çevirmen', 'Tercüman', 'Settlement Worker',
    // Kanada Özel - Sosyal Hizmetler
    'Bakıcı', 'Nanny', 'Yaşlı Bakımı',
    // Kanada Özel - Perakende Zincirleri
    'Tim Hortons', 'Canadian Tire', 'Loblaws', 'Walmart',
    // Diğer
    'Çağrı Merkezi', 'Freelance', 'Stajyer', 'Work From Home'
  ],
  'isletme': [
    'Restoran', 'Cafe', 'Otel', 'Spa', 'Güzellik Salonu', 'Berber', 'Fitness', 'Oyun Salonu', 'Sinema', 'Tiyatro',
    'Bar', 'Pastane', 'Fırın', 'Butik', 'Mağaza', 'Market', 'Süpermarket', 'Bakkal', 'Galeri',
    'Pansiyon', 'Hostel', 'Motel', 'Resort', 'Stok Alanı',
    'Eğitim', 'Kurs', 'Okul', 'Akademi', 'Özel Ders',
    'Sağlık', 'Klinik', 'Hastane', 'Eczane', 'Diş Kliniği',
    'Spor Salonu', 'Yüzme Havuzu', 'Tenis Kortu',
    'Kuaför', 'Masaj Salonu',
    'Oto Tamir', 'Araç Servisi', 'Oto Yıkama', 'Lastikçi',
    'Kargo', 'Nakliye', 'Taşımacılık', 'Lojistik',
    'Teknoloji', 'Yazılım', 'IT Hizmetleri', 'Dijital Ajans',
    'İnşaat', 'Mimarlık', 'Mühendislik', 'Danışmanlık',
    'Hukuk', 'Muhasebe', 'Finans', 'Sigorta', 'Emlak',
    'Medya', 'Reklam', 'Pazarlama', 'PR Ajansı',
    'Turizm', 'Acenta', 'Rehberlik',
    'Elektrik', 'Su', 'Elektronik Tamir'
  ]
};

const CategoryDetails = ({ selectedCategory, category, onBack, onFilterChange, filters }) => {
  const [selectedSubcategory, setSelectedSubcategory] = useState(filters?.subcategory || '');
  const [subcategorySearch, setSubcategorySearch] = useState('');
  const [dbSubcategories, setDbSubcategories] = useState([]); // Veritabanından çekilen alt kategoriler
  const scrollContainerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  // Konut özellikleri
  const [bedrooms, setBedrooms] = useState(filters?.bedrooms || '');
  const [bathrooms, setBathrooms] = useState(filters?.bathrooms || '');
  const [parking, setParking] = useState(filters?.parking || '');
  const [laundry, setLaundry] = useState(filters?.laundry || '');
  const [petFriendly, setPetFriendly] = useState(filters?.petFriendly || '');
  const [furnished, setFurnished] = useState(filters?.furnished || '');
  const [utilities, setUtilities] = useState(filters?.utilities || '');
  // Araba özellikleri
  const [brand, setBrand] = useState(filters?.brand || '');
  const [model, setModel] = useState(filters?.model || '');
  const [year, setYear] = useState(filters?.year || '');
  const [fuel, setFuel] = useState(filters?.fuel || '');
  const [transmission, setTransmission] = useState(filters?.transmission || '');
  // Elektronik özellikleri
  const [electronicsBrand, setElectronicsBrand] = useState(filters?.electronicsBrand || '');
  const [electronicsModel, setElectronicsModel] = useState(filters?.electronicsModel || '');
  // Beyaz Eşya özellikleri
  const [beyazEsyaBrand, setBeyazEsyaBrand] = useState(filters?.beyazEsyaBrand || '');
  const [beyazEsyaModel, setBeyazEsyaModel] = useState(filters?.beyazEsyaModel || '');
  const [ram, setRam] = useState(filters?.ram || '');
  const [storage, setStorage] = useState(filters?.storage || '');
  const [screenSize, setScreenSize] = useState(filters?.screenSize || '');
  const [color, setColor] = useState(filters?.color || '');
  const [condition, setCondition] = useState(filters?.condition || '');

  const handleSubcategoryChange = (subcat) => {
    setSelectedSubcategory(subcat);
    // Alt kategori değiştiğinde tüm özellikleri temizle
    setBrand('');
    setModel('');
    setFuel('');
    setElectronicsBrand('');
    setElectronicsModel('');
    setBeyazEsyaBrand('');
    setBeyazEsyaModel('');
    setRam('');
    setStorage('');
    setScreenSize('');
    setColor('');
    setCondition('');
    const newFilters = { 
      ...filters, 
      subcategory: subcat, 
      brand: '', 
      model: '', 
      fuel: '',
      electronicsBrand: '',
      electronicsModel: '',
      beyazEsyaBrand: '',
      beyazEsyaModel: '',
      ram: '',
      storage: '',
      screenSize: '',
      color: '',
      condition: ''
    };
    onFilterChange(newFilters);
  };

  const handleBedroomsChange = (value) => {
    setBedrooms(value);
    const newFilters = { ...filters, bedrooms: value };
    onFilterChange(newFilters);
  };

  const handleBathroomsChange = (value) => {
    setBathrooms(value);
    const newFilters = { ...filters, bathrooms: value };
    onFilterChange(newFilters);
  };

  const handleParkingChange = (value) => {
    setParking(value);
    const newFilters = { ...filters, parking: value };
    onFilterChange(newFilters);
  };

  const handleLaundryChange = (value) => {
    setLaundry(value);
    const newFilters = { ...filters, laundry: value };
    onFilterChange(newFilters);
  };

  const handlePetFriendlyChange = (value) => {
    setPetFriendly(value);
    const newFilters = { ...filters, petFriendly: value };
    onFilterChange(newFilters);
  };

  const handleFurnishedChange = (value) => {
    setFurnished(value);
    const newFilters = { ...filters, furnished: value };
    onFilterChange(newFilters);
  };

  const handleUtilitiesChange = (value) => {
    setUtilities(value);
    const newFilters = { ...filters, utilities: value };
    onFilterChange(newFilters);
  };

  const handleBrandChange = (value) => {
    setBrand(value);
    setModel(''); // Marka değişince modeli temizle
    
    // Eğer marka sadece elektrikli araç üretiyorsa (Tesla gibi), yakıt türünü otomatik ayarla
    let newFuel = fuel;
    if (BRAND_FUEL_TYPES[value]) {
      newFuel = BRAND_FUEL_TYPES[value];
      setFuel(newFuel);
    } else {
      // Diğer markalar için yakıt türünü temizle (kullanıcı seçsin)
      setFuel('');
      newFuel = '';
    }
    
    const newFilters = { ...filters, brand: value, model: '', fuel: newFuel };
    onFilterChange(newFilters);
  };

  // Seçilen alt kategoriye göre markaları getir
  const getAvailableBrands = () => {
    if (!selectedSubcategory || !SUBCATEGORY_BRAND_MODELS[selectedSubcategory]) {
      return {};
    }
    return SUBCATEGORY_BRAND_MODELS[selectedSubcategory];
  };

  // Seçilen markaya göre modelleri getir
  const getAvailableModels = () => {
    const brands = getAvailableBrands();
    if (!brand || !brands[brand]) {
      return [];
    }
    return brands[brand];
  };

  const handleModelChange = (value) => {
    setModel(value);
    const newFilters = { ...filters, model: value };
    onFilterChange(newFilters);
  };

  const handleYearChange = (value) => {
    setYear(value);
    const newFilters = { ...filters, year: value };
    onFilterChange(newFilters);
  };

  const handleFuelChange = (value) => {
    setFuel(value);
    const newFilters = { ...filters, fuel: value };
    onFilterChange(newFilters);
  };

  const handleTransmissionChange = (value) => {
    setTransmission(value);
    const newFilters = { ...filters, transmission: value };
    onFilterChange(newFilters);
  };

  // Elektronik özellikleri handler'ları
  const handleElectronicsBrandChange = (value) => {
    setElectronicsBrand(value);
    setElectronicsModel(''); // Marka değişince modeli temizle
    const newFilters = { ...filters, electronicsBrand: value, electronicsModel: '' };
    onFilterChange(newFilters);
  };

  const handleElectronicsModelChange = (value) => {
    setElectronicsModel(value);
    const newFilters = { ...filters, electronicsModel: value };
    onFilterChange(newFilters);
  };

  const handleBeyazEsyaBrandChange = (value) => {
    setBeyazEsyaBrand(value);
    setBeyazEsyaModel(''); // Marka değişince modeli temizle
    const newFilters = { ...filters, beyazEsyaBrand: value, beyazEsyaModel: '' };
    onFilterChange(newFilters);
  };

  const handleBeyazEsyaModelChange = (value) => {
    setBeyazEsyaModel(value);
    const newFilters = { ...filters, beyazEsyaModel: value };
    onFilterChange(newFilters);
  };

  const handleRamChange = (value) => {
    setRam(value);
    const newFilters = { ...filters, ram: value };
    onFilterChange(newFilters);
  };

  const handleStorageChange = (value) => {
    setStorage(value);
    const newFilters = { ...filters, storage: value };
    onFilterChange(newFilters);
  };

  const handleScreenSizeChange = (value) => {
    setScreenSize(value);
    const newFilters = { ...filters, screenSize: value };
    onFilterChange(newFilters);
  };

  const handleColorChange = (value) => {
    setColor(value);
    const newFilters = { ...filters, color: value };
    onFilterChange(newFilters);
  };

  const handleConditionChange = (value) => {
    setCondition(value);
    const newFilters = { ...filters, condition: value };
    onFilterChange(newFilters);
  };

  // Seçilen alt kategoriye göre elektronik markaları getir
  const getAvailableElectronicsBrands = () => {
    if (!selectedSubcategory || !ELECTRONICS_BRAND_MODELS[selectedSubcategory]) {
      return {};
    }
    return ELECTRONICS_BRAND_MODELS[selectedSubcategory];
  };

  // Seçilen markaya göre elektronik modelleri getir
  const getAvailableElectronicsModels = () => {
    const brands = getAvailableElectronicsBrands();
    if (!electronicsBrand || !brands[electronicsBrand]) {
      return [];
    }
    return brands[electronicsBrand];
  };

  // Seçilen alt kategoriye göre beyaz eşya markaları getir
  const getAvailableBeyazEsyaBrands = () => {
    if (!selectedSubcategory || !BEYAZ_ESYA_BRAND_MODELS[selectedSubcategory]) {
      return {};
    }
    return BEYAZ_ESYA_BRAND_MODELS[selectedSubcategory];
  };

  // Seçilen markaya göre beyaz eşya modelleri getir
  const getAvailableBeyazEsyaModels = () => {
    const brands = getAvailableBeyazEsyaBrands();
    if (!beyazEsyaBrand || !brands[beyazEsyaBrand]) {
      return [];
    }
    return brands[beyazEsyaBrand];
  };

  // Veritabanından alt kategorileri yükle
  useEffect(() => {
    const loadSubcategories = async () => {
      if (selectedCategory) {
        try {
          const subs = await getSubcategoriesByCategory(selectedCategory);
          // sort_order'a göre sıralı geliyor, sadece name'leri al
          setDbSubcategories(subs.map(sub => sub.name));
        } catch (error) {
          console.error('Alt kategoriler yüklenirken hata:', error);
          // Hata durumunda fallback olarak SUBCATEGORIES kullan
          setDbSubcategories(SUBCATEGORIES[selectedCategory] || []);
        }
      } else {
        setDbSubcategories([]);
      }
    };
    loadSubcategories();
  }, [selectedCategory]);

  const { language } = useLanguage();
  const [translatedSubcategories, setTranslatedSubcategories] = useState([]);
  
  // Alt kategorileri çevir (hem backend'den gelen hem de statik SUBCATEGORIES)
  useEffect(() => {
    const translate = async () => {
      let subcategoriesToTranslate = [];
      
      // Önce backend'den gelen alt kategorileri kullan
      if (dbSubcategories && dbSubcategories.length > 0) {
        subcategoriesToTranslate = dbSubcategories;
      } else if (selectedCategory && SUBCATEGORIES[selectedCategory]) {
        // Backend'den gelmediyse statik SUBCATEGORIES'i kullan
        subcategoriesToTranslate = SUBCATEGORIES[selectedCategory];
      }
      
      if (subcategoriesToTranslate.length > 0) {
        const translated = await Promise.all(
          subcategoriesToTranslate.map(async (subcat) => await translateSubcategoryName(subcat, language))
        );
        setTranslatedSubcategories(translated);
      } else {
        setTranslatedSubcategories([]);
      }
    };
    translate();
  }, [dbSubcategories, selectedCategory, language]);

  if (!selectedCategory || !category) return null;

  // Orijinal alt kategorileri al (Türkçe)
  const originalSubcategories = dbSubcategories.length > 0 
    ? dbSubcategories 
    : (SUBCATEGORIES[selectedCategory] || []);
  
  // Önce çevrilmiş alt kategorileri kullan, yoksa veritabanından çekilen, yoksa fallback olarak SUBCATEGORIES
  const allSubcategories = translatedSubcategories.length > 0
    ? translatedSubcategories
    : originalSubcategories;
  // Arama filtresi uygula (case-insensitive)
  const subcategories = subcategorySearch
    ? allSubcategories.filter(subcat => 
        subcat.toLowerCase().includes(subcategorySearch.toLowerCase())
      )
    : allSubcategories;
  
  // Orijinal ve çevrilmiş alt kategoriler arasında mapping oluştur
  const subcategoryTranslationMap = {};
  if (translatedSubcategories.length > 0 && originalSubcategories.length === translatedSubcategories.length) {
    originalSubcategories.forEach((original, index) => {
      subcategoryTranslationMap[original] = translatedSubcategories[index];
    });
  }
  
  // Seçilen alt kategoriyi çevrilmiş versiyonla eşleştir
  const getTranslatedSubcategory = (originalSubcat) => {
    if (!originalSubcat) return '';
    if (subcategoryTranslationMap[originalSubcat]) {
      return subcategoryTranslationMap[originalSubcat];
    }
    // Eğer çeviri yoksa orijinalini döndür
    return originalSubcat;
  };
  
  // Çevrilmiş versiyondan orijinal versiyona dönüştür
  const getOriginalSubcategory = (translatedSubcat) => {
    if (!translatedSubcat) return '';
    // Reverse lookup
    for (const [original, translated] of Object.entries(subcategoryTranslationMap)) {
      if (translated === translatedSubcat) {
        return original;
      }
    }
    // Eğer mapping yoksa kendisi zaten orijinaldir
    return translatedSubcat;
  };

  // Scroll kontrolü
  const checkScrollButtons = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 1);
    }
  };

  useEffect(() => {
    checkScrollButtons();
    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener('scroll', checkScrollButtons);
      window.addEventListener('resize', checkScrollButtons);
      return () => {
        container.removeEventListener('scroll', checkScrollButtons);
        window.removeEventListener('resize', checkScrollButtons);
      };
    }
  }, [subcategories, selectedSubcategory]);

  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -200, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 200, behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-gray-200 border-b border-gray-400 sticky top-0 z-10 w-full">
      <div className="px-4 py-3">
        {/* Tek Satırda: Geri, İkon, Değiştir, Daire, Bedrooms, Bathrooms, Parking, Laundry, Pet Friendly, Furnished, Utilities, Kapat */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {/* Geri Butonu */}
          <button
            onClick={onBack}
            className="flex items-center justify-center w-8 h-8 rounded-full bg-white hover:bg-gray-100 transition-colors flex-shrink-0"
          >
            <ChevronLeft className="w-5 h-5 text-gray-700" />
          </button>
          
          {/* Ev İkonu */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-2xl">{category.icon}</span>
          </div>

          {/* Alt Kategori Seçimi - Seçilmediğinde */}
          {subcategories.length > 0 && !selectedSubcategory && (
            <div className="flex items-center gap-2 flex-1 min-w-0 relative">
              {/* Sol Scroll Butonu - Mobilde gizli */}
              {canScrollLeft && (
                <button
                  onClick={scrollLeft}
                  className="hidden md:flex items-center justify-center w-8 h-8 rounded-full bg-white hover:bg-gray-100 transition-colors flex-shrink-0 shadow-sm z-10"
                  aria-label="Sola kaydır"
                >
                  <ChevronLeft className="w-5 h-5 text-gray-700" />
                </button>
              )}
              
              {/* Alt Kategori Listesi */}
              <div 
                ref={scrollContainerRef}
                className="flex gap-2 flex-1 min-w-0 overflow-x-auto scrollbar-hide"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {subcategories.map((subcat) => {
                  // Çevrilmiş versiyondan orijinal Türkçe versiyonuna dönüştür
                  const originalSubcat = getOriginalSubcategory(subcat);
                  
                  return (
                    <button
                      key={subcat}
                      onClick={() => handleSubcategoryChange(originalSubcat)}
                      className="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap flex-shrink-0 bg-white text-gray-700 hover:bg-gray-100"
                    >
                      {subcat}
                    </button>
                  );
                })}
              </div>

              {/* Sağ Scroll Butonu - Mobilde gizli */}
              {canScrollRight && (
                <button
                  onClick={scrollRight}
                  className="hidden md:flex items-center justify-center w-8 h-8 rounded-full bg-white hover:bg-gray-100 transition-colors flex-shrink-0 shadow-sm z-10"
                  aria-label="Sağa kaydır"
                >
                  <ChevronRight className="w-5 h-5 text-gray-700" />
                </button>
              )}
            </div>
          )}

          {/* Seçilen Alt Kategori + Değiştir + Özellikler - Seçildiğinde */}
          {selectedSubcategory && (
            <>
              {/* Değiştir Butonu */}
              <button
                onClick={() => {
                  setSelectedSubcategory('');
                  handleSubcategoryChange('');
                  // Konut özelliklerini temizle
                  setBedrooms('');
                  setBathrooms('');
                  setParking('');
                  setLaundry('');
                  setPetFriendly('');
                  setFurnished('');
                  setUtilities('');
                  // Araba özelliklerini temizle
                  setBrand('');
                  setModel('');
                  setYear('');
                  setFuel('');
                  setTransmission('');
                  // Elektronik özelliklerini temizle
                  setElectronicsBrand('');
                  setElectronicsModel('');
                  // Beyaz Eşya özelliklerini temizle
                  setBeyazEsyaBrand('');
                  setBeyazEsyaModel('');
                  onFilterChange({ 
                    ...filters, 
                    subcategory: '', 
                    bedrooms: '', 
                    bathrooms: '', 
                    parking: '',
                    laundry: '',
                    petFriendly: '',
                    furnished: '',
                    utilities: '',
                    brand: '',
                    model: '',
                    year: '',
                    fuel: '',
                    transmission: '',
                    electronicsBrand: '',
                    electronicsModel: '',
                    beyazEsyaBrand: '',
                    beyazEsyaModel: ''
                  });
                }}
                className="px-2 py-1.5 text-xs text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded whitespace-nowrap flex-shrink-0 bg-white"
              >
                {t('change', language)}
              </button>

              {/* Seçilen Alt Kategori Badge */}
              <span className="px-3 py-1.5 rounded-lg text-sm font-medium bg-blue-600 text-white whitespace-nowrap flex-shrink-0">
                {getTranslatedSubcategory(selectedSubcategory)}
              </span>

              {/* Konut Özel Özellikler - Aynı Satırda, Daire butonu ile aynı boyutta */}
              {selectedCategory === 'konut' && (
                <>
                  <div className="flex-shrink-0">
                    <select
                      value={bedrooms}
                      onChange={(e) => handleBedroomsChange(e.target.value)}
                      className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                      style={{ minWidth: '100px', height: '36px' }}
                    >
                      <option value="">{t('bedrooms', language)}</option>
                      <option value="0">Studio</option>
                      <option value="1">{t('bedroomOption', language).replace('{count}', '1')}</option>
                      <option value="2">{t('bedroomOption', language).replace('{count}', '2')}</option>
                      <option value="3">{t('bedroomOption', language).replace('{count}', '3')}</option>
                      <option value="4">{t('bedroomOption', language).replace('{count}', '4')}</option>
                      <option value="5">{t('bedroomOptionPlus', language).replace('{count}', '5')}</option>
                    </select>
                  </div>
                  <div className="flex-shrink-0">
                    <select
                      value={bathrooms}
                      onChange={(e) => handleBathroomsChange(e.target.value)}
                      className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                      style={{ minWidth: '100px', height: '36px' }}
                    >
                      <option value="">{t('bathrooms', language)}</option>
                      <option value="1">{t('bathroomOption', language).replace('{count}', '1')}</option>
                      <option value="2">{t('bathroomOption', language).replace('{count}', '2')}</option>
                      <option value="3">{t('bathroomOption', language).replace('{count}', '3')}</option>
                      <option value="4">{t('bathroomOptionPlus', language).replace('{count}', '4')}</option>
                    </select>
                  </div>
                  <div className="flex-shrink-0">
                    <select
                      value={parking}
                      onChange={(e) => handleParkingChange(e.target.value)}
                      className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                      style={{ minWidth: '100px', height: '36px' }}
                    >
                      <option value="">{t('parking', language)}</option>
                      <option value="garage">{t('parkingGarage', language)}</option>
                      <option value="street">{t('parkingStreet', language)}</option>
                      <option value="none">{t('parkingNone', language)}</option>
                    </select>
                  </div>
                  <div className="flex-shrink-0">
                    <select
                      value={laundry}
                      onChange={(e) => handleLaundryChange(e.target.value)}
                      className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                      style={{ minWidth: '100px', height: '36px' }}
                    >
                      <option value="">{t('laundryOption', language)}</option>
                      <option value="in-unit">{t('laundryInUnit', language)}</option>
                      <option value="shared">{t('shared', language)}</option>
                      <option value="none">{t('parkingNone', language)}</option>
                    </select>
                  </div>
                  <div className="flex-shrink-0">
                    <select
                      value={petFriendly}
                      onChange={(e) => handlePetFriendlyChange(e.target.value)}
                      className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                      style={{ minWidth: '100px', height: '36px' }}
                    >
                      <option value="">{t('petFriendly', language)}</option>
                      <option value="yes">{t('has', language)}</option>
                      <option value="no">{t('parkingNone', language)}</option>
                    </select>
                  </div>
                  <div className="flex-shrink-0">
                    <select
                      value={furnished}
                      onChange={(e) => handleFurnishedChange(e.target.value)}
                      className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                      style={{ minWidth: '100px', height: '36px' }}
                    >
                      <option value="">{t('furnished', language)}</option>
                      <option value="yes">{t('furnishedYes', language)}</option>
                      <option value="no">{t('unfurnished', language)}</option>
                    </select>
                  </div>
                  <div className="flex-shrink-0">
                    <select
                      value={utilities}
                      onChange={(e) => handleUtilitiesChange(e.target.value)}
                      className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                      style={{ minWidth: '100px', height: '36px' }}
                    >
                      <option value="">{t('utilities', language)}</option>
                      <option value="included">{t('utilitiesIncluded', language)}</option>
                      <option value="not-included">{t('utilitiesNotIncluded', language)}</option>
                    </select>
                  </div>
                </>
              )}

              {/* Araba Özel Özellikler - Aynı Satırda, Daire butonu ile aynı boyutta */}
              {selectedCategory === 'araba' && selectedSubcategory && (() => {
                const availableBrands = getAvailableBrands();
                const availableModels = getAvailableModels();
                const brandKeys = Object.keys(availableBrands);
                
                return (
                  <>
                    <div className="flex-shrink-0">
                      <select
                        value={brand}
                        onChange={(e) => handleBrandChange(e.target.value)}
                        className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                        style={{ minWidth: '100px', height: '36px' }}
                      >
                        <option value="">{t('brand', language)}</option>
                        {brandKeys.map((brandKey) => {
                          // Marka ismini düzgün formatla (tire'ları boşluk yap, ilk harfleri büyük yap)
                          const brandName = brandKey
                            .split('-')
                            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                            .join(' ');
                          return (
                            <option key={brandKey} value={brandKey}>{brandName}</option>
                          );
                        })}
                      </select>
                    </div>
                    {brand && availableModels.length > 0 && (
                      <div className="flex-shrink-0">
                        <select
                          value={model}
                          onChange={(e) => handleModelChange(e.target.value)}
                          className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                          style={{ minWidth: '100px', height: '36px' }}
                        >
                          <option value="">Model</option>
                          {availableModels.map((modelName) => (
                            <option key={modelName} value={modelName}>{modelName}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div className="flex-shrink-0">
                      <select
                        value={year}
                        onChange={(e) => handleYearChange(e.target.value)}
                        className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                        style={{ minWidth: '100px', height: '36px' }}
                      >
                        <option value="">{t('year', language)}</option>
                        {Array.from({ length: 30 }, (_, i) => {
                          const year = new Date().getFullYear() - i;
                          return (
                            <option key={year} value={year}>{year}</option>
                          );
                        })}
                      </select>
                    </div>
                    {/* Tesla, Rivian, Lucid gibi sadece elektrikli araç üreten markalar için yakıt ve vites gösterilmez */}
                    {!(brand === 'tesla' || brand === 'rivian' || brand === 'lucid') && (
                      <>
                        <div className="flex-shrink-0">
                          <select
                            value={fuel}
                            onChange={(e) => handleFuelChange(e.target.value)}
                            disabled={brand && BRAND_FUEL_TYPES[brand] ? true : false}
                            className={`px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none ${
                              brand && BRAND_FUEL_TYPES[brand] ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                            }`}
                            style={{ minWidth: '100px', height: '36px' }}
                          >
                            <option value="">{t('fuel', language)}</option>
                            <option value="benzin">{t('gasoline', language)}</option>
                            <option value="dizel">{t('diesel', language)}</option>
                            <option value="elektrik">{t('electric', language)}</option>
                            <option value="hibrit">{t('hybrid', language)}</option>
                            <option value="plug-in-hibrit">{t('plugInHybrid', language)}</option>
                          </select>
                        </div>
                        <div className="flex-shrink-0">
                          <select
                            value={transmission}
                            onChange={(e) => handleTransmissionChange(e.target.value)}
                            className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                            style={{ minWidth: '100px', height: '36px' }}
                          >
                            <option value="">{t('transmission', language)}</option>
                            <option value="manuel">{t('manual', language)}</option>
                            <option value="otomatik">{t('automatic', language)}</option>
                            <option value="yarı-otomatik">{t('semiAutomatic', language)}</option>
                            <option value="cvt">CVT</option>
                          </select>
                        </div>
                      </>
                    )}
                  </>
                );
              })()}

              {/* Elektronik Özel Özellikler */}
              {selectedCategory === 'elektronik' && selectedSubcategory && (() => {
                const availableBrands = getAvailableElectronicsBrands();
                const availableModels = getAvailableElectronicsModels();
                const brandKeys = Object.keys(availableBrands);
                
                return (
                  <>
                    <div className="flex-shrink-0">
                      <select
                        value={electronicsBrand}
                        onChange={(e) => handleElectronicsBrandChange(e.target.value)}
                        className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                        style={{ minWidth: '100px', height: '36px' }}
                      >
                        <option value="">{t('brand', language)}</option>
                        {brandKeys.map((brandKey) => {
                          const brandName = brandKey
                            .split('-')
                            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                            .join(' ');
                          return (
                            <option key={brandKey} value={brandKey}>{brandName}</option>
                          );
                        })}
                      </select>
                    </div>
                    {electronicsBrand && availableModels.length > 0 && (
                      <div className="flex-shrink-0">
                        <select
                          value={electronicsModel}
                          onChange={(e) => handleElectronicsModelChange(e.target.value)}
                          className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                          style={{ minWidth: '100px', height: '36px' }}
                        >
                          <option value="">Model</option>
                          {availableModels.map((modelName) => (
                            <option key={modelName} value={modelName}>{modelName}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    {/* Telefon, Bilgisayar, Laptop için RAM ve Depolama */}
                    {(selectedSubcategory === 'Telefon' || selectedSubcategory === 'Bilgisayar' || selectedSubcategory === 'Laptop') && (
                      <>
                        <div className="flex-shrink-0">
                          <select
                            value={ram}
                            onChange={(e) => handleRamChange(e.target.value)}
                            className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                            style={{ minWidth: '100px', height: '36px' }}
                          >
                            <option value="">RAM</option>
                            <option value="4">4 GB</option>
                            <option value="6">6 GB</option>
                            <option value="8">8 GB</option>
                            <option value="12">12 GB</option>
                            <option value="16">16 GB</option>
                            <option value="32">32 GB</option>
                            <option value="64">64 GB+</option>
                          </select>
                        </div>
                        <div className="flex-shrink-0">
                          <select
                            value={storage}
                            onChange={(e) => handleStorageChange(e.target.value)}
                            className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                            style={{ minWidth: '100px', height: '36px' }}
                          >
                            <option value="">Depolama</option>
                            <option value="64">64 GB</option>
                            <option value="128">128 GB</option>
                            <option value="256">256 GB</option>
                            <option value="512">512 GB</option>
                            <option value="1024">1 TB</option>
                            <option value="2048">2 TB+</option>
                          </select>
                        </div>
                      </>
                    )}
                    {/* Telefon, Tablet, Laptop, Bilgisayar için Ekran Boyutu */}
                    {(selectedSubcategory === 'Telefon' || selectedSubcategory === 'Tablet' || selectedSubcategory === 'Laptop' || selectedSubcategory === 'Bilgisayar') && (
                      <div className="flex-shrink-0">
                        <select
                          value={screenSize}
                          onChange={(e) => handleScreenSizeChange(e.target.value)}
                          className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                          style={{ minWidth: '100px', height: '36px' }}
                        >
                          <option value="">Ekran</option>
                          {selectedSubcategory === 'Telefon' && (
                            <>
                              <option value="5.5">5.5" ve altı</option>
                              <option value="6.0">6.0"</option>
                              <option value="6.1">6.1"</option>
                              <option value="6.5">6.5"</option>
                              <option value="6.7">6.7"</option>
                              <option value="6.8">6.8"+</option>
                            </>
                          )}
                          {selectedSubcategory === 'Tablet' && (
                            <>
                              <option value="8">8"</option>
                              <option value="10">10"</option>
                              <option value="11">11"</option>
                              <option value="12.9">12.9"</option>
                            </>
                          )}
                          {(selectedSubcategory === 'Laptop' || selectedSubcategory === 'Bilgisayar') && (
                            <>
                              <option value="13">13"</option>
                              <option value="14">14"</option>
                              <option value="15">15"</option>
                              <option value="16">16"</option>
                              <option value="17">17"+</option>
                            </>
                          )}
                        </select>
                      </div>
                    )}
                    {/* TV için Ekran Boyutu */}
                    {selectedSubcategory === 'TV' && (
                      <div className="flex-shrink-0">
                        <select
                          value={screenSize}
                          onChange={(e) => handleScreenSizeChange(e.target.value)}
                          className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                          style={{ minWidth: '100px', height: '36px' }}
                        >
                          <option value="">Ekran Boyutu</option>
                          <option value="32">32"</option>
                          <option value="43">43"</option>
                          <option value="50">50"</option>
                          <option value="55">55"</option>
                          <option value="65">65"</option>
                          <option value="75">75"</option>
                          <option value="85">85"+</option>
                        </select>
                      </div>
                    )}
                    {/* Renk seçimi (Telefon, Tablet, Laptop, Bilgisayar için) */}
                    {(selectedSubcategory === 'Telefon' || selectedSubcategory === 'Tablet' || selectedSubcategory === 'Laptop' || selectedSubcategory === 'Bilgisayar') && (
                      <div className="flex-shrink-0">
                        <select
                          value={color}
                          onChange={(e) => handleColorChange(e.target.value)}
                          className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                          style={{ minWidth: '100px', height: '36px' }}
                        >
                          <option value="">Renk</option>
                          <option value="siyah">Siyah</option>
                          <option value="beyaz">Beyaz</option>
                          <option value="mavi">Mavi</option>
                          <option value="kırmızı">Kırmızı</option>
                          <option value="altın">Altın</option>
                          <option value="gümüş">Gümüş</option>
                          <option value="mor">Mor</option>
                          <option value="yeşil">Yeşil</option>
                        </select>
                      </div>
                    )}
                    {/* Durum (Tüm elektronik ürünler için) */}
                    <div className="flex-shrink-0">
                      <select
                        value={condition}
                        onChange={(e) => handleConditionChange(e.target.value)}
                        className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                        style={{ minWidth: '100px', height: '36px' }}
                      >
                        <option value="">{t('condition', language)}</option>
                        <option value="yeni">{t('new', language)}</option>
                        <option value="az-kullanilmis">{t('lightlyUsed', language)}</option>
                        <option value="iyi">{t('good', language)}</option>
                        <option value="orta">{t('fair', language)}</option>
                        <option value="tamir-gerekiyor">{t('needsRepair', language)}</option>
                      </select>
                    </div>
                  </>
                );
              })()}

              {/* Beyaz Eşya Özel Özellikler */}
              {selectedCategory === 'beyaz-esya' && selectedSubcategory && (() => {
                const availableBrands = getAvailableBeyazEsyaBrands();
                const availableModels = getAvailableBeyazEsyaModels();
                const brandKeys = Object.keys(availableBrands);
                
                return (
                  <>
                    <div className="flex-shrink-0">
                      <select
                        value={beyazEsyaBrand}
                        onChange={(e) => handleBeyazEsyaBrandChange(e.target.value)}
                        className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                        style={{ minWidth: '100px', height: '36px' }}
                      >
                        <option value="">{t('brand', language)}</option>
                        {brandKeys.map((brandKey) => {
                          const brandName = brandKey
                            .split('-')
                            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                            .join(' ');
                          return (
                            <option key={brandKey} value={brandKey}>{brandName}</option>
                          );
                        })}
                      </select>
                    </div>
                    {beyazEsyaBrand && availableModels.length > 0 && (
                      <div className="flex-shrink-0">
                        <select
                          value={beyazEsyaModel}
                          onChange={(e) => handleBeyazEsyaModelChange(e.target.value)}
                          className="px-3 py-1.5 rounded-lg text-sm font-medium border-0 bg-white text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none"
                          style={{ minWidth: '100px', height: '36px' }}
                        >
                          <option value="">Model</option>
                          {availableModels.map((modelName) => (
                            <option key={modelName} value={modelName}>{modelName}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </>
                );
              })()}
            </>
          )}

          {/* Kapat Butonu - Sadece desktop'ta görünür */}
          <button
            onClick={onBack}
            className="hidden md:flex items-center justify-center w-8 h-8 rounded-full bg-white hover:bg-gray-100 transition-colors flex-shrink-0 ml-auto"
          >
            <X className="w-5 h-5 text-gray-700" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default CategoryDetails;

