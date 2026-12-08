/* XchanGe — Identifiants bloqués et réservés.
   Bilingue FR/EN : tous les messages existent en français ET en anglais.
   - Tous les identifiants reliés à un nom de célébrité connue sont bloqués.
   - Tous les identifiants reliés à un nom de compagnie mondiale connue
     sont bloqués (même logique : normalisation, variantes, quasi-identique).
   - Tous les identifiants reliés à une organisation mondiale connue
     (Nations Unies, Croix-Rouge, OMS, UNESCO, UNICEF, Banque mondiale,
     FMI, OTAN, Union européenne, ...) sont bloqués : badge BLEU après
     vérification préalable approuvée par XchanGe / Steve, point final.
   - @SteveFame et les compagnies de Steve (The Fame Corporation, Fame
     Software, R3R Production, XchanGe, ...) sont réservés à Steve.
   - VÉRIFICATION PRÉALABLE OBLIGATOIRE : aucun identifiant de célébrité
     ou de compagnie ne peut être attribué sans vérification préalable
     par XchanGe / Steve — vérification de l'identité réelle, puis
     remise de l'identifiant avec le badge or. Voir requestVerification(),
     approveVerification() / rejectVerification() ci-dessous. Une
     vérification approuvée est la SEULE voie d'attribution ; il n'y a
     aucun contournement par inscription libre.
   - Vérification côté client (démo locale) : le backend devra appliquer
     les mêmes règles côté serveur avant la mise en ligne réelle.
   Aucune donnée réelle, aucune fausse affirmation. */
(function () {
  "use strict";

  var CELEBRITY_NAMES = [
  "Taylor Swift",
  "Beyoncé",
  "Rihanna",
  "Redman",
  "Pedro Pascal",
  "Sydney Sweeney",
  "Bella Poarch",
  "Addison Rae",
  "Charli D'Amelio",
  "Khaby Lame",
  "Jimmy Donaldson",
  "MrBeast",
  "Reggie Noble",
  "Adele",
  "Ed Sheeran",
  "Drake",
  "Eminem",
  "Madonna",
  "Lady Gaga",
  "Ariana Grande",
  "Justin Bieber",
  "Billie Eilish",
  "Bruno Mars",
  "Katy Perry",
  "Shakira",
  "Dua Lipa",
  "The Weeknd",
  "Kendrick Lamar",
  "Post Malone",
  "Travis Scott",
  "Snoop Dogg",
  "Snoop Lion",
  "Snoop Doggy Dogg",
  "Jay-Z",
  "Kanye West",
  "Cardi B",
  "Nicki Minaj",
  "Selena Gomez",
  "Miley Cyrus",
  "Harry Styles",
  "Coldplay",
  "BTS",
  "Blackpink",
  "Elton John",
  "Freddie Mercury",
  "David Bowie",
  "Bob Dylan",
  "Bruce Springsteen",
  "Mick Jagger",
  "Paul McCartney",
  "John Lennon",
  "Michael Jackson",
  "Whitney Houston",
  "Mariah Carey",
  "Celine Dion",
  "Britney Spears",
  "Christina Aguilera",
  "Jennifer Lopez",
  "Shawn Mendes",
  "Camila Cabello",
  "Olivia Rodrigo",
  "Sabrina Carpenter",
  "Chappell Roan",
  "Lana Del Rey",
  "Lorde",
  "Halsey",
  "Demi Lovato",
  "Zayn Malik",
  "Niall Horan",
  "Liam Payne",
  "Louis Tomlinson",
  "One Direction",
  "Queen",
  "The Beatles",
  "The Rolling Stones",
  "Metallica",
  "ACDC",
  "U2",
  "Pink Floyd",
  "Led Zeppelin",
  "Nirvana",
  "Green Day",
  "Imagine Dragons",
  "Maroon 5",
  "Linkin Park",
  "Evanescence",
  "Alicia Keys",
  "Usher",
  "Chris Brown",
  "Ne-Yo",
  "Akon",
  "Pitbull",
  "Enrique Iglesias",
  "Ricky Martin",
  "Marc Anthony",
  "Bad Bunny",
  "Karol G",
  "J Balvin",
  "Maluma",
  "Anitta",
  "Rosalía",
  "Daddy Yankee",
  "Ozuna",
  "Farruko",
  "Johnny Hallyday",
  "Édith Piaf",
  "Charles Aznavour",
  "Stromae",
  "Angèle",
  "Aya Nakamura",
  "Dadju",
  "Gims",
  "Booba",
  "Jul",
  "Nekfeu",
  "Orelsan",
  "Indochine",
  "Mylène Farmer",
  "Jean Leloup",
  "Les Cowboys Fringants",
  "Garou",
  "Roch Voisine",
  "Isabelle Boulay",
  "Lara Fabian",
  "Coeur de Pirate",
  "Charlotte Cardin",
  "Hubert Lenoir",
  "Daniel Bélanger",
  "Éric Lapointe",
  "Marie-Mai",
  "Simple Plan",
  "Arcade Fire",
  "Alain Souchon",
  "Francis Cabrel",
  "Jean-Jacques Goldman",
  "Florent Pagny",
  "Patrick Bruel",
  "Zaz",
  "Vianney",
  "Soprano",
  "Maitre Gims",
  "Ninho",
  "Damso",
  "SCH",
  "Kaaris",
  "Lacrim",
  "PNL",
  "IAM",
  "MC Solaar",
  "Renaud",
  "Serge Gainsbourg",
  "Jacques Brel",
  "Georges Brassens",
  "Tom Cruise",
  "Brad Pitt",
  "Leonardo DiCaprio",
  "Johnny Depp",
  "Robert Downey Jr",
  "Chris Hemsworth",
  "Dwayne Johnson",
  "Will Smith",
  "Angelina Jolie",
  "Scarlett Johansson",
  "Jennifer Aniston",
  "Julia Roberts",
  "Meryl Streep",
  "Tom Hanks",
  "Denzel Washington",
  "Morgan Freeman",
  "Samuel L Jackson",
  "Keanu Reeves",
  "Ryan Reynolds",
  "Hugh Jackman",
  "Chris Evans",
  "Mark Ruffalo",
  "Robert De Niro",
  "Al Pacino",
  "Clint Eastwood",
  "Harrison Ford",
  "George Clooney",
  "Matt Damon",
  "Ben Affleck",
  "Joaquin Phoenix",
  "Javier Bardem",
  "Penélope Cruz",
  "Marion Cotillard",
  "Jean Dujardin",
  "Omar Sy",
  "Gérard Depardieu",
  "Vincent Cassel",
  "Monica Bellucci",
  "Sophia Loren",
  "Emma Watson",
  "Daniel Radcliffe",
  "Rupert Grint",
  "Zendaya",
  "Timothée Chalamet",
  "Margot Robbie",
  "Ryan Gosling",
  "Emma Stone",
  "Natalie Portman",
  "Anne Hathaway",
  "Sandra Bullock",
  "Nicole Kidman",
  "Cate Blanchett",
  "Kate Winslet",
  "Reese Witherspoon",
  "Kim Kardashian",
  "Kylie Jenner",
  "Kendall Jenner",
  "Oprah Winfrey",
  "Ellen DeGeneres",
  "Jimmy Fallon",
  "Stephen Colbert",
  "Jim Carrey",
  "Adam Sandler",
  "Kevin Hart",
  "Dave Chappelle",
  "Lionel Messi",
  "Cristiano Ronaldo",
  "Neymar",
  "Kylian Mbappé",
  "LeBron James",
  "Michael Jordan",
  "Serena Williams",
  "Roger Federer",
  "Rafael Nadal",
  "Novak Djokovic",
  "Tiger Woods",
  "Lewis Hamilton",
  "Max Verstappen",
  "Usain Bolt",
  "Simone Biles",
  "Kobe Bryant",
  "Stephen Curry",
  "Kevin Durant",
  "Tom Brady",
  "Aaron Rodgers",
  "Patrick Mahomes",
  "Conor McGregor",
  "Mike Tyson",
  "Muhammad Ali",
  "Floyd Mayweather",
  "Carlos Alcaraz",
  "Jannik Sinner",
  "Coco Gauff",
  "Naomi Osaka",
  "Venus Williams",
  "Antoine Griezmann",
  "Zinedine Zidane",
  "Thierry Henry",
  "Karim Benzema",
  "Erling Haaland",
  "Mohamed Salah",
  "Kevin De Bruyne",
  "Virgil van Dijk",
  "Wayne Gretzky",
  "Sidney Crosby",
  "Connor McDavid",
  "Alex Ovechkin",
  "Elon Musk",
  "Jeff Bezos",
  "Bill Gates",
  "Mark Zuckerberg",
  "Barack Obama",
  "Donald Trump",
  "Joe Biden",
  "Emmanuel Macron",
  "Justin Trudeau",
  "Vladimir Poutine",
  "Volodymyr Zelensky",
  "Greta Thunberg",
  "Malala Yousafzai",
  "Dalai Lama",
  "Pape François",
  "Queen Elizabeth",
  "Prince Harry",
  "Prince William",
  "Kate Middleton",
  "Meghan Markle",
  "Elvis Presley",
  "Marilyn Monroe",
  "Audrey Hepburn",
  "Charlie Chaplin",
  "Albert Einstein",
  "Isaac Newton",
  "Leonardo da Vinci",
  "Mozart",
  "Beethoven",
  "Bach",
  "Pablo Picasso",
  "Vincent van Gogh",
  "Salvador Dali",
  "Frida Kahlo",
  "Steve Jobs",
  "Tim Cook",
  "Satya Nadella",
  "Sundar Pichai",
  "Warren Buffett",
  "Bernard Arnault",
  "The Rock",
  "JLo",
  "Ye",
  "Diddy",
  "50 Cent",
  "Ice Cube",
  "Snoop",
  "Dr Dre",
  "Ice T",
  "LL Cool J",
  "Queen B",
  "King James",
  "CR7",
  "Messi",
  "Ronaldo",
  "Gaga",
  "Riri",
  "Slim Shady",
  "Marshall Mathers",
  "Elton",
  "Bowie",
  "Ziggy Stardust",
  "Fame Style",
  "Chikas",
  "El-Padré de la Cornus",
  "King Cognac Bear",
  "FTN",
  "The Fame Corporation",
  "Fame Software",
  "R3R Production",
  "OMEGA AI",
  "Relay",
  "MarketPulse",
  "Business Ultimum",
  "Bunkers OS",
  "Bunkers OS Zeta",
  "WB1",
  "XchanGe",
  "Steve Fame"
];

  var COMPANY_NAMES = [
  "Aramco",
  "Airtable",
  "Datadog",
  "Snowflake",
  "Palantir",
  "Notion",
  "Figma",
  "Canva",
  "CVS",
  "Delta",
  "Lockheed",
  "Magna",
  "PwC",
  "KPMG",
  "Deloitte",
  "Accenture",
  "McKinsey",
  "EY",
  "Goldman",
  "Apple",
  "Microsoft",
  "Google",
  "Alphabet",
  "Amazon",
  "Meta",
  "Facebook",
  "Instagram",
  "WhatsApp",
  "Netflix",
  "Tesla",
  "Samsung",
  "Samsung Electronics",
  "Sony",
  "LG",
  "Huawei",
  "Xiaomi",
  "Intel",
  "AMD",
  "Nvidia",
  "Oracle",
  "IBM",
  "Cisco",
  "Adobe",
  "Salesforce",
  "Shopify",
  "Spotify",
  "Uber",
  "Airbnb",
  "PayPal",
  "Stripe",
  "Visa",
  "Mastercard",
  "American Express",
  "TikTok",
  "ByteDance",
  "Disney",
  "Warner Bros",
  "Paramount",
  "Twitter",
  "LinkedIn",
  "eBay",
  "Etsy",
  "Alibaba",
  "Tencent",
  "Baidu",
  "TSMC",
  "ASML",
  "Texas Instruments",
  "Micron",
  "Seagate",
  "Western Digital",
  "Canon",
  "Nikon",
  "Fujifilm",
  "Epson",
  "Logitech",
  "Razer",
  "Garmin",
  "Fitbit",
  "GoPro",
  "Dyson",
  "Nintendo",
  "PlayStation",
  "Xbox",
  "Electronic Arts",
  "Activision",
  "Blizzard",
  "Ubisoft",
  "Epic Games",
  "Roblox",
  "Unity",
  "Valve",
  "Steam",
  "Twitch",
  "Zoom",
  "Slack",
  "Dropbox",
  "Pinterest",
  "Snapchat",
  "Reddit",
  "DoorDash",
  "Lyft",
  "Square",
  "Block",
  "Intuit",
  "Autodesk",
  "SAP",
  "HP",
  "Hewlett Packard",
  "Dell",
  "Lenovo",
  "Panasonic",
  "Oppo",
  "Vivo",
  "OnePlus",
  "Nokia",
  "Ericsson",
  "Siemens",
  "Philips",
  "Qualcomm",
  "Broadcom",
  "OpenAI",
  "Anthropic",
  "SpaceX",
  "Blue Origin",
  "Starlink",
  "Discord",
  "Telegram",
  "Signal",
  "WeChat",
  "Naver",
  "Kakao",
  "Coupang",
  "Grab",
  "Deliveroo",
  "Just Eat",
  "Uber Eats",
  "Grubhub",
  "Instacart",
  "Klarna",
  "Revolut",
  "Wise",
  "Robinhood",
  "Coinbase",
  "Binance",
  "Kraken",
  "DeepMind",
  "xAI",
  "Neuralink",
  "Toyota",
  "Volkswagen",
  "Mercedes-Benz",
  "BMW",
  "Audi",
  "Porsche",
  "Ferrari",
  "Lamborghini",
  "Ford",
  "General Motors",
  "Chevrolet",
  "Honda",
  "Nissan",
  "Hyundai",
  "Kia",
  "Volvo",
  "Peugeot",
  "Renault",
  "Citroën",
  "Fiat",
  "Jeep",
  "Dodge",
  "Ram",
  "Subaru",
  "Mazda",
  "Mitsubishi",
  "Lexus",
  "Acura",
  "Infiniti",
  "Rivian",
  "Lucid Motors",
  "Polestar",
  "Bentley",
  "Rolls-Royce",
  "Aston Martin",
  "McLaren",
  "Bugatti",
  "Maserati",
  "Alfa Romeo",
  "Land Rover",
  "Jaguar",
  "Mini",
  "Skoda",
  "Seat",
  "Dacia",
  "Opel",
  "Chrysler",
  "Cadillac",
  "GMC",
  "Buick",
  "Lincoln",
  "Harley-Davidson",
  "Yamaha",
  "Kawasaki",
  "Ducati",
  "JPMorgan",
  "Chase",
  "Bank of America",
  "Citibank",
  "Wells Fargo",
  "Goldman Sachs",
  "Morgan Stanley",
  "HSBC",
  "Barclays",
  "BNP Paribas",
  "Deutsche Bank",
  "UBS",
  "Credit Suisse",
  "Santander",
  "BBVA",
  "ING",
  "Royal Bank of Canada",
  "RBC",
  "Toronto-Dominion",
  "Scotiabank",
  "Bank of Montreal",
  "CIBC",
  "Discover",
  "Capital One",
  "BlackRock",
  "Vanguard",
  "Fidelity",
  "Charles Schwab",
  "Allianz",
  "AXA",
  "Zurich Insurance",
  "MetLife",
  "Prudential",
  "AIG",
  "Berkshire Hathaway",
  "Lloyds",
  "Standard Chartered",
  "Societe Generale",
  "Intesa Sanpaolo",
  "UniCredit",
  "Credit Agricole",
  "MUFG",
  "Mizuho",
  "Ant Group",
  "Alipay",
  "Saudi Aramco",
  "ExxonMobil",
  "Chevron",
  "Shell",
  "BP",
  "TotalEnergies",
  "ConocoPhillips",
  "Eni",
  "Repsol",
  "Equinor",
  "Petrobras",
  "Pemex",
  "Gazprom",
  "Rosneft",
  "Lukoil",
  "Sinopec",
  "PetroChina",
  "CNOOC",
  "Schlumberger",
  "Halliburton",
  "EDF",
  "Engie",
  "Enel",
  "Iberdrola",
  "NextEra Energy",
  "Duke Energy",
  "Exelon",
  "National Grid",
  "RWE",
  "E.ON",
  "Orsted",
  "Vestas",
  "Siemens Energy",
  "General Electric",
  "Honeywell",
  "Caterpillar",
  "John Deere",
  "Deere",
  "3M",
  "Dow",
  "DuPont",
  "BASF",
  "Saint-Gobain",
  "Holcim",
  "Michelin",
  "Bridgestone",
  "Goodyear",
  "Continental",
  "Bosch",
  "AT&T",
  "Verizon",
  "T-Mobile",
  "Vodafone",
  "Orange",
  "Deutsche Telekom",
  "Telefonica",
  "BT Group",
  "Rogers",
  "Bell Canada",
  "Bell",
  "Telus",
  "Shaw",
  "Videotron",
  "Comcast",
  "Charter",
  "America Movil",
  "Telstra",
  "Singtel",
  "China Mobile",
  "China Telecom",
  "NTT",
  "SoftBank",
  "KDDI",
  "Airtel",
  "Jio",
  "MTN",
  "Etisalat",
  "Swisscom",
  "Telenor",
  "Telia",
  "Walmart",
  "Costco",
  "Target",
  "Home Depot",
  "Lowe's",
  "Best Buy",
  "IKEA",
  "Carrefour",
  "Tesco",
  "Aldi",
  "Lidl",
  "Auchan",
  "Leclerc",
  "Metro",
  "Loblaws",
  "Sobeys",
  "Canadian Tire",
  "Dollarama",
  "Zara",
  "Inditex",
  "H&M",
  "Nike",
  "Adidas",
  "Puma",
  "Under Armour",
  "Lululemon",
  "Gap",
  "Levi's",
  "Uniqlo",
  "Decathlon",
  "Sephora",
  "Ulta Beauty",
  "L'Oréal",
  "Estée Lauder",
  "Chanel",
  "Louis Vuitton",
  "Hermès",
  "Gucci",
  "Prada",
  "Dior",
  "Cartier",
  "Rolex",
  "Tiffany",
  "Swatch",
  "Wayfair",
  "Flipkart",
  "Mercado Libre",
  "Rakuten",
  "Zalando",
  "ASOS",
  "Shein",
  "Temu",
  "Wish",
  "Groupon",
  "Kohl's",
  "Macy's",
  "Nordstrom",
  "Sears",
  "Whole Foods",
  "Trader Joe's",
  "Kroger",
  "Publix",
  "Safeway",
  "Marks & Spencer",
  "Sainsbury's",
  "Asda",
  "Morrisons",
  "Waitrose",
  "Leroy Merlin",
  "Castorama",
  "Brico Depot",
  "OBI",
  "Hornbach",
  "Kingfisher",
  "B&Q",
  "JD.com",
  "Coca-Cola",
  "PepsiCo",
  "Pepsi",
  "Nestlé",
  "McDonald's",
  "Starbucks",
  "Burger King",
  "KFC",
  "Subway",
  "Domino's Pizza",
  "Pizza Hut",
  "Tim Hortons",
  "Danone",
  "Unilever",
  "Procter & Gamble",
  "Johnson & Johnson",
  "Mondelez",
  "Kraft Heinz",
  "Heineken",
  "Budweiser",
  "Anheuser-Busch",
  "Corona",
  "Ferrero",
  "Mars",
  "Hershey",
  "Lindt",
  "Kellogg's",
  "General Mills",
  "Tyson Foods",
  "JBS",
  "AB InBev",
  "Diageo",
  "Pernod Ricard",
  "LVMH",
  "Moet Hennessy",
  "NBCUniversal",
  "Fox",
  "News Corp",
  "CNN",
  "BBC",
  "New York Times",
  "Reuters",
  "Bloomberg",
  "Thomson Reuters",
  "Amazon Prime Video",
  "Apple TV",
  "HBO",
  "ESPN",
  "FIFA",
  "UEFA",
  "NBA",
  "NFL",
  "MLB",
  "NHL",
  "Olympics",
  "IOC",
  "Red Bull",
  "Monster Energy",
  "Gatorade",
  "Formula 1",
  "NASCAR",
  "Manchester United",
  "Real Madrid",
  "FC Barcelona",
  "Paris Saint-Germain",
  "Bayern Munich",
  "Liverpool",
  "Juventus",
  "AC Milan",
  "Inter Milan",
  "Chelsea",
  "Arsenal",
  "Tottenham",
  "Borussia Dortmund",
  "Ajax",
  "Toronto Maple Leafs",
  "Montreal Canadiens",
  "New York Yankees",
  "Los Angeles Lakers",
  "Chicago Bulls",
  "Boston Celtics",
  "Golden State Warriors",
  "Dallas Cowboys",
  "New England Patriots",
  "Green Bay Packers",
  "Los Angeles Dodgers",
  "Pfizer",
  "Moderna",
  "Merck",
  "Novartis",
  "Roche",
  "AstraZeneca",
  "Sanofi",
  "GlaxoSmithKline",
  "Eli Lilly",
  "Amgen",
  "Gilead",
  "AbbVie",
  "Bayer",
  "Boehringer Ingelheim",
  "Novo Nordisk",
  "CVS Health",
  "Walgreens",
  "UnitedHealth",
  "Cigna",
  "Humana",
  "Anthem",
  "Aetna",
  "Kaiser Permanente",
  "Mayo Clinic",
  "FedEx",
  "UPS",
  "DHL",
  "Maersk",
  "MSC",
  "CMA CGM",
  "Delta Air Lines",
  "American Airlines",
  "United Airlines",
  "Air Canada",
  "Air France",
  "Lufthansa",
  "British Airways",
  "Emirates",
  "Qatar Airways",
  "Singapore Airlines",
  "Japan Airlines",
  "Cathay Pacific",
  "Qantas",
  "Ryanair",
  "EasyJet",
  "Southwest Airlines",
  "JetBlue",
  "Alaska Airlines",
  "WestJet",
  "Porter Airlines",
  "Air Transat",
  "Boeing",
  "Airbus",
  "Lockheed Martin",
  "Raytheon",
  "Northrop Grumman",
  "BAE Systems",
  "Thales",
  "Safran",
  "Bombardier",
  "Embraer",
  "Rolls-Royce Holdings",
  "Kering",
  "Richemont",
  "Saint Laurent",
  "Balenciaga",
  "Versace",
  "Armani",
  "Burberry",
  "Bulgari",
  "Omega",
  "Tag Heuer",
  "Patek Philippe",
  "Audemars Piguet",
  "Ralph Lauren",
  "Tommy Hilfiger",
  "Calvin Klein",
  "Hugo Boss",
  "Lacoste",
  "Moncler",
  "Canada Goose",
  "Arc'teryx",
  "Patagonia",
  "The North Face",
  "Columbia",
  "Timberland",
  "Vans",
  "Converse",
  "New Balance",
  "Reebok",
  "Asics",
  "Fila",
  "Skechers",
  "Crocs",
  "Birkenstock",
  "Dr Martens",
  "Brookfield",
  "Canadian National Railway",
  "Canadian Pacific Kansas City",
  "Couche-Tard",
  "Alimentation Couche-Tard",
  "Restaurant Brands",
  "Suncor",
  "Canadian Natural Resources",
  "Cenovus",
  "Enbridge",
  "TC Energy",
  "Hydro-Québec",
  "Desjardins",
  "Power Corporation",
  "Manulife",
  "Sun Life",
  "Great-West Lifeco",
  "Fairfax Financial",
  "Magna International",
  "Linamar",
  "CAE",
  "CGI",
  "OpenText",
  "Constellation Software",
  "Barrick Gold",
  "Nutrien",
  "Teck Resources",
  "Cameco",
  "Saputo",
  "Maple Leaf Foods",
  "George Weston",
  "Shoppers Drug Mart",
  "Cineplex",
  "Cirque du Soleil",
  "BRP",
];

  var WORLD_ORGANIZATION_NAMES = [
  "United Nations",
  "UN",
  "Nations Unies",
  "ONU",
  "Red Cross",
  "Croix-Rouge",
  "Red Crescent",
  "Croissant-Rouge",
  "ICRC",
  "CICR",
  "Comité international de la Croix-Rouge",
  "World Health Organization",
  "WHO",
  "OMS",
  "Organisation mondiale de la santé",
  "UNESCO",
  "UNICEF",
  "United Nations Children's Fund",
  "UNHCR",
  "Haut-Commissariat des Nations unies pour les réfugiés",
  "World Food Programme",
  "WFP",
  "PAM",
  "Programme alimentaire mondial",
  "UNDP",
  "PNUD",
  "Programme des Nations unies pour le développement",
  "World Bank",
  "Banque mondiale",
  "IMF",
  "FMI",
  "Fonds monétaire international",
  "International Monetary Fund",
  "NATO",
  "OTAN",
  "Organisation du traité de l'Atlantique nord",
  "European Union",
  "Union européenne",
  "EU",
  "UE",
  "WTO",
  "OMC",
  "Organisation mondiale du commerce",
  "World Trade Organization",
  "ILO",
  "OIT",
  "Organisation internationale du travail",
  "International Labour Organization",
  "FAO",
  "Organisation des Nations unies pour l'alimentation et l'agriculture",
  "International Court of Justice",
  "CIJ",
  "Cour internationale de justice",
  "Interpol",
  "Commonwealth",
  "African Union",
  "Union africaine",
  "Arab League",
  "Ligue arabe",
  "OECD",
  "OCDE",
  "Organisation de coopération et de développement économiques",
  "Médecins Sans Frontières",
  "MSF",
  "Amnesty International",
  "Greenpeace",
  "WWF",
  "Fonds mondial pour la nature",
  "Oxfam",
  "Save the Children",
  "CARE International",
  "Human Rights Watch",
  "International Olympic Committee",
  "IOC",
  "CIO",
  "Comité international olympique",
  "European Parliament",
  "Parlement européen",
  "European Commission",
  "Commission européenne",
  "World Economic Forum",
  "Forum économique mondial",
  "UN Women",
  "ONU Femmes",
  "UNAIDS",
  "ONUSIDA",
  "International Atomic Energy Agency",
  "IAEA",
  "AIEA",
];

  var STEVE_COMPANIES = [
  "The Fame Corporation",
  "Fame Software",
  "R3R Production",
  "OMEGA AI",
  "Relay",
  "MarketPulse",
  "Business Ultimum",
  "Bunkers OS",
  "Bunkers OS Zeta",
  "WB1",
  "XchanGe",
  "Steve Fame",
  "Fame Style",
  "Chikas",
  "El-Padré de la Cornus",
  "King Cognac Bear",
  "FTN",
];

  var RESERVED_HANDLE = "stevefame";
  var RESERVED_DISPLAY = "@SteveFame";
  var RESERVED_OWNER = "Steve";

  function normalize(handle) {
    if (!handle) return "";
    var s = String(handle).trim().replace(/^@/, "");
    s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return s.toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function levenshtein(a, b) {
    var m = a.length, n = b.length, i, j, prev, cur, cost;
    if (m === 0) return n;
    if (n === 0) return m;
    prev = []; for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur = [i];
      for (j = 1; j <= n; j++) {
        cost = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      prev = cur;
    }
    return prev[n];
  }

  // Nom normalisé -> nom d'affichage ; type "celebrity" ou "company".
  // Les compagnies de Steve sont déjà dans CELEBRITY_NAMES (noms de
  // l'écosystème à protéger) : elles restent bloquées comme telles et
  // ne peuvent jamais être remises par vérification (voir ci-dessous).
  var BLOCKED = {};
  var BLOCKED_KIND = {};
  CELEBRITY_NAMES.forEach(function (name) {
    var n = normalize(name);
    if (n && !BLOCKED[n]) { BLOCKED[n] = name; BLOCKED_KIND[n] = "celebrity"; }
  });
  WORLD_ORGANIZATION_NAMES.forEach(function (name) {
    var n = normalize(name);
    if (n && !BLOCKED[n]) { BLOCKED[n] = name; BLOCKED_KIND[n] = "organization"; }
  });
  COMPANY_NAMES.forEach(function (name) {
    var n = normalize(name);
    if (n && !BLOCKED[n]) { BLOCKED[n] = name; BLOCKED_KIND[n] = "company"; }
  });
  var BLOCKED_LIST = Object.keys(BLOCKED);
  var STEVE_COMPANIES_NORM = STEVE_COMPANIES.map(function (name) { return normalize(name); });
  var CLOSE_SUFFIXES = /^(official|officiel|real|vrai|the|fan|fans|x|tv|music|musique|fr|en|qc|ca|usa|[0-9]+)$/;

  function isCloseVariant(candidate, blocked) {
    if (candidate === blocked) return true;
    // Préfixe + suffixe (chiffre, "official", "real", "fan", ...)
    if (candidate.indexOf(blocked) === 0) {
      var rest = candidate.slice(blocked.length);
      if (rest && (CLOSE_SUFFIXES.test(rest) || /^[0-9._-]{1,3}$/.test(rest))) return true;
    }
    // Contenu dans l'identifiant (ex. realstevefame, realredman) — noms de 6 lettres et plus
    if (blocked.length >= 6 && candidate.indexOf(blocked) !== -1) return true;
    // Faute de frappe / quasi-identique (distance de Levenshtein)
    if (blocked.length >= 6 && candidate.length >= 6) {
      var d = levenshtein(candidate, blocked);
      if (d <= 1) return true;
      if (blocked.length >= 10 && candidate.length >= 10 && d <= 2) return true;
    }
    return false;
  }

  function msg(fr, en) { return { fr: fr, en: en }; }

  function checkHandle(handle, options) {
    var opts = options || {};
    var isOwner = !!opts.isOwner;
    var raw = String(handle == null ? "" : handle).trim();
    var norm = normalize(raw);
    var lang = (typeof document !== "undefined" && document.documentElement)
      ? document.documentElement.lang : "fr";

    function result(status, code, message, matchedName, extra) {
      var m = message, r, k;
      r = {
        status: status, code: code, handle: raw, normalized: norm,
        matchedName: matchedName || null,
        message: m[lang === "en" ? "en" : "fr"],
        messageFr: m.fr, messageEn: m.en
      };
      if (extra) { for (k in extra) { if (Object.prototype.hasOwnProperty.call(extra, k)) r[k] = extra[k]; } }
      return r;
    }

    if (!raw || norm.length < 2) {
      return result("invalid", "too_short", msg(
        "Identifiant trop court : choisissez au moins 3 caractères.",
        "Handle too short: choose at least 3 characters."));
    }
    if (norm.length < 3) {
      // Identifiant de 2 lettres : bloqué seulement si c'est le sigle exact
      // d'une organisation mondiale connue (UN, UE, EU, ...) ; sinon trop court.
      var shortBlocked = false;
      for (var bi = 0; bi < BLOCKED_LIST.length; bi++) {
        if (BLOCKED_LIST[bi] === norm) { shortBlocked = true; break; }
      }
      if (!shortBlocked) {
        return result("invalid", "too_short", msg(
          "Identifiant trop court : choisissez au moins 3 caractères.",
          "Handle too short: choose at least 3 characters."));
      }
    }
    if (norm.length > 30) {
      return result("invalid", "too_long", msg(
        "Identifiant trop long : 30 caractères maximum.",
        "Handle too long: 30 characters maximum."));
    }

    // @SteveFame — réservé à Steve uniquement
    if (isCloseVariant(norm, RESERVED_HANDLE)) {
      if (isOwner && norm === RESERVED_HANDLE) {
        return result("ok", "reserved_owner", msg(
          RESERVED_DISPLAY + " est réservé à Steve — compte créateur vérifié.",
          RESERVED_DISPLAY + " is reserved for Steve — verified creator account."), RESERVED_OWNER);
      }
      return result("reserved", "reserved_stevefame", msg(
        RESERVED_DISPLAY + " est réservé à Steve. Cet identifiant, et tout identifiant qui s'en approche, ne peut pas être utilisé par un autre compte.",
        RESERVED_DISPLAY + " is reserved for Steve. This handle, and any handle close to it, cannot be used by another account."), RESERVED_OWNER);
    }

    // Célébrités et compagnies mondiales connues — bloqué, sauf remise
    // après vérification préalable approuvée par XchanGe / Steve.
    for (var i = 0; i < BLOCKED_LIST.length; i++) {
      var blocked = BLOCKED_LIST[i];
      if (isCloseVariant(norm, blocked)) {
        var kind = BLOCKED_KIND[blocked];
        var verifStatus = getVerificationStatus(norm);
        // Compagnies de Steve : réservées à Steve, jamais remises.
        if (STEVE_COMPANIES_NORM.indexOf(blocked) !== -1) {
          return result("blocked", "steve_company", msg(
            "Cet identifiant est réservé à Steve (The Fame Corporation / Fame Software / R3R Production / XchanGe). Il ne peut pas être attribué, même après vérification.",
            "This handle is reserved for Steve (The Fame Corporation / Fame Software / R3R Production / XchanGe). It cannot be assigned, even after verification."), BLOCKED[blocked], { kind: kind, verificationRequired: false, verificationStatus: "not_applicable" });
        }
        // Identifiant vérifié et remis : la vérification préalable a été
        // approuvée par XchanGe / Steve — badge or.
        if (verifStatus === "approved") {
          var approvedBadge = kind === "organization" ? "blue" : "gold";
          var approvedBadgeFr = kind === "organization" ? "badge bleu" : "badge or";
          var approvedBadgeEn = kind === "organization" ? "blue badge" : "gold badge";
          return result("ok", "verified_handover", msg(
            "Identifiant vérifié et remis : " + BLOCKED[blocked] + " — identité réelle vérifiée par XchanGe / Steve, " + approvedBadgeFr + ".",
            "Verified and handed over handle: " + BLOCKED[blocked] + " — real identity verified by XchanGe / Steve, " + approvedBadgeEn + "."), BLOCKED[blocked], { kind: kind, verificationStatus: "approved", badge: approvedBadge });
        }
        if (kind === "organization") {
          return result("blocked", "organization", msg(
            "Cet identifiant est bloqué : il est relié au nom d'une organisation mondiale connue (" + BLOCKED[blocked] + "). Aucun identifiant d'organisation mondiale ne peut être attribué sans vérification préalable par XchanGe / Steve — vérification de l'identité réelle, puis remise de l'identifiant avec le badge bleu. Aucun déblocage sans vérification, point final.",
            "This handle is blocked: it is linked to the name of a well-known world organization (" + BLOCKED[blocked] + "). No world organization handle can be assigned without prior verification by XchanGe / Steve — verification of the real identity, then handover of the handle with the blue badge. No unblocking without verification, final."), BLOCKED[blocked], { kind: "organization", verificationRequired: true, verificationStatus: verifStatus });
        }
        if (kind === "company") {
          return result("blocked", "company", msg(
            "Cet identifiant est bloqué : il est relié au nom d'une compagnie mondiale connue (" + BLOCKED[blocked] + "). Aucun identifiant de compagnie ne peut être attribué sans vérification préalable par XchanGe / Steve — vérification de l'identité réelle, puis remise de l'identifiant avec le badge or.",
            "This handle is blocked: it is linked to the name of a well-known worldwide company (" + BLOCKED[blocked] + "). No company handle can be assigned without prior verification by XchanGe / Steve — verification of the real identity, then handover of the handle with the gold badge."), BLOCKED[blocked], { kind: "company", verificationRequired: true, verificationStatus: verifStatus });
        }
        return result("blocked", "celebrity", msg(
          "Cet identifiant est bloqué : il est relié au nom d'une célébrité connue (" + BLOCKED[blocked] + "). Aucun identifiant de célébrité ne peut être attribué sans vérification préalable par XchanGe / Steve — vérification de l'identité réelle, puis remise de l'identifiant avec le badge or.",
          "This handle is blocked: it is linked to the name of a well-known celebrity (" + BLOCKED[blocked] + "). No celebrity handle can be assigned without prior verification by XchanGe / Steve — verification of the real identity, then handover of the handle with the gold badge."), BLOCKED[blocked], { kind: "celebrity", verificationRequired: true, verificationStatus: verifStatus });
      }
    }

    // Caractères non autorisés dans un identifiant (espace, accent, symbole)
    // — vérifié APRÈS le blocage, pour qu'un nom de célébrité tapé
    // avec un espace ou un accent ("Taylor Swift", "Beyoncé") soit
    // bien signalé comme bloqué, et non comme simplement invalide.
    if (!/^@?[A-Za-z0-9._-]+$/.test(raw)) {
      return result("invalid", "invalid_chars", msg(
        "Identifiant invalide : lettres, chiffres, points, tirets et soulignés seulement, 30 caractères maximum.",
        "Invalid handle: letters, numbers, dots, dashes and underscores only, 30 characters maximum."));
    }

    return result("ok", "available", msg(
      "Identifiant disponible.",
      "Handle available."));
  }


  // --- Vérification préalable avant remise d'un identifiant ---
  // Flux : 1) demande (requestVerification) -> statut "pending".
  // 2) XchanGe / Steve vérifie l'identité réelle (hors de ce module :
  //    pièce d'identité, preuve officielle de la compagnie ou de
  //    l'artiste, contact officiel). 3) Décision de Steve seulement
  //    (approveVerification / rejectVerification, byOwner: true).
  // 4) Si approuvée : checkHandle() accepte l'identifiant avec le
  //    badge or ("verified_handover"). Sinon, l'identifiant reste
  //    bloqué. Aucune autre voie d'attribution n'existe dans ce module.
  var VERIF_STORAGE_KEY = "xchange-verification-requests-v1";
  var _verifMemory = [];

  function loadVerifications() {
    if (typeof localStorage !== "undefined") {
      try {
        var raw = localStorage.getItem(VERIF_STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
      } catch (e) { return _verifMemory.slice(); }
    }
    return _verifMemory.slice();
  }

  function saveVerifications(list) {
    _verifMemory = list.slice();
    if (typeof localStorage !== "undefined") {
      try { localStorage.setItem(VERIF_STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
    }
  }

  function getVerificationStatus(handle) {
    var norm = normalize(handle);
    var list = loadVerifications();
    for (var i = list.length - 1; i >= 0; i--) {
      if (list[i].normalized === norm) return list[i].status;
    }
    return "none";
  }

  function getVerificationRequests() { return loadVerifications(); }

  function isVerifiedHandle(handle) { return getVerificationStatus(handle) === "approved"; }

  function requestVerification(handle, options) {
    var opts = options || {};
    var raw = String(handle == null ? "" : handle).trim();
    var norm = normalize(raw);
    var vlang = (typeof document !== "undefined" && document.documentElement && document.documentElement.lang === "en") ? "en" : "fr";
    function vres(ok, code, m, req) {
      return { ok: ok, code: code, handle: raw, normalized: norm,
        message: m ? m[vlang] : "", messageFr: m ? m.fr : "", messageEn: m ? m.en : "",
        request: req || null };
    }
    if (!raw || norm.length < 2) {
      return vres(false, "too_short", msg(
        "Identifiant trop court : choisissez au moins 3 caractères.",
        "Handle too short: choose at least 3 characters."));
    }
    if (norm.length < 3) {
      // Sigle de 2 lettres : demande acceptée seulement si c'est le sigle
      // exact d'une organisation mondiale connue (UN, UE, EU, ...).
      var shortKnown = false;
      for (var sbi = 0; sbi < BLOCKED_LIST.length; sbi++) {
        if (BLOCKED_LIST[sbi] === norm) { shortKnown = true; break; }
      }
      if (!shortKnown) {
        return vres(false, "too_short", msg(
          "Identifiant trop court : choisissez au moins 3 caractères.",
          "Handle too short: choose at least 3 characters."));
      }
    }
    if (isCloseVariant(norm, RESERVED_HANDLE)) {
      return vres(false, "reserved_stevefame", msg(
        "@SteveFame est réservé à Steve et ne peut pas faire l'objet d'une demande de vérification.",
        "@SteveFame is reserved for Steve and cannot be the subject of a verification request."));
    }
    if (STEVE_COMPANIES_NORM.indexOf(norm) !== -1) {
      return vres(false, "reserved_steve_company", msg(
        "Cet identifiant appartient à une compagnie de Steve et ne peut pas être attribué.",
        "This handle belongs to one of Steve's companies and cannot be assigned."));
    }
    var matched = null, kind = null;
    for (var i = 0; i < BLOCKED_LIST.length; i++) {
      if (isCloseVariant(norm, BLOCKED_LIST[i])) { matched = BLOCKED[BLOCKED_LIST[i]]; kind = BLOCKED_KIND[BLOCKED_LIST[i]]; break; }
    }
    if (!matched) {
      return vres(false, "not_required", msg(
        "Cet identifiant n'est pas bloqué : aucune vérification préalable n'est requise.",
        "This handle is not blocked: no prior verification is required."));
    }
    var list = loadVerifications();
    for (var j = 0; j < list.length; j++) {
      if (list[j].normalized === norm && list[j].status === "pending") {
        return vres(true, "already_pending", msg(
          "Une demande de vérification est déjà en attente pour cet identifiant (" + list[j].id + "). XchanGe / Steve vérifiera l'identité réelle avant toute remise.",
          "A verification request is already pending for this handle (" + list[j].id + "). XchanGe / Steve will verify the real identity before any handover."), list[j]);
      }
      if (list[j].normalized === norm && list[j].status === "approved") {
        return vres(true, "already_approved", msg(
          "Cet identifiant a déjà été vérifié et remis (" + list[j].id + ").",
          "This handle has already been verified and handed over (" + list[j].id + ")."), list[j]);
      }
    }
    var num = ("0000" + (list.length + 1)).slice(-4);
    var req = { id: "XG-VERIF-" + num + "-" + norm.slice(0, 8).toUpperCase(),
      handle: raw, normalized: norm, kind: kind, matchedName: matched,
      status: "pending", badge: kind === "organization" ? "blue" : "gold",
      requestedAt: new Date().toISOString(), requestedBy: opts.requestedBy || null };
    list.push(req);
    saveVerifications(list);
    return vres(true, "pending", msg(
      "Demande de vérification envoyée (" + req.id + "). XchanGe / Steve vérifiera votre identité réelle avant de remettre l'identifiant avec le badge " + (kind === "organization" ? "bleu" : "or") + ". Aucune attribution n'est possible avant cette vérification.",
      "Verification request sent (" + req.id + "). XchanGe / Steve will verify your real identity before handing over the handle with the " + (kind === "organization" ? "blue" : "gold") + " badge. No assignment is possible before this verification."), req);
  }

  function decideVerification(id, decision, options) {
    var opts = options || {};
    var vlang = (typeof document !== "undefined" && document.documentElement && document.documentElement.lang === "en") ? "en" : "fr";
    function dres(ok, code, m, req) {
      return { ok: ok, code: code, request: req || null,
        message: m ? m[vlang] : "", messageFr: m ? m.fr : "", messageEn: m ? m.en : "" };
    }
    if (!opts.byOwner) {
      return dres(false, "owner_only", msg(
        "Seul Steve (compte créateur) peut approuver ou refuser une vérification d'identifiant.",
        "Only Steve (creator account) can approve or reject a handle verification."));
    }
    var list = loadVerifications();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        if (list[i].status !== "pending") {
          return dres(false, "already_decided", msg(
            "Cette demande a déjà été traitée (" + list[i].status + ").",
            "This request has already been decided (" + list[i].status + ")."), list[i]);
        }
        list[i].status = decision === "approve" ? "approved" : "rejected";
        list[i].decidedAt = new Date().toISOString();
        saveVerifications(list);
        if (list[i].status === "approved") {
          var decidedBadgeFr = list[i].badge === "blue" ? "badge bleu" : "badge or";
          var decidedBadgeEn = list[i].badge === "blue" ? "blue badge" : "gold badge";
          return dres(true, "approved", msg(
            "Identifiant vérifié et remis : " + list[i].matchedName + " (" + list[i].handle + ") — " + decidedBadgeFr + ".",
            "Handle verified and handed over: " + list[i].matchedName + " (" + list[i].handle + ") — " + decidedBadgeEn + "."), list[i]);
        }
        return dres(true, "rejected", msg(
          "Vérification refusée pour " + list[i].matchedName + " (" + list[i].handle + ") : l'identifiant reste bloqué.",
          "Verification rejected for " + list[i].matchedName + " (" + list[i].handle + "): the handle stays blocked."), list[i]);
      }
    }
    return dres(false, "not_found", msg(
      "Demande de vérification introuvable : " + id + ".",
      "Verification request not found: " + id + "."));
  }

  function approveVerification(id, options) { return decideVerification(id, "approve", options); }
  function rejectVerification(id, options) { return decideVerification(id, "reject", options); }

  function _resetVerifications() { saveVerifications([]); }

  var api = {
    CELEBRITY_NAMES: CELEBRITY_NAMES,
    CELEBRITY_COUNT: CELEBRITY_NAMES.length,
    COMPANY_NAMES: COMPANY_NAMES,
    COMPANY_COUNT: COMPANY_NAMES.length,
    WORLD_ORGANIZATION_NAMES: WORLD_ORGANIZATION_NAMES,
    WORLD_ORGANIZATION_COUNT: WORLD_ORGANIZATION_NAMES.length,
    STEVE_COMPANIES: STEVE_COMPANIES,
    BLOCKED_COUNT: BLOCKED_LIST.length,
    RESERVED_HANDLE: RESERVED_HANDLE,
    RESERVED_DISPLAY: RESERVED_DISPLAY,
    RESERVED_OWNER: RESERVED_OWNER,
    normalize: normalize,
    checkHandle: checkHandle,
    requestVerification: requestVerification,
    approveVerification: approveVerification,
    rejectVerification: rejectVerification,
    getVerificationStatus: getVerificationStatus,
    getVerificationRequests: getVerificationRequests,
    isVerifiedHandle: isVerifiedHandle,
    _resetVerifications: _resetVerifications
  };

  if (typeof window !== "undefined") window.XchanGeHandles = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  // Formulaire de création de profil (section #profils) — bilingue
  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", function () {
      var form = document.getElementById("handle-form");
      var input = document.getElementById("handle-input");
      var out = document.getElementById("handle-message");
      if (!form || !input || !out) return;
      var verifyBtn = null;
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var r = checkHandle(input.value, { isOwner: false });
        out.textContent = r.message;
        out.className = "handle-message handle-" + r.status;
        out.setAttribute("data-handle-status", r.status);
        var langNow = document.documentElement.lang === "en" ? "en" : "fr";
        if (r.verificationRequired) {
          if (!verifyBtn) {
            verifyBtn = document.createElement("button");
            verifyBtn.type = "button";
            verifyBtn.id = "handle-verify-btn";
            verifyBtn.className = "btn";
            out.parentNode.insertBefore(verifyBtn, out.nextSibling);
            verifyBtn.addEventListener("click", function () {
              var v = requestVerification(input.value, {});
              var l = document.documentElement.lang === "en" ? "en" : "fr";
              out.textContent = l === "en" ? v.messageEn : v.messageFr;
              out.className = "handle-message handle-" + (v.ok ? "pending" : "invalid");
              verifyBtn.style.display = "none";
            });
          }
          verifyBtn.textContent = langNow === "en"
            ? "Request verification before handover"
            : "Demander la vérification avant remise";
          verifyBtn.style.display = "";
        } else if (verifyBtn) {
          verifyBtn.style.display = "none";
        }
      });
      input.addEventListener("input", function () { out.textContent = ""; out.className = "handle-message"; if (verifyBtn) verifyBtn.style.display = "none"; });
    });
  }
})();
