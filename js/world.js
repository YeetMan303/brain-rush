// Facts for Globe Chase. Each line: name | city | lat,lon | tier 1 well known .. 3 trickier | clues ; clues | 2026 clue (may be empty)
// Clues finish the sentence "They ...". The 2026 ones were checked against news reports in December 2026.
(() => {
globalThis.BR.world = `
Japan|Tokyo|35.7,139.7|1|changed their money into yen;wanted a photo of Mount Fuji;asked which bullet train to catch;were packing for a sumo match|had been to the Asian Games in Nagoya
Italy|Rome|41.9,12.5|1|were looking for the Colosseum;said they would throw a coin in the Trevi Fountain;wanted to see a leaning tower;asked how to say thank you, and learned "grazie"|still had a ticket from the Winter Olympics in Milan and Cortina
France|Paris|48.9,2.4|1|wanted to climb the Eiffel Tower;hoped to see the Mona Lisa;asked for a fresh baguette;were reading about Bastille Day|
United States|Washington|38.9,-77|1|asked about the Grand Canyon;wanted to see the Statue of Liberty;were reading about Yellowstone;asked who lives in the White House|bought a badge for the country's 250th birthday
Mexico|Mexico City|19.4,-99.1|1|asked about Day of the Dead;wanted to climb a pyramid at Teotihuacan;were learning about the Aztecs;changed their money into pesos and ordered tacos|had seen the opening game of the 2026 World Cup there
Canada|Ottawa|45.4,-75.7|1|had a maple leaf on their bag;asked for poutine;wanted to see Niagara Falls from its north side;were practicing both English and French|had been to World Cup games in Toronto and Vancouver
Brazil|Brasília|-15.8,-47.9|1|wanted to see the big statue above Rio;were practicing Portuguese for a trip to South America;asked about Carnival;were going up the Amazon river to Manaus|talked about the first Winter Olympic gold any South American country has won
Spain|Madrid|40.4,-3.7|1|asked for paella and tapas;wanted to see flamenco;were heading for the Alhambra;were reading about the painter Goya|wore the shirt of the country that won the 2026 World Cup
Egypt|Cairo|30,31.2|1|wanted to see the Sphinx;asked about a cruise on the Nile;were reading about Tutankhamun;asked the way to the pyramids of Giza|
Australia|Canberra|-35.3,149.1|1|wanted to see a kangaroo;asked about the Great Barrier Reef;were flying on to Uluru;asked about the opera house by the harbor|
China|Beijing|39.9,116.4|1|changed their money into yuan;wanted to walk on the Great Wall;were off to see giant pandas;asked about the Terracotta Army|cheered for the team that won the most golds at the 2026 Asian Games
India|New Delhi|28.6,77.2|1|wanted to see the Taj Mahal;changed their money into rupees and asked about Diwali;asked about tigers and Bollywood;were practicing Hindi|
United Kingdom|London|51.5,-0.1|1|changed their money into pounds and asked for Big Ben;wanted to see Stonehenge;asked for fish and chips;were hoping to spot a monster in Loch Ness|had been in Glasgow for the 2026 Commonwealth Games
Germany|Berlin|52.5,13.4|1|wanted to see a piece of the famous wall;asked about Oktoberfest;were visiting the Brandenburg Gate;asked for a pretzel in Bavaria|
Greece|Athens|38,23.7|1|wanted to see the Parthenon;were reading about Zeus;asked for a ferry to Santorini;asked where the first Olympics were held|
Argentina|Buenos Aires|-34.6,-58.4|2|were taking tango lessons;asked about Patagonia;wanted to see the birthplace of Lionel Messi;were off to see the Perito Moreno glacier|wore the shirt of the team that lost the 2026 World Cup final
Norway|Oslo|59.9,10.8|2|wanted to sail through fjords;were learning about Vikings and paid in kroner;asked for a train to Bergen;hoped to see the northern lights from Tromsø|said that country won the most golds at the 2026 Winter Olympics
Türkiye|Ankara|39.9,32.9|2|changed their money into lira;asked about hot air balloons in Cappadocia;wanted to see the Hagia Sophia;were going to a city on two continents|had been at the 2026 climate summit in Antalya
Iceland|Reykjavík|64.1,-21.9|2|wanted a swim in the Blue Lagoon;asked which volcano was awake;were going to see geysers and black sand beaches;said the country has no army and heats homes with hot springs|had watched the total solar eclipse of August 2026 from a cold Atlantic island
Austria|Vienna|48.2,16.4|2|were humming Mozart in his home country;asked for a slice of Sachertorte;wanted to see the white Lipizzaner horses;were visiting Salzburg|had been in the crowd at Eurovision 2026
Bulgaria|Sofia|42.7,23.3|2|bought rose oil from the Rose Valley;asked about the Rila Monastery;were reading in Cyrillic and heading for the Black Sea city of Varna;asked for banitsa, a cheesy pastry|said the country started using the euro in 2026, then won Eurovision
Senegal|Dakar|14.7,-17.4|2|were heading for Africa's most western point;asked for thieboudienne, rice with fish;wanted to see a pink lake called Retba;were practicing Wolof|had a poster from the 2026 Youth Olympics, the first Olympic event in Africa
Cape Verde|Praia|14.9,-23.5|3|were flying to ten islands off West Africa;were humming songs by Cesária Évora;asked for cachupa, a slow stew;wanted to climb the volcano on Fogo|cheered for an island team at its first World Cup in 2026
Jordan|Amman|31.9,35.9|2|wanted to see Petra, a city carved in pink rock;were going camping in Wadi Rum;hoped to float in the Dead Sea;changed their money into dinars and asked for mansaf|said the country had just played its first World Cup, in the same group as Argentina
Uzbekistan|Tashkent|41.3,69.2|3|wanted to see blue domes in Samarkand;were following the old Silk Road to Bukhara;changed their money into som and asked for plov;said the country is landlocked twice over|said the country had just played its first World Cup, in Central Asia's colors
Kenya|Nairobi|-1.3,36.8|2|were going on safari in the Maasai Mara;were practicing Swahili and paying in shillings;asked about champion marathon runners from the Rift Valley;hoped to see the wildebeest cross the Mara River|
South Africa|Pretoria|-25.7,28.2|2|wanted to ride up Table Mountain;changed their money into rand;were reading about Nelson Mandela;asked for a country with three capital cities|
Morocco|Rabat|34,-6.8|2|changed their money into dirhams and asked about Marrakesh;wanted mint tea and a tagine;were visiting the blue town of Chefchaouen;were crossing the Atlas Mountains|
Peru|Lima|-12,-77|2|wanted to see Machu Picchu;were learning about the Incas;asked for ceviche and a llama photo;hoped to fly over the Nazca Lines|
Chile|Santiago|-33.4,-70.7|2|were going to the Atacama Desert;asked about the stone heads on Easter Island;wanted to see a very long, very thin country;were reading poems by Pablo Neruda|
Colombia|Bogotá|4.7,-74.1|2|were reading García Márquez;asked for arepas and mountain coffee;wanted to see the Gold Museum;were going to Cartagena and Medellín|
Thailand|Bangkok|13.8,100.5|2|changed their money into baht;asked for pad thai;were packing water guns for the Songkran festival;asked about elephants in Chiang Mai|
Vietnam|Hanoi|21,105.8|2|asked for a bowl of pho;wanted a boat trip on Ha Long Bay;changed their money into dong;were buying a cone-shaped straw hat|
South Korea|Seoul|37.6,127|2|changed their money into won;asked for kimchi;were going to a K-pop show;were learning an alphabet called Hangul|
Indonesia|Jakarta|-6.2,106.8|2|were going to Bali;wanted to see a Komodo dragon;changed their money into rupiah;asked about the giant temple of Borobudur|
Philippines|Manila|14.6,121|2|were visiting the Chocolate Hills;rode in a colorful jeepney;asked for adobo and paid in pesos, in Asia;were practicing Tagalog|
New Zealand|Wellington|-41.3,174.8|2|hoped to see a kiwi in the wild;learned a few words of Māori;were off to see hobbit holes used in films;asked about the haka|
Switzerland|Bern|46.9,7.4|2|wanted to see the Matterhorn;were buying chocolate and a watch in francs;asked for fondue;said the country has four national languages|
Portugal|Lisbon|38.7,-9.1|2|asked for a warm custard tart;rode an old yellow tram;were listening to fado;were going surfing at giant waves in Nazaré|
Netherlands|Amsterdam|52.4,4.9|2|wanted to see tulips and windmills;asked for the Van Gogh Museum;rented a bicycle by a canal;were reading the diary of Anne Frank where she wrote it|
Ireland|Dublin|53.3,-6.3|2|were looking for the Cliffs of Moher;asked about St. Patrick;were learning a harp tune, the country's symbol;wanted to see the Book of Kells|
Finland|Helsinki|60.2,24.9|3|asked how hot the sauna gets;wanted to meet Santa in Rovaniemi;said the country has more than 100,000 lakes;were reading Moomin books|had been to Oulu, a European Capital of Culture for 2026
Nepal|Kathmandu|27.7,85.3|2|were packing for Mount Everest;said the flag there isn't a rectangle;asked a Sherpa for advice;asked where the Buddha was born, in Lumbini|
Ethiopia|Addis Ababa|9,38.7|3|asked for injera, a spongy flatbread;wanted to see churches carved into rock at Lalibela;went to see where coffee comes from;said the calendar there has 13 months|
Madagascar|Antananarivo|-18.9,47.5|3|hoped to see ring-tailed lemurs;wanted a photo of baobab trees by the road;were going to a giant island off Africa;asked where most of the world's vanilla grows|
Mongolia|Ulaanbaatar|47.9,106.9|3|were going to sleep in a ger;were crossing the Gobi Desert;asked about Genghis Khan;wanted to see the Naadam festival|
Bolivia|La Paz|-16.5,-68.1|3|wanted to see the giant salt flat at Uyuni;rode a cable car across a very high city;were going to Lake Titicaca from the south;changed their money into bolivianos|
Jamaica|Kingston|18,-76.8|2|were listening to Bob Marley;asked about a famous bobsled team;wanted jerk chicken;asked where Usain Bolt is from|
`.trim().split('\n').map(l => { const [name, city, at, tier, facts, now] = l.split('|'), [lat, lon] = at.split(',').map(Number); return { name, city, lat, lon, tier: +tier, facts: facts.split(';'), now }; });
})();
