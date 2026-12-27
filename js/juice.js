// Juice Sort past level 60: a fixed list of levels, each a step harder than the one before, and the solver behind their hints. No DOM.
// Made by tools/make-juice.js. One level a line, one letter a sip, glass after glass from the bottom up; two empty glasses are added.
(() => {
const BR = globalThis.BR, J = BR.juice, FIRST = 61;
const BANK = `
bhgkfehiegmhlljijmmiemgdleflajcfcdkcjcbgbkaakhdbdfia
hgdhmecddbjeikkggmihmdcijjfkfhalccelmiaglekfbabljafb
mjeimmggklgihekfakgdliafalbchcdabeddchjjbfckhmbfjeil
jkkdjeagckimjemadielbgcbafhbichbkhdacegmflgdlilfhmjf
hmccbadibahkfdkcaficgllammdefjgdiekbjfeilhlkjhjbeggm
adhcibhabblldjiemekfggfahgciafeledmbchjdcljkgmkmikjf
lgjfafjkmdkhckajhieifekddgajhcdgegbllbefiamcmbcbmlhi
icdhcjbgcdiljdimleeefkbmbjjbgdmfkcekhfkagilalafmhhga
imfkfkhmbbijcliailcjegbdmhgadhjmcelaehkbgdgkffecaljd
bddaaickilblkalecgaffcjlhhmfgjcjjhekmibbdgkmifemhdeg
lkmakbidilggehfblhdcagjfikdahjcejgbecfkafhimlecdmjmb
bafddhiejcfdefghjmmeakjmmiabhlkgifbcgcjblekllikhgacd
kbhefbimacfedllgkicidcjebalgfahdjmeifadkmjhckjglgbhm
bjkbdjcdigilamlbgejbckkjkdgicecfedmhhhahmmffleafgial
magmlakejhibjckbbgkflajaddmelfekdfhcfgdeijbhcimcighl
bjkmhbgahklilcldfckdfnkhaacnminbeajdemhdgglfngbifecimjej
lifmkalhcleemnekkhecdfgnbbhcnidfbggjcknjmlijgajdafidmhba
fhjfmbcjbcglecanjgmdkmekheniklfabhgelfmjagndcadbnihkdlii
cjfghmjkadfbnliifkddabmibcggccaklejkjninmdlahheflebgmnhe
iedenkgllgckcnhahhgemhdciiajjmmfdfablanfbkbkldncbfgijjme
dlhfjabjdndnmnicmimmfglenlhighcbgkbjeekkhabgaafjlcdfiekc
nhlbelijlkfiabmkcnacekfhmdfhkcnmagcfldhagggedjebmnibdjij
mchafikakdjefhiedinfamjhlggaeljgbgcckbldnmhbmdeklijncnfb
fnailknbfhjimkkgjicebfhjnlnkeelggdmicgddlecfmjabbdcahham
jdiijkclekiknbnjdmheahhhmkadeljlmlbmcfacbgbfgdgcinagfenf
hehcihgifjnkilnabbccnlfjkdfmggakjdaebejdlimfdakebhlmcgnm
cahkjabeglknfcbjiggghjkndcimhllaeemhnmbldciiajbdekfmdffn
becmiebjdccfkhnbagmknijihjbhhkcdfamklgednlamlgfjlaigfedn
bklnaidmdcmnjnagcblgcfkiengkliehgeflbacedijbkhamfhjjdmhf
mddiahbenmnmcilkdkghjliggbjnacgeahaflcbklkmfdffciebjejnh
hekmgdefablicndgcnihmdkncmlhiacgmblbeaafffekingbdlkjjhjj
meadjbhebmkfeglnjnldjgengkjdlcibcfnikcihcblahmhadfmkigfa
kebkhjadadibkffeeliimglhamjclgmcidcnfnbgadmjehkngbhjclnf
dnbfianjeljcichckhjflfeggmekbdiajdegahcblakdhmmliknbmngf
ghmcflefmkfegahngjddljbdinnnbimmhbaflblckeccaeiiahkdjjkg
jnkfadbejmecihkjclhodaoccomgaefknjmniglnellkhiagmdhbogfdfibb
cmmgicbholichfbbjmenegchnbalanmfkajljokhdkofgdijelndegoikdfa
laidfhobhkmijbdbemngjdaenoagolbkkllihfgcidfngfcjmkoaehnecmcj
ichejklideciglajoddbeafnmlfgommnaolkbimnbjncefakkhhbgfcdohjg
jlcbdiafnkebecnhnafjogjfmmlfcmgoibilmeabdijhlehgkdngchdkoaok
dcioehljcfdmfgjlnibobiagbjkhhkmbkdiflclehekmcfmonanaoggndjae
hkbhemnjifeandilmeacgofcildkdjbfbhhjdicfjnkaomlgcabglomgonek
cnhgobgdnhmdknofaciagadccekfbnijeeljlobkmjifokfdebjmghlamhli
nlafgcaekedhlofnkmmcejfdbhcgboibaheljnkfimbhagjkndoilidjogcm
geobladdebncdoleflfifajkbhmcgikmncedojfakmamcjjnhhbolhnigkgi
fbaolcbnnllodkbfiddghiamfknjhjbmalekfdmghcjionojihegkgceaemc
jehkbgackgddemfgnklcmhaifcmobmaoojjfcehdhnjlgnbladlofiekniib
dldomkkgjejcilgflhcmiajdbdkcolohgfnbcohabajfehaegniemkinbnmf
jgalldeafodgkcbejghmdkheioiimnebjkgmdbnafoonhfjcmlicbchfnkal
agiglcmnaogodebmdbffkmnjhfgladkejhoohjcnehkfbmcindilkjaeclbi
ogkdfbehclkamajflciicdedbhomeljnodhjnicaagkfnjlmbfmhbgeikgno
lgcfenjdbmhaoafjkgmlfkiooccnemhhihlnflddkmbjdoibecenjbkgaaig
cmolhoebndiidfodhanfhgeiogkkjljcbidbejnfmgmaakhcanmkeblljcfg
bidbfbkjnaoimghoenfehdellhcgnlfdjcianmckgiomajbahdjgomkefklc
kanaieclkomohfbdfeofjgdbljhlcngdhgknjbifhicgkcneldoamjamemib
ljgabfbndepbhkioppjolnnincbiipkhkjodgafammkedfmhdcemjhelaccglogf
dkmagcaejlndeafgohnppdkblidfakjpjfcbmhbmgiccblhipmieleoojohknfng
lkdacdimfpkblcepbabdhmghjaohjnonhegfjbgfjomcikefndipemnaligolkpc
eflibecilicandomgoamabmpebgglhfnndohjdgjpkkheahmkppjnfofdbjkilcc
gdjaagiaihdhikdajmbmbldplogcfpfgelkmfcenhokbcfcilokejmhjbppnnneo
agfgdfhklcjgdkpmjemdjjmlhfkecgipnaenmcldaonbbbkhoaihfnobpceliiop
hgbfbhpicljcbaklipadihlcgpbommaoipfkemnedgdjgldojanfemnnkkocfehj
dnjfldalemgfffopebpogihihcjdgkmaanbcgmekcjllbphkcanominjbkiopedh
fjdnnigphcbikneoaaebgdmlcmkhaedhjoamdcgboomijgkhflfjlpkfneppcbli
lhecpoflembkkidnebioddakodchgaplbckngjnmeblpnafjhfoajjmigmghcpfi
floiajnflpibmbgmiafcnkhkochdnaloindfppcjgmkkbjeghgdeaebodjhclmep
ahopnoiifcbbeglmmljnkledhjnkgamofjephkeajibnpgdpcmodccfahgilfdkb
cdiglneoaebigocpfemnhklbejolmapccjfdkmlnmbfbhijdhaakdgonkpgjfpih
aiflhdfkflemdnhikpdcjponjckmmlaiceabbnkpahogpebjgojlcefdigobngmh
bopkfdlndjoaccjokngdiglpfgpngmepalfjmbimamhbaijhkecokbhinfceldeh
mgfkdanjlfnapbbmkoeihicfinojoejmliaapmcdhkggllncjkdhpbfheoedcpbg
dekcebgblokgmjipefenkgifknjphfmlhoiacicobldclappmmfhhajnadbdnjgo
jeododaklnnanjiapegmghgigkakleoclchdpblhdjpbnfbcmekpcjffimhiofbm
mmlflpaikhgkobjbkacifdkfnehdncfhhepblogelioacdjgnmppnbcjjmoadeig
gdaphldajjffboabefbcnlekkpmmnbmdlpghdachkcfmiooigiignlcenhjkjope
jhemdaencjkkkalfcfaanhpdgokpijhegcidmhbfmcnoidbjelbiloblgofpgnmp
ilpkhedmfljebboajnnbpmfingdgclghpegkdkicmlhfcohajjfaocibpdeknoma
hefbmkgcjgjaiklenddicholaelbdphigjnpnhcicmplbkafoffomngpdmakboje
ggnkhmljeccoichepnkcabbmgpomabejplannfildhddhadiolkebjjpfffmkoig
inhihkgoioklgpnmjneajmcefdhdablhabnecofffmladbppjomepkbgkgdcilcj
fbppekannhndbieichilcfjfkjpcmodmglogmagmknhbolpdalobhkejjaedgifc
alfhciknkddjonoihpcjbpeblnodjemakafkfngcfilojhpbdgcgaglmeeimmhpb
ofklidbhmbpbnealfkljcgnegoodpepplgkdmabdogfjnijihjmamkihcncceahf
mdaibmgidloffckmlonpjplhbkpbkefalndfgcegidhjbemociphkhjjgcaoanne
hfpfegbamddcfpbnekbljcmakdeoiooacmnbjgdogklgfhlhpnihlmikpajeicnj
hggfofbofgnlmhajcehjandajpdcdpplcipkbbilbeofkgkhnjncmeidalmmioke
kgjllebpckdloheeacfbapgjjlanmdpbfkochmignjdbhciifodiegmanfmokphn
ghgpjlnfjdaibokepecdpenmfhbbpfmmcgofebadiolclmnkljkiaijcnkdohgha
klegikhojhionpfebceikgchallbnfmjjnndekpbcbaolhmacmagmdpfdogjpfdi
jabdcboklamjoedciklnkagbpimhnjbpldigfgldfejhefpmephnofkmgocnaich
pcfdpeaalkolbghhckdgjijekndbpomaoicgeopfgdlnekjmfaihmcbfhibjlnmn
biimldedfojlcakghifmbbnanenjmolfjpdkeoohcagdbpnkmgipgchfaehjcpkl
jpdaomfaichpmbolgkkehcflpciacbohijpbhgmienbognajknldndlegmkffjed
kledaijkbehnpikocagmhbpddifeplnnhagffldolimjpkacmonfhbmbgcgoejjc
bnclcgcienfhmnilekabphjfjhmadlbdfceojnmgjadkoiphoikdpgkabflmogpe
opfdcjahhmgonigmbkclfejimpbjdpheanklgkemfphoiocadlblifknjeagbncd
mmlpjfojhefenidlhiagdcjhekcnkipogoafnldkklobjmippdabfbbhmecgncga
ancipniapojnignkfjdjcihcdpobdpoabfhbgmfcfkbkgllkmeejoehmalghelmd
fkcaadnafieoklnieinmjcpidbkpfjblehpmdnjhefghoamlgpbodmhjgccbgokl
jafkmhgpnjmobcdicjcoabgjlfknpfphdndfilgilhepokiohcgnabdmbalmeeke
cjahojblbifcckeplmgemdnbpjgnekknlimlficaafmeblpafpjdjdomhhbgoohdnfhikodiagenkpcg
jmmfegkpoobeeiahbccahfkiofnnagmlbhplfgdkgjgcaenijpbnfbljidphlkcoonplmihmjcdakded
fldjacegbjdakfmmfnklepccmamhcboogphfjnmijilbhaeahbjpodlonfpgdkenphelkiogkbnidicg
camaknnegmlkjlbkfcooginiofpmaeblldjdmpojcmikgjhhejlnbdbkhefaphhcfigndecagppbiodf
mghanebemikncpmgfjfhpookebfljkmocchacjioaghbfafnajjodgdhnlmepdldilcdbligbnpiepkk
alghahmlkoddnimkjkhkdccplpkmgcnojimnnifgpbalbiepaibghjnfdcpobaebehdgofjfemfceljo
hnogecbgnanjdffcbklmpdeggpbjapffhkidmdekemjfahpicoilinckgbboilaahnjhmkjelompldoc
idncjdooeafhgifbbjmpgbmknpgckpjmknlajfpoldkcnilmdoaeloiaglhefmehfighnebhjacckbdp
menjjalaoddnobfclklkehpjpfgbnmbngppiajgaidhiekhamkpdcccgjleebgoilifnoodbcffkmhhm
pcbcebdlfbddegnnoepmmjgandicoejkjfmiloemidaakipclhclabhfjmhnfohaobjkkfhnigppggkl
annglkmcajjfikjedekbbbphlpnmeblgiihddkondomcedohmopicapamalelfphojgkifchgnffgjbc
aiopblmnfpdcaaebjnkdhbmedhmkjaeoggoilidicdfagnhkonllibmcfgcfjfmkpcnoeejhpbhgjlkp
mjoenblcelgjdmgepeilcjlnekdofpkpofhhphjaohadifhobigiakgkfmpcbbcmgnnibacjlknafdmd
bhnadjkdjpfbhmellflmonfbnaphihgmjdejbakiopmegeklifjpdeohmkincoackdngciocfgpclabg
jilngjhjiccfdlgcdimipcogkalbakfeblbedehadkojhoohpeibngnnmdohjgkakcmfnffpmbamlepp
epcgkcbgjcflihiijcnlfonpmfbojhhkepmehdgdbblffjnoademklomgbppidjaedchanailnkmaogk
goipdadbfmhhkagcgiebljceamkojjampmjbbhlamnebngcfkdhiiefcfofnlljldnpokoppdikhncge
eihaegacfopjmkhkehobjnklcabppilmkibdjffomgeodofcialgdpegnnjmhjhcmlnbpkbindcglafd
dhnamelnenkhgpijbbeallddilfoiocibcjjdffhechomlaggnfpggmkcocpnokejfabphikmkpmdajb
gboamlahibfijaaejhngoplcbimnhfegceldkecfdipcbpkdognlnpdlmombcgkhpfkfjehnikojjmda
`.trim().split('\n');
J.levels = FIRST - 1 + BANK.length;
const early = J.create;
J.create = (seed, level) => {
  if (level < FIRST) return early(seed, level);
  const s = [...BANK[Math.min(level, J.levels) - FIRST]].map(c => c.charCodeAt(0) - 97), n = Math.max(...s) + 1, cap = s.length / n;
  return { n, cap, t: [...Array.from({ length: n }, (_, i) => s.slice(i * cap, i * cap + cap)), [], []] };
};

// A way to finish from any position, or null when there is none. Looks at every position that matters, each one once.
// A glass is one number, five bits a sip, so whole shelves are quick to copy and compare. `dead` carries hopeless positions from one
// call to the next, so stepping back out of a dead end never looks at the same position twice.
const len = v => (36 - Math.clz32(v)) / 5 | 0, at = (v, i) => v >>> 5 * i & 31, L = new Int8Array(32), C = new Int8Array(32), R = new Int8Array(32); // sips, top color and how many of it, per glass
const look = t => { for (let i = 0; i < t.length; i++) { const v = t[i], l = L[i] = len(v), c = C[i] = l ? at(v, l - 1) : 0; let n = l ? 1 : 0; while (n < l && at(v, l - 1 - n) === c) n++; R[i] = n; } };
const move = (t, a, b, n) => { const c = C[a]; t[a] &= (1 << 5 * (L[a] - n)) - 1; for (let i = 0; i < n; i++) t[b] |= c << 5 * (L[b] + i); };
// A number for a shelf, the same for any order of glasses. 53 bits, so two different shelves practically never share one.
const name = t => { let a = 0, b = 0; for (let i = 0; i < t.length; i++) { let x = Math.imul(t[i] ^ t[i] >>> 15, 0x2c1b3c6d); x ^= x >>> 12; x = Math.imul(x, 0x297a2d39); x ^= x >>> 15; a = a + x | 0; x = Math.imul(x ^ 0x5bd1e995, 0x85ebca6b); x ^= x >>> 13; b = b + Math.imul(x, 0xc2b2ae35) | 0; } return (a >>> 0) * 2097152 + (b >>> 11); };
// Two glasses of the same single color always go together: it frees a glass and costs nothing. Every other pour is a real choice.
const free = t => { for (let b = 0; b < t.length; b++) if (L[b] && R[b] === L[b]) for (let a = 0; a < t.length; a++) if (a !== b && C[a] === C[b] && L[a] === R[a]) return [a, b]; return null; };
J.way = (start, cap = 4, dead = new Set(), limit = 3e5) => {
  const seen = new Set(), path = []; let looked = 0;
  const go = t => {
    const mark = path.length, back = () => { path.length = mark; return false; }; look(t); for (let m; (m = free(t));) { move(t, ...m, R[m[0]]); path.push(m); look(t); }
    if (t.every((v, i) => !v || R[i] === cap)) return true; const key = name(t); if (seen.has(key) || dead.has(key) || looked >= limit) return back(); looked++; seen.add(key);
    const mv = [], e = t.indexOf(0); for (let a = 0; a < t.length; a++) { if (!L[a] || R[a] === cap) continue; const whole = R[a] === L[a], under = whole ? 0 : at(t[a], L[a] - R[a] - 1); let q = 100 + R[a] * 4 - L[a];
      for (let b = 0; b < t.length; b++) { if (b === a || !L[b]) continue; if (C[b] === under && L[b] < cap) q += 8; if (C[b] !== C[a]) continue; q += 4; const n = Math.min(R[a], cap - L[b]); if (n) mv.push([a, b, n, whole ? n === R[a] ? 90 : 40 : (R[b] === L[b] ? 400 : n === R[a] ? 200 : 0) + R[a] + L[b]]); }
      if (e >= 0 && !whole) mv.push([a, e, R[a], q]); }
    for (const [a, b, n] of mv.sort((x, y) => y[3] - x[3])) { const u = t.slice(); look(t); move(u, a, b, n); path.push([a, b]); if (go(u)) return true; path.pop(); } return back();
  };
  if (go(start.map(g => g.reduce((v, c, i) => v | c + 1 << 5 * i, 0)))) return path; if (looked < limit) seen.forEach(k => dead.add(k)); return null;
};
})();
